import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { groupWorkSteps, toWorkStep } from '../../../data/supabase/workSteps';
import { approvalView } from '../approvalView';
import { deadlineSavedView } from '../cards/deadlineSavedModel';
import { buildLive } from '../liveModel';
import { readQaChatFixture } from '../qaChatFixture';
import {
  QA_STEPS_BASE_MS,
  QA_STEPS_CARD_NOW_MS,
  qaStepsFixed,
  qaStepsInitialScrollUp,
  QA_STEPS_SCENE3_SCROLL_UP,
  qaStepsSeconds,
  QA_CHAT_CARD_NAMES,
  QA_PICKER_FAKE_LINK,
  readQaPickerScene,
  qaChatCardFixed,
  readQaChatCard,
  readQaSteps,
  stepsSnapshotAt,
  type QaChatCardName,
} from './qaStepsScene';
import { buildStepsView, stepsHeadText } from './stepsModel';

const args = (o: Record<string, unknown>) => (k: string) => o[k];

describe('readQaSteps', () => {
  it('네 arg를 읽는다', () => {
    expect(
      readQaSteps(
        args({ qaStepsFixture: '3', qaStepsAt: '12.5', qaStepsSpeed: '3', qaStepsOpen: '1' }),
      ),
    ).toEqual({ scene: 3, at: 12.5, speed: 3, open: true });
    expect(readQaSteps(args({ qaStepsFixture: 1, qaStepsAt: 'end' }))).toEqual({
      scene: 1,
      at: 'end',
      speed: 1,
      open: false,
    });
  });
  it('없거나 잘못된 값은 null이고 던지지 않는다', () => {
    expect(readQaSteps(args({}))).toBeNull();
    for (const bad of ['0', '5', 'x', '', 2.5, null, {}, [], '1e3x']) {
      expect(readQaSteps(args({ qaStepsFixture: bad }))).toBeNull();
    }
    const r = readQaSteps(
      args({ qaStepsFixture: '2', qaStepsAt: 'later', qaStepsSpeed: '-1', qaStepsOpen: 'yes' }),
    );
    expect(r).toEqual({ scene: 2, at: null, speed: 1, open: false });
    expect(readQaSteps(args({ qaStepsFixture: '2', qaStepsAt: '-3' }))?.at).toBeNull();
    expect(readQaSteps(args({ qaStepsFixture: '2', qaStepsSpeed: '0' }))?.speed).toBe(1);
  });
});

