-- D-40 비용 줄이기와 가시성. 다시 돌려도 된다. 새 열에는 숫자와 시각만 둔다(페이지 글·본문 없음).

-- (a) 작업별 토큰·$ 내역. 워커(service_role)가 작업을 끝낼 때 쓴다. 모양:
-- {"anthropic":{"input_tokens","output_tokens","cache_read_input_tokens","cache_creation_input_tokens","usd"},
--  "kernel":{"seconds","usd"}}. 읽기는 tasks의 own 정책을 따라 본인 행만 보인다.
alter table public.tasks add column if not exists usage jsonb;
alter table public.tasks drop constraint if exists tasks_usage_object;
alter table public.tasks add constraint tasks_usage_object
  check (usage is null or jsonb_typeof(usage) = 'object');

-- (b) lms.sync가 이 행을 마지막으로 확인한 시각. 대화 담당이 동기화 데이터로 먼저 답할지(신선도) 정하는 데 쓴다.
-- 읽기·쓰기는 user_items의 own 정책을 따른다.
alter table public.user_items add column if not exists synced_at timestamptz;
