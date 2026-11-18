// 계정 삭제 흐름(App Store 5.1.1(v), 테스터 관문 9). 순서가 곧 안전 규칙이다:
// 네트워크 확인 -> Apple 재인증(같은 Apple ID인지) -> 서버 접수 -> 이 폰 지우기 -> 로그아웃.
// 접수 전에 하나라도 실패하거나 취소하면 아무것도 지우지 않는다(반쯤 지워진 상태 금지).
// Apple 인증 코드는 접수 호출의 인자로만 쓰고 저장·기록·메시지에 싣지 않는다.
import { AuthRequestError } from '../auth/gotrue';

export interface AppleReauth {
  /** Apple 사용자 id(credential.user, Apple sub) */
  user: string;
  /** authorizationCode. 서버가 Apple 토큰 철회에 쓴다. */
  code: string;
}

export interface AccountDeletionDeps {
  /** 이 계정에 이어진 Apple 사용자 id. 서버를 부르므로 오프라인이면 던진다. 모르면 null. */
  subject: () => Promise<string | null>;
  /** Sign in with Apple 재인증. 사용자가 취소하면 null, 그 밖의 실패는 던진다. */
  reauth: () => Promise<AppleReauth | null>;
  /** request_account_deletion. 실패하면 던진다. */
  request: (appleCode: string) => Promise<void>;
  /** 이 폰의 금고 열쇠·녹음 파일·manifest 등 로컬 자료. 접수 뒤에만 부른다. */
  eraseDevice: () => Promise<void>;
  signOut: () => Promise<void>;
}

export type AccountDeletionResult = 'accepted' | 'canceled' | 'offline' | 'mismatch' | 'failed';

export async function runAccountDeletion(
  deps: AccountDeletionDeps,
): Promise<AccountDeletionResult> {
  let subject: string | null;
  try {
    subject = await deps.subject();
  } catch (e) {
    return e instanceof AuthRequestError && e.kind === 'unavailable' ? 'offline' : 'failed';
  }

  let apple: AppleReauth | null;
  try {
    apple = await deps.reauth();
  } catch {
    return 'failed';
  }
  if (!apple) return 'canceled';
  // 계정에 이어진 Apple ID를 모르면(null) 비교할 수 없다. 서버가 코드로 철회하므로 막지 않는다.
  if (subject !== null && apple.user !== subject) return 'mismatch';

  try {
    await deps.request(apple.code);
  } catch {
    return 'failed';
  }

  // 접수됐다. 서버 삭제는 되돌릴 수 없으니 이 폰 정리가 실패해도 로그아웃까지 간다.
  await deps.eraseDevice().catch(() => undefined);
  await deps.signOut().catch(() => undefined);
  return 'accepted';
}

export const DELETION_ACCEPTED_TEXT = '삭제를 접수했어요. 몇 분 안에 모두 지워져요.';

const FAIL_TEXT: Record<Exclude<AccountDeletionResult, 'accepted' | 'canceled'>, string> = {
  offline: '인터넷에 연결되어 있지 않아요. 연결한 뒤 다시 시도해 주세요. 아무것도 지우지 않았어요.',
  mismatch:
    '이 계정에 로그인한 Apple ID와 달라요. 같은 Apple ID로 다시 시도해 주세요. 아무것도 지우지 않았어요.',
  failed: '삭제를 접수하지 못했어요. 아무것도 지우지 않았으니 잠시 뒤 다시 시도해 주세요.',
};

/** 화면에 보일 실패 문구. 접수됐거나 취소면 null. */
export function deletionFailText(r: AccountDeletionResult): string | null {
  return r === 'accepted' || r === 'canceled' ? null : FAIL_TEXT[r];
}
