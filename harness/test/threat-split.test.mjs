// D-456: 위협 모델 T-I17·T-I21을 보안 줄과 품질 줄(Q-I17·Q-I21)로 가른 것과 CLAUDE.md 두 문장 고침을 고정한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { excerpt } from '../card.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const read = (f) => readFileSync(root + f, 'utf8');
const threat = read('docs/THREAT_MODEL.md');
const claude = read('CLAUDE.md');
const row = (id) => excerpt(`THREAT#${id}`).filter((l) => l.startsWith(`| ${id} |`));
const cols = (l) => l.split('|').slice(1, -1).map((c) => c.trim());

test('THREAT 문서의 T-I17·T-I21·Q-I17·Q-I21을 모두 excerpt로 읽는다', () => {
  for (const id of ['T-I17', 'T-I21', 'Q-I17', 'Q-I21']) {
    const r = row(id);
    assert.equal(r.length, 1, `${id} 줄이 하나여야 한다`);
    assert.equal(cols(r[0]).length, 6, `${id} 칸이 6개여야 한다`);
  }
});

test('이 카드 전에 쓰이던 THREAT#T-I17·T-I21 참조가 여전히 풀린다', () => {
  const backlog = JSON.parse(read('harness/backlog.json'));
  const refs = new Set(backlog.flatMap((s) => s.docs ?? []).filter((d) => /^THREAT#T-I(17|21)$/.test(d)));
  assert.ok(refs.size > 0, '기존 참조가 backlog에 있어야 한다');
  for (const ref of refs) assert.ok(excerpt(ref).length > 0, ref);
  const [t17] = row('T-I17');
  assert.match(t17, /reply 도구/);
  assert.match(t17, /UUID/);
  assert.match(t17, /URL_LIKE/);
  assert.match(t17, /\{\{link\}\}/);
  const [t21] = row('T-I21');
  assert.match(t21, /schedule_routine/);
  assert.match(t21, /evidence_quote/);
});

test('T-I17은 보안 대책만 남고 말투·날짜 검사는 Q-I17로 옮겨졌다', () => {
  const [t17] = row('T-I17');
  const [q17] = row('Q-I17');
  for (const w of ['합니다체', '이모지', '문장 빼기', '숫자·요일', 'DATE_TIME', 'ACK_MAX_CHARS']) {
    assert.ok(!cols(t17)[2].includes(w), `T-I17 방어에 ${w}가 남아 있다`);
    assert.ok(q17.includes(w), `Q-I17에 ${w}가 없다`);
  }
  assert.ok(!cols(t17)[1].includes('날짜와 수치'));
  assert.match(q17, /코드가 말을 지우거나 되돌려 쓰게 하지 않는다/);
  assert.match(q17, /한 턴 한 번/);
  assert.match(q17, /평가/);
  assert.match(q17, /보안 아님/);
});

test('T-I21은 부탁 안 한 루틴·링크·비밀만 남고 지어낸 시각은 Q-I21로 옮겨졌다', () => {
  const [t21] = row('T-I21');
  const [q21] = row('Q-I21');
  assert.ok(!cols(t21)[1].includes('지어낸 시각'));
  assert.ok(!cols(t21)[2].includes('checkPromises'));
  assert.match(cols(t21)[1], /부탁하지 않은 알림 루틴/);
  assert.match(cols(t21)[1], /링크·비밀/);
  assert.match(q21, /지어낸 시각/);
  assert.match(q21, /resolver/);
  assert.match(q21, /checkPromises/);
  assert.match(q21, /보안 아님/);
});

test('표 위에 원칙 한 줄과 12/06 예외가 있다', () => {
  assert.match(threat, /새 코드 검사는 행동 범위의 문\(무엇을 할 수 있나\) 아니면 기록만 둘 중 하나이고, 말을 되돌려 다시 쓰게 하는 고리는 0으로 둔다/);
  assert.match(threat, /DB 항목에 묶인 날짜 값이 말풍선의 날짜와 다를 때 모델에게 한 턴에 한 번 알려 고쳐 말하게 하되 말을 지우지는 않는다/);
  assert.match(threat, /D-466/);
  assert.ok(threat.indexOf('새 코드 검사는') < threat.indexOf('| T-I15 |'));
});

test('기억 근거 대조(T-I18)와 말없는 기억 저장(T-I26) 줄은 그대로다', () => {
  for (const id of ['T-I18', 'T-I26']) assert.equal(row(id).length, 1);
  assert.doesNotMatch(row('T-I18')[0], /Q-I/);
  assert.doesNotMatch(row('T-I26')[0], /Q-I/);
});

test('CLAUDE.md 절대 규칙 6과 작업 방식 문장이 말풍선 날짜 결정(가)에 맞다', () => {
  const rule6 = '6. 알림과 카드 문장의 날짜, 과목명, 링크는 DB 필드에서 템플릿으로 넣는다. 대화 말풍선에서는 모델이 날짜를 쓸 수 있고 코드는 그 말을 지우지 않는다. 다만 DB 항목·출처와 다른 날짜가 보이면 모델에게 한 턴에 한 번 알려 고쳐 말하게 한다(2026-12-06 주인 승인).';
  const work = '코드 검사는 비밀(규칙 1), 행동 등급(규칙 4), 알림·카드의 날짜·과목·링크(규칙 6)에만 둔다. 말풍선의 날짜는 지우지 않고 DB 항목에 묶인 값과 다를 때만 모델에게 한 번 알려 고쳐 말하게 한다(2026-11-10 사용자 승인, docs/handoff/overhaul-plan.md, 말풍선 날짜는 2026-12-06 주인 승인).';
  assert.ok(claude.split('\n').includes(rule6));
  assert.ok(claude.includes(work));
  assert.ok(!claude.includes('LLM 문장에 날짜를 맡기지 않는다'));
  assert.ok(!claude.includes('사실 경계(규칙 6의 날짜·과목·링크)에만 둔다'));
  // 앞부분과 번호는 그대로
  assert.ok(claude.includes('- 대화 품질 문제(말투, 길이, 사과, 의도 오해, 반복 등)는 학생 글이나 모델 답을 낱말·정규식으로 거르는 코드로 막지 않는다. 그 장면을 evals 평가 세트에 넣고 프롬프트·도구 결과·데이터로 고친다. '));
  assert.ok(claude.includes('\n5. ') && claude.includes('\n7. '));
});

test('D-505·D-509: T-I18·T-I25 줄에 마감 출처 기록·표시 경계와 남는 위험·받아들인 이유가 적혀 있다', () => {
  const [t18] = row('T-I18');
  const [t25] = row('T-I25');
  for (const line of [t18, t25]) {
    assert.match(line, /D-505/);
    assert.match(line, /D-509/);
    assert.match(line, /공지에서 찾음/);
    assert.match(line, /웹에서 찾음/);
    assert.match(line, /event_turn/);
  }
  assert.match(t18, /date_not_in_source/);
  assert.match(t25, /deadline_add/);
  assert.match(t25, /웹 글/);
  assert.match(t25, /출처 꼬리/);
  assert.match(t25, /남는 위험/);
  assert.match(t25, /받아들인 이유/);
  assert.match(t25, /거짓 날짜/);
  assert.match(t25, /기저 진단 4-4/);
  assert.match(t25, /행동 등급은 없고/);
});

test('D-515: T-I18·T-I25 줄과 DECISIONS에 상태 판정·표시 칸·남는 위험 넷(주인 수용 대기)·외부 입력 경로 표가 적혀 있다', () => {
  const [t18] = row('T-I18');
  const [t25] = row('T-I25');
  for (const line of [t18, t25]) assert.match(line, /D-515/);
  assert.match(t18, /permit\(\)/);
  assert.match(t18, /tainted_turn/);
  assert.match(t18, /모르면 오염/);
  assert.match(t18, /주인 수용 대기/);
  assert.match(t18, /T9/);
  assert.match(t18, /T10/);
  assert.match(t18, /값 위조/);
  assert.match(t18, /루틴 푸시 external 제목/);
  assert.match(t25, /도구별 예외를 넣지 않았다/);
  const decisions = read('docs/DECISIONS.md');
  const d515 = decisions.slice(decisions.indexOf('## D-515 '));
  assert.match(d515, /045_message_taint\.sql/);
  assert.match(d515, /외부 입력 경로 전체 표/);
  assert.match(d515, /주인 수용 대기/);
  assert.match(d515, /만료: 12\/20/);
});
