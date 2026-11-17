import {ARCTIC_TERN} from './themes/arctic-tern.js';
export const BOARD_MAP={w:480,h:560,lon0:-100,lon1:40,lat0:80,lat1:-75};
export function boardXY(lon,lat){return [(lon-BOARD_MAP.lon0)*BOARD_MAP.w/(BOARD_MAP.lon1-BOARD_MAP.lon0),(BOARD_MAP.lat0-lat)*BOARD_MAP.h/(BOARD_MAP.lat0-BOARD_MAP.lat1)];}
export const BOARD_FLAG_IDS=ARCTIC_TERN.nodes.filter(n=>n.coord).map(n=>n.id);