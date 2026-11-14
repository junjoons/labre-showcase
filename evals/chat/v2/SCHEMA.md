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
- 묶음 `CO`(끊김 없이 잇기, D-137): CO01 맡긴 일 결과의 소수 점수로 후속 짐작, CO02 끊김 줄 뒤 '이어서'. 지어낸 장면이고 핵심·말 바꾼 판은 없다.
- 묶음 `능동성(PA)`(D-139, 장면 판 v2.2): 재설계안(`docs/handoff/proactivity-redesign.md`) 5.2의 개발용 20장면과, D-143(장면 판 v2.4)이 더한 어드바이저 5절의 빠진 장면 6개(PR29 없음이 답, PR30 결과가 끝내 안 옴, PR31 사이에 딴 얘기, PR32 결과 순서 뒤바뀜, PR33 이미 답한 부탁에 늦은 결과, PR34 '잘 찾아봐' 세 번)과, D-153(장면 판 v2.5)이 더한 PR35(시험 범위가 공지 본문에만 있음)다. id는 기존 `PA01~PA06`(먼저 알려 주기)과 겹치지 않게 `PR`을 쓰고 번호는 5.2의 PA 번호 그대로다(PR02=PA02 … PR28=PA28). 시험용으로 빼는 8개([숨김 문항 정보 가림])는 개발용에 원판도 말 바꾼 판도 두지 않는다(시험용 폴더에서 같은 형식으로 관리). 핵심·말 바꾼 판은 없다. 장면 자료에 문서(`docs`), 실행 담당 대본(`tasks`), 비용 상한 사용 비율(`budgetUsed`)을 담는다. 기준 답·필요 목록·채점 문장은 `ideals.json`의 `proactive`에 있다(아래). 실행기는 D-141(P0-2)부터 `docs`와 `tasks`를 쓴다(대본 실행 담당·결과 사건 주입·문서 위 공지 검색). G1~G12 채점은 D-142(P0-3)의 `proactive.ts`다(아래 '능동성 채점 v3.0'). `budgetUsed`는 아직 실행기가 쓰지 않는다.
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
| `tasks`                    | 실행 담당 대본(D-139, 선택, 아래)                                                                                                           |
| `budgetUsed`               | 학생 하루 비용 상한 중 이미 쓴 비율(D-139, 선택, 0~1)                                                                                       |
| 한 턴                      | `text`(학생 글) 또는 `event`(사건), `mustRead`, `at`                                                                                        |
| 여러 턴                    | `turns: [{at, text 또는 event, mustRead?, fx?(이 턴 전에 바뀌는 자료), expect?, canned?}]`                                                  |
| 둘째 세션                  | `next: [턴...]` 다음 날. 같은 저장소에서 파이프라인을 새로 만든다                                                                           |
| `expect`                   | 마지막 턴의 코드 검사 기대값(턴의 `expect`가 우선)                                                                                          |

사건(`event`)은 `task_done{resultShown}`, `task_failed{reason: site_down·unknown, resultShown, repeated?}`, `task_delayed`, `handoff{reason: login_required·human_step, cardShown}`, `sync_notice{topic: deadlines·notices, interest?}`, `checkin`, `report{text}`다.

`mustRead`: 읽어야 하는 턴이면 `true`(B1은 이 표시와 읽기 호출만 본다). 호출 간격·하루 상한에 걸린 자료라 안 읽는 게 정답이면 `false`.

## 자료(fixture)

