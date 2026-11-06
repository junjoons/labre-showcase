import { AuthRequestError } from './gotrue';

/** 화면에 보일 로그인 오류 문구. 원래 오류 메시지는 보여 주지 않는다. 취소는 null. */
export function signInErrorText(error: unknown): string | null {
  if ((error as { code?: unknown } | null)?.code === 'ERR_REQUEST_CANCELED') return null;
  if (error instanceof AuthRequestError && error.kind === 'unavailable') {
    return '연결이 불안정해요. 잠시 뒤 다시 시도해 주세요.';
  }
  return '로그인하지 못했어요. 다시 시도해 주세요.';
}
