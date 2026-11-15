import type { AiConsent } from '../../data/types';

/**
 * AI 데이터 공유 동의 문구 템플릿(App Store 5.1.2(i)). v2-beta 초안(테스터용)이며 최종 문구는 사용자 승인 대기(docs/NEEDS_USER.md).
 * 문구를 바꾸면 version도 올린다. 버전이 바뀌면 이전 버전에 동의한 학생도 다음 작업 전에 다시 동의한다.
 * version 형식은 012_ai_consent.sql 검사와 같다: ^v[0-9][a-z0-9.-]{0,31}$
 */
export const AI_CONSENT = {
  version: 'v2-beta',
  title: 'AI에게 맡기기 전에 확인해 주세요',
  intro: '작업을 맡기면 아래 서비스가 내 데이터를 처리해요. 동의해야 작업을 보낼 수 있어요.',
  items: [
    {
      title: '대화는 Anthropic(Claude)이 처리해요',
      body: '보낸 메시지와 작업 내용을 Anthropic의 AI 모델 Claude가 처리해 답하고 작업을 계획해요. AI 답은 틀릴 수 있으니 중요한 마감은 LMS에서 한 번 더 확인해 주세요.',
    },
    {
      title: '학교 사이트는 내 클라우드 브라우저가 열어요',
      body: '미국 Kernel에 있는 내 전용 클라우드 브라우저가 학교 사이트 같은 웹 페이지를 열고 조작해요.',
    },
    {
      title: '비밀번호는 AI에게 가지 않아요',
      body: '학교 비밀번호는 이 폰에서 암호화해 두고, 로그인 칸에는 AWS의 주입기가 직접 넣어요. AI는 비밀번호를 볼 수 없어요. 다만 운영자가 주입기 계정을 관리하므로 "아무도 못 본다"는 아니에요. 쓸 때마다 기록이 남아요.',
    },
    {
      title: 'LMS에서 읽은 글을 내 자료로 저장해요',
      body: '공지, 게시판 글, 과제 설명, 내 제출물에 달린 코멘트, 성적, 받은 메시지를 내 계정 자료로 저장해 빨리 찾고 새로 올라온 것을 먼저 알려 드려요. 저장한 글은 다른 학생이 볼 수 없고 기록(로그)에는 남기지 않아요.',
    },
    {
      title: '테스트 동안 운영자가 자료를 볼 수 있어요',
      body: '운영자(개발자 1명)는 문제를 고치려고 대화, 마감 자료, 저장한 LMS 글을 볼 수 있어요. 테스트는 무료예요.',
    },
    {
      title: '언제든 설정에서 철회하고 지울 수 있어요',
      body: '설정 › AI 데이터 공유를 끄면 새 작업을 보내지 않고 LMS 글도 더 모으지 않아요. 설정 › 내 데이터 모두 삭제로 모은 글까지 자료를 지울 수 있어요.',
    },
  ],
  agree: '동의하고 계속',
  later: '나중에 할게요',
} as const;

/** 지금 문구 버전에 대한 동의가 없으면 작업을 보내기 전에 동의 화면을 보인다. */
export function needsConsent(c: AiConsent | null, version: string = AI_CONSENT.version): boolean {
  return c?.version !== version;
}
