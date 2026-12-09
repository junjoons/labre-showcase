-- D-629 도착 차례 look 맡김의 학생 승인 카드(2026-12-09). 학생이 시작한 부탁의 결과 도착·깨움 차례에서 모델이 되돌릴 수 있는 일(look)을 맡기려
-- 하면 일을 시작하지 않고 코드가 고정 문장 제안('학교 사이트에서 직접 들어가 확인해 드릴까요?')을 올린다. 그 제안 기록이 offers의 새 kind 'look'이다.
-- 추가만 한다(037의 kind 목록에 'look' 하나를 더한다). 다시 돌려도 된다. 037은 고치지 않는다.
-- look 제안은 행동 종류를 열지 않는다(워커 policy.ts offerKindsOf('look')는 빈 목록): 받아들여 만든 작업은 origin offered에 order_kinds·
-- order_hosts가 비고 order_ref가 null이라 036·037 check와 tasks_order_guard 트리거가 그대로 맞는다.
-- 권한은 037 그대로(학생·anon에게 정책도 표 권한도 없음).
-- 운영 적용은 주인 허락 뒤, 워커 새 판 배포 전에. 적용 전에 새 워커가 돌면 look 제안 기록이 check에 걸려 'offer.write_failed'로 남고
-- 받아들여도 제안 수락이 열리지 않는다(일은 시작되지 않는 쪽으로 실패한다).

alter table public.offers drop constraint if exists offers_kind_check;
alter table public.offers add constraint offers_kind_check
  check (kind in ('submit', 'send', 'apply', 'upload', 'settings', 'withdraw', 'pay', 'delete', 'look'));
