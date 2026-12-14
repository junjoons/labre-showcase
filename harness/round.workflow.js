export const meta = {
  name: 'labre-round',
  description: 'Labre 슬라이스 한 라운드: 레인(처리량 모드는 하위 레인)별 빌더 실행, 막히면 상위 모델 1회 재시도, risk:high는 보안 리뷰',
  phases: [{ title: 'Build' }, { title: 'Security' }, { title: 'Integrate' }],
}

const ROOT = '/Users/<가림:사용자>/Coding/labre/.claude/worktrees/app-v0'
// args는 `node harness/round.mjs compile --round N ...`의 출력이다: { round, mode, wip, slices[{id,lane,deps,model,effort,risk,group}] }
// 스크립트는 파일을 못 읽으므로 모드도 args로 받는다. 모드가 바꾸는 것은 동시 진행 수뿐이고 build·secure 게이트는 같다.
const { round, slices } = args
const mode = args.mode === 'throughput' ? 'throughput' : 'normal'
const cap = mode === 'throughput' ? Math.max(1, Math.min(args.wip || 1, 6)) : Infinity

const RESULT = {
  type: 'object',
  properties: { id: { type: 'string' }, status: { type: 'string', enum: ['pass', 'blocked'] }, note: { type: 'string' } },
  required: ['id', 'status', 'note'],
}
const INTEG = {
  type: 'object',
  properties: { ok: { type: 'boolean' }, failed: { type: 'array', items: { type: 'string' } }, note: { type: 'string' } },
  required: ['ok', 'failed', 'note'],
}
const REVIEW = {
  type: 'object',
  properties: { severe: { type: 'array', items: { type: 'string' } } },
  required: ['severe'],
}

const brief = (id, extra) => `SLICE:${id}
작업 디렉터리: ${ROOT}. 이 밖에서 작업하지 마라.
.claude/agents/builder.md를 읽고 그대로 따라 슬라이스 ${id} 하나를 끝내라.${extra ? '\n' + extra : ''}
결과는 {id, status, note}로 돌려라. status는 done.mjs에 기록한 값과 같아야 하고 note는 한 줄이다.`

const UP = { haiku: 'sonnet', sonnet: 'opus' }
const securityBlocks = []

// model neon·ag-sonnet·ag-opus 카드: agent()에 그 값을 모델로 넘기지 않는다. Sonnet 검수자(neon-runner)가 neon.mjs로 [보조 모델 연동 세부 가림]를 부르고 하네스 사실로 판정한다.
// [보조 모델 연동 세부 가림] 실행이 채택되지 않으면(fail·꺼짐·검수 거부) 같은 카드를 Claude 빌더가 처음부터 한다: sonnet/high, 그래도 막히면 UP 표대로 opus
const NEON_FALLBACK = { model: 'sonnet', effort: 'xhigh' }
// [보조 모델 연동 세부 가림]로 도는 카드(neon, [보조 모델 연동 세부 가림] 안의 Claude ag-sonnet·ag-opus). ag-opus는 폴백도 opus/high로 처음부터
const AGY_FALLBACK = { neon: NEON_FALLBACK, 'ag-sonnet': NEON_FALLBACK, 'ag-opus': { model: 'opus', effort: 'xhigh' } }
const neonBrief = (id, model, light) => `SLICE:${id}
작업 디렉터리: ${ROOT}. 이 밖에서 작업하지 마라.
.claude/agents/neon-runner.md를 읽고 그대로 따라 슬라이스 ${id} 하나를 [보조 모델 연동 세부 가림](카드 model ${model})로 돌리고 검수하라. 라운드 번호는 ${round}다(--round ${round}).
${light ? '가벼운 모드다(neon-runner.md의 \'가벼운 모드\' 절). 수락 조건 대조와 교훈 쓰기는 하지 않고 하네스 판정만 보며, settle은 --light를 붙인다.\n' : ''}결과는 {id, status, note}로 돌려라. status는 agy 결과를 채택해 done.mjs pass를 기록했을 때만 pass, 아니면 blocked이고 note는 한 줄이다.`

// 처리량 모드의 동시 슬라이스 상한(wip). 의존 대기는 슬롯을 잡기 전에 끝내므로 서로 막히지 않는다
let running = 0
const waiters = []
const acquire = () => (running < cap ? (running++, Promise.resolve()) : new Promise((r) => waiters.push(r)))
const releaseSlot = () => {
  const next = waiters.shift()
  if (next) next()
  else running--
}

const settled = {}
const resolvers = {}
for (const s of slices) settled[s.id] = new Promise((r) => { resolvers[s.id] = r })
const inRound = new Set(slices.map((s) => s.id))

async function build(s) {
  if (AGY_FALLBACK[s.model]) {
    const fb = AGY_FALLBACK[s.model]
    // D-309: review가 false(표본 밖)면 Haiku 가벼운 모드. review 칸이 없으면(옛 compile 출력) 지금처럼 검수한다
    const light = s.review === false
    const n = await agent(neonBrief(s.id, s.model, light), { label: s.id, phase: 'Build', schema: RESULT, model: light ? 'haiku' : 'sonnet', effort: light ? 'low' : 'medium' })
    if (n && n.status === 'pass') return n
    const why = n ? n.note : 'neon-runner가 응답 없이 종료됨'
    log(`${s.id} ${s.model} 채택 안 됨, Claude ${fb.model}로 처음부터: ${why}`)
    return buildClaude(
      { ...s, ...fb },
      `Neon 시도는 채택되지 않았다: ${why}\n먼저 \`node harness/neon.mjs settle ${s.id} fallback --reason fallback\`을 한 번 실행한다(이미 정리됐으면 그냥 넘어간다). Neon 변경은 공유 트리에 남지 않으니 이어받지 말고 카드를 처음부터 구현하라.`,
      `${s.id}+`,
    )
  }
  return buildClaude(s)
}

