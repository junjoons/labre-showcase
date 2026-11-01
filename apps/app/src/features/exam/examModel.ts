// 시험 범위 묶음(S-13)과 O-05 링크 복사용 자료 목록. 자료는 목업 데이터다.

export type ExamMaterial = { week: number; name: string; size: string; url: string };

export const EXAM_MATERIALS: ExamMaterial[] = [
  { week: 1, name: '회로 기본 법칙.pdf', size: '2.4MB', url: 'https://lms.example/materials/w1' },
  {
    week: 2,
    name: '저항 회로와 키르히호프 법칙 (KCL·KVL 예제 포함).pdf',
    size: '3.1MB',
    url: 'https://lms.example/materials/w2',
  },
  {
    week: 3,
    name: '노드 해석과 메시 해석.pdf',
    size: '2.8MB',
    url: 'https://lms.example/materials/w3',
  },
  {
    week: 4,
    name: '회로 정리 (테브난·노턴 등가회로).pdf',
    size: '3.6MB',
    url: 'https://lms.example/materials/w4',
  },
  { week: 5, name: '연산증폭기.pdf', size: '2.2MB', url: 'https://lms.example/materials/w5' },
  {
    week: 6,
    name: '커패시터와 인덕터.pdf',
    size: '2.9MB',
    url: 'https://lms.example/materials/w6',
  },
  { week: 7, name: '과도 응답.pdf', size: '3.3MB', url: 'https://lms.example/materials/w7' },
];

export function linksToCopy(materials: ExamMaterial[]): string {
  return materials.map((m) => m.url).join('\n');
}

export function copyConfirmText(count: number): string {
  return `링크 ${count}개를 복사했어요`;
}
