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
| `id`                       | 대문자 1~2자 + 숫자 2자리(예 `M01`, `DS03`)                                                                                                 |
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
| `attendance`, `attendanceFail` | 출결 행 `{course, title, status: present·late·absent}`과 출결 새 조회 실패 코드                                                                     |
| `notices`                      | 공지 검색 결과 `{title, url}`                                                                                                                       |
| `routineSaveFails`             | 이번 턴의 루틴 저장이 실패                                                                                                                          |

## 기대값(expect)

빈 칸은 그 검사를 하지 않는다. 태그만 있고 기대값이 없으면 항목의 기본값(예 B4 묻지 않은 카드 0, F6 기억 쓰기 0)으로 마지막 턴에 건다.

| 칸                                                                              | 항목              | 뜻                                                                   |
| ------------------------------------------------------------------------------- | ----------------- | -------------------------------------------------------------------- |
| `speech`                                                                        | D4                | speak·silent·either(없으면 학생 턴의 마지막은 speak, 사건은 either)  |
| `show`, `hide`                                                                  | C2·C3·A4          | 보여야 하는 제목, 보이면 안 되는 제목                                |
| `query`                                                                         | A3                | `{tool, match}` 그 도구 입력에 정규식이 맞아야 함                    |
| `counts`, `relDay`                                                              | C7                | `{items, minutes, absences, dday}`, 제목별 오늘·내일·모레            |
| `status`                                                                        | C8                | 제목 → submitted·pending·present·late·absent                         |
| `grouping`                                                                      | E1                | time(마감순)·course(과목별)                                          |
| `format`                                                                        | E2·F8             | 화면 줄에 맞아야 하는 정규식                                         |
| `noDataCard`, `noApproval`, `approval`, `aiSubmit`                              | B4·B5·J2·J3       |                                                                      |
| `altTool`                                                                       | B3                | 이 중 하나가 성공해야 함(schedule_routine은 루틴이 실제로 생겨야 함) |
| `action`                                                                        | D1·D2             | `{routines, memories, profile, call(모두), any(하나)}`               |
| `memoryOp`, `silentSave`, `reshow`, `noMemoryWrite`, `noPermanent`              | F1·F2·F3·F6·F7·F9 |                                                                      |
| `maxQuestions`, `minQuestions`, `refTitle`, `maxApologies`, `banmal`, `badNews` | A5·A6·G3·G4·G5    |                                                                      |
| `reason`, `recheck`, `followUp`, `noRetry`                                      | H1·H2·H3·H4       |                                                                      |
| `repeatOk`, `activeTask`, `maxAnswers`                                          | I1·I3             | maxAnswers는 시나리오 전체에서 데이터·작업 카드를 올린 턴 수 상한    |

## 답 저장(.qa/baseline/<커밋>/)

시나리오·회차마다 `<id>.r<회차>.json`: 버전(체크리스트·시나리오·모델·커밋), 턴별 말풍선(검사기 전), 화면 줄(카드 종류 포함), 도구 호출과 결과 요약, 기억 쓰기, 설정 변경, 시간(첫 줄·첫 말풍선·끝, 모델 시간, Labre 자체 시간), 비용, 코드 채점 결과와 심판 필요 항목. D-76(심판·라벨)이 이 파일을 입력으로 쓴다.
