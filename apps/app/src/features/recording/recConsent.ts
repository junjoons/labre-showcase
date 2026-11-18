// 첫 녹음 전 책임 문구(2026-11-16 제품 주인 결정). 글을 바꾸면 버전을 올린다.
// 동의는 버전과 시각으로 기기에 저장하고, 올리기가 녹음 행마다 서버에 싣는다(recording_create consent_version·consented_at).
// v2-rec(D-216): 서버 녹음은 받아쓴 뒤 지우고 폰 원본은 남는다는 사실에 맞춰 셋째 줄을 고쳤다.
// v3-rec(D-232): 다글로 공개 API에는 삭제 기능이 없어 업체 사본은 Labre가 못 지운다. 넷째 줄만 고쳤다.
// 서버 허용 목록은 035(D-231)가 v2-rec·v3-rec를 받는다.
// AI 데이터 공유 동의(AI_CONSENT)와는 따로다: 모든 학생을 다시 동의시키는 관문을 만들지 않는다.
import type { KeyValueStore } from '../onboarding/onboardingStore';

export const REC_CONSENT = {
  version: 'v3-rec',
  title: '녹음 전에 확인해 주세요',
  lines: [
    '수업 녹음 허락(교수님·학교 규정)은 학생 본인 몫이에요.',
    '녹음은 받아쓰기 업체 다글로(액션파워)가, 받아쓴 글은 Anthropic(Claude)이 처리해요.',
    '받아쓴 글은 내 계정에만 남아요. 서버에 올린 녹음은 받아쓴 뒤 지우고, 폰의 원본은 남아요.',
    '설정 › 내 데이터 모두 삭제로 Labre의 자료와 이 폰의 녹음 파일을 지울 수 있어요. 다글로가 받아쓰려고 가진 사본은 Labre가 지울 수 없고, 업체 안내 기준 최대 3개월 보관돼요.',
  ],
  agree: '동의하고 녹음',
  cancel: '취소',
} as const;

/** 녹음 끝 화면에서 받아쓰기 전에 보이는 줄(책임 문구와 같은 사실). */
export const REC_DATA_NOTE =
  '받아쓴 글은 내 계정에만 남아요. 서버에 올린 녹음은 받아쓴 뒤 지우고, 폰의 원본은 남아요. 설정 › 내 데이터 모두 삭제로 Labre의 자료와 이 폰의 녹음 파일을 지울 수 있어요. 다글로 쪽 사본은 최대 3개월 뒤에 지워져요.';

const KEY = 'labre.recConsent';

export type RecConsent = { version: string; agreed_at: string };

/** 지금 버전에 동의했으면 그 기록, 아니면 null(버전이 바뀌면 다시 묻는다). */
export function readRecConsent(store: KeyValueStore): RecConsent | null {
  const raw = store.get(KEY);
  if (typeof raw !== 'string') return null;
  try {
    const v = JSON.parse(raw) as Partial<RecConsent>;
    return v.version === REC_CONSENT.version && typeof v.agreed_at === 'string'
      ? { version: v.version, agreed_at: v.agreed_at }
      : null;
  } catch {
    return null;
  }
}

export function saveRecConsent(store: KeyValueStore, wall: number): RecConsent {
  const c = { version: REC_CONSENT.version, agreed_at: new Date(wall).toISOString() };
  store.set({ [KEY]: JSON.stringify(c) });
  return c;
}
