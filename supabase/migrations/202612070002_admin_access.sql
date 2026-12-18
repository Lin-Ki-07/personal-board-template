begin;

-- 登录页面只查询当前账号的管理员资格，不读取管理员名单
create function public.board_admin_access() returns boolean
language sql stable security invoker set search_path = ''
as $$
  select board_private.is_admin();
$$;

revoke all on function public.board_admin_access() from public, anon, authenticated;
grant execute on function public.board_admin_access() to authenticated;

commit;