describe('장면 end', () => {
  const END: Array<[1 | 2 | 3 | 4, number, number, number]> = [
    [1, 9, 3, 0],
    [2, 5, 2, 0],
    [3, 5, 3, 0],
    [4, 6, 1, 1],
  ];
  it.each(END)('장면 %i: 행 %i · 말풍선 %i · 대기 승인 %i', (scene, rows, bubbles, approvals) => {
    const s = stepsSnapshotAt(scene, 'end');
    expect(s.workSteps).toHaveLength(rows);
    expect(s.messages).toHaveLength(bubbles);
    expect(s.approvals).toHaveLength(approvals);
    expect(s.tasks).toEqual([]);
    for (const r of s.workSteps ?? []) expect(toWorkStep(r)).toEqual(r);
  });
  it('장면 1의 말풍선은 학생 1·라브레 2이고 일은 학생 말 하나에서 시작한다', () => {
    const s = stepsSnapshotAt(1, 'end');
    expect(s.messages.map((m) => m.direction)).toEqual(['in', 'out', 'out']);
    expect(s.messages[2]!.card).toMatchObject({ type: 'deadline_saved' });
    const refs = new Set((s.workSteps ?? []).map((r) => r.work_ref));
    expect([...refs]).toEqual([`m:${s.messages[0]!.id}`]);
    expect(new Set((s.workSteps ?? []).map((r) => r.turn_id)).size).toBe(2);
  });
  it('장면 2는 제출 확인 카드 한 건을 단다', () => {
    const two = stepsSnapshotAt(2, 'end').messages[1]!;
    const sub = readQaChatFixture(args({ qaChatFixture: 'submissionsCard' }))!.messages[1]!;
    expect(Object.keys(two.card as object)).toEqual(Object.keys(sub.card as object));
    expect((two.card as { submissions: unknown[] }).submissions).toHaveLength(1);
  });
  it('장면 1의 등록 카드는 시안 기준일 시계로 D-3이 나온다(S03)', () => {
    const card = stepsSnapshotAt(1, 'end').messages[2]!.card as {
      title: string;
      course: string;
      due_at: string;
      time_unknown: boolean;
    };
    const view = deadlineSavedView(
      {
        title: card.title,
        course: card.course,
        dueAt: card.due_at,
        timeUnknown: card.time_unknown,
      },
      new Date(QA_STEPS_CARD_NOW_MS),
    );
    expect(view.chip.label).toBe('D-3');
    expect(view.whenText).toBe('12/10(목) 16:00');
  });
  it('장면 3은 마지막에 학교 로그인 다시 연결 카드를 단다(S08)', () => {
    const s = stepsSnapshotAt(3, 'end');
    const items = buildLive({ ...s, schoolAccount: null }, QA_STEPS_BASE_MS + 8_500);
    const login = items.find((i) => i.kind === 'school_login');
    expect(login).toMatchObject({
      kind: 'school_login',
      site: 'hanyang',
      variant: 'fix_item',
      state: 'active',
    });
    expect(stepsSnapshotAt(3, 8.2).messages).toHaveLength(2);
  });
  it('장면 4의 승인 카드는 시안의 무엇·어디·과목이다(S09)', () => {
    const a = stepsSnapshotAt(4, 'end').approvals[0]!;
    expect(a.status).toBe('pending');
    expect(approvalView(a)).toEqual({
      what: '강의자료 파일 열기',
      where: 'learning.hanyang.ac.kr',
      values: [{ label: '과목', value: '과목A' }],
      reason: null,
      aiUse: false,
    });
  });
  it('학생 말·모든 시각은 기준 시각 이후이고 오름차순이다', () => {
    for (const scene of [1, 2, 3, 4] as const) {
      const s = stepsSnapshotAt(scene, 'end');
      const times = (s.workSteps ?? []).map((r) => Date.parse(r.at));
      expect(times).toEqual([...times].sort((x, y) => x - y));
      const msgs = s.messages.map((m) => Date.parse(m.created_at));
      expect(msgs).toEqual([...msgs].sort((x, y) => x - y));
      for (const t of [...times, ...msgs]) expect(t).toBeGreaterThanOrEqual(QA_STEPS_BASE_MS);
      expect(new Set((s.workSteps ?? []).map((r) => r.id)).size).toBe(times.length);
    }
    expect(QA_STEPS_BASE_MS).toBe(Date.parse('2026-12-08T01:00:00Z'));
  });
  it('행에는 닫힌 코드·건수만 있고 줄글이 없다', () => {
    for (const scene of [1, 2, 3, 4] as const) {
      for (const r of stepsSnapshotAt(scene, 'end').workSteps ?? []) {
        expect(r.label === null || /^[a-z][a-z0-9_.]*$/.test(r.label)).toBe(true);
        expect(r.state === null || /^[a-z][a-z0-9_.]*$/.test(r.state)).toBe(true);
      }
    }
  });
});

describe('시점 자르기', () => {
  it('장면 1 at 20이면 행 5개(wait까지)·말풍선 2개', () => {
    const s = stepsSnapshotAt(1, 20);
    expect(s.workSteps).toHaveLength(5);
    expect(s.workSteps![4]!.kind).toBe('wait');
    expect(s.messages).toHaveLength(2);
  });
  it('시점 0은 학생 말만, 시점 ≤ 비교라 경계 행을 포함한다', () => {
    const s = stepsSnapshotAt(1, 0);
    expect(s.messages).toHaveLength(1);
    expect(s.workSteps).toHaveLength(0);
    expect(stepsSnapshotAt(1, 2.4).workSteps).toHaveLength(1);
    expect(stepsSnapshotAt(1, 2.39).workSteps).toHaveLength(0);
  });
  it('qaStepsSeconds는 오름차순 중복 없는 사건 시각이다', () => {
    for (const scene of [1, 2, 3, 4] as const) {
      const sec = qaStepsSeconds(scene);
      expect(sec[0]).toBe(0);
      expect(sec).toEqual([...new Set(sec)].sort((a, b) => a - b));
    }
    expect(qaStepsSeconds(1).at(-1)).toBe(41.4);
  });
});

