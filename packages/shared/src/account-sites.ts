import { z } from 'zod';
import { HY_LOGIN_ORIGIN } from './school-login';

// D-598 연결된 계정 사이트 목록. 로그인 origin은 비밀번호가 가는 곳을 정하는 값이라 이 파일이 단 하나의 원천이다.
// 로그인 페이지 origin을 확인한 사이트만 넣는다(에브리타임·YBM 토익·큐넷은 origin 미확인이라 아직 없다).
// 사이트를 더할 때는 siteKeySchema와 ACCOUNT_SITES에 한 항목씩 더하고 account-sites.test.ts가 모양을 대조한다.

export const siteKeySchema = z.enum(['hanyang', 'naver', 'google']);
export type AccountSiteKey = z.infer<typeof siteKeySchema>;

export type AccountSiteCategory = 'school' | 'mail_community' | 'exam_cert' | 'life';

export interface AccountSite {
  /** 앱에 보이는 이름 */
  label: string;
  /** 표시용 도메인 */
  domain: string;
  /** 로그인 페이지 https origin 하나(경로·포트 443·끝 / 없음) */
  origin: string;
  iconKey: string;
  category: AccountSiteCategory;
  /** 맡길 수 있는 일 한 문장 */
  tasks: string;
  /** 상세 화면 예시(최대 3개): 맡길 수 있는 일과 학생이 할 법한 말 */
  examples: readonly { title: string; say: string }[];
  /** 학교의 로그인 서비스 이름 */
  loginName?: string;
  /** 2단계 인증 안내 한 줄 */
  twoFactorNote?: string;
  /** 아이디·비밀번호 찾기. 사이트 공식 주소를 확인한 것만 넣는다 */
  findUrl?: string;
  /** 비밀번호를 잊었어요. 사이트 공식 주소를 확인한 것만 넣는다 */
  forgotUrl?: string;
}

const TWO_FACTOR_NOTE = '2단계 인증이 켜져 있으면 로그인할 때 확인을 넘겨 드려요.';

export const ACCOUNT_SITES = {
  hanyang: {
    label: '한양대 계정',
    domain: 'hanyang.ac.kr',
    origin: HY_LOGIN_ORIGIN,
    iconKey: 'hanyang',
    category: 'school',
    loginName: 'HY-ON',
    tasks: '과제·마감 확인, 강의자료 열기, 공지 읽기를 Labre에게 맡길 수 있어요.',
    examples: [
      { title: '마감·과제 확인', say: '이번 주 과제 뭐 있어?' },
      { title: '강의자료 열기', say: '과목A 기출 올라왔는지 봐줘' },
      { title: '공지 읽기', say: '캡스톤 공지 새로 뜬 거 있어?' },
    ],
  },
  naver: {
    label: '네이버',
    domain: 'naver.com',
    origin: 'https://nid.naver.com',
    iconKey: 'letter:N',
    category: 'mail_community',
    tasks: '메일 확인, 카페 글 찾기, 예약 내역 확인을 Labre에게 맡길 수 있어요.',
    examples: [
      { title: '메일 확인', say: '교수님 메일 온 거 있어?' },
      { title: '카페 글 찾기', say: '동아리 카페 공지 찾아줘' },
    ],
    twoFactorNote: TWO_FACTOR_NOTE,
  },
  google: {
    label: '구글',
    domain: 'google.com',
    origin: 'https://accounts.google.com',
    iconKey: 'letter:G',
    category: 'mail_community',
    tasks: '지메일·드라이브 찾기를 Labre에게 맡길 수 있어요.',
    examples: [{ title: '메일 찾기', say: '지난주 교수님이 보낸 메일 찾아줘' }],
    twoFactorNote: TWO_FACTOR_NOTE,
  },
} as const satisfies Record<AccountSiteKey, AccountSite>;

/** origin이 정확히 같은 목록 사이트. 끝 /·대소문자·포트·하위 도메인이 다르면 찾지 않는다 */
export function accountSiteByOrigin(origin: string): AccountSiteKey | undefined {
  return siteKeySchema.options.find((key) => ACCOUNT_SITES[key].origin === origin);
}

const ORIGIN_SHAPE = /^https:\/\/([a-z0-9](?:[a-z0-9.-]*[a-z0-9])?)(?::([1-9][0-9]{0,4}))?$/;
const LABEL = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
/** WHATWG URL은 마지막 라벨이 숫자(16진 포함)면 호스트를 IPv4로 읽는다 */
const NUMERIC_LABEL = /^(?:0x[0-9a-f]*|[0-9]+)$/;

/**
 * 로그인 주소로 받을 수 있는 https origin인가(직접 넣은 주소 custom 검사).
 * 경로·쿼리·조각·사용자정보·대문자·끝 점·:443 없음, 점이 있는 호스트, 숫자 IP·localhost 거부.
 */
export function isLoginOrigin(value: string): boolean {
  const m = ORIGIN_SHAPE.exec(value);
  if (!m) return false;
  const host = m[1]!;
  const port = m[2];
  if (port !== undefined && (port === '443' || Number(port) > 65535)) return false;
  const labels = host.split('.');
  if (labels.length < 2 || !labels.every((l) => LABEL.test(l))) return false;
  if (NUMERIC_LABEL.test(labels.at(-1)!)) return false;
  if (labels.at(-1) === 'localhost') return false;
  return true;
}
