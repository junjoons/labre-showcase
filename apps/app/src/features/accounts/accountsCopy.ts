// 연결된 계정 화면의 낱말을 한 곳에 둔다. 화면과 모델은 여기 상수만 쓴다.

export const ACCOUNTS_TITLE = '연결된 계정';
export const LOCK_LINE = '비밀번호는 암호화돼 Labre도 못 봐요';
export const STOP_ALL = '모든 자동 로그인 멈추기';
export const STOP_ALL_NOTE = '휴대폰을 잃어버렸거나 비밀번호가 새어 나간 것 같을 때 써요.';

export const SECTION_SCHOOL = '학교';
export const SECTION_SITES = '사이트';
export const SECTION_OTHERS = '다른 사이트';
export const SECTION_OTHERS_SUB = '고르면 바로 넣어요';
export const SECTION_OTHERS_SUB_CONNECTED = '연결하면 맡길 수 있어요';
export const SECTION_SECURITY = '보안';

export const ROW_RECOVERY = '복구 코드';
export const ROW_LOG = '사용 기록';
export const ROW_MORE_SITES = '사이트 더 보기';
export const ROW_CONNECT_SITE = '사이트 연결';
export const ROW_ADDRESS = '목록에 없는 사이트';
export const ROW_ADDRESS_SUB = '주소로 넣기';

export const BTN_CONNECT = '연결하기';
export const BTN_CONNECTING = '넣는 중…';
export const BTN_REENABLE = '다시 켜기';
export const BTN_DELETE = '연결 끊고 지우기';
export const BTN_CHANGE_PW = '바꾸기';

export const PICKER_CATEGORIES = [
  { key: 'all', label: '전체' },
  { key: 'mail_community', label: '메일·커뮤니티' },
  { key: 'exam_cert', label: '시험·자격증' },
  { key: 'life', label: '생활' },
] as const;
