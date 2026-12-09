import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  PARTS_METRICS,
  reenableActionLabel,
  rowAccessibility,
  rowAccessibilityValue,
  rowRightSlot,
  SITE_ICON_SIZES,
  siteGlyphLetter,
  siteStackSlice,
  type AccountRowRight,
} from './partsModel';

const read = (file: string) => readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8');

describe('PARTS_METRICS 상수 표', () => {
  it('높이·모서리·간격·쉐브론 값이 시안 기준과 같다', () => {
    expect(PARTS_METRICS.buttonHeight).toBe(50);
    expect(PARTS_METRICS.rowMinHeight).toBe(66);
    expect(PARTS_METRICS.loginRowMinHeight).toBe(62);
    expect(PARTS_METRICS.tagHeight).toBe(26);
    expect(PARTS_METRICS.actionHeight).toBe(28);
    expect(PARTS_METRICS.addCircleSize).toBe(34);
    expect(PARTS_METRICS.textActionMinHeight).toBe(44);
    expect(PARTS_METRICS.toastHeight).toBe(40);

    expect(PARTS_METRICS.cardRadius).toBe(22);
    expect(PARTS_METRICS.bandRadius).toBe(18);
    expect(PARTS_METRICS.lockLineRadius).toBe(16);
    expect(PARTS_METRICS.toastRadius).toBe(20);

    expect(PARTS_METRICS.chevronSlotWidth).toBe(18);
    expect(PARTS_METRICS.chevronIconSize).toBe(16);
    expect(PARTS_METRICS.screenX).toBe(20);
    expect(PARTS_METRICS.cardRowX).toBe(14);
    expect(PARTS_METRICS.rowIconGap).toBe(12);
    expect(PARTS_METRICS.rowSepInset).toBe(68);
    expect(PARTS_METRICS.cardRowSepInset).toBe(62);
    expect(PARTS_METRICS.loginRowSepInset).toBe(52);
    expect(PARTS_METRICS.sectionTop).toBe(26);
    expect(PARTS_METRICS.sectionBottom).toBe(8);
    expect(PARTS_METRICS.toastTop).toBe(60);
    expect(PARTS_METRICS.pressOpacity).toBe(0.7);
    expect(PARTS_METRICS.busyOpacity).toBe(0.88);
    expect(PARTS_METRICS.siteStackOverlap).toBe(-7);
    expect(PARTS_METRICS.siteStackBorderWidth).toBe(2);
    expect(PARTS_METRICS.siteStackMax).toBe(4);
  });

  it('사이트 아이콘 4단계 크기(s·list·m·l)가 기준과 같다', () => {
    expect(SITE_ICON_SIZES.s).toMatchObject({ size: 26, radius: 8, fontSize: 13 });
    expect(SITE_ICON_SIZES.list).toMatchObject({ size: 36, radius: 10, fontSize: 18 });
    expect(SITE_ICON_SIZES.m).toMatchObject({ size: 44, radius: 12, fontSize: 22 });
    expect(SITE_ICON_SIZES.l).toMatchObject({ size: 68, radius: 19, fontSize: 34 });
  });
});

describe('rowRightSlot 오른쪽 열 규칙', () => {
  const cases: { name: string; right: AccountRowRight | undefined; minHeight?: number }[] = [
    { name: 'tag', right: { kind: 'tag', tone: 'accent', text: '연결됨' }, minHeight: 26 },
    {
      name: 'action',
      right: { kind: 'action', label: '다시 켜기', biometric: 'face', onPress: () => {} },
      minHeight: 28,
    },
    { name: 'add', right: { kind: 'add' }, minHeight: 34 },
    { name: 'text', right: { kind: 'text', text: '만들어 둠' }, minHeight: undefined },
    { name: '없음', right: undefined, minHeight: undefined },
  ];

  it('tag·action·add·text·없음 모두 같은 chevronSlotWidth(18)·오른쪽 맞춤·세로 가운데 정렬을 돌려준다', () => {
    const widths = new Set<number>();
    for (const c of cases) {
      const slot = rowRightSlot(c.right);
      expect(slot.chevronSlotWidth).toBe(18);
      expect(slot.align).toBe('right');
      expect(slot.centerLine).toBe(true);
      expect(slot.minHeight).toBe(c.minHeight);
      widths.add(slot.chevronSlotWidth);
    }
    expect(widths.size).toBe(1);
  });

  it('action만 왼쪽으로 자라는 플래그를 가진다', () => {
    expect(rowRightSlot({ kind: 'action', label: '다시 켜기', onPress: () => {} }).growsLeft).toBe(
      true,
    );
    expect(rowRightSlot({ kind: 'tag', tone: 'accent', text: '연결됨' }).growsLeft).toBe(false);
    expect(rowRightSlot({ kind: 'add' }).growsLeft).toBe(false);
    expect(rowRightSlot({ kind: 'text', text: '값' }).growsLeft).toBe(false);
    expect(rowRightSlot(undefined).growsLeft).toBe(false);
  });
});