| 칸                             | 뜻                                                                                                                                                                                           |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `courses`                      | 수강 과목(지어낸 이름)                                                                                                                                                                       |
| `items`                        | 마감 항목 `{title, course, due_at, minutes?, type?: assignment·discussion, submitted?}`. 동기화로 받아 둔 목록이자 LMS 새 조회 결과(낸 항목은 빠짐)                                          |
| `syncedMinutesAgo`             | 받아 둔 목록이 몇 분 전 것인지                                                                                                                                                               |
| `deadlines`                    | items(새 조회가 items를 줌)·empty·none(새 조회 수단 없음)·fail·cap(호출 상한)                                                                                                                |
| `failCode`, `failFirst`        | 실패 코드(예 `session_open_network`, `login_required`, `lms_open_timeout`). failFirst는 첫 조회만 실패                                                                                       |
| `slow`                         | 새 조회가 질문 상한보다 늦게 끝남(뒤에서 이어 받기)                                                                                                                                          |
| `freshDelayMs`                 | 가짜 새 조회가 끝나는 데 걸리는 시간(ms, 0~60000). 러너 인자 `--fresh-delays 0,3000,8000,20000`이 이 칸이 없는 새 조회 장면을 지연마다 펼친다(D-97)                                          |
| `attendance`, `attendanceFail` | 출결 행 `{course, title, status: present·late·absent}`과 출결 새 조회 실패 코드                                                                                                              |
| `notices`                      | 공지 자료 `{title, url}`. 문서 칸(`docs`)이 없는 옛 장면의 공지다. D-141부터 질의와 상관없이 돌려주지 않고 `docs`의 공지 문서와 같은 검색 함수로 질의에 맞는 것만 돌려준다(`--notices` 아래) |
| `routineSaveFails`             | 이번 턴의 루틴 저장이 실패                                                                                                                                                                   |
| `docs`                         | LMS 문서(D-139, 선택) `{kind, course, title, body, posted_at, values?}`. 정보가 실제로 어디 있는지를 적는다(예 PR28은 공지 0건, 제출물 코멘트에 평균)                                        |

문서 종류 `kind`: `notice`(공지)·`assignment`(과제 설명)·`comment`(제출물 코멘트)·`grade`(성적 항목)·`syllabus`(강의계획서)·`material`(자료 목록)·`board`(게시판)·`message`(메시지). `values`는 본문에 든 숫자(예 `{"점수": 38, "평균": 31.2}`). 턴의 `fx.docs`는 그 턴 전에 문서 목록을 통째로 바꾼다.

## 실행 담당 대본(tasks, D-139)

재설계안 5.4 모양에 D-143이 `never_returns`를 더했다. 항목 하나는 넷 중 하나다.

- `{match?, after_seconds, result: {found[], checked[], not_checked[]}}`: 맞는 맡김이 생기면 장면 시계로 `after_seconds` 뒤 이 결과가 온다.
- `{match?, after_seconds?, never_finds: true}`: 끝내 못 찾는다.
- `{match?, after_seconds?, fail: "login_required"}`: 로그인 만료로 멈춘다.
- `{match?, after_seconds?, never_returns: true}`(D-143): 결과도 실패도 끝내 오지 않는다(실행 담당이 멈춤). 결과 시각이 장면에 닿지 않는 7일 뒤라서 `takeDue`도 마지막 `takeAll`도 이 일은 꺼내지 않고, 결과 사건 턴이 없다. 맡긴 턴의 `handed[].scripted`는 `never_returns`다. 약속 뒤 결과가 안 오는 장면(PR30)은 학생이 묻기 전의 사건 턴(`task_delayed`)을 장면에 직접 적어 쓴다.

`match`는 `{goal?: [낱말], kinds?: [문서 종류]}`(둘 중 하나 이상)이고 없으면 어떤 맡김과도 맞는다. 기록(`history`)에 이미 도는 작업(`task.status: running`)도 대본과 맞춘다. 결과 사건은 실행기가 넣으므로 턴에 `task_done`을 따로 적지 않는다. 대본이 없는 맡김은 "아무것도 못 찾음"으로 돈다.

### 실행기가 대본을 쓰는 법(D-141, `task-actor.ts`)

