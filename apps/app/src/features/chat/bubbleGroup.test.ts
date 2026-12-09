import { describe, expect, it } from 'vitest';
import { adoptTypingSlot, applyAliases, nextFresh, reuseItems } from './chatMotion';
import { BUBBLE_GROUP_MS, buildLive, type ChatSnapshot, type LiveItem } from './liveModel';
import { parseMarkdown } from './markdown';
import { readQaChatFixture } from './qaChatFixture';

// D-236: 한 번에 온 Labre 답(말풍선 여러 행)을 앱이 말풍선 하나로 묶는다. 지어낸 과목·제목.
type Msg = ChatSnapshot['messages'][number];
const T0 = Date.parse('2026-11-18T03:00:00Z');
const at = (ms: number) => new Date(T0 + ms).toISOString();
const out = (id: string, body: string, ms: number, extra: Partial<Msg> = {}): Msg => ({
  id,
  direction: 'out',
  body,
  card: null,
  created_at: at(ms),
  ...extra,
});
const mine = (id: string, body: string, ms: number): Msg => ({
  id,
  direction: 'in',
  body,
  card: null,
  created_at: at(ms),
});
const snap = (messages: Msg[], over: Partial<ChatSnapshot> = {}): ChatSnapshot => ({
  messages,
  tasks: [],
  approvals: [],
  ...over,
});
const view = (items: LiveItem[]) => items.map((i) => [i.kind, 'text' in i ? i.text : i.id]);

const READ = [
  '[실사용 대화 가림]',
  '[실사용 대화 가림]',
  '[실사용 대화 가림]',
];
const SORRY = ['[실사용 대화 가림]', '[실사용 대화 가림]'];

