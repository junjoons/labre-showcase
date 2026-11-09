---
target: Labre Liquid Glass mockups
total_score: 32
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/Users/<가림:사용자>/.claude/jobs/06a74432/tmp/design-canvas/notes/labre-app-liquid-glass"
timestamp: 2026-11-09T09-39-01Z
slug: labre-app-liquid-glass
---
Method: design review only (detector not applicable, native platform)

## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 4 | 작업 단계 기록(시각 스탬프), 읽음, 작성 중, "작업 중" 칩 |
| 2 | Match System / Real World | 4 | 학생 말투, 과목·D-day·영상 길이 |
| 3 | User Control and Freedom | 3 | 중지·취소·내가 할게 모두 한 번에. 승인 후 되돌리기는 없음 |
| 4 | Consistency and Standards | 3 | 탭 바·시트·스위치 HIG 대응. 제목 칩이 기억 화면으로 가는 건 비표준 |
| 5 | Error Prevention | 4 | 위험 행동은 승인 카드, 허용 범위 기본 1회 |
| 6 | Recognition Rather Than Recall | 4 | 라벨 있는 탭, 원문·근거 노출 |
| 7 | Flexibility and Efficiency | 2 | 대화 외 지름길 적음(이번 주에서 바로 맡기기 없음) |
| 8 | Aesthetic and Minimalist Design | 3 | 승인 대기 화면 하단 밀도 높음(탭 바 내려서 완화) |
| 9 | Error Recovery | 2 | 실패·로그인 오류 상태 시안 없음 |
| 10 | Help and Documentation | 3 | 루틴 화면 예시 문장, 금고 설명 |
| **Total** | | **32/40** | Good |

## Design Specificity Verdict
택배 조회식 단계 기록과 오른쪽 고정 시각 열이 이 제품에만 맞는 장치. 유리는 조작 층에만 있어 일반 AI 채팅의 전면 유리 패턴과 다르다. 탭 바·설정 묶음은 의도적으로 표준.

## Priority Issues
- [P1] 승인 대기 화면 하단 과밀: 승인 카드+입력창+탭 바가 화면 절반 이상. Fix: 승인 대기 중 탭 바 내림(적용). /impeccable layout
- [P1] 긴급도가 색만으로 구분(흑백에서 D-1과 D-4가 같아 보임). Fix: D-1 이하 칩을 진한 채움으로(적용). /impeccable colorize
- [P2] 투명도 줄이기에서 위쪽 가장자리 띠가 사라져 글자가 칩과 겹침. Fix: 불투명 띠로 대체(적용). /impeccable adapt
- [P2] "작성 중" 표시가 점뿐(사용자 요청은 글자 표시). Fix: "작성 중…" 글자 추가(적용). /impeccable clarify
- [P2] 실패·오류 상태(로그인 실패 넘겨받기, 작업 실패) 시안 없음. 다음 라운드. /impeccable harden

## Persona Red Flags
- Casey(한 손 이동 중): 승인 버튼은 엄지 영역, 좋음. 마감 상세의 주요 행동도 아래. 위쪽 "작업 중" 칩은 엄지에서 멀다(라이브 뷰는 작업 카드 버튼으로도 닿음).
- Sam(접근성): 아이콘 버튼 aria-label, 스위치 role, 대비 4.5:1 이상. 탭 라벨 12pt는 시스템 값이지만 큰 글자 선호 사용자에겐 작다.
- Jordan(첫 사용): 제목 칩을 누르면 기억으로 가는 건 발견하기 어렵다.

## Minor Observations
- 이번 주 날짜 띠의 급한 날 점이 색으로만 구분.
- 라이브 뷰 닫기 X와 "내가 할게"의 관계 설명 없음.

## Questions to Consider
- 대화 탭에서도 탭 바가 꼭 필요한가, 아니면 스크롤 시 줄어드는 것으로 충분한가?
- 승인 카드의 허용 범위 4개 중 "기간"은 첫 화면에 꼭 있어야 하나?