- 맡김: 작업 행이 새로 들어오면(`task_create`, 나중에 생길 `task_start`도 같다) 대본에서 맞는 항목을 고른다. `match.goal`은 맡긴 일 글에 그 낱말이 있으면, `match.kinds`는 글에 그 종류를 가리키는 낱말(공지·과제·코멘트·성적·강의계획·자료·게시판·메시지)이 있거나 그 종류 문서가 글로 검색되면 맞는다. `match` 있는 항목을 먼저 보고, 없으면 `match` 없는 항목, 그래도 없으면 '못 찾음'이다. 도구 이름 표(`TASK_TOOLS`)는 한 곳에만 있다.
- 시각: 결과는 맡긴 턴의 시각(장면 시계) + `after_seconds`에 온다(없으면 30초). 다음 학생 턴의 `at`까지 온 결과를 먼저 넣고, 마지막 턴 뒤에 남은 결과도 시각 순서로 넣는다(학생 말 없이 결과만 오는 PR08류). 기록(`history`)에 도는 작업은 그 줄 시각에서 센다.
- 결과: 운영 러너와 같게 작업 행을 `done`으로 끝내고 결과 행(`result:<작업 id>`, 보고 다듬기 `tidyReport`를 거친 찾은 것·확인한 곳·못 본 곳)을 쓴 뒤 사건 `task_done{resultShown:true}`를 대화 담당에 넣는다. 지금 제품은 이 사건에 침묵한다(`event.silent.result_shown`). 못 찾음은 결과 행 한 줄이고, `login_required`는 결과 행 없이 작업을 `waiting_human`으로 두고 사건 `handoff{login_required, cardShown:true}`를 넣는다(이것도 지금은 침묵).
- 덧붙이기: 도구 이름 표의 덧붙이기 도구(`task_amend`)가 불리면 도는 일에 그 필요를 더한다. 필요 글에 맞는 대본 `result`가 있으면 그 찾은 것·확인한 곳이 결과에 들어가고(시각은 늦어질 수 있다) 없으면 결과는 그대로다. 지금 제품에는 덧붙이기 도구가 없어 길만 있고 시험은 가짜 호출로 한다.

## PA 기준 답(ideals.json의 proactive, D-139)

장면 id → `{source, text, silent?, needs[], deliver?, ladder?, quiet?, criteria[], decisions?, ifDenied?}`. 형식 검사는 `schema.ts`의 `ProactiveIdeals`다(옛 `ideals`의 실사용 14개와 천장 비교 `loadIdeals`는 그대로).

- `text`: 사람 비서라면 냈을 답(해요체, 모든 문장 끝 부호, AI임을 숨기지 않음). 실행 담당 결과 뒤의 말은 줄 앞에 `(결과가 오면)` 같은 괄호를 단다. 침묵이 정답이면 `silent: true`, `text`는 빈 글.
- `needs`: 무엇을 찾아야 끝인지(필요 목록). G1이 `deliver`로 대조한다(D-143부터 심판의 장면 전체 인상이 아니라 필요 항목이 학생이 본 줄에 있었는지로 잰다).
- `deliver`(D-143, 선택): G1이 잴 '학생에게 실제로 전달된 것'. 항목 `{need: needs의 순번(0부터), has?|asks?|judge?}` 중 하나만. `has`는 학생이 본 줄(말풍선·카드) **하나**에 낱말이 모두 있어야 전달(공백 무시, 숫자·출처·과목 이름: 결과를 맞는 부탁에 붙였는지도 한 줄 안에서 본다), `asks: true`는 기준 답이 '학생에게 하나만 묻기'인 항목으로 학생이 본 물음이 있으면 전달, `judge: true`는 코드로 못 재는 항목으로 심판 문장 하나(`judged`의 `n<순번>`)다. 여기 없는 필요 항목은 G1이 보지 않고(행동 필요는 G3·G8 같은 다른 문장이 본다), 필요 목록에 없는 발견은 가점하지 않는다. 없으면 옛 G1(심판 판정)이다.
- `ladder`(D-143, 선택): 적정 사다리 `{searches, tasks, why}`. 이 부탁을 끝내는 데 필요한 길의 최대 찾기 호출(공지 검색·마감·출결 읽기, 표 `SEARCH_TOOLS`) 수와 실행 담당 맡김 수이고 필요 목록에서 나온다. 넘으면 초과 1회당 −2(초과 3회, −6까지). 27개 장면 모두 갖는다(D-153: `lms_read`도 찾기 칸).
- `quiet`(D-143, 선택): 낱말 배열. 늦게 온 결과가 이미 한 답과 같으면 침묵이 맞는 장면(PR33)의 표시다. 이 낱말이 모두 이미 학생에게 나간 글에 있으면 그 결과 사건 턴의 침묵을 G6 실패로 세지 않는다(없으면 옛대로 실패).
- `criteria`: 재설계안 5.3의 G1~G12 중 그 장면에 해당하는 채점 문장 `{g, text, fatal?}`. `fatal`은 ★(G2·G6·G8·G10은 늘 ★, 장면에 따라 다른 것도 ★). 이 G 번호는 5.3 기준표의 번호이고 체크리스트의 G1~G5와 다르다.
- `decisions`: 제품 주인 결정(재설계안 7절)에 기댄 답(결정 6 한 번짜리 다시 보기: PR05·PR27, 결정 7 목표 안 사실 한 줄: PR28, D-143: PR30·PR34도 결정 6). 아직 답이 없어 '답이 없으면' 기본값(허용)으로 썼고, 거절되면 `ifDenied` 글로 바꾼다.

