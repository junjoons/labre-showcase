// macOS 대소문자 구분 없는 파일 시스템에서 `scheduleRow.ts`(D-521)와 `./ScheduleRow` 경로가
// 겹쳐 TS1149 및 Metro 모듈 해석 충돌이 나므로 구현은 ScheduleSection.tsx에 두고 여기서는 다시 내보낸다.
export { ScheduleRow, type ScheduleRowProps } from './ScheduleSection';
