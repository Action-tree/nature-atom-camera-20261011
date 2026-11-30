import {ARCTIC_TERN} from './themes/arctic-tern.js';
// 172°×172° 等比正方形：北极 88°N（格陵兰/埃尔斯米尔完整）到南极 84°S（南极大陆海岸完整），
// 经度 -116..56 与纬度同尺度（4.0px/度附近），海岸线不变形；燕鸥路线（-35..18 经度）居中。
export const BOARD_MAP={w:480,h:480,lon0:-116,lon1:56,lat0:88,lat1:-84};
export function boardXY(lon,lat){return [(lon-BOARD_MAP.lon0)*BOARD_MAP.w/(BOARD_MAP.lon1-BOARD_MAP.lon0),(BOARD_MAP.lat0-lat)*BOARD_MAP.h/(BOARD_MAP.lat0-BOARD_MAP.lat1)];}
export const BOARD_FLAG_IDS=ARCTIC_TERN.nodes.filter(n=>n.coord).map(n=>n.id);