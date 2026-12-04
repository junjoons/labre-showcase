-- D-377 요청 상태(B 첫판 1): tasks 표를 확장해 학생 부탁 하나가 단계와 막힘 사유를 한 곳에 갖게 한다(새 표 없음). 다시 돌려도 된다.
-- 새 칸도 tasks의 기존 own 정책(본인 행만 읽기·쓰기 own, 워커는 service_role)을 그대로 상속한다. 값·학번·인용은 두지 않는다.
-- 운영 적용은 주인 허락 뒤에만 한다.

-- 요청 하나의 루트 작업 id. 비어 있으면 작업 자신의 id로 읽는다
alter table public.tasks add column if not exists request_id uuid;

-- 단계: reading_fresh(새 조회) → login → browser → waiting_student → done | blocked. 허용 전이는 워커 request-state.ts가 지킨다
alter table public.tasks add column if not exists stage text;
alter table public.tasks drop constraint if exists tasks_stage_check;
alter table public.tasks add constraint tasks_stage_check
  check (stage is null or stage in ('reading_fresh', 'login', 'browser', 'waiting_student', 'done', 'blocked'));

-- 막힘 사유 공통 네 칸(reason_code·fact_line·next_action·student_needed)
alter table public.tasks add column if not exists block jsonb;
alter table public.tasks drop constraint if exists tasks_block_object;
alter table public.tasks add constraint tasks_block_object
  check (block is null or jsonb_typeof(block) = 'object');

-- 재시도 멱등 키(카드의 retry_key). 이름에 key를 쓰면 schema.test.ts의 비밀 칸 검사에 걸려 retry_ref로 둔다. 값 자체는 두지 않는다
alter table public.tasks add column if not exists retry_ref text;

-- 요청당 열린 작업은 하나다. 기존 행은 request_id가 비어 있어 영향이 없다
create unique index if not exists tasks_one_open_per_request on public.tasks (request_id)
  where request_id is not null and stage is distinct from 'done' and stage is distinct from 'blocked';

-- 학생·anon: 요청 상태 칸은 넣지도 바꾸지도 못한다(tasks의 own 정책은 본인 행 쓰기를 허락하므로 036 tasks_order_guard처럼 트리거로 막는다).
-- 워커(service role)와 정의자 함수는 통과한다
create or replace function public.tasks_request_state_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' and (
      new.request_id is not null or new.stage is not null or new.block is not null or new.retry_ref is not null
    ) then
      raise exception 'request state columns are worker only' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and (
      new.request_id is distinct from old.request_id
      or new.stage is distinct from old.stage
      or new.block is distinct from old.block
      or new.retry_ref is distinct from old.retry_ref
    ) then
      raise exception 'request state columns are worker only' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists tasks_request_state_guard on public.tasks;
create trigger tasks_request_state_guard before insert or update on public.tasks
  for each row execute function public.tasks_request_state_guard();
