import { expect, test } from 'vitest';
import {
  FACT_SHEET_HEADER,
  FACT_SHEET_SECTIONS,
  PRINCIPLES_SHA256,
  PRINCIPLES_TEXT,
  PRINCIPLES_V2_SHA256,
  PRINCIPLES_V2_TEXT,
  TIME_ZONE,
  renderFactSheet,
} from './index';
import {
  FACT_SHEET_HEADER as DIRECT_FACT_SHEET_HEADER,
  FACT_SHEET_SECTIONS as DIRECT_FACT_SHEET_SECTIONS,
  renderFactSheet as directRenderFactSheet,
} from './fact-sheet/render';
import {
  PRINCIPLES_SHA256 as V1_PRINCIPLES_SHA256,
  PRINCIPLES_TEXT as V1_PRINCIPLES_TEXT,
} from './principles/principles-v1';
import {
  PRINCIPLES_V2_SHA256 as DIRECT_V2_SHA256,
  PRINCIPLES_V2_TEXT as DIRECT_V2_TEXT,
} from './principles/principles-v2';

test('표시 기준 시간대는 서울이다', () => {
  expect(TIME_ZONE).toBe('Asia/Seoul');
});

test('원칙 상수 PRINCIPLES_TEXT와 PRINCIPLES_SHA256을 index에서 다시 내보낸다', () => {
  expect(PRINCIPLES_TEXT).toBe(V1_PRINCIPLES_TEXT);
  expect(PRINCIPLES_SHA256).toBe(V1_PRINCIPLES_SHA256);
});

test('원칙판 v2 상수 PRINCIPLES_V2_TEXT와 PRINCIPLES_V2_SHA256을 index에서 다시 내보낸다', () => {
  expect(PRINCIPLES_V2_TEXT).toBe(DIRECT_V2_TEXT);
  expect(PRINCIPLES_V2_SHA256).toBe(DIRECT_V2_SHA256);
});

test('사실 판 렌더러 renderFactSheet와 FACT_SHEET_HEADER를 index에서 다시 내보낸다', () => {
  expect(renderFactSheet).toBe(directRenderFactSheet);
  expect(FACT_SHEET_HEADER).toBe(DIRECT_FACT_SHEET_HEADER);
  expect(FACT_SHEET_SECTIONS).toBe(DIRECT_FACT_SHEET_SECTIONS);
  expect(FACT_SHEET_SECTIONS).toContain('openOffer');
  expect(FACT_SHEET_SECTIONS).toContain('unkeptPromises');
});
