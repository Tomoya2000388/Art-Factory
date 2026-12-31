// 台紙に印字する見出しと、漢字の検査。
//   grade は 'free'（通常）／ 0（漢字なし）／ 1〜6（小学○年まで）
import {GRADES} from './kanji.js?v=1';
const SETS=GRADES.map(t=>new Set(t)),GRADE_OF=new Map(GRADES.flatMap((t,i)=>[...t].map(c=>[c,i+1])));
export const LEVELS=[['free','通常'],[0,'漢字なし'],[1,'1年まで'],[2,'2年まで'],[3,'3年まで'],[4,'4年まで'],[5,'5年まで'],[6,'6年まで']];
export const school=g=>g!=='free';
export const allowed=(c,g)=>g==='free'||SETS.slice(0,g).some(s=>s.has(c));
// 漢字かどうか：統合漢字・互換漢字・部首・々〇（Script=Han）、〆、字形を選ぶ記号、㈱や㍻のように中に漢字を含む記号
const HAN=/\p{Script=Han}|[〆\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/u;
export const isKanji=c=>HAN.test(c)||HAN.test(c.normalize('NFKC'));
// 使えない字を、重なりなく返す：[{c, grade}]（grade は配当の学年。表にない字は 0）
export function check(text,g){
 if(g==='free')return [];const out=new Map;
 for(const c of text)if(isKanji(c)&&!allowed(c,g)&&!out.has(c))out.set(c,{c,grade:GRADE_OF.get(c)||0});
 return [...out.values()];
}
export const reason=({c,grade})=>/[\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/u.test(c)?'字の形を選ぶ記号':`「${c}」${grade?grade+'年で習う':'小学校で習わない'}`;
// 習う学年が上がるごとに、漢字の見出しへ変わる
const G0={title:'えコンテ',group:['ねん','くみ','はん'],person:'なまえ：',work:'さくひんタイトル：',staff:'なまえ：',song:'つかうきょく：',name:'なまえ：',sheets:'まいめ',no:'ばんごう',cut:'CUT',time:'じかん',pic:'がめん',draw:'がめん／え',act:'ないよう',note:'メモ',se:'おとなど',sec:'びょう／コマ',how:'ないよう・うごき・エフェクトなど',wish:'このえいぞうでつたえたいこと／やりたいこと',memo:'【メモ】'};
const G1={...G0,sheets:'まい目',group:['年','くみ','はん'],person:'名まえ：',staff:'名まえ：',name:'名まえ：',se:'音など'};
const G2={...G1,title:'絵コンテ',group:['年','組','はん'],person:'名前：',staff:'名前：',name:'名前：',no:'シーン番ごう',time:'時間',pic:'画めん',draw:'画めん／絵',act:'内よう',how:'内よう・うごき・エフェクトなど'};
const G3={...G2,work:'作品タイトル：',song:'使用予定曲：',no:'シーン番号',pic:'画面',draw:'画面／絵',se:'音など',sec:'秒／コマ',how:'内よう・動き・使用エフェクト等'};
const G4={...G3,name:'氏名：',wish:'このえいぞうで伝えたいこと／やりたいこと'};
const G5={...G4,act:'内容',note:'備考',how:'内容・アニメーション・使用エフェクト等',memo:'【備考】'};
const G6={...G5,group:['年','組','班'],staff:'担当者：',sheets:'枚目',se:'SE等',wish:'この映像で伝えたいこと／やりたいこと'};
const FREE={...G6,memo:'【備考欄】'};
export const WORDS={free:FREE,0:G0,1:G1,2:G2,3:G3,4:G4,5:G5,6:G6};
export const words=g=>WORDS[g];
