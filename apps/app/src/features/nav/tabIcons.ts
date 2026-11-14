import type { ImageSourcePropType } from 'react-native';
import type { TabName } from './routes';

// 탭 바 아이콘(D-159): TABS의 SF Symbol을 TAB_ICON_PT(20pt, medium)로 그린 템플릿 PNG.
// 시스템 탭 바는 SF Symbol 크기를 고정(약 24pt)해서 줄일 수 없어 그림으로 쓴다. 다시 그리기:
//   swift apps/app/scripts/tab-icons.swift apps/app/assets/tabs 20 medium
export const TAB_ICONS: Record<
  TabName,
  { default: ImageSourcePropType; selected: ImageSourcePropType }
> = {
  index: {
    default: require('../../../assets/tabs/bubble-left-and-bubble-right.png'),
    selected: require('../../../assets/tabs/bubble-left-and-bubble-right-fill.png'),
  },
  week: {
    default: require('../../../assets/tabs/calendar.png'),
    selected: require('../../../assets/tabs/calendar.png'),
  },
  record: {
    default: require('../../../assets/tabs/mic.png'),
    selected: require('../../../assets/tabs/mic-fill.png'),
  },
  settings: {
    default: require('../../../assets/tabs/gearshape.png'),
    selected: require('../../../assets/tabs/gearshape-fill.png'),
  },
};
