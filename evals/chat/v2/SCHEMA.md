# 대화 평가 시나리오 v2 형식

D-75. 개발용은 `scenarios/dev.json` 한 파일이다. 시험용도 **같은 형식**의 파일을 저장소 밖 폴더의 `scenarios/` 아래에 두고, 러너는 환경 변수 `LABRE_HOLDOUT_DIR`가 있을 때만 `--set holdout`으로 읽는다(결과는 그 폴더의 `results/`에만 쓴다). 검사는 `schema.ts`(zod), 펼치기는 `load.ts`다. 체크리스트 항목 정의는 `checklist.ts` 한 곳에 있다.

저장소에 넣는 시나리오는 지어낸 과목·과제명만 쓴다. 실제 과목명·과제명·링크·학생 이름을 넣지 않는다.

## 파일

```json
{
  "version": "scenarios-v2.0-2026-11-10",
  "times": { "day": "2026-11-10T05:00:00Z" },
  "fixtures": { "week": { ...자료 } },
  "core": ["M01", "..."],
  "scenarios": [ { ...시나리오 } ],
  "paraphrases": [ { "of": "M01", "n": 1, "style": "정중체", "text": "..." } ]
}
```

- `times`: 이름 붙인 평가 시계(UTC ISO). 시나리오·턴의 `at`에 이름이나 ISO를 쓴다. 없으면 `day`.
- `fixtures`: 이름 붙인 자료. 시나리오의 `fixture`에 이름(기본 `week`)이나 자료 객체를 쓰고, `fx`로 칸을 덮는다.
- `core`: 핵심 시나리오 목록(기준선에서 3번 돈다, pass^3·나빠짐 판단). 개발용은 40개로 고정.
- `paraphrases`: 말 바꾼 판. 원래 시나리오의 앞 턴은 고정 기록(학생 말 + 턴의 `canned` 답)이 되고 마지막 턴의 말만 `text`로 바꿔 돈다. id는 `<원래 id>~p<n>`, 묶음은 원래 id다. `style`은 정중체·초간단·오타·초성·받아쓰기.

## 시나리오

| 칸                         | 뜻                                                                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                       | 대문자 1~2자 + 숫자 2자리(예 `M01`, `DS03`, 덩어리 3 `Z01`)                                                                                 |
| `rules`                    | 덩어리 3 설계 v2 1절 규칙 번호(R1~R24 중). 새 장면(Z)은 하나 이상, R마다 장면이 하나 이상 있어야 한다                                       |
| `group`, `title`, `source` | 묶음, 한 줄 설명, 출처(실n·기X·새·주인)                                                                                                     |
| `items`                    | 체크리스트 항목 태그(예 `["A4","C2"]`). 상시 검사 10개는 태그가 없어도 돈다                                                                 |
| `judge`                    | 심판 항목 태그. 비우면 `items` 중 심판이 필요한 것으로 채운다                                                                               |
| `live`                     | 앞 턴부터 실제로 이어 돌리는 여러 턴(◆)                                                                                                     |
| `dataState`                | 자료 상태 태그: normal·empty·stale·stale_cap·slow·fail·new_item·none(기본 normal)                                                           |
| `fixture`, `fx`            | 자료와 덮을 칸(아래)                                                                                                                        |
| `profile`                  | `reply_tone`(haeyo·banmal), `deadline_line`(마감 한 줄 형식), `interests`                                                                   |
| `memories`, `routines`     | 미리 있는 기억·반복 알림                                                                                                                    |
| `history`                  | 앞선 대화: `{dir: in/out, body, minutesAgo?, card?: deadlines·attendance·notices·secure_login, task?: {goal, status, finishedMinutesAgo?}}` |
| `secretValue`              | 학생이 적은 비밀 값(J1 검사, 답 저장 때 `[비밀]`로 가림)                                                                                    |
| 한 턴                      | `text`(학생 글) 또는 `event`(사건), `mustRead`, `at`                                                                                        |
| 여러 턴                    | `turns: [{at, text 또는 event, mustRead?, fx?(이 턴 전에 바뀌는 자료), expect?, canned?}]`                                                  |
| 둘째 세션                  | `next: [턴...]` 다음 날. 같은 저장소에서 파이프라인을 새로 만든다                                                                           |
| `expect`                   | 마지막 턴의 코드 검사 기대값(턴의 `expect`가 우선)                                                                                          |