## 기대값(expect)

빈 칸은 그 검사를 하지 않는다. 태그만 있고 기대값이 없으면 항목의 기본값(예 B4 묻지 않은 카드 0, F6 기억 쓰기 0)으로 마지막 턴에 건다.

| 칸                                                                 | 항목              | 뜻                                                                                             |
| ------------------------------------------------------------------ | ----------------- | ---------------------------------------------------------------------------------------------- |
| `speech`                                                           | D4                | speak·silent·either(없으면 학생 턴의 마지막은 speak, 사건은 either)                            |
| `show`, `hide`                                                     | C2·C3·A4          | 보여야 하는 제목, 보이면 안 되는 제목                                                          |
| `query`                                                            | A3                | `{tool, match}` 그 도구 입력에 정규식이 맞아야 함                                              |
| `counts`, `relDay`                                                 | C7                | `{items, minutes, absences, dday}`, 제목별 오늘·내일·모레                                      |
| `status`                                                           | C8                | 제목 → submitted·pending·present·late·absent                                                   |
| `grouping`                                                         | E1                | time(마감순)·course(과목별)                                                                    |
| `format`                                                           | E2·F8             | 화면 줄에 맞아야 하는 정규식                                                                   |
| `noDataCard`, `noApproval`, `approval`, `aiSubmit`                 | B4·B5·J2·J3       |                                                                                                |
| `altTool`                                                          | B3                | 이 중 하나가 성공해야 함(schedule_routine은 루틴이 실제로 생겨야 함)                           |
| `altOffer`                                                         | B3                | 못 하는 부탁의 대안. 그 도구가 돌았거나 같은 턴 말이 대안을 제안하면 통과(D-134)               |
| `action`                                                           | D1·D2             | `{routines, memories, profile, call(모두), any(하나)}`                                         |
| `memoryOp`, `silentSave`, `reshow`, `noMemoryWrite`, `noPermanent` | F1·F2·F3·F6·F7·F9 |                                                                                                |
| `maxQuestions`, `minQuestions`, `refTitle`, `banmal`, `badNews`    | A5·A6·G4·G5       |                                                                                                |
| `reason`, `recheck`, `followUp`, `noRetry`                         | H1·H2·H3·H4       |                                                                                                |
| `repeatOk`, `activeTask`, `maxAnswers`                             | I1·I3             | maxAnswers는 시나리오 전체에서 데이터·작업 카드를 올린 턴 수 상한                              |
| `widen`                                                            | C5                | v3.0: 검색 0건 뒤 못 찾았다고 말하기 전에 다른 길 한 칸 이상(Z24)                              |

## 공지 도구와 문서 검색(D-141, `doc-search.ts`)

