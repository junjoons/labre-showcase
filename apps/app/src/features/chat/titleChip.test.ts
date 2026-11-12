import { describe, expect, it } from 'vitest';
import { headerSubtitle } from '../week/remaining';
import { titleChipModel } from './titleChip';

describe('titleChipModel(대화 위쪽 제목 칩)', () => {
  it('칩은 설정 탭으로 가고 접근성 라벨은 "Labre, AI 비서, 설정"이다', () => {
    const m = titleChipModel(null);
    expect(m.label).toBe('Labre, AI 비서, 설정');
    expect(m.href).toBe('/settings');
  });
  it('부제는 늘 AI 비서다. 요약이 없으면(null·빈 문자열) AI 비서만', () => {
    expect(titleChipModel(null).subtitle).toBe('AI 비서');
    expect(titleChipModel('').subtitle).toBe('AI 비서');
  });
  it('부제 문구는 주간 데이터에서 센 headerSubtitle 그대로다', () => {
    expect(titleChipModel(headerSubtitle({ remaining: 3, tomorrow: 1 })).subtitle).toBe(
      'AI 비서 · 이번 주 마감 3건 · 내일 1건',
    );
    expect(titleChipModel(headerSubtitle({ remaining: 2, tomorrow: 0 })).subtitle).toBe(
      'AI 비서 · 이번 주 마감 2건',
    );
    expect(titleChipModel(headerSubtitle({ remaining: 0, tomorrow: 0 })).subtitle).toBe('AI 비서');
  });
  it('체험 계정은 부제가 "AI 비서 · 체험 자료"다(AI 비서는 그대로)', () => {
    expect(titleChipModel('이번 주 마감 3건', true).subtitle).toBe('AI 비서 · 체험 자료');
    expect(titleChipModel(null, true).label).toBe('Labre, AI 비서, 설정');
  });
});
