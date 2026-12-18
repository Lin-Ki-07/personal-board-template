-- 在开发项目的 SQL Editor 中执行，任何异常都视为未通过
begin;

create function pg_temp.assert_true(ok boolean, message text) returns void
language plpgsql as $$
begin
  if ok is distinct from true then raise exception '权限检查失败：%', message; end if;
end;
$$;
create function pg_temp.expect_denied(statement text) returns void
language plpgsql as $$
begin
  begin
    execute statement;
  exception when insufficient_privilege then return;
  end;
  raise exception '本应拒绝的操作却成功：%', statement;
end;
$$;
grant execute on function pg_temp.assert_true(boolean, text), pg_temp.expect_denied(text) to anon, authenticated;

-- 测试身份不使用真实用户，事务结束后全部回滚
insert into auth.users (id, email) values
('b0700000-0000-4000-8000-000000000001', 'board-admin-test@example.invalid'),
('b0700000-0000-4000-8000-000000000002', 'board-reader-test@example.invalid');
insert into board_private.admins values ('b0700000-0000-4000-8000-000000000001');
insert into public.board_articles (id, title_zh, title_en, body_zh, body_en, status, published_at) values
('b0700000-0000-4000-8000-000000000003', '公开', 'Public', '正文', 'Body', 'published', now()),
('b0700000-0000-4000-8000-000000000004', '草稿', 'Draft', '正文', 'Body', 'draft', null);
insert into public.board_article_images(article_id, object_path) values
('b0700000-0000-4000-8000-000000000003', 'b0700000-0000-4000-8000-000000000003/00000001.png'),
('b0700000-0000-4000-8000-000000000004', 'b0700000-0000-4000-8000-000000000004/00000002.png');

-- 未登录只能看发布内容，不能写入或提升权限
set local role anon;
select set_config('request.jwt.claims', '{}', true);
select pg_temp.expect_denied('select public.board_admin_access()');
select pg_temp.assert_true((select count(*) = 1 from public.board_articles where id in
('b0700000-0000-4000-8000-000000000003', 'b0700000-0000-4000-8000-000000000004')), '匿名文章可见性');
select pg_temp.assert_true((select count(*) = 1 from public.board_article_images where article_id in
('b0700000-0000-4000-8000-000000000003', 'b0700000-0000-4000-8000-000000000004')), '匿名图片关联可见性');
select pg_temp.expect_denied('insert into public.board_articles default values');
select pg_temp.expect_denied('update public.board_articles set title_zh = ''越权''');
select pg_temp.expect_denied('delete from public.board_articles');
select pg_temp.expect_denied('insert into board_private.admins values (''b0700000-0000-4000-8000-000000000002'')');
reset role;

-- 普通登录账号不是管理员，修改与删除不能影响任何行
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b0700000-0000-4000-8000-000000000002","role":"authenticated"}', true);
select pg_temp.assert_true(not board_private.is_admin(), '普通账号不是管理员');
select pg_temp.assert_true(not public.board_admin_access(), '普通账号不能登录后台');
select pg_temp.assert_true((select count(*) = 0 from public.board_articles where id = 'b0700000-0000-4000-8000-000000000004'), '普通账号看不到草稿');
select pg_temp.expect_denied('insert into public.board_articles default values');
with changed as (update public.board_articles set title_zh = '越权' returning id)
select pg_temp.assert_true((select count(*) = 0 from changed), '普通账号不能修改');
with removed as (delete from public.board_articles returning id)
select pg_temp.assert_true((select count(*) = 0 from removed), '普通账号不能删除');
select pg_temp.expect_denied('insert into board_private.admins values (''b0700000-0000-4000-8000-000000000002'')');
reset role;

-- 管理员可以管理草稿，撤回发布立即影响后续查询
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b0700000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select pg_temp.assert_true(board_private.is_admin(), '管理员身份');
select pg_temp.assert_true(public.board_admin_access(), '后台认可管理员身份');
insert into public.board_articles(id) values ('b0700000-0000-4000-8000-000000000005');
with changed as (update public.board_articles set title_zh = '修改草稿'
where id = 'b0700000-0000-4000-8000-000000000004' returning id)
select pg_temp.assert_true((select count(*) = 1 from changed), '管理员修改草稿');
update public.board_articles set status = 'draft' where id = 'b0700000-0000-4000-8000-000000000003';
with removed as (delete from public.board_articles where id = 'b0700000-0000-4000-8000-000000000005' returning id)
select pg_temp.assert_true((select count(*) = 1 from removed), '管理员删除草稿');
reset role;
set local role anon;
select set_config('request.jwt.claims', '{}', true);
select pg_temp.assert_true((select count(*) = 0 from public.board_article_images where article_id = 'b0700000-0000-4000-8000-000000000003'), '撤回后图片关联不公开');
reset role;

-- 撤销资格后，原用户身份也不能继续管理
delete from board_private.admins where user_id = 'b0700000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b0700000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select pg_temp.assert_true(not board_private.is_admin(), '撤销管理员即时生效');
select pg_temp.assert_true(not public.board_admin_access(), '后台拒绝已撤销资格的账号');
select pg_temp.expect_denied('insert into public.board_articles default values');
reset role;

select 'SQL 权限检查通过；真实存储下载、上传和登录仍需单独验收' as result;
rollback;
