import { z } from 'zod';

export const classificationSchema = z.enum(['P1', '변경', 'P2', 'P3', '보내지 않음']);
export type Classification = z.infer<typeof classificationSchema>;

export const sourceSchema = z.enum(['LMS', '학사', '학과', '공과대학', '학생회', '구두']);
export type Source = z.infer<typeof sourceSchema>;
