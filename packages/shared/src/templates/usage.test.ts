import { describe, expect, it } from 'vitest';
import {
  DEBUG_PREFIX,
  STUDENT_CAP_REPLY,
  lmsBrakeOperatorPush,
  lmsPageCheckOperatorPush,
  loginStuckOperatorPush,
  STUDENT_WEEKLY_CAP_FINAL_REPLY,
  STUDENT_WEEKLY_CAP_REPLY,
  TESTER_PERIOD_ENDED_REPLY,
  WORKER_PAUSED_REPLY,
} from './usage';

function expectOperatorPushShape(
  push: { title: string; body: string; action: string },
  logCode: string,
) {
  expect(push.title).toBe('Labre 운영');
  expect(push.action).toBe('');
  expect(push.body.startsWith(DEBUG_PREFIX)).toBe(true);
  expect(push.body).toMatch(/[가-힣]/);
  expect(push.body.endsWith(` (${logCode})`)).toBe(true);
  const head = push.body.slice(0, -` (${logCode})`.length);
  expect(head).not.toContain(logCode);
  expect(push.body).not.toMatch(/^(lms\.|login\.|stt\.)/);
  expect(push.body).not.toMatch(/[\r\n"]|\d{5,}/);
}

describe('사용량 안내 템플릿 (D-593)', () => {
  it('주간 한도·기간 끝 문구는 정해진 글 그대로다', () => {
    expect(STUDENT_WEEKLY_CAP_REPLY).toBe('이번 주 사용량을 다 썼어요. 월요일 0시에 다시 열려요.');
    expect(STUDENT_WEEKLY_CAP_FINAL_REPLY).toBe(
      '이번 주 사용량을 다 썼어요. 체험 기간이 곧 끝나서 더 열리지 않아요.',
    );
    expect(TESTER_PERIOD_ENDED_REPLY).toBe('체험 기간이 끝났어요. 함께 써 주셔서 고마워요.');
  });

  it('기존 두 상수는 그대로다', () => {
    expect(STUDENT_CAP_REPLY).toBe('오늘 테스트 사용량을 다 썼어요. 밤 12시에 다시 열려요.');
    expect(WORKER_PAUSED_REPLY).toBe('지금 Labre가 잠시 쉬고 있어요. 곧 다시 열게요.');
  });
});

describe('운영자 디버깅 푸시 공통·브레이크 (D-650)', () => {
  it('DEBUG_PREFIX 상수는 [DEBUG] 와 공백 한 칸이다', () => {
    expect(DEBUG_PREFIX).toBe('[DEBUG] ');
  });

  it('lmsBrakeOperatorPush는 http_429와 multi_student의 정확한 한국어 본문과 끝 괄호 로그 코드를 돌려준다', () => {
    const p429 = lmsBrakeOperatorPush('http_429');
    expect(p429).toEqual({
      title: 'Labre 운영',
      body: '[DEBUG] 학교 사이트가 요청이 너무 많다는 신호(429)를 보내서 모든 학생의 LMS 자동 확인을 멈췄어요 · 운영자가 풀어야 다시 열려요 (lms.brake_on.http_429)',
      action: '',
    });
    expectOperatorPushShape(p429, 'lms.brake_on.http_429');

    const pMulti = lmsBrakeOperatorPush('multi_student');
    expect(pMulti).toEqual({
      title: 'Labre 운영',
      body: '[DEBUG] 여러 학생 계정에서 학교 차단 신호가 겹쳐서 모든 학생의 LMS 자동 확인을 멈췄어요 · 운영자가 풀어야 다시 열려요 (lms.brake_on.multi_student)',
      action: '',
    });
    expectOperatorPushShape(pMulti, 'lms.brake_on.multi_student');
  });
});

describe('화면 글 차단 판정 운영자 푸시 (D-644, D-650)', () => {
  const TERMS: ReadonlyArray<readonly [string, string]> = [
    ['challenge.just_a_moment', 'Just a moment'],
    ['challenge.checking_browser', 'Checking your browser'],
    ['challenge.attention_required', 'Attention required'],
    ['challenge.verify_human', 'Verify you are human'],
    ['challenge.are_you_robot', 'Are you a robot'],
    ['challenge.access_denied', 'Access denied'],
    ['challenge.ko_human_check', '사람인지 확인'],
    ['challenge.ko_abnormal_access', '비정상적인 접근'],
    ['challenge.ko_access_blocked', '접근이 차단'],
    ['challenge.ko_conn_blocked', '접속이 차단'],
    ['challenge.ko_conn_limited', '접속이 제한'],
    ['challenge.ko_access_limited', '접근이 제한'],
    ['challenge.ko_automated', '자동화된 접근'],
    ['[학교 시스템 연동 세부 가림]', '[학교 시스템 연동 세부 가림]'],
    ['[학교 시스템 연동 세부 가림]', '[학교 시스템 연동 세부 가림]'],
    ['[학교 시스템 연동 세부 가림]', '접근 제한'],
    ['[학교 시스템 연동 세부 가림]', '접속 제한'],
    ['[학교 시스템 연동 세부 가림]', '비정상 접속'],
  ];

  it('대표 예시는 [DEBUG] 한국어 문장·계정 앞 4자리·고정 낱말 사유·끝 괄호 로그 코드다', () => {
    const titleHit = lmsPageCheckOperatorPush('challenge.ko_conn_limited.title', '1111');
    expect(titleHit).toEqual({
      title: 'Labre 운영',
      body: "[DEBUG] 학교 LMS 읽기를 막힘으로 판정해 이번 회차를 멈췄어요 · 계정 1111 · 화면 제목의 '접속이 제한' 글자 (lms.page_check.challenge.ko_conn_limited.title)",
      action: '',
    });
    expectOperatorPushShape(titleHit, 'lms.page_check.challenge.ko_conn_limited.title');

    const bodyHit = lmsPageCheckOperatorPush('[학교 시스템 연동 세부 가림]', 'abcd');
    expect(bodyHit).toEqual({
      title: 'Labre 운영',
      body: "[DEBUG] 학교 LMS 읽기를 막힘으로 판정해 이번 회차를 멈췄어요 · 계정 abcd · 화면 본문의 '접근 제한' 글자 (lms.page_check.[학교 시스템 연동 세부 가림])",
      action: '',
    });
    expectOperatorPushShape(bodyHit, 'lms.page_check.[학교 시스템 연동 세부 가림]');

    const classifyHit = lmsPageCheckOperatorPush('[학교 시스템 연동 세부 가림]', '1111');
    expect(classifyHit).toEqual({
      title: 'Labre 운영',
      body: '[DEBUG] 학교 LMS 읽기를 막힘으로 판정해 이번 회차를 멈췄어요 · 계정 1111 · 로그인 판정이 [학교 시스템 연동 세부 가림]으로 본 화면 (lms.page_check.[학교 시스템 연동 세부 가림])',
      action: '',
    });
    expectOperatorPushShape(classifyHit, 'lms.page_check.[학교 시스템 연동 세부 가림]');
  });

  it.each(TERMS)('고정 낱말 표 18항목(%s → %s)의 title·body 문구를 정확히 만든다', (key, term) => {
    const titleCode = `${key}.title`;
    const titlePush = lmsPageCheckOperatorPush(titleCode, 'ac8c9999');
    expect(titlePush).toEqual({
      title: 'Labre 운영',
      body: `[DEBUG] 학교 LMS 읽기를 막힘으로 판정해 이번 회차를 멈췄어요 · 계정 abcd · 화면 제목의 '${term}' 글자 (lms.page_check.${titleCode})`,
      action: '',
    });
    expectOperatorPushShape(titlePush, `lms.page_check.${titleCode}`);

    const bodyCode = `${key}.body`;
    const bodyPush = lmsPageCheckOperatorPush(bodyCode, 'ac8c9999');
    expect(bodyPush).toEqual({
      title: 'Labre 운영',
      body: `[DEBUG] 학교 LMS 읽기를 막힘으로 판정해 이번 회차를 멈췄어요 · 계정 abcd · 화면 본문의 '${term}' 글자 (lms.page_check.${bodyCode})`,
      action: '',
    });
    expectOperatorPushShape(bodyPush, `lms.page_check.${bodyCode}`);
  });

  it('표에 없는 key·다른 꼴·빈 값·기호뿐인 값·긴 user를 안전하게 정리한다', () => {
    for (const unknown of [
      'challenge.unknown_key.body',
      '[학교 시스템 연동 세부 가림]',
      'challenge.access_denied.extra.title',
      'single_token',
      'toString.valueOf.body',
    ]) {
      const push = lmsPageCheckOperatorPush(unknown, 'Ab-1_2345');
      expect(push, unknown).toEqual({
        title: 'Labre 운영',
        body: `[DEBUG] 학교 LMS 읽기를 막힘으로 판정해 이번 회차를 멈췄어요 · 계정 Ab1_ · 사유 코드는 괄호 안을 보세요 (lms.page_check.${unknown})`,
        action: '',
      });
      expectOperatorPushShape(push, `lms.page_check.${unknown}`);
    }

    const sanitizedCode = lmsPageCheckOperatorPush('[학교 시스템 연동 세부 가림]/key"1\n.body', '2026123456');
    expect(sanitizedCode).toEqual({
      title: 'Labre 운영',
      body: '[DEBUG] 학교 LMS 읽기를 막힘으로 판정해 이번 회차를 멈췄어요 · 계정 2026 · 사유 코드는 괄호 안을 보세요 (lms.page_check.[학교 시스템 연동 세부 가림])',
      action: '',
    });
    expectOperatorPushShape(sanitizedCode, 'lms.page_check.[학교 시스템 연동 세부 가림]');

    for (const [code, user] of [
      ['', ''],
      ['   ', '---한글---'],
      ['---!@#---', '   '],
    ] as const) {
      const push = lmsPageCheckOperatorPush(code, user);
      expect(push).toEqual({
        title: 'Labre 운영',
        body: '[DEBUG] 학교 LMS 읽기를 막힘으로 판정해 이번 회차를 멈췄어요 · 계정 none · 사유 코드는 괄호 안을 보세요 (lms.page_check.none)',
        action: '',
      });
      expectOperatorPushShape(push, 'lms.page_check.none');
    }
  });
});

describe('로그인 멈춤 운영자 푸시 (D-647, D-650)', () => {
  const SCREENS: ReadonlyArray<readonly [string, string, string]> = [
    ['login', 'login', '다시 나온 로그인 화면'],
    ['lms-home', 'lms_home', 'LMS 첫 화면처럼 보이는 화면'],
    ['[학교 시스템 연동 세부 가림]', '[학교 시스템 연동 세부 가림]', '[학교 시스템 연동 세부 가림]'],
    ['CAPTCHA', 'captcha', '사람 확인 화면'],
    ['password-error', 'password_error', '비밀번호 오류로 보이는 화면'],
    ['second-factor', 'second_factor', '추가 인증 화면'],
    ['affiliation-select', 'affiliation_select', '소속 선택 화면'],
    ['other', 'other', '알 수 없는 화면'],
  ];

  it('정확한 제목·동작·본문 모양을 돌려준다', () => {
    const push = loginStuckOperatorPush('stuck_unknown_screen', 'abcd1234-0000');
    expect(push).toEqual({
      title: 'Labre 운영',
      body: '[DEBUG] 한양대 로그인 뒤 알 수 없는 화면에서 멈췄어요 · 계정 abcd · 어떤 화면인지는 서버 로그의 hy_login 줄에서 볼 수 있어요 (login.stuck.stuck_unknown_screen)',
      action: '',
    });
    expectOperatorPushShape(push, 'login.stuck.stuck_unknown_screen');

    const example = loginStuckOperatorPush('other', 'ac8c1234');
    expect(example).toEqual({
      title: 'Labre 운영',
      body: '[DEBUG] 한양대 로그인 뒤 알 수 없는 화면에서 멈췄어요 · 계정 abcd · 어떤 화면인지는 서버 로그의 hy_login 줄에서 볼 수 있어요 (login.stuck.other)',
      action: '',
    });
    expectOperatorPushShape(example, 'login.stuck.other');
  });

  it.each(SCREENS)(
    '정리된 코드 갈래(%s → %s)마다 정해진 화면 이름(%s)을 넣는다',
    (raw, safe, screen) => {
      const push = loginStuckOperatorPush(raw, 'ac8c1234');
      expect(push).toEqual({
        title: 'Labre 운영',
        body: `[DEBUG] 한양대 로그인 뒤 ${screen}에서 멈췄어요 · 계정 abcd · 어떤 화면인지는 서버 로그의 hy_login 줄에서 볼 수 있어요 (login.stuck.${safe})`,
        action: '',
      });
      expectOperatorPushShape(push, `login.stuck.${safe}`);
      for (const forbidden of ['HY-ON', 'LMS 바로가기', '오늘 하루 보지 않기']) {
        expect(push.body).not.toContain(forbidden);
      }
    },
  );

  it('대문자·하이픈·특수문자가 섞인 코드를 소문자·밑줄로 정리하고 user는 허용 글자 앞 4자만 남긴다', () => {
    const push = loginStuckOperatorPush('LMS-Home/Other 1', 'Ab-1_2345');
    expect(push).toEqual({
      title: 'Labre 운영',
      body: '[DEBUG] 한양대 로그인 뒤 알 수 없는 화면에서 멈췄어요 · 계정 Ab1_ · 어떤 화면인지는 서버 로그의 hy_login 줄에서 볼 수 있어요 (login.stuck.lms_home_other_1)',
      action: '',
    });
    expectOperatorPushShape(push, 'login.stuck.lms_home_other_1');
  });

  it('code나 user가 비어 있거나 기호뿐이면 none을 쓴다', () => {
    for (const [code, user] of [
      ['', ''],
      ['   ', '---한글---'],
      ['---!@#---', '   '],
    ] as const) {
      const push = loginStuckOperatorPush(code, user);
      expect(push).toEqual({
        title: 'Labre 운영',
        body: '[DEBUG] 한양대 로그인 뒤 알 수 없는 화면에서 멈췄어요 · 계정 none · 어떤 화면인지는 서버 로그의 hy_login 줄에서 볼 수 있어요 (login.stuck.none)',
        action: '',
      });
      expectOperatorPushShape(push, 'login.stuck.none');
    }
  });
});
