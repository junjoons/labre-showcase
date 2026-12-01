// D-258 디자인 시스템 2: 공용 부품에 확정 시안(settings-v1, 바탕·카드 A, 유리 중, 줄 글자 17)의 값을 입힌다.
// D-257 시험은 '바꾸기 전과 같은 값'을 보았다. 이 카드가 모습을 바꾸는 카드라 기대값을 시안 '공용 부품' 표의 값으로 갱신했다.
// 색은 앱의 지금 토큰만 쓴다(destructiveFill도 이미 있던 빨강 값 #C4161C·#D70015).
import { describe, expect, it } from 'vitest';
import { APP_COLORS, APP_COLORS_HC } from '../../theme/appColors';
import { TYPE_SCALE } from '../../theme/textStyle';
import {
  buttonStyle,
  cardStyle,
  emptyStateStyle,
  groupRowStyle,
  groupStyle,
  headerTitleStyle,
  listEndPadding,
  noticeStyle,
  rowChevron,
  rowStacks,
  sectionLabelStyle,
  sheetButtons,
  sheetStyle,
  TAB_TITLE_VARIANT,
  UNDO_BAND_H,
  UNDO_BAND_MS,
  undoBandStyle,
  type ButtonVariant,
} from './partStyles';

const THEMES = [APP_COLORS.light, APP_COLORS.dark, APP_COLORS_HC.light, APP_COLORS_HC.dark];
const size = (v: keyof typeof TYPE_SCALE) => TYPE_SCALE[v].size;

describe('색 토큰', () => {
  it('위험 채움은 이미 있던 빨강 값이다(새 색 없음)', () => {
    expect(APP_COLORS.light.destructiveFill).toBe('#C4161C');
    expect(APP_COLORS.dark.destructiveFill).toBe('#D70015');
  });
});

describe('화면 틀·머리띠', () => {
  it('탭 첫 화면 제목은 21/700(34 큰 제목 아님)', () => {
    expect(size(TAB_TITLE_VARIANT)).toBe(21);
    expect(TYPE_SCALE[TAB_TITLE_VARIANT].weight).toBe('700');
  });
  it('하위 화면 가운데 제목은 17/600 한 줄', () => {
    const t = headerTitleStyle();
    expect(size(t.variant)).toBe(17);
    expect(t.text.fontWeight).toBe('600');
    expect(t.numberOfLines).toBe(1);
  });
});

describe('Card(카드 종류는 그대로)', () => {
  it.each(THEMES)('inset·chat·panel·bubble 값은 D-257과 같다', (c) => {
    expect(cardStyle('inset', c)).toEqual({
      backgroundColor: c.surface,
      borderRadius: 18,
      paddingVertical: 12,
      paddingHorizontal: 16,
    });
    expect(cardStyle('chat', c).borderRadius).toBe(20);
    expect(cardStyle('panel', c).backgroundColor).toBe(c.surface);
    expect(cardStyle('bubble', c).backgroundColor).toBe(c.bubbleIn);
  });
});

