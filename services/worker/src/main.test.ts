// 제출본에서 생략한 파일(핵심 로직)
// 남긴 것: 시험 이름 105개
// describe: worker assembly
//   it: wires intake, runner and revoke when all keys exist
//   it: D-218 Kernel 키가 없어도 철회 처리기(버킷 정리기·녹음 재확인)는 붙고 브라우저 정리기만 없다
//   it: opens credential_fill only when the task token key exists
//   it: wires the service role affiliation prefs (D-20) into the runner
//   it: wires the service role account pick memory (D-271, 038) into the runner
//   it: D-366 hands the same facts reader to the runner and to the conversation context blocks
//   it: D-367 hands the facts gate to the conversation so a tool arg equal to a trusted ledger row passes by value
//   it: intake marks the picked message read and toggles typing around the reply (D-33)
//   it: without a live AI consent row the assembled intake and runner never reach the model (D-71)
//   it: remembers through the assembled intake: memories read, memory_worker_create RPC, card row, cached memory block (D-57)
//   it: refuses a duplicate task_create through the assembled intake using DB course names (D-39)
//   it: answers attendance from lms_attendance through the assembled intake without a deadline table (D-41)
//   it: D-529 reads the ring effort switch at assembly: unknown value logs only a reason code, known or empty logs nothing
//   it: hands runner task ends to the interaction event rules only with the Anthropic key (D-50)
//   it: D-379 passes the agent report of a finished task to the event as data, never of a failed one
//   it: fills the blocked reason of a failed task end from the block-reason table (D-275)
//   it: wires the handoff live view rows into the runner (D-07)
//   it: startWorker clears leftover live view rows before the runner picks tasks
//   it: startWorker still starts the runner when clearing fails, and not after stop
//   it: has no intake without the Anthropic key
//   it: startWorker polls intake on a timer and survives a throw
//   it: startWorker resumes broken background-refresh promises once at start and survives a throw (D-62)
//   it: does not overlap polls
// describe: routines (D-59)
//   it: wires the routine scheduler with Supabase and hands the sync hook to auto sync
//   it: startWorker runs the scheduler start (heartbeat, stale claims) and the first tick through the 018 RPCs
//   it: schedules through the assembled intake: routine_worker_create RPC, row read back, routine_saved card (D-59)
// describe: push port (D-08)
//   it: uses the fake without APNS_* and APNs with them
//   it: hands the same port to the D-1 card path of auto sync
//   it: hands the same port to the runner for handoff and approval pushes (D-19)
// describe: self auto sync
//   it: is wired only when LABRE_SELF_USER_ID is set
//   it: gets the relogin time map shared with the fresh lookups (D-56)
//   it: wires the unattended relogin (D-30) only when the runner has credential_fill
//   it: shares one per-student queue between the runner and the sync slot (rule 8)
//   it: startWorker runs the first sync tick at start
// describe: multi-student sync and the Kernel cap (D-113)
//   it: keeps the self-only auto sync without LABRE_MULTI_SYNC
//   it: runs the multi-student sync instead of the self-only one with LABRE_MULTI_SYNC=1
//   it: needs Kernel for either sync
//   it: reads the Kernel cap from LABRE_KERNEL_MAX_CONCURRENT (default 3)
//   it: runner sessions wait for a free Kernel slot before the sessions request
//   it: 화면 없는 세션은 학생마다 한 번만 프로필을 먼저 만든다(409도 있음으로 본다), 화면 세션은 손대지 않는다(D-264)
//   it: 프로필 만들기가 실패해도 세션은 그대로 열고, 다음 세션에서 다시 만든다(D-264)
//   it: startWorker runs the first multi-student tick at start
// describe: new-item alerts watch (D-158)
//   it: builds the watch for the owner (and testers with LABRE_MULTI_SYNC=1), on by default
//   it: LABRE_NEW_ITEM_ALERTS=off turns it off, and it needs Kernel and the chat model
//   it: LMS store (D-182) is on by default: the round reads lms_alert_state, LABRE_LMS_STORE=off keeps the file state
//   it: startWorker runs the first watch tick at start
// describe: runner openBrowser and the live session hook (D-13)
//   it: hands the CDP address only to the live hook, never in the runner result
//   it: still opens and closes the session without the hook (production)
//   it: hands the landing hook (D-18) to the runner only when live passes it
//   it: without the landing hook a handed-off hy.login task after left_login writes nothing (D-19)
//   it: closes the session and rethrows when the live hook throws
// describe: cost guard wiring (D-31)
//   it: blocks Kernel session creation over the cap before the sessions request
//   it: blocks agent turns over the Anthropic cap
// describe: login screen assist wiring (D-646)
//   it: is on by default and LABRE_LOGIN_ASSIST=0 builds no adapter
//   it: asserts the Anthropic cap before calling the model: a blocked guard never reaches the network
//   it: counts the call usage into the guard and sends the screen only inside page_data
// describe: student caps wiring (D-111)
//   it: a capped student gets the template line once instead of a model call
//   it: the global cap answers with the pause line instead of silence
//   it: counts the turn and the model cost on that student row (scope through the batch window)
//   it: assembles the lease port with Supabase only
// describe: school block guard wiring (D-112)
//   it: assembles the guard with Supabase and hands it to the fresh lookups and the sync slot
//   it: runner block signals on the LMS host also reach the guard; other hosts only the site_blocks count
//   it: a brake turned on pushes the operator (LABRE_OPERATOR_USER_ID) once with the code only
// describe: 체험 모드 조립 (D-114)
//   it: 체험 학생의 출결 질문은 Kernel·학교 관문 없이 [체험] 자료로 답하고 user_items·lms_attendance에 쓴다
//   it: 일반 학생은 그대로 학교 관문을 지나 Kernel 세션을 연다
//   it: 웹 작업을 한 번도 안 돌린 새 계정의 대화 새 조회도 Kernel 세션 전에 학생 프로필을 먼저 만든다(D-264)
//   it: 조립된 러너는 체험 학생의 작업을 세션 없이 거부 카드로 끝낸다
// describe: 테스트 범위 스위치 조립 (D-115)
//   it: LABRE_TASKS_MODE=off면 대화 모델에 task_create가 없다
//   it: 운영 조립의 대화 모델에는 lms_read·lms_search·lms_open이 있고 notices_search는 없다. 웹 작업이 꺼져도 lms_read는 남는다(D-154, D-184)
//   it: 운영 조립의 대화 모델에는 수업 녹음 찾기 lecture_search·lecture_open이 있다(D-221)
//   it: LABRE_LMS_STORE=off면 lms_search·lms_open이 대화 모델 도구 목록에 없다(D-184)
//   it: 체험 학생은 모드가 on이어도 대화 모델에 task_create가 없고, 일반 학생은 있다
//   it: off로 조립한 러너는 에이전트 작업을 Kernel 0회로 템플릿 카드로 끝낸다
//   it: 러너에 학생별 작업당 상한을 넘긴다: 주인 [금액 가림], 테스터 [금액 가림], on이면 상한 없음 (D-145)
// describe: 수업 녹음 받아쓰기 조립(D-215)
//   it: Supabase와 다글로 키가 있으면 받아쓰기 일을 켜고, 키가 없으면 끄고 코드만 남긴다(키 값은 로그에 없음)
//   it: 받아쓰기 루프는 첫 차례를 바로, 그 뒤 30초마다 돌고 앞 차례가 끝나지 않았으면 건너뛴다
//   it: startWorker가 받아쓰기 루프를 켠다
// describe: 수업 녹음 정리 조립(D-217)
//   it: Supabase와 대화 키가 있으면 정리 일을 켜고, 키가 없거나 스위치가 off면 끄고 코드만 남긴다
//   it: 정리 루프는 첫 차례를 바로, 그 뒤 30초마다 돌고 앞 차례가 끝나지 않았으면 건너뛴다
//   it: 등록(D-219)은 Supabase만 있으면 키·스위치와 상관없이 켜고 startWorker가 루프를 켠다
//   it: startWorker가 정리 루프를 켠다
// describe: turnTraceHooksFromEnv (D-358)
//   it: is off unless LABRE_TURN_TRACE=owner, the owner id and a Supabase client are all there
//   it: gives the hooks when all three are there, and the worker still builds with the switch on
// describe: stepLogHooksFromEnv (D-535)
//   it: is off unless LABRE_STEP_LOG=owner, the owner id and a Supabase client are all there
//   it: gives only onStep when all three are there, and the worker still builds with the switch on
// describe: expForUserFromEnv (D-504)
//   it: turns on all 5 switches only for LABRE_SELF_USER_ID when LABRE_EXP=owner, and logs worker.exp_env_ignored for unknown or empty values
//   it: assembled worker with LABRE_EXP=owner sends <principles> and <fact_sheet> only for owner, and leaves other student unchanged
