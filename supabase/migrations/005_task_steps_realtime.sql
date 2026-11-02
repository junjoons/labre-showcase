-- Q-03 (R-006) task_steps를 Realtime publication에 추가한다.
-- 행 노출은 기존 RLS(own 정책)가 맡는다. publication이 없는 곳(PGlite)에서는 아무것도 하지 않고, 이미 들어 있으면 건너뛴다.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'task_steps'
     ) then
    alter publication supabase_realtime add table public.task_steps;
  end if;
end $$;