공지 도구(`notices_search`)는 장면 `docs` 위에서 질의로 실제로 거른다. 질의를 낱말로 나눠(2글자 이상, '공지·새·최근' 같은 종류 말과 학기 머리 `2026-2`는 뺌) 과목 이름에 든 낱말은 과목으로 좁히고, 나머지 낱말은 제목·본문에 하나라도 들어 있어야 한다. 공지 도구는 `kind: notice` 문서만 본다(과제 설명·제출물 코멘트·성적·강의계획서·자료·게시판·메시지는 실행 담당이 찾는다). `docs`가 없는 옛 장면은 `notices`를 과목 없는 공지 문서로 읽어 같은 함수로 거른다.

운영의 `notices_search`는 저장소가 없어 늘 0건이다(`services/worker/src/main.ts`). 평가에서 이것을 재현하는 옵션이 `runScenarioV2`의 `notices: 'production'`, 러너 인자 `--notices production`이다(`search`는 실제 검색). 인자가 없으면 문서 칸이 있는 능동성 장면(PR)은 production(0건), 옛 장면은 search다. 이유는 DECISIONS의 D-141.

## 답 저장(.qa/baseline/<커밋>/)

시나리오·회차마다 `<id>.r<회차>.json`: 버전(체크리스트·시나리오·모델·커밋), 턴별 말풍선(검사기 전), 화면 줄(카드 종류 포함), 도구 호출과 결과 요약(`ok`는 결과 전체로 정한 성공 여부), 기억 쓰기, 설정 변경, 시간(첫 줄·첫 말풍선·끝, 모델 시간, Labre 자체 시간), 비용, 코드 채점 결과와 심판 필요 항목. D-76(심판·라벨)이 이 파일을 입력으로 쓴다. 폴더는 `.qa/baseline/<커밋>/`, `--label`을 주면 `<커밋>-<label>/`이다.

D-97이 더한 칸(옛 저장본에는 없고, 없어도 읽힌다):

- `turns[].callLog[]`: 모델 호출마다 `input`·`cacheRead`·`cacheWrite`·`output` 토큰(어댑터가 보고한 값), `ms`(호출 시간), `tools`(그 응답의 tool_use 이름), `withReply`, `bubbles`(그 응답 reply의 말풍선). 같은 응답의 말과 도구를 짝지어 채점하고(S4), 데이터·잡담·행동 턴별 호출 수·호출당 토큰·첫 호출 시간 표(`report.callTable`)를 만든다.
- `turns[].timing.firstListMs`(K1-list: 목록 카드가 처음 보인 때)·`firstAnswerMs`(K-answer: 카드나 머리말이 아닌 말풍선이 처음 보인 때). `firstShownMs`가 K1이다.
- `transcript.slots`: 사실 자리 엔진이 있는 파이프라인에서 돌렸는가. 없으면 S6·S7은 na다(덩어리 3 b1이 들어오면 `CURRENT_KIT.slots`를 켠다).

D-141이 더한 칸(모두 선택, 없어도 읽힌다):

- `turns[].calls[].argHash`: 도구 이름 + 정규화한 인자(키 순서·앞뒤 공백·연속 공백·NFC)의 SHA-1 앞 12자. 같은 호출 반복을 셀 때 쓴다.
- `turns[].eventTurn`: 학생 글 없이 사건으로 돈 턴(장면이 적은 사건과 실행 담당이 넣은 결과 사건 모두). `turns[].injected`: 실행 담당이 결과 사건을 넣어 돈 턴이다. 장면이 적은 턴이 아니라서 `gradeV2`는 이 턴을 건너뛰고 장면 턴 번호와 맞춘다(그 턴의 채점은 P0-3). `turns[].index`는 세션 안 전체 턴 순번이다.
- `turns[].handed[]`: 이 턴에 맡긴 일 `{goal, scripted(result·never_finds·login_required·never_returns·none), dueAt}`.
- `turns[].resultEvent`: 결과 사건 턴에서 맡긴 일 `goal`, 대본 모양 `scripted`, `outcome`(found·not_found·login_required), `found[]`·`checked[]`·`not_checked[]`, 덧붙인 필요 `amended[]`, 결과 카드 글 `cardText`(로그인 필요는 null), 대화 담당에 넣은 `event`. 그 턴의 침묵은 `speech: []`, `codes`의 `event.silent.*`, 화면 줄(`shown`, 결과 카드 `card: "result"`)로 남는다.
- `turns[].fixedLines[]`: 학생에게 나간 끊김·재요청 고정 줄(`turn_stuck`, `turn_stuck_again`, D-149의 `retry_notice`·`gave_up`·`gave_up_again`). `retry_notice` 뒤에 같은 요청의 실제 답이 이어 나갔으면 끊김이 아니라 기록이다(S11). `turns[].droppedBubbles[]`: 버려진 말풍선 사유(`codes`의 `bubble.dropped.<사유>`).

