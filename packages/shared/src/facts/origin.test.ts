import { describe, expect, it } from 'vitest';
import {
  ORIGINS,
  computedOrigin,
  lowerOnly,
  mergeOrigins,
  parseOrigin,
  trustRank,
  type Origin,
} from './origin';

describe('ORIGINS / trustRank', () => {
  it('출처 5종', () => {
    expect([...ORIGINS].sort()).toEqual(
      ['card_pick', 'code_computed', 'external', 'model_inferred', 'student_said'].sort(),
    );
  });

  it('신뢰 순서: student_said = card_pick > code_computed > model_inferred > external', () => {
    expect(trustRank('student_said')).toBe(trustRank('card_pick'));
    expect(trustRank('card_pick')).toBeGreaterThan(trustRank('code_computed'));
    expect(trustRank('code_computed')).toBeGreaterThan(trustRank('model_inferred'));
    expect(trustRank('model_inferred')).toBeGreaterThan(trustRank('external'));
  });
});

describe('mergeOrigins', () => {
  const lowest = (xs: Origin[]) => Math.min(...xs.map(trustRank));

  it('1~3개 모든 조합에서 결과는 입력 중 가장 낮은 신뢰', () => {
    for (const a of ORIGINS) {
      expect(trustRank(mergeOrigins([a]))).toBe(trustRank(a));
      for (const b of ORIGINS) {
        const two = [a, b];
        expect(trustRank(mergeOrigins(two))).toBe(lowest(two));
        expect(two).toContain(mergeOrigins(two));
        for (const c of ORIGINS) {
          const three = [a, b, c];
          expect(trustRank(mergeOrigins(three))).toBe(lowest(three));
          expect(three).toContain(mergeOrigins(three));
        }
      }
    }
  });

  it('순서와 상관없이 같은 신뢰', () => {
    for (const a of ORIGINS) {
      for (const b of ORIGINS) {
        expect(trustRank(mergeOrigins([a, b]))).toBe(trustRank(mergeOrigins([b, a])));
      }
    }
  });

  it('빈 입력은 external', () => {
    expect(mergeOrigins([])).toBe('external');
  });

  it('입력 배열을 바꾸지 않는다', () => {
    const input: Origin[] = ['student_said', 'external'];
    mergeOrigins(input);
    expect(input).toEqual(['student_said', 'external']);
  });
});

describe('parseOrigin', () => {
  it('아는 값은 그대로', () => {
    for (const o of ORIGINS) expect(parseOrigin(o)).toBe(o);
  });

  it('모르는 문자열·표시 없음·다른 모양은 external', () => {
    for (const raw of [
      '',
      'admin',
      'STUDENT_SAID',
      ' student_said',
      undefined,
      null,
      0,
      {},
      [],
      true,
    ]) {
      expect(parseOrigin(raw)).toBe('external');
    }
  });
});

describe('computedOrigin', () => {
  it('외부 글 값이 계산에 들어갔으면 external', () => {
    expect(computedOrigin(['external', 'student_said'])).toBe('external');
    expect(computedOrigin(['student_said', 'external'])).toBe('external');
    expect(computedOrigin(['card_pick', 'code_computed', 'external'])).toBe('external');
  });

  it('학생 입력만이면 code_computed가 아니라 입력 중 낮은 쪽(student_said·card_pick)을 넘지 않는다', () => {
    const r = computedOrigin(['student_said', 'card_pick']);
    expect(r).not.toBe('code_computed');
    expect(['student_said', 'card_pick']).toContain(r);
    expect(trustRank(r)).toBeLessThanOrEqual(trustRank('student_said'));
  });

  it('어떤 입력에서도 mergeOrigins 결과보다 높지 않다', () => {
    for (const a of ORIGINS) {
      for (const b of ORIGINS) {
        expect(trustRank(computedOrigin([a, b]))).toBeLessThanOrEqual(
          trustRank(mergeOrigins([a, b])),
        );
      }
    }
  });

  it('모델 추정 값이 들어가면 모델 추정 이하', () => {
    expect(trustRank(computedOrigin(['model_inferred', 'student_said']))).toBeLessThanOrEqual(
      trustRank('model_inferred'),
    );
  });

  it('입력이 없으면 code_computed', () => {
    expect(computedOrigin([])).toBe('code_computed');
  });
});

describe('lowerOnly', () => {
  it('lowerOnly(external, student_said)는 external (올리기 불가)', () => {
    expect(lowerOnly('external', 'student_said')).toBe('external');
  });

  it('lowerOnly(student_said, model_inferred)는 model_inferred (낮추기)', () => {
    expect(lowerOnly('student_said', 'model_inferred')).toBe('model_inferred');
  });

  it('모든 조합에서 결과는 현재보다 높지 않고 주장보다도 높지 않다', () => {
    for (const cur of ORIGINS) {
      for (const claimed of ORIGINS) {
        const r = lowerOnly(cur, claimed);
        expect(trustRank(r)).toBeLessThanOrEqual(trustRank(cur));
        expect(trustRank(r)).toBeLessThanOrEqual(trustRank(claimed));
      }
    }
  });

  it('같은 신뢰의 주장은 현재를 유지한다', () => {
    expect(lowerOnly('student_said', 'card_pick')).toBe('student_said');
  });

  it('모르는 주장·표시 없음은 external로 낮춘다', () => {
    expect(lowerOnly('student_said', 'admin')).toBe('external');
    expect(lowerOnly('card_pick', undefined)).toBe('external');
  });
});