describe('Button 3종', () => {
  const variants: ButtonVariant[] = ['primary', 'secondary', 'destructive', 'ghost'];

  it.each(THEMES)('높이 50 캡슐, 17/600, 모든 배치에서 같다', (c) => {
    for (const variant of variants)
      for (const layout of ['block', 'card', 'inline'] as const) {
        const s = buttonStyle({ variant, layout }, c);
        expect(s.box.minHeight).toBe(50);
        expect(s.box.borderRadius).toBe(25);
        expect(size(s.variant)).toBe(17);
        expect(s.text.fontWeight).toBe('600');
      }
  });

  it.each(THEMES)('주 = 강조색 채움, 보조 = 회색 채움, 위험 = 빨강 채움 + 흰 글자', (c) => {
    const box = (v: ButtonVariant) => buttonStyle({ variant: v, layout: 'block' }, c);
    expect(box('primary').box.backgroundColor).toBe(c.accent);
    expect(box('primary').text.color).toBe(c.accentFg);
    expect(box('secondary').box.backgroundColor).toBe(c.fill);
    expect(box('secondary').text.color).toBe(c.fg);
    expect(box('destructive').box.backgroundColor).toBe(c.destructiveFill);
    expect(box('destructive').text.color).toBe('#FFFFFF');
    // ghost는 3종 밖의 글자 버튼(채움 없음, 강조색 글자)
    expect(box('ghost').box.backgroundColor).toBe('transparent');
    expect(box('ghost').text.color).toBe(c.accentText);
  });

  it.each(THEMES)('block은 줄 전체, inline은 글 길이만큼 왼쪽, card는 나란히 두 줄까지', (c) => {
    const block = buttonStyle({ variant: 'primary', layout: 'block' }, c);
    expect(block.box.alignSelf).toBeUndefined();
    expect(block.box.paddingHorizontal).toBe(24);
    const inline = buttonStyle({ variant: 'primary', layout: 'inline' }, c);
    expect(inline.box.alignSelf).toBe('flex-start');
    expect(inline.box.paddingHorizontal).toBe(26);
    const card = buttonStyle({ variant: 'secondary', layout: 'card' }, c);
    expect(card.box.flex).toBe(1);
    expect(card.numberOfLines).toBe(2);
  });

  it.each(THEMES)('누르면 0.7, 막히면 0.4', (c) => {
    expect(buttonStyle({ variant: 'primary', layout: 'block', pressed: true }, c).box.opacity).toBe(
      0.7,
    );
    expect(
      buttonStyle({ variant: 'primary', layout: 'block', disabled: true }, c).box.opacity,
    ).toBe(0.4);
  });
});

describe('묶음(Group)과 이름표', () => {
  it.each(THEMES)('이름표 15/600 회색, 좌우 18, 아래 8', (c) => {
    const s = sectionLabelStyle(c);
    expect(s).toEqual({ color: c.fg2, fontWeight: '600', marginBottom: 8, paddingHorizontal: 18 });
  });
  it.each(THEMES)('묶음 모서리 26, 아래 설명 14 회색', (c) => {
    const g = groupStyle(c);
    expect(g.card.borderRadius).toBe(26);
    expect(g.card.backgroundColor).toBe(c.surface);
    expect(g.card.overflow).toBe('hidden');
    expect(size(g.noteVariant)).toBe(14);
    expect(g.note.color).toBe(c.fg2);
    expect(g.note.paddingHorizontal).toBe(18);
  });
  it('카드 색은 바탕과 다르다(바탕·카드 A: 회색 바탕 + 흰 카드)', () => {
    for (const c of THEMES) expect(c.surface).not.toBe(c.grouped);
  });
});