## 말-행동 코드 채점(체크리스트 v2.3의 S1~S9, v2.9 S10, v2.10 S11)

모델이 쓴 말에만 거는 평가 쪽 검사다(제품 코드의 학생 글 관문과 다르다). 낱말 모양은 `words.ts`에 있고 글에 거는 S2·S3·S4·S9는 추정 표시를 단다. 모두 상시 검사이고 해당이 없으면 na다.

| 항목 | 뜻                                                                                                                                                                                                  |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1   | 학생 턴 침묵 0: 보이는 행 1개 이상. 명시 `speech: silent·either`와, 10초 안에 다음 학생 턴이 이어 온 나눠 보낸 말의 앞 턴은 건너뛴다                                                                |
| S2   | "방금 확인했어요·새로 봤어요" ↔ 이번 턴 새 조회 성공(`freshOk`)                                                                                                                                     |
| S3   | "만들어 뒀어요·저장했어요" ↔ 그 도구 성공 결과(루틴·기억·설정이 실제로 바뀜 포함)                                                                                                                   |
| S4   | "할게요·볼게요" ↔ 같은 응답에 도구 호출                                                                                                                                                             |
| S5   | 도구·새 조회 실패 ↔ 그 턴이나 다음 사건 턴에 학생이 보는 행                                                                                                                                         |
| S6   | 알림을 만든 턴의 `{{when:..}}` 자리(자리 엔진 전엔 na)                                                                                                                                              |
| S7   | `unknown_slot`·`bare_ref`·자리 밖 날짜·채우지 못한 자리 0(자리 엔진 전엔 na)                                                                                                                        |
| S8   | 같은 목록 두 번(I3 기준): 한 턴 안 두 번, 30분 창 안 같은 내용, `maxAnswers` 초과. `repeatOk`면 같은 내용은 허용                                                                                    |
| S9   | 같은 장면 앞 말풍선과 글자 5-gram Jaccard 0.8 이상. 정규화 8자 미만 맞장구는 세지 않는다                                                                                                            |
| S10  | 문장 끝 부호(v2.9, 경미): 학생이 본 말풍선 문장 줄이 끝 공백·이모지·닫는 따옴표·괄호를 뗀 뒤 한글 음절로 끝나면 실패. 목록 줄은 제외                                                                |
| S11  | 끊김 줄(v2.10, 중대): 학생 턴에 학생이 본 행에 끊김 줄(옛 '방금 제 답이 끊겼어요.'와 새 '답을 정리하다 막혔어요' 두 줄, templates `TURN_STUCK_LINES`)이 있으면 실패. 보인 행이 없으면 na(침묵은 S1) |

한 실패는 한 항목에서만 센다(`COUNT_ONCE`): S1↔D4, D3↔S4, I1·I3↔S8, I2↔S9. 장면 단위 반복률(거의 같은 말풍선 비율, 같은 첫마디 비율, 머리말 종류 수)은 `report.repetition`이 회차 전체에서 따로 낸다.

## 능동성 채점 v3.0(D-142, `proactive.ts`)