async function buildClaude(s, extra, label = s.id) {
  const opts = { label, phase: 'Build', schema: RESULT, model: s.model, effort: s.effort }
  let r = await agent(brief(s.id, extra), opts)
  if ((!r || r.status === 'blocked') && UP[s.model]) {
    const why = r ? r.note : '이전 에이전트가 응답 없이 종료됨'
    log(`${s.id} 막힘, ${UP[s.model]}로 재시도: ${why}`)
    r = await agent(
      brief(s.id, `이전 시도는 blocked였다: ${why}\n작업 트리에 남은 결과를 이어받아 원인을 고쳐라. 완료되면 done.mjs를 pass로 다시 호출한다.`),
      { label: `${label}+`, phase: 'Build', schema: RESULT, model: UP[s.model], effort: 'xhigh' },
    )
  }
  return r || { id: s.id, status: 'blocked', note: '에이전트 종료' }
}

async function secure(s, r) {
  const review = await agent(
    `SLICE:${s.id}\n작업 디렉터리: ${ROOT}. .claude/agents/security-reviewer.md를 읽고 그대로 따라라. 대상은 슬라이스 ${s.id}의 커밋 diff다(git log --grep "^${s.id}:"). 코드를 수정하지 마라. 실제로 악용 가능하거나 CLAUDE.md 절대 규칙을 어기는 심각한 문제만 severe에 넣어라.\n카드는 \`node harness/card.mjs ${s.id} --as review\`로 보고, 판정을 돌려주기 직전에 \`node harness/timing.mjs mark ${s.id} review_end\`를 한 번 실행하라.`,
    { label: `review:${s.id}`, phase: 'Security', schema: REVIEW, model: 'opus', effort: 'xhigh' },
  )
  if (!review) return { ...r, note: `${r.note} / 보안 리뷰 실패` }
  if (!review.severe.length) return r
  log(`${s.id} 보안 문제 ${review.severe.length}건, 수정`)
  securityBlocks.push(s.id)
  const fix = await agent(
    brief(s.id, `보안 리뷰가 다음 문제를 찾았다. 전부 고치고 verify 후 done.mjs를 다시 호출하라(카드는 --as fix로 연다):\n${review.severe.map((x) => '- ' + x).join('\n')}`),
    { label: `fix:${s.id}`, phase: 'Security', schema: RESULT, model: 'opus', effort: 'xhigh' },
  )
  return fix || { id: s.id, status: 'blocked', note: '보안 수정 실패' }
}

async function run(s) {
  const deps = await Promise.all(s.deps.filter((d) => inRound.has(d)).map((d) => settled[d]))
  if (deps.some((x) => x !== 'pass')) {
    resolvers[s.id]('skipped')
    return { id: s.id, status: 'skipped', note: '의존 슬라이스 미완료' }
  }
  await acquire()
  let r
  try {
    r = await build(s)
    if (r.status === 'pass' && s.risk === 'high') r = await secure(s, r)
  } finally {
    releaseSlot()
  }
  resolvers[s.id](r.status)
  log(`${r.id} ${r.status}: ${r.note}`)
  return r
}

// 그룹 = normal은 레인, 처리량 모드는 compile이 패키지가 겹치지 않게 나눈 하위 레인. 그룹 안은 순서대로, 그룹끼리는 동시에
const lanes = {}
for (const s of slices) (lanes[s.group || s.lane] = lanes[s.group || s.lane] || []).push(s)

log(`라운드 ${round}: ${mode}${mode === 'throughput' ? ` wip ${cap}` : ''}, 그룹 ${Object.keys(lanes).length}개, 슬라이스 ${slices.length}개`)
phase('Build')
const byLane = await parallel(
  Object.values(lanes).map((list) => async () => {
    const out = []
    for (const s of list) out.push(await run(s))
    return out
  }),
)

const results = byLane.filter(Boolean).flat()
const passed = results.filter((r) => r.status === 'pass').map((r) => r.id)

// 처리량 모드에만 더하는 게이트: 합쳐진 트리에서 이번 라운드 pass 슬라이스의 verify를 다시 돌린다. 결과는 자동 복귀 판정에 쓰인다
let integration = null
if (mode === 'throughput' && passed.length) {
  phase('Integrate')
  integration = await agent(
    `작업 디렉터리: ${ROOT}. 코드를 고치지 마라. \`node harness/round.mjs integration-verify --round ${round} ${passed.join(' ')}\`를 한 번 실행하고, 종료 코드 0이면 ok=true, 아니면 ok=false와 출력의 FAIL 줄에 나온 슬라이스 id를 failed에 넣어라. note는 출력 첫 줄이다.`,
    { label: 'integration-verify', phase: 'Integrate', schema: INTEG, model: 'haiku', effort: 'low' },
  )
  if (integration && !integration.ok) log(`통합 verify 실패: ${integration.failed.join(', ')}`)
}

return {
  round,
  mode,
  pass: passed.length,
  notPass: results.filter((r) => r.status !== 'pass'),
  securityBlocks,
  integration,
}