describe('접근성 글 만들기', () => {
  it('rowAccessibility: 제목·딱지·보조 모든 경우', () => {
    expect(
      rowAccessibility({
        title: '한양대 계정',
        tagText: '연결됨',
        sub: 'hanyang.ac.kr · 20**1234',
      }),
    ).toBe('한양대 계정, 연결됨, hanyang.ac.kr · 20**1234');
    expect(rowAccessibility({ title: '한양대 계정', sub: 'hanyang.ac.kr' })).toBe(
      '한양대 계정, hanyang.ac.kr',
    );
    expect(rowAccessibility({ title: '네이버', tagText: '매번 확인' })).toBe('네이버, 매번 확인');
    expect(rowAccessibility({ title: '복구 코드' })).toBe('복구 코드');
    expect(rowAccessibility({ title: '복구 코드', tagText: '  ', sub: '' })).toBe('복구 코드');
  });

  it('rowAccessibilityValue: 버튼 줄의 값(<딱지 글> <보조 글>)', () => {
    expect(rowAccessibilityValue({ tagText: '연결됨', sub: 'hanyang.ac.kr' })).toBe(
      '연결됨 hanyang.ac.kr',
    );
    expect(rowAccessibilityValue({ tagText: '확인 필요' })).toBe('확인 필요');
    expect(rowAccessibilityValue({ sub: '자동 로그인 허락이 끝났어요' })).toBe(
      '자동 로그인 허락이 끝났어요',
    );
    expect(rowAccessibilityValue({})).toBeUndefined();
    expect(rowAccessibilityValue({ tagText: '', sub: '   ' })).toBeUndefined();
  });

  it('다시 켜기 단추 접근성 이름', () => {
    expect(reenableActionLabel('네이버')).toBe('네이버 자동 로그인 다시 켜기');
    expect(reenableActionLabel('한양대 계정')).toBe('한양대 계정 자동 로그인 다시 켜기');
  });
});

describe('사이트 글자와 겹침 묶음', () => {
  it('목록 사이트와 직접 넣은 주소의 글자 계산', () => {
    expect(siteGlyphLetter('hanyang')).toBeNull();
    expect(siteGlyphLetter('naver')).toBe('N');
    expect(siteGlyphLetter('google')).toBe('G');
    expect(siteGlyphLetter('custom', 'example.kr')).toBe('E');
    expect(siteGlyphLetter('custom', 'https://www.portal.ac.kr')).toBe('P');
    expect(siteGlyphLetter('custom', '   ')).toBe('?');
    expect(siteGlyphLetter('custom')).toBe('?');
  });

  it('SiteStack은 최대 4개까지만 자른다', () => {
    expect(siteStackSlice(['hanyang', 'naver', 'google', 'custom', 'naver'])).toEqual([
      'hanyang',
      'naver',
      'google',
      'custom',
    ]);
    expect(siteStackSlice(['hanyang'])).toEqual(['hanyang']);
  });
});

describe('화면 조각 구조·접근성·보안 경계', () => {
  it('컴포넌트가 partsModel 상수와 함수를 import해 쓰고 값·키(vault)를 부르지 않는다', () => {
    const siteIcon = read('./SiteIcon.tsx');
    const row = read('./AccountRow.tsx');
    const parts = read('./parts.tsx');

    expect(siteIcon).toContain("from './partsModel'");
    expect(row).toContain("from './partsModel'");
    expect(parts).toContain("from './partsModel'");

    for (const src of [siteIcon, row, parts]) {
      expect(src).not.toMatch(/features\/vault|\.\.\/vault/);
      expect(src).not.toContain('inputTextProps');
      expect(src).not.toMatch(/\bImage\b/);
    }
  });

  it('SiteIcon 외에는 헥스 색을 직접 쓰지 않는다', () => {
    for (const file of ['./AccountRow.tsx', './parts.tsx', './partsModel.ts']) {
      expect(read(file)).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
  });

  it('Toast는 공용 GlassChip을 쓰고, PrimaryConnectButton은 BTN_CONNECTING을 쓴다', () => {
    const parts = read('./parts.tsx');
    expect(parts).toContain('GlassChip');
    expect(parts).toContain('BTN_CONNECTING');
  });
});