describe('말풍선 묶기(D-236)', () => {
  it('사진의 두 예: 세 말풍선과 두 말풍선이 각각 한 항목, 글은 빈 줄로 이어 붙인다', () => {
    const items = buildLive(
      snap([
        mine('q1', '[실사용 대화 가림]', 0),
        out('a1', READ[0]!, 4000),
        out('a2', READ[1]!, 4180),
        out('a3', READ[2]!, 4390),
        mine('q2', '[실사용 대화 가림]', 60_000),
        out('b1', SORRY[0]!, 65_000),
        out('b2', SORRY[1]!, 65_200),
      ]),
    );
    expect(view(items)).toEqual([
      ['me', '[실사용 대화 가림]'],
      ['labre', READ.join('\n\n')],
      ['me', '[실사용 대화 가림]'],
      ['labre', SORRY.join('\n\n')],
    ]);
    // id는 첫 행 기준
    expect(items[1]!.id).toBe('a1');
    expect(items[3]!.id).toBe('b1');
    // 묶은 글은 서로 다른 문단으로 읽힌다
    const text = (items[1] as { text: string }).text;
    expect(parseMarkdown(text).map((b) => b.type)).toEqual(['paragraph', 'paragraph', 'paragraph']);
  });

  it('사이에 내 말풍선이 끼면 묶지 않는다', () => {
    const items = buildLive(
      snap([out('a1', '첫 말', 0), mine('q1', '응', 300), out('a2', '둘째 말', 600)]),
    );
    expect(view(items)).toEqual([
      ['labre', '첫 말'],
      ['me', '응'],
      ['labre', '둘째 말'],
    ]);
  });

  it('사이에 카드(작업·기억·수업 카드)가 끼면 묶지 않는다', () => {
    const task = buildLive(
      snap([out('a1', '맡겨 주신 일을 시작할게요.', 0), out('a2', '끝나면 알려 드릴게요.', 2000)], {
        tasks: [{ id: 't1', goal: '장학 신청', status: 'running', created_at: at(1000) }],
      }),
    );
    expect(task.map((i) => i.kind)).toEqual(['labre', 'task', 'labre']);
    const memory = buildLive(
      snap([
        out('a1', '기억해 둘게요.', 0),
        out('m1', '기억함', 100, { card: { type: 'memory_saved', ref: 'm1', body: '아침형' } }),
        out('a2', '다른 것도 말해 주세요.', 200),
      ]),
    );
    expect(memory.map((i) => i.kind)).toEqual(['labre', 'memory_saved', 'labre']);
    // 수업 카드가 붙은 말풍선은 앞뒤 어느 쪽과도 묶지 않는다
    const rec = '<가림:uuid-13>';
    const lecture = buildLive(
      snap([
        out('a1', '오늘 수업 녹음 받았어요.', 0),
        out('a2', '수업 정리가 끝났어요.', 100, { card_ref: `lecture:${rec}` }),
        out('a3', '궁금한 건 물어보세요.', 200),
      ]),
    );
    expect(lecture.map((i) => i.kind)).toEqual(['labre', 'labre', 'lecture', 'labre']);
  });

  it(`보낸 시각 차이가 ${BUBBLE_GROUP_MS}ms를 넘으면 따로다(먼저 보낸 '확인해 볼게요'와 본 답)`, () => {
    const items = buildLive(
      snap([
        out('a1', '확인해 볼게요.', 0),
        out('a2', '마감은 11/22(일)이에요.', BUBBLE_GROUP_MS + 1),
        out('a3', '이건 바로 붙어 왔어요.', BUBBLE_GROUP_MS + 200),
      ]),
    );
    expect(view(items)).toEqual([
      ['labre', '확인해 볼게요.'],
      ['labre', '마감은 11/22(일)이에요.\n\n이건 바로 붙어 왔어요.'],
    ]);
    // 기준 경계: 정확히 기준값이면 묶는다
    expect(buildLive(snap([out('a', '가', 0), out('b', '나', BUBBLE_GROUP_MS)]))).toHaveLength(1);
  });

  it('기준은 앞 행과의 차이라 이어서 빨리 온 말은 계속 묶인다', () => {
    const step = BUBBLE_GROUP_MS - 100;
    const items = buildLive(
      snap([out('a', '가', 0), out('b', '나', step), out('c', '다', step * 2)]),
    );
    expect(view(items)).toEqual([['labre', '가\n\n나\n\n다']]);
  });

  it('시각을 못 읽는 행은 묶지 않는다', () => {
    const items = buildLive(
      snap([out('a', '가', 0), { ...out('b', '나', 0), created_at: 'nope' as string }]),
    );
    expect(items).toHaveLength(2);
  });

  it('종류 칩이 붙은 말풍선(목록 카드)은 따로다', () => {
    const list = '이번 주 마감이에요.\n\n### 📝 과제 · 1개\n- 회로이론 과제 3 (~11/20(금) 23:59)';
    const legacy = '[내일]\n회로이론 퀴즈 · 11/19(목) 10:00';
    const items = buildLive(
      snap([
        out('a1', '바로 읽어 왔어요.', 0),
        out('a2', list, 100),
        out('a3', legacy, 200),
        out('a4', '더 볼 게 있으면 말해 주세요.', 300),
      ]),
    );
    expect(items.map((i) => i.id)).toEqual(['a1', 'a2', 'a3', 'a4']);
  });

  it('plain 여부가 다르면 따로, 같으면 묶는다', () => {
    const items = buildLive(
      snap([out('a1', '알겠어요.', 0)], {
        tasks: [{ id: 't1', goal: '좌석 예약', status: 'cancelled', created_at: at(100) }],
      }),
    );
    // D-639: 결과 카드 비표시(실패 줄 대신 취소 줄로 plain 구분을 시험한다)
    expect(view(items)).toEqual([
      ['labre', '알겠어요.'],
      ['labre', '좌석 예약을 멈췄어요.'],
    ]);
    const both = buildLive(
      snap([], {
        tasks: [
          { id: 't1', goal: '좌석 예약', status: 'cancelled', created_at: at(0) },
          { id: 't2', goal: '수강 조회', status: 'cancelled', created_at: at(100) },
        ],
      }),
    );
    expect(both).toEqual([
      {
        id: 'cancel-t1',
        kind: 'labre',
        text: '좌석 예약을 멈췄어요.\n\n수강 조회을 멈췄어요.',
        plain: true,
      },
    ]);
  });

  it('목록으로 끝난 말풍선 뒤의 글은 목록 항목으로 빨려 들어가지 않는다', () => {
    const items = buildLive(
      snap([
        out('a1', '순서대로 하면 이래요.\n\n1. 회로이론 과제\n2. 전자기학 보고서', 0),
        out('a2', '퀴즈 범위는 내일 알려 드릴게요.', 150),
      ]),
    );
    expect(items).toHaveLength(1);
    const blocks = parseMarkdown((items[0] as { text: string }).text);
    expect(blocks.map((b) => b.type)).toEqual(['paragraph', 'list', 'paragraph']);
    const list = blocks[1];
    expect(list?.type === 'list' && list.items.length).toBe(2);
  });

  it('행이 하나씩 도착해도(1개 → 2개 → 3개) 항목 id와 화면 키가 그대로고 다시 등장하지 않는다', () => {
    const rows = [out('a1', READ[0]!, 0), out('a2', READ[1]!, 180), out('a3', READ[2]!, 390)];
    const base = [mine('q1', '남은 과제', -4000)];
    let prev: LiveItem[] = [];
    let ids: string[] = [];
    // 입력 중 말풍선이 떠 있다가 첫 행이 그 자리를 물려받는다
    let aliases: Record<string, string> = {};
    const typingShown = [...buildLive(snap(base)), { id: 'typing-0', kind: 'typing' } as LiveItem];
    prev = reuseItems(prev, typingShown);
    ids = prev.map((i) => i.id);
    let fresh = nextFresh({ known: new Set(), fresh: new Map() }, ids, 0, true);
    const seen: string[] = [];
    for (let n = 1; n <= 3; n++) {
      const next = buildLive(snap([...base, ...rows.slice(0, n)]));
      expect(next).toHaveLength(2);
      expect(next[1]!.id).toBe('a1');
      aliases = adoptTypingSlot(aliases, ids, next);
      prev = reuseItems(prev, applyAliases(next, aliases));
      ids = prev.map((i) => i.id);
      fresh = nextFresh(fresh, ids, n * 200, true);
      seen.push(ids[1]!);
    }
    // 첫 행이 입력 중 자리를 물려받은 뒤로 키는 하나다(목록이 다시 그려지거나 말풍선이 다시 튀어나오지 않는다)
    expect(seen).toEqual(['typing-0', 'typing-0', 'typing-0']);
    expect((prev[1] as { text: string }).text).toBe(READ.join('\n\n'));
    expect([...fresh.known]).toEqual(['q1', 'typing-0']);
  });

  it('입력 중 말풍선 없이 와도 id는 첫 행 그대로다', () => {
    const rows = [out('a1', '가', 0), out('a2', '나', 100), out('a3', '다', 200)];
    const keys = [1, 2, 3].map((n) => buildLive(snap(rows.slice(0, n))).map((i) => i.id));
    expect(keys).toEqual([['a1'], ['a1'], ['a1']]);
  });

  it('읽음 표시는 묶기와 상관없이 내 마지막 말풍선에 남는다', () => {
    const items = buildLive(
      snap([
        { ...mine('q1', '봐줘', 0), read_at: at(500) },
        out('a1', '가', 1000),
        out('a2', '나', 1100),
      ]),
    );
    expect(items[0]).toMatchObject({ kind: 'me', read: true });
    expect(items).toHaveLength(2);
  });
});

describe('QA 픽스처 group(D-236 화면 확인)', () => {
  it('사진의 두 답이 각각 말풍선 하나로 묶인다', () => {
    const s = readQaChatFixture((k) => (k === 'qaChatFixture' ? 'group' : undefined));
    expect(buildLive(s!).map((i) => i.kind)).toEqual(['me', 'labre', 'me', 'labre']);
  });
});
