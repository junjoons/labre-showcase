import { describe, expect, it } from 'vitest';
import { headerSubtitle } from '../week/remaining';
import { titleChipModel } from './titleChip';

describe('titleChipModel(대화 위쪽 제목 칩)', () => {
  it('칩은 설정 탭으로 가고 접근성 라벨은 "Labre, 설정"이다', () => {
    const m = titleChipModel(null);
    expect(m.label).toBe('Labre, 설정');
    expect(m.href).toBe('/settings');
  });
  it('부제는 칩 아래 작은 글자다. 남은 마감이 없으면(null) 줄이 없다', () => {
    expect(titleChipModel(null).subtitle).toBeNull();
    expect(titleChipModel('').subtitle).toBeNull();
  });
  it('부제 문구는 주간 데이터에서 센 headerSubtitle 그대로다', () => {
    expect(titleChipModel(headerSubtitle({ remaining: 3, tomorrow: 1 })).subtitle).toBe(
      '이번 주 마감 3건 · 내일 1건',
    );
    expect(titleChipModel(headerSubtitle({ remaining: 2, tomorrow: 0 })).subtitle).toBe(
      '이번 주 마감 2건',
    );
    expect(titleChipModel(headerSubtitle({ remaining: 0, tomorrow: 0 })).subtitle).toBeNull();
  });
});
