import { expect, test } from 'vitest';
import { TIME_ZONE } from './index';

test('표시 기준 시간대는 서울이다', () => {
  expect(TIME_ZONE).toBe('Asia/Seoul');
});
