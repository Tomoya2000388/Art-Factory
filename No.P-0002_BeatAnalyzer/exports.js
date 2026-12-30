// 書き出す中身を作る（文字列を返すだけ）。
import {events,frameOf,timecode,labelOf,FPS,outOf} from './model.js?v=1';
const source={beat:'grid',onset:'auto',manual:'manual'};
// 表計算ソフトで式として動いてしまう書き出しを防ぎ、必ず文字として入れる
const text=s=>{s=s.replace(/[\x00-\x1f\x7f]/g,' ');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
export function csv(p){
 const rows=events(p,true).map(e=>[e.t.toFixed(9),frameOf(e.t,p.edit.fps),timecode(e.t,p.edit.fps),e.bar??'',e.beat??'',e.type,e.down,text(labelOf(e)),text(source[e.type])].join(','));
 return '\ufeff'+['seconds,frame,timecode,bar,beat,markerType,isDownbeat,label,source',...rows].join('\r\n')+'\r\n';
}
export function timing(p){
 const [num,den]=FPS[p.edit.fps];
 return JSON.stringify({schemaType:'artfactory.beat-timing',schemaVersion:1,name:p.edit.name,sourceName:p.source.name,durationSeconds:p.source.duration,bpm:p.edit.bpm,beatsPerBar:p.edit.beats,fps:{num,den},range:{inSeconds:p.edit.in,outSeconds:outOf(p)},
  markers:events(p,true).map(e=>({timeSeconds:+e.t.toFixed(9),frame:frameOf(e.t,p.edit.fps),type:e.type,isDownbeat:e.down,bar:e.bar??null,beat:e.beat??null,label:labelOf(e),...(e.type==='onset'&&{strength:+e.s.toFixed(3),low:e.low})}))},null,1);
}
// After Effects用：決まったひな型に時刻とコメントだけを入れる。日本語はすべて \u の形にして、文字化けを防ぐ
const ascii=v=>JSON.stringify(v).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
export function jsx(p){
 const list=events(p,true).map(e=>[+e.t.toFixed(6),e.type==='beat'?(e.down?'BAR '+e.bar:e.bar?e.bar+'.'+e.beat:''):e.type==='onset'?'*':e.label]);
 return `// Art Factory / Beat Analyzer : After Effects marker script
(function () {
  var TITLE = "Beat Analyzer";
  var MARKS = [
${list.map(m=>'    '+ascii(m)).join(',\n')}
  ];
  var comp = app.project ? app.project.activeItem : null;
  if (!(comp instanceof CompItem)) { alert(${ascii('コンポジションを開いて選んでから、もう一度実行してください。')}, TITLE); return; }
  var layer = comp.selectedLayers.length === 1 ? comp.selectedLayers[0] : null;
  var target = layer ? layer.property("ADBE Marker") : comp.markerProperty;
  var offset = layer ? layer.startTime : 0;
  var scale = layer ? layer.stretch / 100 : 1;
  var where = layer ? ${ascii('レイヤー「')} + layer.name + ${ascii('」')} : ${ascii('コンポジション「')} + comp.name + ${ascii('」')};
  if (!confirm(where + ${ascii('に、最大')} + MARKS.length + ${ascii('個のマーカーを付けます。今あるマーカーは残します。')}, false, TITLE)) { return; }
  var used = {}, frames = [], byFrame = {}, i, f, t, added = 0, kept = 0, outside = 0;
  for (i = 1; i <= target.numKeys; i++) { used[Math.round(target.keyTime(i) * comp.frameRate)] = true; }
  for (i = 0; i < MARKS.length; i++) {
    t = offset + MARKS[i][0] * scale;
    if (t < 0 || t >= comp.duration) { outside++; continue; }
    f = Math.round(t * comp.frameRate);
    if (used[f]) { kept++; continue; }
    if (!byFrame[f]) { byFrame[f] = { time: f / comp.frameRate, notes: [] }; frames.push(f); }
    if (MARKS[i][1]) { byFrame[f].notes.push(MARKS[i][1]); }
  }
  app.beginUndoGroup(TITLE);
  try {
    for (i = 0; i < frames.length; i++) {
      target.setValueAtTime(byFrame[frames[i]].time, new MarkerValue(byFrame[frames[i]].notes.join(" / ")));
      added++;
    }
  } finally { app.endUndoGroup(); }
  alert(added + ${ascii('個のマーカーを付けました。')} + (kept ? "\\n" + ${ascii('すでにマーカーがあった所：')} + kept : "") + (outside ? "\\n" + ${ascii('コンポジションの長さの外：')} + outside : ""), TITLE);
})();
`;
}
