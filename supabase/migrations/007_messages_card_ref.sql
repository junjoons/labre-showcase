-- E-08 워커가 쓰는 messages.card_ref(카드 종류 표시, 예: result:<task_id>)를 만든다.
-- 001의 card jsonb는 그대로 둔다. 다시 돌려도 안전하다.
alter table messages add column if not exists card_ref text;