describe('줄(GroupRow)', () => {
  it.each(THEMES)('최소 높이 56, 좌우 18, 이름 17, 값·설명 15, 회색 화살표', (c) => {
    const s = groupRowStyle({}, c);
    expect(s.box.minHeight).toBe(56);
    expect(s.box.paddingLeft).toBe(18);
    expect(s.main.paddingRight).toBe(18);
    expect(s.main.minHeight).toBe(56);
    expect(size(s.labelVariant)).toBe(17);
    expect(size(s.valueVariant)).toBe(15);
    expect(size(s.dateVariant)).toBe(14);
    expect(s.value.color).toBe(c.fg2);
    expect(s.chevron).toBe(c.fg3);
  });
  it.each(THEMES)('줄 사이 선은 글자 시작점부터(아이콘 뒤의 본문 칸에 그린다)', (c) => {
    const s = groupRowStyle({}, c);
    expect(s.box.borderBottomWidth).toBeUndefined();
    expect(s.main.borderBottomWidth).toBe(1);
    expect(s.main.borderBottomColor).toBe(c.sep);
  });
  it.each(THEMES)('선 아이콘 22 + 간격 14', (c) => {
    const s = groupRowStyle({}, c);
    expect(s.iconSize).toBe(22);
    expect(s.iconBox.marginRight).toBe(14);
  });
  it.each(THEMES)('추가 줄은 강조색 글자(600), 위험 줄은 빨간 글자, 보통 줄은 기본 글자', (c) => {
    expect(groupRowStyle({ tone: 'add' }, c).label).toEqual({
      color: c.accentText,
      fontWeight: '600',
    });
    expect(groupRowStyle({ tone: 'danger' }, c).label).toEqual({ color: c.destructive });
    expect(groupRowStyle({}, c).label).toEqual({ color: c.fg });
    expect(groupRowStyle({ tone: 'danger' }, c).iconColor).toBe(c.destructive);
  });

  it('화살표는 들어가는 줄에만: 누를 수 없는 줄·추가 줄·위험 줄에는 없다', () => {
    expect(rowChevron({ onPress: true })).toBe(true);
    expect(rowChevron({ onPress: false })).toBe(false);
    expect(rowChevron({ onPress: true, tone: 'add' })).toBe(false);
    expect(rowChevron({ onPress: true, tone: 'danger' })).toBe(false);
    // 누르면 바로 일이 일어나는 동작 줄(로그아웃 등, D-259)
    expect(rowChevron({ onPress: true, action: true })).toBe(false);
  });

  it('짧은 이름과 값은 한 줄, 넘칠 만큼 길면 값을 이름 아래로 쌓는다(잘리지 않게)', () => {
    expect(rowStacks({ label: '테마', value: '시스템', fontScale: 1 })).toBe(false);
    expect(rowStacks({ label: '학과·학년', value: '융합전자공학부 · 1학년', fontScale: 1 })).toBe(
      false,
    );
    expect(
      rowStacks({
        label: '연결한 학교 계정',
        value: '한양대 LMS · 포털 · 도서관 · 수강신청',
        fontScale: 1,
      }),
    ).toBe(true);
    // 아이콘 칸(22+14)만큼 자리가 줄어 쌓이는 경계
    expect(
      rowStacks({
        label: '학과·학년',
        value: '융합전자공학부 · 1학년',
        fontScale: 1,
        hasIcon: true,
      }),
    ).toBe(true);
    expect(
      rowStacks({ label: 'AI 데이터 공유', value: '동의함', fontScale: 1, hasIcon: true }),
    ).toBe(false);
    expect(rowStacks({ label: '테마', value: '시스템', fontScale: 1.3 })).toBe(true);
    expect(rowStacks({ label: '테마', value: '시스템', fontScale: 1, stackValue: true })).toBe(
      true,
    );
    expect(rowStacks({ label: '로그아웃', fontScale: 1 })).toBe(false);
    // 오른쪽이 스위치면 화살표보다 자리가 좁다(설정 'AI 데이터 공유' 줄)
    expect(
      rowStacks({
        label: 'AI 데이터 공유',
        value: '동의함 · v2-ai',
        fontScale: 1,
        trailing: 'control',
      }),
    ).toBe(true);
    expect(
      rowStacks({ label: 'AI 데이터 공유', value: '꺼짐', fontScale: 1, trailing: 'control' }),
    ).toBe(false);
  });
});

describe('시트(BottomSheet)', () => {
  it.each(THEMES)('불투명, 좌우·아래 8, 모서리 38, 안쪽 24, 손잡이 36×5', (c) => {
    const s = sheetStyle(c);
    expect(s.box.backgroundColor).toBe(c.surface);
    expect(s.box.backgroundColor).not.toMatch(/rgba/);
    expect(s.outer).toEqual({ marginHorizontal: 8, marginBottom: 8 });
    expect(s.box.borderRadius).toBe(38);
    expect(s.box.paddingHorizontal).toBe(24);
    expect(s.grab).toMatchObject({ width: 36, height: 5, backgroundColor: c.sep });
    expect(size(s.titleVariant)).toBe(21);
    expect(TYPE_SCALE[s.titleVariant].weight).toBe('700');
  });

  const noop = () => undefined;
  it('할 일 하나(주) 다음 맨 아래 회색 취소', () => {
    const b = sheetButtons(
      { label: '동의하고 녹음', onPress: noop },
      { label: '취소', onPress: noop },
    );
    expect(b.map((x) => [x.label, x.variant])).toEqual([
      ['동의하고 녹음', 'primary'],
      ['취소', 'secondary'],
    ]);
  });
  it('위험 동작은 빨강 채움 한 번, 취소는 회색이고 늘 마지막', () => {
    const b = sheetButtons(
      { label: '모두 지우기', onPress: noop, tone: 'destructive', disabled: true },
      { label: '취소', onPress: noop },
    );
    expect(b.map((x) => x.variant)).toEqual(['destructive', 'secondary']);
    expect(b[0]!.disabled).toBe(true);
    expect(b.filter((x) => x.variant === 'destructive')).toHaveLength(1);
    expect(b.filter((x) => x.variant === 'primary')).toHaveLength(0);
  });
  it('할 일이 없으면 회색 닫기 하나만(초록 닫기 없음)', () => {
    const b = sheetButtons(undefined, { label: '취소', onPress: noop });
    expect(b.map((x) => x.variant)).toEqual(['secondary']);
  });
});

