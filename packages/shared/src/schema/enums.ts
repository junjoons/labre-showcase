import { z } from 'zod';

export const classificationSchema = z.enum(['P1', '변경', 'P2', 'P3', '보내지 않음']);
export type Classification = z.infer<typeof classificationSchema>;

export const sourceSchema = z.enum(['LMS', '학사', '학과', '공과대학', '학생회', '구두']);
export type Source = z.infer<typeof sourceSchema>;

/** site_blocks.signal. 사이트가 에이전트를 막은 신호의 종류. 원문은 저장하지 않는다 */
export const siteBlockSignalSchema = z.enum(['captcha', 'http_403', 'challenge']);
export type SiteBlockSignal = z.infer<typeof siteBlockSignalSchema>;

/** lms_attendance.status. LearningX attendance_status를 정규화한 값(D-41). 모르는 원래 값은 unknown */
export const attendanceStateSchema = z.enum([
  'present',
  'late',
  'absent',
  'excused',
  'pending',
  'unknown',
]);
export type AttendanceState = z.infer<typeof attendanceStateSchema>;

/** user_items.item_type(020, D-73). LMS 과제·토론. null은 영상·모듈 등 기존 항목 */
export const lmsItemTypeSchema = z.enum(['assignment', 'discussion']);
export type LmsItemType = z.infer<typeof lmsItemTypeSchema>;
