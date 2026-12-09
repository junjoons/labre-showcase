import { describe, expect, it } from 'vitest';
import {
  PLUS_MENU_ITEMS,
  PLUS_MENU_LABEL,
  PLUS_MENU_METRICS,
  plusMenuLabel,
  plusPress,
} from './plusMenuModel';

describe('+ 메뉴 항목(D-623)', () => {
  it('항목은 파일 첨부·계정 연결 둘이고 계정 연결에 설명과 새로 딱지가 있다', () => {
    expect(PLUS_MENU_ITEMS.map((i) => i.key)).toEqual(['attach', 'account']);
    expect(PLUS_MENU_ITEMS[0]).toMatchObject({ label: '파일 첨부', icon: 'paperclip' });
    expect(PLUS_MENU_ITEMS[0]!.sub).toBeUndefined();
    expect(PLUS_MENU_ITEMS[1]).toMatchObject({
      label: '계정 연결',
      sub: '아이디·비밀번호를 금고에 바로',
      tag: '새로',
      icon: 'key',
    });
  });
  it('치수는 시안 값이다', () => {
    expect(PLUS_MENU_METRICS).toMatchObject({
      width: 262,
      radius: 26,
      pad: 6,
      itemGap: 2,
      lift: 12,
      itemMinHeight: 54,
      itemRadius: 20,
      itemPadX: 14,
    });
  });
});

describe('+ 를 누르면(D-623)', () => {
  it('첨부와 계정 연결이 모두 되면 메뉴를 연다', () => {
    expect(plusPress({ canAttach: true, canCallAccount: true })).toBe('menu');
  });
  it('첨부가 붙어 있으면 메뉴를 열지 않고 지금처럼 onAttach(첨부 취소)를 부른다', () => {
    expect(plusPress({ canAttach: true, canCallAccount: true, attachment: 'memo.txt' })).toBe(
      'attach',
    );
  });
  it('onAttach가 없어 비활성이면 계정 연결이 되는 상태여도 메뉴가 안 열린다', () => {
    expect(plusPress({ canAttach: false, canCallAccount: true })).toBe('none');
    expect(plusPress({ canAttach: false, canCallAccount: false })).toBe('none');
  });
  it('계정 연결이 안 되는 상태(목 모드·금고 없음)에서는 + 가 곧바로 첨부다', () => {
    expect(plusPress({ canAttach: true, canCallAccount: false })).toBe('attach');
  });
});

describe('+ 버튼 접근성 글(D-623)', () => {
  it('메뉴가 열리는 상태에서만 "첨부 또는 계정 연결"', () => {
    expect(plusMenuLabel({ canAttach: true, canCallAccount: true })).toBe(PLUS_MENU_LABEL);
    expect(PLUS_MENU_LABEL).toBe('첨부 또는 계정 연결');
  });
  it('첨부가 있거나 비활성이거나 계정 연결이 안 되면 null(기존 글을 쓴다)', () => {
    expect(
      plusMenuLabel({ canAttach: true, canCallAccount: true, attachment: 'a.txt' }),
    ).toBeNull();
    expect(plusMenuLabel({ canAttach: false, canCallAccount: true })).toBeNull();
    expect(plusMenuLabel({ canAttach: true, canCallAccount: false })).toBeNull();
  });
});
