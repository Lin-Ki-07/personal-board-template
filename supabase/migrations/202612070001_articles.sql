begin;

-- 管理员名单只允许部署者从数据库维护
create schema if not exists board_private;
revoke all on schema board_private from public;
grant usage on schema board_private to anon, authenticated;
create table board_private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table board_private.admins enable row level security;
revoke all on board_private.admins from public, anon, authenticated;

create function board_private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from board_private.admins where user_id = (select auth.uid()));
$$;
revoke all on function board_private.is_admin() from public;
grant execute on function board_private.is_admin() to anon, authenticated;

-- 文章正文始终保存原始 Markdown
create table public.board_articles (
  id uuid primary key default gen_random_uuid(),
  title_zh text not null default '',
  title_en text not null default '',
  body_zh text not null default '',
  body_en text not null default '',
  summary_zh text not null default '',
  summary_en text not null default '',
  tags text[] not null default '{}',
  reading_minutes integer not null default 1 check (reading_minutes > 0),
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint published_article_complete check (
    status <> 'published' or (
      length(trim(title_zh)) > 0 and length(trim(title_en)) > 0
      and length(trim(body_zh)) > 0 and length(trim(body_en)) > 0
      and published_at is not null
    )
  )
);
create index board_articles_feed on public.board_articles (published_at desc) where status = 'published';
alter table public.board_articles enable row level security;
revoke all on public.board_articles from public, anon, authenticated;
grant select on public.board_articles to anon, authenticated;
grant insert, update, delete on public.board_articles to authenticated;

create policy articles_read on public.board_articles for select to anon, authenticated
using (status = 'published' or (select board_private.is_admin()));
create policy articles_insert on public.board_articles for insert to authenticated
with check ((select board_private.is_admin()));
create policy articles_update on public.board_articles for update to authenticated
using ((select board_private.is_admin())) with check ((select board_private.is_admin()));
create policy articles_delete on public.board_articles for delete to authenticated
using ((select board_private.is_admin()));

-- 图片使用文章目录下的唯一文件名，封面也通过关联表管理
create table public.board_article_images (
  article_id uuid not null references public.board_articles(id) on delete cascade,
  object_path text not null unique,
  is_cover boolean not null default false,
  primary key (article_id, object_path),
  constraint article_image_path check (
    object_path ~ ('^' || article_id::text || '/[0-9a-f-]+\.(jpg|jpeg|png|webp|gif)$')
  )
);
create unique index board_article_one_cover on public.board_article_images(article_id) where is_cover;
alter table public.board_article_images enable row level security;
revoke all on public.board_article_images from public, anon, authenticated;
grant select on public.board_article_images to anon, authenticated;
grant insert, update, delete on public.board_article_images to authenticated;
create policy images_read on public.board_article_images for select to anon, authenticated
using ((select board_private.is_admin()) or exists (
  select 1 from public.board_articles a where a.id = article_id and a.status = 'published'
));
create policy images_manage on public.board_article_images for all to authenticated
using ((select board_private.is_admin())) with check ((select board_private.is_admin()));

-- 更新时间由数据库维护
create function board_private.touch_article() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  new.created_at = old.created_at;
  return new;
end;
$$;
revoke all on function board_private.touch_article() from public;
create trigger board_article_updated before update on public.board_articles
for each row execute function board_private.touch_article();

-- 私有图片桶，草稿图片不能通过公开链接绕过权限
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('board-article-images', 'board-article-images', false, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

create policy board_image_read on storage.objects for select to anon, authenticated
using (bucket_id = 'board-article-images' and (
  (select board_private.is_admin()) or exists (
    select 1 from public.board_article_images i
    join public.board_articles a on a.id = i.article_id
    where i.object_path = storage.objects.name and a.status = 'published'
  )
));
create policy board_image_upload on storage.objects for insert to authenticated
with check (
  bucket_id = 'board-article-images' and (select board_private.is_admin())
  and exists (
    select 1 from public.board_articles a
    where storage.objects.name ~ ('^' || a.id::text || '/[0-9a-f-]+\.(jpg|jpeg|png|webp|gif)$')
  )
);

commit;