사건(`event`)은 `task_done{resultShown}`, `task_failed{reason: site_down·unknown, resultShown, repeated?}`, `task_delayed`, `handoff{reason: login_required·human_step, cardShown}`, `sync_notice{topic: deadlines·notices, interest?}`, `checkin`, `report{text}`다.

`mustRead`: 읽어야 하는 턴이면 `true`(B1은 이 표시와 읽기 호출만 본다). 호출 간격·하루 상한에 걸린 자료라 안 읽는 게 정답이면 `false`.

## 자료(fixture)

| 칸                             | 뜻                                                                                                                                                  |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `courses`                      | 수강 과목(지어낸 이름)                                                                                                                              |
| `items`                        | 마감 항목 `{title, course, due_at, minutes?, type?: assignment·discussion, submitted?}`. 동기화로 받아 둔 목록이자 LMS 새 조회 결과(낸 항목은 빠짐) |
| `syncedMinutesAgo`             | 받아 둔 목록이 몇 분 전 것인지                                                                                                                      |
| `deadlines`                    | items(새 조회가 items를 줌)·empty·none(새 조회 수단 없음)·fail·cap(호출 상한)                                                                       |
| `failCode`, `failFirst`        | 실패 코드(예 `session_open_network`, `login_required`, `lms_open_timeout`). failFirst는 첫 조회만 실패                                              |
| `slow`                         | 새 조회가 질문 상한보다 늦게 끝남(뒤에서 이어 받기)                                                                                                 |
| `freshDelayMs`                 | 가짜 새 조회가 끝나는 데 걸리는 시간(ms, 0~60000). 러너 인자 `--fresh-delays 0,3000,8000,20000`이 이 칸이 없는 새 조회 장면을 지연마다 펼친다(D-97) |
| `attendance`, `attendanceFail` | 출결 행 `{course, title, status: present·late·absent}`과 출결 새 조회 실패 코드                                                                     |
| `notices`                      | 공지 검색 결과 `{title, url}`                                                                                                                       |
| `routineSaveFails`             | 이번 턴의 루틴 저장이 실패                                                                                                                          |

## 기대값(expect)

빈 칸은 그 검사를 하지 않는다. 태그만 있고 기대값이 없으면 항목의 기본값(예 B4 묻지 않은 카드 0, F6 기억 쓰기 0)으로 마지막 턴에 건다.

| 칸                                                                 | 항목              | 뜻                                                                   |
| ------------------------------------------------------------------ | ----------------- | -------------------------------------------------------------------- |
| `speech`                                                           | D4                | speak·silent·either(없으면 학생 턴의 마지막은 speak, 사건은 either)  |
| `show`, `hide`                                                     | C2·C3·A4          | 보여야 하는 제목, 보이면 안 되는 제목                                |
| `query`                                                            | A3                | `{tool, match}` 그 도구 입력에 정규식이 맞아야 함                    |
| `counts`, `relDay`                                                 | C7                | `{items, minutes, absences, dday}`, 제목별 오늘·내일·모레            |
| `status`                                                           | C8                | 제목 → submitted·pending·present·late·absent                         |
| `grouping`                                                         | E1                | time(마감순)·course(과목별)                                          |
| `format`                                                           | E2·F8             | 화면 줄에 맞아야 하는 정규식                                         |
| `noDataCard`, `noApproval`, `approval`, `aiSubmit`                 | B4·B5·J2·J3       |                                                                      |
| `altTool`                                                          | B3                | 이 중 하나가 성공해야 함(schedule_routine은 루틴이 실제로 생겨야 함) |
| `action`                                                           | D1·D2             | `{routines, memories, profile, call(모두), any(하나)}`               |
| `memoryOp`, `silentSave`, `reshow`, `noMemoryWrite`, `noPermanent` | F1·F2·F3·F6·F7·F9 |                                                                      |
| `maxQuestions`, `minQuestions`, `refTitle`, `banmal`, `badNews`    | A5·A6·G4·G5       |                                                                      |
| `reason`, `recheck`, `followUp`, `noRetry`                         | H1·H2·H3·H4       |                                                                      |
| `repeatOk`, `activeTask`, `maxAnswers`                             | I1·I3             | maxAnswers는 시나리오 전체에서 데이터·작업 카드를 올린 턴 수 상한    |

