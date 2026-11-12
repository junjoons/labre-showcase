import type { DataProvider } from '../../data/types';

/** 체험 모드 문구는 여기 한 곳에만 둔다. */
export const DEMO = {
  link: '한양대 계정 없이 둘러보기',
  sheetTitle: '체험 자료로 둘러볼까요?',
  sheetBody:
    '체험 자료로 둘러봐요. 실제 학교 사이트에는 접속하지 않아요. 나중에 진짜로 쓰려면 계정을 지우고 다시 가입해야 해요.',
  confirm: '체험으로 둘러보기',
  cancel: '취소',
  failed: '체험 모드를 켜지 못했어요. 다시 시도해 주세요.',
  chatLabel: '체험 자료',
  weekLine: '체험 자료예요',
  settingsLine: '체험 모드예요. 학교 연결과 금고는 쓰지 않아요.',
} as const;

/** 확인 시트의 결과로만 RPC를 부른다. 취소면 부르지 않는다. */
export async function startDemoFlow(
  confirmed: boolean,
  data: Pick<DataProvider, 'startDemo'>,
): Promise<'started' | 'cancelled' | 'failed'> {
  if (!confirmed) return 'cancelled';
  try {
    await data.startDemo();
    return 'started';
  } catch {
    return 'failed';
  }
}
