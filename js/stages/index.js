// ステージの一覧(設計書 7-4)。11番を足す: ファイルを1つ作って、import と配列に1行ずつ。カード・記録・「つぎへ」は配列の長さから自動。
import office from './01-office.js';
import dishes from './02-dishes.js';
import music from './03-music.js';
import tvwall from './04-tvwall.js';
import warehouse from './05-warehouse.js';
import bowling from './06-bowling.js';

export const STAGES = [office, dishes, music, tvwall, warehouse, bowling];
