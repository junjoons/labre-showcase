/** 지난 마감은 D--n 대신 "마감 지남". */
export const ddayLabel = (days: number): string => (days < 0 ? '마감 지남' : `D-${days}`);