describe('qaStepsFixed', () => {
  it('고정 시각이면 스냅샷과 nowMs·open을 준다', () => {
    const f = qaStepsFixed({ scene: 1, at: 20, speed: 1, open: true })!;
    expect(f.nowMs).toBe(QA_STEPS_BASE_MS + 20_000);
    expect(f.open).toBe(true);
    expect(f.snap.workSteps).toHaveLength(5);
  });
  it('end는 마지막 사건 시각으로 고정하고 at이 없으면 null', () => {
    const f = qaStepsFixed({ scene: 3, at: 'end', speed: 1, open: false })!;
    expect(f.nowMs).toBe(QA_STEPS_BASE_MS + 8_500);
    expect(f.snap.messages).toHaveLength(3);
    expect(qaStepsFixed({ scene: 3, at: null, speed: 1, open: false })).toBeNull();
  });
});

describe('앞 카드의 buildStepsView로 계산한 줄·머리 글', () => {
  const view = (scene: 1 | 2 | 3 | 4) => {
    const s = stepsSnapshotAt(scene, 'end');
    const groups = groupWorkSteps(s.workSteps ?? []);
    expect(groups).toHaveLength(1);
    const v = buildStepsView(groups[0]!);
    return { v, head: stepsHeadText(v, QA_STEPS_BASE_MS + 100_000) };
  };
  it('장면 1', () => {
    const { v, head } = view(1);
    expect(head).toBe('한 일 3 · 36초 만에 끝남');
    expect(v.lines).toHaveLength(5);
    expect(v.lines.map((l) => l.labelText)).toEqual([
      '학교 로그인',
      '학교 정보 읽기',
      '기다림',
      '결과 도착',
      '일정 등록',
    ]);
    expect(v.lines[2]).toMatchObject({ subText: '학교 사이트 느림', right: '22초' });
    expect(v.lines[1]!.right).toBe('3건');
    expect(v.lines[4]!.right).toBe('1건');
    expect(v.defaultOpen).toBe(false);
  });
  it('장면 2', () => {
    const { v, head } = view(2);
    expect(head).toBe('한 일 2 · 8초 만에 끝남');
    expect(v.lines).toHaveLength(2);
    expect(v.lines.map((l) => l.right)).toEqual(['3건', '1건']);
  });
  it('장면 3', () => {
    const { v, head } = view(3);
    expect(head).toBe('한 일 2 · 멈춤');
    expect(v.lines).toHaveLength(3);
    expect(v.lines[0]!.right).toBe('12건');
    expect(v.lines[1]!.tag).toEqual({ text: '열지 못함', tone: 'ds' });
    expect(v.lines[2]!.tag).toEqual({ text: '학교 로그인 필요', tone: 'chg' });
    expect(v.defaultOpen).toBe(true);
  });
  it('장면 4', () => {
    const { v, head } = view(4);
    expect(head).toBe('한 일 2 · 멈춤');
    expect(v.lines).toHaveLength(4);
    expect(v.lines[2]).toMatchObject({ state: 'pending', counted: false });
    expect(v.lines[3]!.tag).toEqual({ text: '승인 필요', tone: 'chk' });
  });
});

describe('일반 번들 규칙', () => {
  const src = readFileSync(fileURLToPath(new URL('../ChatScreen.tsx', import.meta.url)), 'utf8');
  it('ChatScreen의 require는 모두 EXPO_PUBLIC_QA 정적 분기 안에 있다', () => {
    const lines = src.split('\n');
    const hits = lines.flatMap((l, i) => (l.includes('require(') ? [i] : []));
    expect(hits.length).toBeGreaterThan(0);
    for (const i of hits) {
      expect(lines.slice(Math.max(0, i - 2), i + 1).join('\n')).toContain(
        "process.env.EXPO_PUBLIC_QA === '1'",
      );
    }
  });
  it('-qaStepsOpen 인자는 ChatScreen이 QA 빌드에서만 읽어 처음 펼침으로 쓴다(S04)', () => {
    expect(src).toMatch(/process\.env\.EXPO_PUBLIC_QA === '1' && qa \? qa\.stepsOpen : false/);
    expect(src).toMatch(/stepsOpen\.set\(r\.work_ref, true\)/);
  });
  it('QA 장면 파일은 ChatScreen에서 직접 import하지 않는다', () => {
    expect(src).not.toMatch(/from '\.\/steps\/qaStepsScene'/);
    expect(src).not.toMatch(/from '\.\/qaChatFixture'/);
  });
});