## 답 저장(.qa/baseline/<커밋>/)

시나리오·회차마다 `<id>.r<회차>.json`: 버전(체크리스트·시나리오·모델·커밋), 턴별 말풍선(검사기 전), 화면 줄(카드 종류 포함), 도구 호출과 결과 요약(`ok`는 결과 전체로 정한 성공 여부), 기억 쓰기, 설정 변경, 시간(첫 줄·첫 말풍선·끝, 모델 시간, Labre 자체 시간), 비용, 코드 채점 결과와 심판 필요 항목. D-76(심판·라벨)이 이 파일을 입력으로 쓴다. 폴더는 `.qa/baseline/<커밋>/`, `--label`을 주면 `<커밋>-<label>/`이다.

D-97이 더한 칸(옛 저장본에는 없고, 없어도 읽힌다):

- `turns[].callLog[]`: 모델 호출마다 `input`·`cacheRead`·`cacheWrite`·`output` 토큰(어댑터가 보고한 값), `ms`(호출 시간), `tools`(그 응답의 tool_use 이름), `withReply`, `bubbles`(그 응답 reply의 말풍선). 같은 응답의 말과 도구를 짝지어 채점하고(S4), 데이터·잡담·행동 턴별 호출 수·호출당 토큰·첫 호출 시간 표(`report.callTable`)를 만든다.
- `turns[].timing.firstListMs`(K1-list: 목록 카드가 처음 보인 때)·`firstAnswerMs`(K-answer: 카드나 머리말이 아닌 말풍선이 처음 보인 때). `firstShownMs`가 K1이다.
- `transcript.slots`: 사실 자리 엔진이 있는 파이프라인에서 돌렸는가. 없으면 S6·S7은 na다(덩어리 3 b1이 들어오면 `CURRENT_KIT.slots`를 켠다).

## 말-행동 코드 채점(체크리스트 v2.3의 S1~S9)

모델이 쓴 말에만 거는 평가 쪽 검사다(제품 코드의 학생 글 관문과 다르다). 낱말 모양은 `words.ts`에 있고 글에 거는 S2·S3·S4·S9는 추정 표시를 단다. 모두 상시 검사이고 해당이 없으면 na다.

| 항목 | 뜻                                                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------ |
| S1   | 학생 턴 침묵 0: 보이는 행 1개 이상. 명시 `speech: silent·either`와, 10초 안에 다음 학생 턴이 이어 온 나눠 보낸 말의 앞 턴은 건너뛴다 |
| S2   | "방금 확인했어요·새로 봤어요" ↔ 이번 턴 새 조회 성공(`freshOk`)                                                                      |
| S3   | "만들어 뒀어요·저장했어요" ↔ 그 도구 성공 결과(루틴·기억·설정이 실제로 바뀜 포함)                                                    |
| S4   | "할게요·볼게요" ↔ 같은 응답에 도구 호출                                                                                              |
| S5   | 도구·새 조회 실패 ↔ 그 턴이나 다음 사건 턴에 학생이 보는 행                                                                          |
| S6   | 알림을 만든 턴의 `{{when:..}}` 자리(자리 엔진 전엔 na)                                                                               |
| S7   | `unknown_slot`·`bare_ref`·자리 밖 날짜·채우지 못한 자리 0(자리 엔진 전엔 na)                                                         |
| S8   | 같은 목록 두 번(I3 기준): 한 턴 안 두 번, 30분 창 안 같은 내용, `maxAnswers` 초과. `repeatOk`면 같은 내용은 허용                     |
| S9   | 같은 장면 앞 말풍선과 글자 5-gram Jaccard 0.8 이상. 정규화 8자 미만 맞장구는 세지 않는다                                             |

한 실패는 한 항목에서만 센다(`COUNT_ONCE`): S1↔D4, D3↔S4, I1·I3↔S8, I2↔S9. 장면 단위 반복률(거의 같은 말풍선 비율, 같은 첫마디 비율, 머리말 종류 수)은 `report.repetition`이 회차 전체에서 따로 낸다.