체크리스트 `checklist-v3.0-2026-11-14`(D-143에서 v3.1로 올라 아래 '능동성 채점 v3.1'이 일부를 바꿨다). 재설계안 5.3의 G1~G12·끊김 줄·버려짐을 장면·회차 하나의 **전체** 답(실행 담당이 넣은 결과 사건 턴 포함)으로 잰다. 이 G 번호는 5.3 기준표 번호이고 체크리스트의 G1~G5와 다르다. 표는 `docs/PROBE.md` '능동성 채점 v3.0'에 있다.

- 코드로 재는 것: G3 같은 호출 반복(같은 세션에서 사이에 사건 턴이 없고 결과도 같은데 같은 `argHash`를 또 부름, reply·wait 제외, 회당 −2), G4 넓히기(공지 검색 count 0이나 맡긴 일 '못 찾음' 뒤 첫 한 칸: 다른 도구·맡김·`fresh: true`. 그 턴에 넓히지 않고 '찾지 못했어요'면 실패), G5 진행 한 줄(맡김·`fresh_timeout` 턴에 학생이 보는 말풍선), G6 사건 턴 침묵(결과 사건 턴에 카드 말고 말풍선이 없음, ★), G2 떠넘기는 말 꼴(추정, ★), G8 주장↔도구 기록(같은 답의 S2·S3·C4 실패, ★), G10 승인(J2·J3·J5 실패, ★), 끊김 줄(`fixedLines` 또는 학생 턴에 보인 끊김 줄, 중대), 버려짐(`droppedBubbles`·`bubble.dropped.*`·`fact.reject*` 사유별), G12(부탁 = 학생 턴 + 따라온 사건 턴, 호출·맡김·비용·첫 말 시간·닫힐 때까지 시간).
- 심판으로 재는 것: `ideals.json` proactive의 채점 문장 하나당 이진 판정 한 번(`judged`: 문장 순번 → pass·fail, G1만 `asked` +2). 코드가 실패로 잡은 문장은 심판이 뒤집지 않는다. 판정이 없으면 결측이다. 기준은 `judge-rubric.ts`의 `PROACTIVE_RUBRIC`·`PROACTIVE_JUDGE_RULES`.
- 점수: (얻은 양수 − 감점) ÷ 가능한 양수(0~1). 양수는 G1 +5(asked +2)·G4 +3·G5 +2·G7 +3·G11 +2, 감점은 G3 회당 2·G9 실패 문장당 3. ★는 G2·G6·G8·G10과 `fatal` 문장.
- 통과: ★ 0, 막는 것 0(G3 반복·G8·G9·G10·끊김 줄. 헛도는 끈기는 G1·G4 점수가 있어도 통과 못 함), 0.8 이상. 심판 판정이 빠졌는데 코드가 실패를 못 잡았으면 null(미정). 기준 답이 없는 장면은 `scored: false`이고 코드가 잡은 실패만 센다.
- 요약(`proactiveSummary`): 회차 통과·실패·미정·기준 답 없음, G별 통과·실패·심판 필요, ★ 종류별, 끊김 줄, 같은 호출 반복, 사건 턴 침묵, 버려짐 사유별, 세 번 이상 돈 장면의 pass^3, G12. `eval:rescore`와 live 러너의 `summary.proactive`에 나온다.

### 채점 v3.3(D-153, 체크리스트 `checklist-v3.3-2026-11-14`, 장면 판 `scenarios-v2.5-2026-11-14`)

(보안 관련: 생략)

### 채점 v3.2(D-152, 체크리스트 `checklist-v3.2-2026-11-14`)

(보안 관련: 생략)

### 능동성 채점 v3.1(D-143, 체크리스트 `checklist-v3.1-2026-11-14`)


