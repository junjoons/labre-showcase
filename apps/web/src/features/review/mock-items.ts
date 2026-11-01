// 목 데이터. 실제 대기열 조회는 백엔드 연결 슬라이스에서 붙인다.
export interface ReviewEntry {
  id: string;
  source: string;
  confidence: number;
  title: string;
  postedAt: string;
  url: string | null;
  deadlineSentence: string;
  targetSentence: string;
  body: string;
  attachmentNote: string | null;
  category: string;
  dueDate: string;
  dueTime: string;
  departments: string[];
  grades: number[];
  todo: string;
  reason: string;
  push: string | null;
}

export const MOCK_REVIEW: ReviewEntry[] = [
  {
    id: 'r1',
    source: '학과',
    confidence: 0.48,
    title:
      '[융합전자공학부] 2027-1 교내장학(성적우수·가계곤란) 신청 안내 – 재학생 대상, 3/9(월) 17:00 마감',
    postedAt: '2027-03-03 18:20',
    url: 'https://example.com/notice/1',
    deadlineSentence: '신청 기한은 3월 9일(월) 17:00까지입니다.',
    targetSentence: '재학생 대상이며 성적우수·가계곤란 구분에 따라 제출 서류가 다릅니다.',
    body: '2027학년도 1학기 교내장학 신청을 안내합니다. 신청 기한은 3월 9일(월) 17:00까지입니다. 재학생 대상이며 성적우수·가계곤란 구분에 따라 제출 서류가 다릅니다.',
    attachmentNote: '첨부 1개 · 2027-1_교내장학_신청서.hwp (본문만 추출, 첨부는 읽지 않음)',
    category: 'P1 놓치면 손해',
    dueDate: '2027-03-09',
    dueTime: '17:00',
    departments: ['융합전자공학부'],
    grades: [1, 2, 3, 4],
    todo: '교내장학 신청서 제출',
    reason: '조건이 둘로 갈림 · 성적우수와 가계곤란의 서류가 달라요',
    push: '[확인 필요] 교내장학 신청',
  },
  {
    id: 'r2',
    source: '공과대학',
    confidence: 0.55,
    title:
      '[공과대학] 2027학년도 1학기 공학교육인증 프로그램 이수 신청 및 포기 안내(신입생·편입생 포함)',
    postedAt: '2027-03-02 10:05',
    url: 'https://example.com/notice/2',
    deadlineSentence: '이수 신청은 3월 13일까지 받습니다.',
    targetSentence: '신입생·편입생을 포함한 공과대학 재학생이 대상입니다.',
    body: '공학교육인증 프로그램 이수 신청 및 포기를 안내합니다. 이수 신청은 3월 13일까지 받습니다. 신입생·편입생을 포함한 공과대학 재학생이 대상입니다.',
    attachmentNote: null,
    category: 'P2 준비 필요',
    dueDate: '2027-03-13',
    dueTime: '',
    departments: ['공과대학'],
    grades: [1, 2, 3, 4],
    todo: '공학교육인증 이수 신청',
    reason: '시각이 없고 대상 범위가 넓어요',
    push: '[확인 필요] 공학교육인증 이수 신청',
  },
  {
    id: 'r3',
    source: '학생회',
    confidence: 0.88,
    title: '[총학생회] 2027 새내기 MT 참가 신청 안내 (~3/5)',
    postedAt: '2027-03-01 21:00',
    url: 'https://example.com/notice/3',
    deadlineSentence: '참가 신청은 3월 5일까지입니다.',
    targetSentence: '2027학번 새내기가 대상입니다.',
    body: '새내기 MT 참가 신청을 받습니다. 참가 신청은 3월 5일까지입니다. 2027학번 새내기가 대상입니다.',
    attachmentNote: null,
    category: 'P3 선택 일정',
    dueDate: '2027-03-05',
    dueTime: '',
    departments: [],
    grades: [1],
    todo: '새내기 MT 참가 신청',
    reason: '선택 일정이라 푸시는 보내지 않아요',
    push: null,
  },
  {
    id: 'r4',
    source: '구두',
    confidence: 0.91,
    title: '회로이론 구두 공지: 퀴즈 3/20(금) → 3/25(수)',
    postedAt: '2027-03-04 11:30',
    url: null,
    deadlineSentence: '퀴즈를 3월 25일 수요일로 미룹니다.',
    targetSentence: '회로이론 수강생 전체입니다.',
    body: '퀴즈를 3월 25일 수요일로 미룹니다. 회로이론 수강생 전체입니다.',
    attachmentNote: null,
    category: '변경',
    dueDate: '2027-03-25',
    dueTime: '',
    departments: [],
    grades: [2],
    todo: '퀴즈 날짜 변경 반영',
    reason: '들은 문장이 분명해요',
    push: '[변경] 회로이론 퀴즈 3/25(수)',
  },
  {
    id: 'r5',
    source: '학사',
    confidence: 0.92,
    title:
      '[학사] 2027학년도 1학기 수강신청 정정기간(3/4~3/6) 및 수강포기 신청 안내 (재학생·복학생 필독)',
    postedAt: '2027-03-03 09:00',
    url: 'https://example.com/notice/5',
    deadlineSentence: '정정기간은 3월 4일부터 3월 6일까지입니다.',
    targetSentence: '재학생·복학생은 반드시 확인하세요.',
    body: '수강신청 정정기간을 안내합니다. 정정기간은 3월 4일부터 3월 6일까지입니다. 재학생·복학생은 반드시 확인하세요.',
    attachmentNote: null,
    category: 'P1 놓치면 손해',
    dueDate: '2027-03-06',
    dueTime: '',
    departments: [],
    grades: [1, 2, 3, 4],
    todo: '수강신청 정정',
    reason: '기한과 대상이 모두 분명해요',
    push: '[확인 필요] 수강신청 정정',
  },
];
