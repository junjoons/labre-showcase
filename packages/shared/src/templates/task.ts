// 대화 담당이 일을 시작했을 때 워커가 tasks 행으로 올리는 안내(D-48 해요체). 모델 글이 아니라 내부 id가 끼지 않는다.

const MAX_TITLE = 40;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

export function taskAcceptedText(task: { goal: string | null }): string {
  const first =
    task.goal
      ?.split('\n')[0]
      ?.replace(UUID, '')
      .replace(/\s{2,}/g, ' ')
      .trim() || '부탁하신 일';
  const title = first.length > MAX_TITLE ? `${first.slice(0, MAX_TITLE - 1)}…` : first;
  return `바로 볼게요: ${title}\n어디까지 했는지 여기서 계속 보여 드릴게요`;
}
