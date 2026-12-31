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
const FREE={title:'絵コンテ',project:'案件名',work:'作品名',person:'担当',group:'',date:'日付',cut:'CUT',in:'IN',out:'OUT',len:'尺',act:'演出・動き',sound:'音／SE',memo:'制作メモ',both:'音・メモ'};
const base={title:'絵コンテ',project:'イベント名',work:'作品名',person:'名前',group:'くみ',date:'日付',cut:'コマ',in:'開始',out:'終わり',len:'長さ',act:'絵・動き',sound:'音',memo:'メモ',both:'音・メモ'};
const G3={...base,date:'日づけ'},G2={...G3,work:'さくひん名',in:'はじめ',out:'おわり',act:'絵・うごき'},G1={...G2,title:'えコンテ',person:'名まえ',len:'ながさ',act:'え・うごき'};
const G0={...G1,project:'イベントのなまえ',work:'さくひんのなまえ',person:'なまえ',date:'ひづけ',sound:'おと',both:'おと・メモ'};
export const WORDS={free:FREE,0:G0,1:G1,2:G2,3:G3,4:base,5:base,6:base};
export const words=(g,tall)=>g==='free'&&tall?{...FREE,in:'開始',out:'終了'}:WORDS[g];
