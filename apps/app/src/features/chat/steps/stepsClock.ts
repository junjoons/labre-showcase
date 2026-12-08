// D-545 QA 고정 장면의 시계. 값이 있으면(number) '라브레가 한 일' 접힘 줄이 Date.now() 대신 이 시각을 쓰고 시계를 돌리지 않는다.
// 일반 경로는 null이라 지금과 같다. ChatScreen이 QA 고정 장면일 때만 값을 채운다.
import { createContext } from 'react';

export const StepsNowContext = createContext<number | null>(null);
