-- D-515 외부 글이 있던 차례에 나간 말풍선 표시. 다음 차례가 그 말풍선을 학생 말로 읽어 외부 글에서 온 마감을 학생 말로 올리는 길을 막는 근거다.
-- 워커(service_role)만 쓴다: 014가 학생 쓰기를 열 단위로 허용하므로 새 열은 학생이 쓰지 못한다(RLS own 정책은 읽기만 허락한다).
-- 값·글을 두지 않는 불리언 한 칸이다. 다시 돌려도 된다. 운영 적용은 주인 허락 뒤에만 하고, 적용은 워커 배포 전에 한다(아직 없으면 워커가 마감 출처를 오염으로 센다).
alter table public.messages add column if not exists tainted_turn boolean not null default false;