describe('되돌리기 띠', () => {
  it.each(THEMES.map((c, i) => [c, i % 2 ? 'dark' : 'light'] as const))(
    '불투명, 높이 52, 모서리 18, 테두리 1, 17/600 + 되돌리기 강조색',
    (c, scheme) => {
      const s = undoBandStyle(c, scheme, 34);
      expect(s.box.backgroundColor).toBe(scheme === 'dark' ? c.surface2 : c.surface);
      expect(s.box.minHeight).toBe(52);
      expect(s.box.borderRadius).toBe(18);
      expect(s.box.borderWidth).toBe(1);
      expect(s.box.borderColor).toBe(c.sep);
      expect(s.box.backgroundColor).not.toMatch(/rgba/);
      expect(s.box.bottom).toBe(38);
      expect(size(s.labelVariant)).toBe(17);
      expect(s.action.color).toBe(c.accentText);
      expect(UNDO_BAND_H).toBe(52);
      expect(UNDO_BAND_MS).toBe(6000);
    },
  );
  it('띠가 떠 있으면 목록 끝 여백이 띠 높이(+간격)만큼 늘어 맨 아래 글과 겹치지 않는다', () => {
    expect(listEndPadding(false)).toBe(32);
    expect(listEndPadding(true)).toBe(32 + UNDO_BAND_H + 16);
    expect(listEndPadding(true) - listEndPadding(false)).toBeGreaterThanOrEqual(UNDO_BAND_H);
  });
});

describe('상태 머리·빈 상태(EmptyState)', () => {
  it.each(THEMES)('왼쪽 정렬, 타일 52(모서리 16, 옅은 강조색), 제목 21/700, 설명 16 회색', (c) => {
    const s = emptyStateStyle('accent', c);
    expect(s.box.alignItems).toBe('flex-start');
    expect(s.tile).toMatchObject({
      width: 52,
      height: 52,
      borderRadius: 16,
      backgroundColor: c.accentSoft,
    });
    expect(s.iconColor).toBe(c.accentText);
    expect(size(s.titleVariant)).toBe(21);
    expect(size(s.descVariant)).toBe(16);
    expect(s.desc.color).toBe(c.fg2);
    expect(s.desc.textAlign).toBeUndefined();
  });
  it.each(THEMES)('실패 상태는 회색 타일(빨강 없음)', (c) => {
    const s = emptyStateStyle('muted', c);
    expect(s.tile.backgroundColor).toBe(c.fill);
    expect(s.iconColor).toBe(c.fg2);
  });
});

describe('알림 띠(Notice)', () => {
  it.each(THEMES)('모서리 18, 안쪽 12·16, 확인 필요 노랑·끝남 강조색, 빨강은 error에만', (c) => {
    const w = noticeStyle('warn', c);
    expect(w.box).toMatchObject({
      borderRadius: 18,
      paddingVertical: 12,
      paddingLeft: 16,
      backgroundColor: c.chkBg,
    });
    expect(w.tint).toBe(c.chkFg);
    expect(noticeStyle('success', c).box.backgroundColor).toBe(c.accentSoft);
    expect(noticeStyle('success', c).tint).toBe(c.accentText);
    for (const t of ['info', 'warn', 'success'] as const) {
      const n = noticeStyle(t, c);
      expect(n.tint).not.toBe(c.destructive);
      expect(n.alert).toBe(false);
    }
    expect(noticeStyle('error', c).alert).toBe(true);
  });
});
