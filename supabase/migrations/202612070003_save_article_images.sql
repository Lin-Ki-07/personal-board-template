begin;

-- 正文和图片关联在同一事务内更新，失败时整次保存回滚。
create function public.board_save_article(
  article_id uuid, expected_updated_at timestamptz, article jsonb, image_paths text[]
) returns setof public.board_articles
language plpgsql security invoker set search_path = '' as $$
declare
  changes public.board_articles := pg_catalog.jsonb_populate_record(null::public.board_articles, article);
  saved public.board_articles;
begin
  if not board_private.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  update public.board_articles as a
  set title_zh = changes.title_zh, title_en = changes.title_en,
      body_zh = changes.body_zh, body_en = changes.body_en,
      summary_zh = changes.summary_zh, summary_en = changes.summary_en,
      tags = changes.tags, reading_minutes = changes.reading_minutes,
      status = changes.status, published_at = changes.published_at
  where a.id = board_save_article.article_id and a.updated_at = expected_updated_at
  returning a.* into saved;
  if not found then return; end if;

  if image_paths is null or exists (
    select 1 from pg_catalog.unnest(image_paths) as path(name)
    where path.name is null
      or path.name !~ ('^' || saved.id::text || '/[0-9a-f-]+\.(jpg|jpeg|png|webp|gif)$')
      or not exists (
        select 1 from storage.objects o where o.bucket_id = 'board-article-images' and o.name = path.name
      )
  ) then
    raise exception 'Article image is missing or belongs to another article' using errcode = 'BR001';
  end if;

  delete from public.board_article_images i
  where i.article_id = saved.id and not i.is_cover and not (i.object_path = any(image_paths));

  insert into public.board_article_images (article_id, object_path)
  select saved.id, path.name from pg_catalog.unnest(image_paths) as path(name)
  on conflict on constraint board_article_images_pkey do nothing;

  return next saved;
end;
$$;

revoke all on function public.board_save_article(uuid, timestamptz, jsonb, text[]) from public, anon, authenticated;
grant execute on function public.board_save_article(uuid, timestamptz, jsonb, text[]) to authenticated;

commit;
