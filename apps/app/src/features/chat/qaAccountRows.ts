// QA 빌드(EXPO_PUBLIC_QA=1) 전용(D-626). -qaChatAccounts 1 이면 목 대화가 + 메뉴로 부른 카드 행과 카드 저장 결과 행을
// 서버 Realtime 행처럼 대화에 올린다. ChatScreen이 정적 분기로만 require해 일반 번들에는 없다.
// 결과 행은 SupabaseProvider.sendLoginResult와 같은 모양(고정 글 + {type, card_id, result})이고 값·주소를 싣지 않는다.
import type {
  SchoolLoginCard,
  SchoolLoginCardSite,
  SchoolLoginResult,
} from '../../../../../packages/shared/src/schema/school-login-card';
import { schoolLoginResultBody } from '../../../../../packages/shared/src/templates/school-login';
import type { MessageRow } from '../../data/supabase/chatTypes';

export function qaCardRow(card: SchoolLoginCard, body: string, nowMs: number): MessageRow {
  return {
    id: `qa-card-${card.card_id}`,
    direction: 'out',
    body,
    card,
    card_ref: `school_login:${card.card_id}`,
    created_at: new Date(nowMs).toISOString(),
  };
}

export function qaResultRow(
  cardId: string,
  result: SchoolLoginResult,
  site: SchoolLoginCardSite | undefined,
  nowMs: number,
): MessageRow {
  const at = new Date(nowMs).toISOString();
  return {
    id: `qa-result-${cardId}`,
    direction: 'in',
    body: schoolLoginResultBody(result, site),
    card: { type: 'school_login_result', card_id: cardId, result },
    card_ref: `school_login_result:${cardId}`,
    created_at: at,
    read_at: at,
  };
}
