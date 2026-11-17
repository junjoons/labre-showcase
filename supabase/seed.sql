-- 로컬 개발용 시드. 가상 공지와 가상 출처만 넣는다. 실제 학생·비밀번호 데이터 금지.
-- profiles는 auth.users를 참조하므로 여기서는 user_id를 null로 둔 공용 출처만 만든다.

insert into sources (id, user_id, kind, department, status) values
  ('00000000-0000-4000-8000-000000000101', null, 'board', 'electronic', 'active'),
  ('<가림:uuid-195>', null, 'board', 'engr', 'active');

insert into raw_documents (id, source_id, url, title, posted_at, excerpt, has_attachment) values
  ('<가림:uuid-196>', '00000000-0000-4000-8000-000000000101',
   'https://electronic.example.test/notice/1001', '[가상] 2학기 수강정정 안내', '2026-09-01T09:00:00+09:00',
   '가상 공지: 수강정정 기간은 9월 2일부터 9월 4일까지입니다.', false),
  ('00000000-0000-4000-8000-000000000202', '<가림:uuid-195>',
   'https://engr.example.test/notice/2002', '[가상] 회로이론 과제 제출 안내', '2026-10-20T10:00:00+09:00',
   '가상 공지: 회로이론 1주차 과제는 10월 23일 23:59까지 제출합니다.', true);

insert into notices (id, raw_document_id, title, kind, due_at, target, priority, confidence, status) values
  ('<가림:uuid-197>', '<가림:uuid-196>',
   '수강정정 기간 안내', 'deadline', '2026-09-04T23:59:00+09:00', '{"campus":"virtual"}', 'high', 0.950, 'approved'),
  ('<가림:uuid-198>', '00000000-0000-4000-8000-000000000202',
   '회로이론 1주차 과제', 'assignment', '2026-10-23T23:59:00+09:00', '{"department":"engr"}', 'normal', 0.880, 'review');

insert into notice_items (id, notice_id, todo, due_at, evidence) values
  ('00000000-0000-4000-8000-000000000401', '<가림:uuid-197>',
   '수강정정 신청', '2026-09-04T23:59:00+09:00', '수강정정 기간은 9월 2일부터 9월 4일까지입니다.'),
  ('00000000-0000-4000-8000-000000000402', '<가림:uuid-198>',
   '과제 제출', '2026-10-23T23:59:00+09:00', '회로이론 1주차 과제는 10월 23일 23:59까지 제출합니다.');