describe('qaStepsInitialScrollUp (S08)', () => {
  const at = (scene: 1 | 2 | 3 | 4, v: number | 'end' | null) => ({
    scene,
    at: v,
    speed: 1,
    open: false,
  });
  it('장면 3은 로그인 카드가 도착한 뒤(끝·8.5초 이후)에만 목록을 올려 둔다', () => {
    expect(qaStepsInitialScrollUp(at(3, 'end'))).toBe(QA_STEPS_SCENE3_SCROLL_UP);
    expect(qaStepsInitialScrollUp(at(3, 8.5))).toBe(QA_STEPS_SCENE3_SCROLL_UP);
    expect(qaStepsInitialScrollUp(at(3, 5))).toBe(0);
    expect(qaStepsInitialScrollUp(at(3, null))).toBe(0);
  });
  it('다른 장면은 올리지 않는다', () => {
    for (const scene of [1, 2, 4] as const)
      expect(qaStepsInitialScrollUp(at(scene, 'end'))).toBe(0);
  });
});

describe('-qaChatCard 계정 연결 카드 장면(D-621)', () => {
  it('장면 이름을 읽고 목록 밖 값은 null이며 던지지 않는다', () => {
    expect([...QA_CHAT_CARD_NAMES]).toEqual([
      'hanyang-connect',
      'naver-connect',
      'custom-connect',
      'fix-password',
      'saved',
      'dismissed',
      'expired',
      'plus-menu',
      'picker',
      'picker-address',
    ]);
    for (const name of QA_CHAT_CARD_NAMES) {
      expect(readQaChatCard(args({ qaChatCard: name }))).toBe(name);
    }
    for (const bad of [undefined, null, '', 'unknown', 'Saved', 3, {}, [], ' saved']) {
      expect(readQaChatCard(args({ qaChatCard: bad }))).toBeNull();
    }
    expect(readQaChatCard(args({}))).toBeNull();
  });

  it('D-623 메뉴·시트 장면 이름을 읽고 다른 카드 장면·빈 값은 null이다', () => {
    for (const name of ['plus-menu', 'picker', 'picker-address'] as const) {
      expect(readQaPickerScene(args({ qaChatCard: name }))).toBe(name);
    }
    for (const other of ['saved', 'hanyang-connect', 'Picker', '', undefined, 3]) {
      expect(readQaPickerScene(args({ qaChatCard: other }))).toBeNull();
    }
    expect(readQaPickerScene(args({}))).toBeNull();
    expect(QA_PICKER_FAKE_LINK).toBe('https://www.dbpia.co.kr/member/login?ret=%2Fpd');
    // Composer는 일반 번들에 QA 장면 파일을 들이지 않으려고 같은 가짜 링크를 자기 상수로 둔다. 두 값이 같아야 한다.
    const composer = readFileSync(
      fileURLToPath(new URL('../Composer.tsx', import.meta.url)),
      'utf8',
    );
    expect(composer).toContain(`QA_FAKE_LINK = '${QA_PICKER_FAKE_LINK}'`);
  });

  it('D-623 메뉴·시트 장면 대화에는 마감 이야기 둘뿐이고 카드가 없다', () => {
    for (const name of ['plus-menu', 'picker', 'picker-address'] as const) {
      const { items } = (() => {
        const f = qaChatCardFixed(name);
        return { items: buildLive({ ...f.snap, schoolAccount: null }, f.nowMs) };
      })();
      expect(
        items.map((i) => i.kind),
        name,
      ).toEqual(['me', 'labre']);
    }
  });

  const live = (name: QaChatCardName) => {
    const f = qaChatCardFixed(name);
    return { f, items: buildLive({ ...f.snap, schoolAccount: null }, f.nowMs) };
  };
  const login = (name: QaChatCardName) => {
    const card = live(name).items.find((i) => i.kind === 'school_login');
    if (!card || card.kind !== 'school_login') throw new Error(`${name}: 카드 없음`);
    return card;
  };

  it('카드 장면은 서버가 올린 카드 모양을 지나 school_login 항목이 되고 상태가 이름과 맞는다', () => {
    expect(login('hanyang-connect')).toMatchObject({
      site: 'hanyang',
      variant: 'connect',
      state: 'active',
    });
    expect(login('naver-connect')).toMatchObject({ site: 'naver', by: 'student', state: 'active' });
    expect(login('custom-connect')).toMatchObject({
      site: 'custom',
      origin: 'https://dbpia.co.kr',
      by: 'student',
      state: 'active',
    });
    expect(login('fix-password')).toMatchObject({
      site: 'hanyang',
      variant: 'fix_password',
      state: 'active',
    });
    expect(login('saved').state).toBe('done');
    expect(login('dismissed').state).toBe('dismissed');
    expect(login('expired').state).toBe('expired');
  });

  it('고정 결과 글은 학생 말풍선으로 나오지 않는다(saved·dismissed)', () => {
    for (const name of ['saved', 'dismissed'] as const) {
      const { items } = live(name);
      expect(
        items.map((i) => i.kind).filter((k) => k !== 'steps'),
        name,
      ).toEqual(['me', 'labre', 'school_login']);
    }
  });

  it('말과 한 일 머리가 정해진 대로다', () => {
    const kinds = (name: QaChatCardName) =>
      live(name)
        .items.filter((i) => i.kind !== 'steps')
        .map((i) => ('text' in i ? i.text : i.kind));
    expect(kinds('hanyang-connect')).toEqual([
      '이번 주 과제 마감 알려줘',
      '학교 계정이 아직 연결되지 않아 과제를 못 읽었어요. 아래에서 한 번만 연결해 주세요.',
      'school_login',
    ]);
    expect(kinds('naver-connect')).toEqual([
      '네이버 계정 연결해줘',
      '아래에서 연결해 주세요.',
      'school_login',
    ]);
    expect(kinds('fix-password')[1]).toBe(
      '학교 비밀번호가 맞지 않아 로그인을 멈췄어요. 바꾸셨다면 새 비밀번호만 넣어 주세요.',
    );
    const head = (name: QaChatCardName) => {
      const f = qaChatCardFixed(name);
      const groups = groupWorkSteps(f.snap.workSteps ?? []);
      expect(groups).toHaveLength(1);
      const v = buildStepsView(groups[0]!);
      return { v, head: stepsHeadText(v, f.nowMs) };
    };
    expect(head('hanyang-connect').head).toBe('한 일 1 · 멈춤');
    const fix = head('fix-password');
    expect(fix.head).toBe('한 일 2 · 멈춤');
    expect(fix.v.lines.at(-1)!.tag).toEqual({ text: '비밀번호 확인', tone: 'chg' });
    const saved = head('saved');
    expect(saved.v.lines.map((l) => l.labelText)).toEqual(['학교 로그인', '과제 목록 확인']);
    expect(saved.v.lines.map((l) => l.state)).toEqual(['ok', 'run']);
  });

  it('모든 행·말풍선은 기준 시각 이후이고 행에는 닫힌 코드만 있다', () => {
    for (const name of QA_CHAT_CARD_NAMES) {
      const { f } = live(name);
      for (const r of f.snap.workSteps ?? []) {
        expect(r.label === null || /^[a-z][a-z0-9_.]*$/.test(r.label), name).toBe(true);
        expect(Date.parse(r.at)).toBeGreaterThanOrEqual(QA_STEPS_BASE_MS);
      }
      for (const m of f.snap.messages)
        expect(Date.parse(m.created_at)).toBeGreaterThanOrEqual(QA_STEPS_BASE_MS);
      expect(f.nowMs).toBeGreaterThan(QA_STEPS_BASE_MS);
    }
  });
});
