import type { AiConsent } from '../../data/types';

/**
 * AI 데이터 공유 동의 문구 템플릿(App Store 5.1.2(i)). v0 초안이며 최종 문구는 사용자 승인 대기(docs/NEEDS_USER.md).
 * 문구를 바꾸면 version도 올린다. 버전이 바뀌면 이전 버전에 동의한 학생도 다음 작업 전에 다시 동의한다.
 * version 형식은 012_ai_consent.sql 검사와 같다: ^v[0-9][a-z0-9.-]{0,31}$
 */
export const AI_CONSENT = {
  version: 'v0-draft',
  title: 'AI에게 맡기기 전에 확인해 주세요',
  intro: '작업을 맡기면 아래 서비스가 내 데이터를 처리해요. 동의해야 작업을 보낼 수 있어요.',
  items: [
    {
      title: '대화와 작업 지시는 Anthropic(Claude)으로 보내요',
      body: '보낸 메시지와 작업 내용을 Anthropic의 AI 모델 Claude가 처리해 답하고 작업을 계획해요.',
    },
    {
      title: '내 클라우드 브라우저가 웹 페이지를 열어요',
      body: 'Kernel(미국)의 내 전용 클라우드 브라우저에서 학교 사이트 같은 웹 페이지를 열고 조작해요.',
    },
    {
      title: '비밀번호 평문은 AI에게 가지 않아요',
      body: '비밀번호는 이 기기에서 암호화해 두고, 로그인 칸에는 AWS의 주입기가 직접 넣어요. AI는 비밀번호를 보지 못해요.',
    },
    {
      title: '언제든 설정에서 철회할 수 있어요',
      body: '설정 › AI 데이터 공유를 끄면 새 작업을 보내지 않아요.',
    },
  ],
  agree: '동의하고 계속',
  later: '나중에 할게요',
} as const;

/** 지금 문구 버전에 대한 동의가 없으면 작업을 보내기 전에 동의 화면을 보인다. */
export function needsConsent(c: AiConsent | null, version: string = AI_CONSENT.version): boolean {
  return c?.version !== version;
}