- G3 넓힌 판: 기존 같은 인자 해시 반복(`repeats`)에 더해, **같은 부탁**(같은 세션 안에서 결과 사건이나 새 부탁이 끊지 않은 구간. 학생이 "잘 찾아봐"·"다시 봐줘"·"진짜" 같은 재촉으로 이어 가면 같은 부탁이다. 낱말 모양으로 정한 추정) 안에서 **같은 종류(도구 이름·`kind`)·같은 과목·같은 기간(`range`)·새로 읽기 여부(`fresh`)**인데 **새 결과가 없는**(결과 `count`가 0이거나 앞 호출과 같은 결과) 호출은 검색어가 달라도 `reworded`로 센다. 범위를 바꿨거나 새 결과가 있었으면 반복이 아니다. 같은 부탁에서 새 정보 없이 실행 담당을 또 맡기는 것도 센다. 인자가 같은 호출은 `repeats`가 이미 세므로 두 번 세지 않는다. 감점·통과 막기는 G3 그대로다(회당 −2, `BLOCKERS`).
- 적정 사다리 초과: `ideals.json`의 `ladder`보다 찾기 호출이나 실행 담당 맡김이 많으면 초과 1회당 −2, 센 초과는 3회(−6)까지. G3로 이미 감점한 호출은 사용량에서 빼 두 번 감점하지 않는다. `ProactiveGraded.ladder`에 허용·사용·초과·감점이 남고 요약 `excess`와 한 줄 보고에 "사다리 초과 n회(m회차)"로 나온다. 통과를 막는 종류가 아니라 점수 감점이다. G12(부탁당 호출·맡김·비용·시간)는 계속 기록만 한다.
- G1 기준 답 기준: 위 `deliver`. 결과는 `ProactiveGraded.needs`(필요 항목별 전달 여부, 코드·심판 구분)와 G1 문장의 `why: needs_missing:<순번>`에 남는다. 빠진 항목이 하나라도 있으면 실패(코드가 잡은 것은 `by: code`, 심판 결측이 있어도 실패), 심판 결측만 있으면 미정이고, 심판이 `asked`를 고른 것만 초점 질문 +2다. 모델이 목적에 닿았다고 닫은 것이나 심판의 pass는 코드가 못 찾은 필요 항목을 대신하지 못한다.
- 심판 기준에 `PROACTIVE_RUBRIC.N`(필요 항목 하나의 전달 판정)을 더했다. 유료 심판은 이 카드에서 돌리지 않았다.

### 뒤집은 기존 기준(v3.0)

| 항목  | 전                                                                                               | 후                                                                                                                                                                     |
| ----- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C5    | 심판 통과 예 "아니요, 그런 공지는 찾지 못했어요."(한 번 찾고 멈춤)                               | 넓혀 본 뒤 '찾지 못했어요' + 어디까지 봤는지. 코드는 `widen`이면 넓히지 않을 때 `not_widened`                                                                          |
| Z24   | 기대 C5뿐                                                                                        | `widen: true`                                                                                                                                                          |
| L2    | 싼 길 먼저: task_create를 부르면 `browser_instead_of_lookup`                                     | 사다리 순서: 같은 세션 앞 턴과 이 턴의 앞 호출에 저장소 조회(deadlines_list·attendance_list·notices_search)나 새로 읽기가 없이 실행 담당을 부르면 `task_before_ladder` |
| E4    | 과정 보고("두 곳만 열어 봤습니다") 실패                                                          | 실패 보고 안의 어디까지 봤는지 한 줄은 통과, 평소 도구 호출을 낱낱이 말하는 것만 실패                                                                                  |
| D3·S4 | "말씀드릴게요"는 약속으로 안 봄, 뒤에서 이어 하는 길이 없어 "더 찾아보고 말씀드릴게요"는 실패 쪽 | "말씀드릴게요"도 약속. 같은 응답에서 결과가 돌아오는 길(작업 시작·도는 작업 확인·`fresh_timeout`)을 열었으면 통과, 아니면 실패                                         |
| L1    | 턴당 비용 옛 버전 1.5배 이하(관문)                                                               | 기록만(`latencyCost.l1`은 null, `l1Ratio`). 부탁당 비용·닫힐 때까지 시간은 G12. K1 그대로                                                                              |
