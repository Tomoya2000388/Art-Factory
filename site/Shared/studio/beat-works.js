// Beat Analyzer（No.P-0002）と連携する作品の決め方。音やテンポに連動できる作品（カタログのタグが「音楽連動」か「BPM同期」）だけにする（2026-12-30に決めた）。
// 作品の「拍でキーフレーム」（saved-beats.js）と、Beat Analyzerの「制作ツールで使う」が、どちらもここを読む。
import {works} from '../../Tools/catalog.js?v=10';
// BPMで決められるのが動画の長さだけで、動きそのものは音やテンポに反応しない作品は外す。反応する機能を足したら、ここから消す
const LENGTH_ONLY=new Set(['T-0058','T-0060','T-0061','T-0062','T-0064','T-0067']);
export const beatWorks=works.filter(w=>w.id.startsWith('T-')&&!LENGTH_ONLY.has(w.id)&&w.tags.some(t=>t==='音楽連動'||t==='BPM同期'));
