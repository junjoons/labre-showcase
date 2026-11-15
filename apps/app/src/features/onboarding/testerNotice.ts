import type { KeyValueStore } from './onboardingStore';

/** 테스터 빌드 값. 비밀이 아니고 빌드 때 EXPO_PUBLIC_*로 들어간다. 빈 값은 없는 것으로 본다. */
export interface TesterEnv {
  tester?: string;
  noticeUrl?: string;
  feedbackUrl?: string;
}

// 정적 접근이어야 Metro가 EXPO_PUBLIC_*를 치환한다.
declare const process: {
  env: {
    EXPO_PUBLIC_TESTER?: string;
    EXPO_PUBLIC_TESTER_NOTICE_URL?: string;
    EXPO_PUBLIC_FEEDBACK_URL?: string;
  };
};
export const TESTER_ENV: TesterEnv = {
  tester: process.env.EXPO_PUBLIC_TESTER,
  noticeUrl: process.env.EXPO_PUBLIC_TESTER_NOTICE_URL,
  feedbackUrl: process.env.EXPO_PUBLIC_FEEDBACK_URL,
};

export const isTester = (env: TesterEnv = TESTER_ENV) => env.tester === '1';

/** 테스터 안내 한 장 문구(최종 문구는 사용자 승인 대기). */
export const TESTER_NOTICE = {
  title: '이렇게 써 보세요',
  lines: [
    '학교 연결에 한양대 포털 아이디·비밀번호를 넣고, 몇 분 뒤 "이번 주"에 마감이 보이는지 봐 주세요.',
    '대화로 물어보세요. "이번 주 마감 뭐 있어?", "내일까지 할 거", "출석 안 한 영상 있어?"',
    '틀린 답, 이상한 말투, 느린 답은 의견으로 보내 주세요. 저녁 알림이 맞게 오는지도 봐 주세요.',
    'LMS 글을 저장해 새로 올라온 성적·코멘트·공지를 먼저 알려 드려요. 그만 받으려면 대화에서 "이제 보내지 마"라고 하면 돼요.',
  ],
  noticeLink: '전체 안내 보기',
  feedbackLink: '의견 보내기',
  feedbackHint: 'TestFlight 앱에서 스크린샷을 찍어 보내도 돼요.',
  close: '시작하기',
} as const;

const clean = (v?: string) => (v && v.trim() ? v.trim() : null);

/** 안내 한 장에 그릴 주소. 값이 비면 null이라 그 줄을 그리지 않는다. */
export const noticeLinks = (env: TesterEnv = TESTER_ENV) => ({
  notice: clean(env.noticeUrl),
  feedback: clean(env.feedbackUrl),
});

const SEEN_KEY = 'labre.testerNoticeSeen';

/** 테스터 빌드에서 아직 안 봤을 때만 첫 로그인 뒤 자동으로 연다. */
export const shouldShowNotice = (store: KeyValueStore, env: TesterEnv = TESTER_ENV) =>
  isTester(env) && store.get(SEEN_KEY) !== '1';

export const markNoticeSeen = (store: KeyValueStore) => store.set({ [SEEN_KEY]: '1' });
