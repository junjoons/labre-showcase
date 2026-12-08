import { useEffect, useState } from 'react';
import { useData } from '../../data';

export interface CourseChoices {
  readonly courses: string[];
  readonly loaded: boolean;
  readonly failed: boolean;
}

export const INITIAL_COURSE_CHOICES: CourseChoices = {
  courses: [],
  loaded: false,
  failed: false,
};

/**
 * getCourses를 한 번 읽어 결과를 onDone에 넘긴다.
 * 반환된 취소 함수를 부르면(언마운트) 늦게 끝난 응답은 무시한다.
 */
export function startCourseChoicesLoad(
  getCourses: () => Promise<string[]>,
  onDone: (next: CourseChoices) => void,
): () => void {
  let alive = true;
  void Promise.resolve()
    .then(() => getCourses())
    .then(
      (courses) => {
        if (alive) onDone({ courses, loaded: true, failed: false });
      },
      () => {
        if (alive) onDone({ courses: [], loaded: true, failed: true });
      },
    );
  return () => {
    alive = false;
  };
}

/**
 * 과목 목록을 data.getCourses()로 한 번 읽는다(RecordDoneScreen과 같은 방식).
 * 언마운트 뒤에는 상태를 갱신하지 않고, 실패하면 failed=true·courses=[]를 돌려준다.
 */
export function useCourseChoices(): CourseChoices {
  const data = useData();
  const [state, setState] = useState<CourseChoices>(INITIAL_COURSE_CHOICES);

  useEffect(() => startCourseChoicesLoad(() => data.getCourses(), setState), [data]);

  return state;
}
