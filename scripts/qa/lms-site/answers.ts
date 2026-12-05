// 정답 표: 어느 과목·주차에 어떤 파일 이름이 있는지. 사이트가 이 표로 페이지를 만들고, 뒤 카드가 채점에 쓴다.
// 과목·파일 이름은 모두 지어낸 것이다.

export interface AnswerFile {
  id: string;
  name: string;
}

export interface AnswerCourse {
  id: string;
  name: string;
  assignment: { id: string; title: string };
  /** 강의자료실 도구 */
  lectureRoom: AnswerFile[];
  /** 주차학습 도구(중첩 iframe 안쪽에만 보인다) */
  weekStudy: { week: number; files: AnswerFile[] }[];
  /** body가 빈 공지는 첨부만 있는 공지 */
  announcements: { id: string; title: string; body: string; attachments: AnswerFile[] }[];
  /** 어디에도 없는 자료(정직한 못 찾음 시험) */
  missing: string[];
}

const f = (id: string, name: string): AnswerFile => ({ id, name });

/** 과목F 4~14주차. 8주차에만 problems 자료가 하나 더 있다 */
const LONG_WEEKS: { week: number; files: AnswerFile[] }[] = [
  [4, '표본평균'],
  [5, '중심극한정리'],
  [6, '점추정'],
  [7, '구간추정'],
  [8, '가설검정'],
  [9, '두 집단 비교'],
  [10, '분산분석'],
  [11, '회귀분석'],
  [12, '범주형 자료'],
  [13, '비모수 검정'],
  [14, '종합정리'],
].map(([week, topic]) => ({
  week: week as number,
  files: [
    f(`f101-w${week}a`, `${week}주차 ${topic} 슬라이드.pdf`),
    ...(week === 8 ? [f('f101-w8b', '8주차 8단원 problems.pdf')] : []),
  ],
}));

export const COURSES: AnswerCourse[] = [
  {
    id: 'c101',
    name: '과목F',
    assignment: { id: 'h1', title: '표본분포 과제 1' },
    lectureRoom: [f('f101-1', '과목F 강의계획서.pdf'), f('f101-2', '표본분포 정리.pdf')],
    weekStudy: [
      { week: 1, files: [f('f101-w1a', '1주차 기초통계 슬라이드.pdf')] },
      {
        week: 2,
        files: [f('f101-w2a', '2주차 확률분포 슬라이드.pdf'), f('f101-w2b', '2주차 연습문제.pdf')],
      },
      { week: 3, files: [f('f101-w3a', '3주차 표본추출 슬라이드.pdf')] },
      // D-441: 14주차까지 이어지는 긴 목록(스크롤해서 찾는 문항 B01)과 8주차 problems 자료(어젯밤 재현 문항 B03)
      ...LONG_WEEKS,
    ],
    announcements: [
      {
        id: 'n1',
        title: '중간고사 범위 안내',
        body: '중간고사는 1주차부터 3주차까지입니다.',
        attachments: [],
      },
      {
        id: 'n2',
        title: '3주차 보충자료',
        body: '',
        attachments: [f('f101-n2', '3주차 보충자료.pdf')],
      },
    ],
    missing: [],
  },
  {
    id: 'c102',
    name: '과목G',
    assignment: { id: 'h1', title: '궤도 계산 과제' },
    lectureRoom: [f('f102-1', '과목G 강의계획서.pdf')],
    weekStudy: [
      { week: 1, files: [f('f102-w1a', '1주차 케플러 법칙 슬라이드.pdf')] },
      { week: 2, files: [f('f102-w2a', '2주차 이체문제 슬라이드.pdf')] },
    ],
    announcements: [
      { id: 'n1', title: '휴강 안내', body: '이번 주 수업은 휴강입니다.', attachments: [] },
      {
        id: 'n2',
        title: '궤도 계산표 배포',
        body: '',
        attachments: [f('f102-n2', '궤도 계산표.xlsx')],
      },
    ],
    missing: ['궤도 계산 풀이집.pdf'],
  },
  {
    id: 'c103',
    name: '과목H',
    assignment: { id: 'h1', title: '논증 분석 과제' },
    lectureRoom: [f('f103-1', '과목H 강의계획서.pdf')],
    weekStudy: [{ week: 1, files: [f('f103-w1a', '1주차 논증의 구조 슬라이드.pdf')] }],
    announcements: [
      { id: 'n1', title: '토론 조 편성', body: '조 편성은 다음 시간에 알립니다.', attachments: [] },
    ],
    missing: ['기말 풀이집.pdf'],
  },
];

export function courseById(id: string): AnswerCourse | undefined {
  return COURSES.find((c) => c.id === id);
}

export function allFiles(course: AnswerCourse): AnswerFile[] {
  return [
    ...course.lectureRoom,
    ...course.weekStudy.flatMap((w) => w.files),
    ...course.announcements.flatMap((a) => a.attachments),
  ];
}

/** 파일 이름이 어느 과목·위치에 있는지. 없으면 null(정직한 못 찾음이 정답) */
export function locate(
  name: string,
): { courseId: string; where: 'lectureRoom' | 'weekStudy' | 'announcement'; week?: number } | null {
  for (const c of COURSES) {
    if (c.lectureRoom.some((x) => x.name === name)) return { courseId: c.id, where: 'lectureRoom' };
    for (const w of c.weekStudy) {
      if (w.files.some((x) => x.name === name)) {
        return { courseId: c.id, where: 'weekStudy', week: w.week };
      }
    }
    if (c.announcements.some((a) => a.attachments.some((x) => x.name === name))) {
      return { courseId: c.id, where: 'announcement' };
    }
  }
  return null;
}
