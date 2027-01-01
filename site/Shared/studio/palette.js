// Shared, page-local color editor for Art Factory Studio.
export function normalizeHex(value){
 const s=String(value).trim().replace(/^#/,'');
 if(/^[0-9a-f]{3}$/i.test(s))return '#'+[...s].map(c=>c+c).join('').toUpperCase();
 if(/^[0-9a-f]{6}$/i.test(s))return '#'+s.toUpperCase();
 return null;
}
export function hexToRgb(value){
 const hex=normalizeHex(value);
 if(!hex)throw new TypeError('Invalid hex color: '+value);
 return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
}
export function samplePalette(rgb,t){
 if(!rgb.length)throw new TypeError('Palette must have at least one color');
 if(rgb.length===1)return rgb[0].slice();
 const p=Math.max(0,Math.min(1,t))*(rgb.length-1);
 const i=Math.min(rgb.length-2,Math.floor(p)),f=p-i;
 return rgb[i].map((v,c)=>Math.round(v+(rgb[i+1][c]-v)*f));
}
export function applyGradient(gradient,colors){
 if(!colors.length)throw new TypeError('Palette must have at least one color');
 if(colors.length===1){gradient.addColorStop(0,colors[0]);gradient.addColorStop(1,colors[0]);return gradient}
 colors.forEach((c,i)=>gradient.addColorStop(i/(colors.length-1),c));
 return gradient;
}
function node(tag,cls,text){
 const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;
}
function action(text,label,onClick){
 const b=node('button','af-palette-action',text);b.type='button';b.setAttribute('aria-label',label);b.title=label;b.addEventListener('click',onClick);return b;
}
export function bindPalette(id,{colors,label='作品の配色',max=6,onChange=()=>{},presets=[]}){
 const root=typeof id==='string'?document.getElementById(id):id;
 if(!root)throw new Error('Palette container not found: '+id);
 if(!Number.isInteger(max)||max<1||max>32)throw new RangeError('Palette max must be 1–32');
 function normalizeList(values){
  if(!Array.isArray(values)||values.length<1||values.length>max)throw new RangeError('Palette must have 1–'+max+' colors');
  const result=values.map(normalizeHex);
  if(result.some(c=>!c))throw new TypeError('Invalid palette color');
  return result;
 }
 let values=normalizeList(colors);
 const notify=()=>onChange(values.slice());
 function render(){
  while(root.firstChild)root.removeChild(root.firstChild);root.classList.add('af-palette');
  const title=node('div','af-row'),name=node('span','',label),count=node('output','af-palette-count',values.length+' / '+max);
  title.append(name);if(max>1)title.append(count);root.append(title);
  const list=node('div','af-palette-list');root.append(list);
  const status=node('p','af-palette-error');status.setAttribute('role','status');status.id=root.id+'-error';root.append(status);
  values.forEach((color,i)=>{
   const row=node('div','af-palette-row'),picker=node('input','af-palette-swatch'),hex=node('input','af-palette-hex');
   picker.type='color';picker.value=color;picker.setAttribute('aria-label',label+' '+(i+1)+' カラーピッカー');
   hex.type='text';hex.value=color;hex.maxLength=7;hex.placeholder='#RRGGBB';hex.autocomplete='off';hex.spellcheck=false;hex.setAttribute('aria-label',label+' '+(i+1)+' カラーコード');hex.setAttribute('aria-describedby',status.id);
   const valid=(next,canonical)=>{
    const wasChanged=values[i]!==next;values[i]=next;picker.value=next;
    if(canonical)hex.value=next;
    hex.removeAttribute('aria-invalid');status.textContent='';
    if(wasChanged)notify();
   };
   function commit(){
    const next=normalizeHex(hex.value);
    if(next)valid(next,true);
    else{hex.setAttribute('aria-invalid','true');status.textContent='有効なHEXカラーコードを入力してください（例：#FF6600）。'}
   }
   picker.addEventListener('input',()=>{const next=normalizeHex(picker.value);if(next)valid(next,true)});
   picker.addEventListener('change',()=>{const next=normalizeHex(picker.value);if(next)valid(next,true)});
   hex.addEventListener('input',()=>{
    const clean=hex.value.trim().replace(/^#/,'');
    if(/^[0-9a-f]{6}$/i.test(clean))valid(normalizeHex(clean),false);
    else{hex.removeAttribute('aria-invalid');status.textContent=''}
   });
   hex.addEventListener('blur',commit);
   hex.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();e.stopPropagation();commit()}
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hex.value=values[i];hex.removeAttribute('aria-invalid');status.textContent=''}
   });
   row.append(picker,hex);
   if(max>1){
    const move=delta=>{const j=i+delta;if(j<0||j>=values.length)return;[values[i],values[j]]=[values[j],values[i]];render();notify()};
    const up=action('↑',label+' '+(i+1)+' を上へ',()=>move(-1));up.disabled=i===0;
    const down=action('↓',label+' '+(i+1)+' を下へ',()=>move(1));down.disabled=i===values.length-1;
    const remove=action('−',label+' '+(i+1)+' を削除',()=>{if(values.length<=1)return;values.splice(i,1);render();notify()});remove.disabled=values.length<=1;
    row.append(up,down,remove);
   }
   list.append(row);
  });
  if(max>1){
   const buttons=node('div','af-palette-actions');
   const add=action('＋ 色を追加','色を追加',()=>{if(values.length>=max)return;values.push(values[values.length-1]);render();notify()});add.disabled=values.length>=max;
   const reverse=action('⇅ 順序を反転','順序を反転',()=>{values.reverse();render();notify()});reverse.disabled=values.length<2;buttons.append(add,reverse);root.append(buttons);
  }
  if(presets.length){
   const buttons=node('div','af-palette-actions af-palette-presets');
   for(const preset of presets){
    const b=action(preset.label,preset.label,()=>{values=normalizeList(preset.colors);render();notify()});
    buttons.append(b);
   }
   root.append(buttons);
  }
 }
 render();notify();
 return {get:()=>values.slice(),set(next){values=normalizeList(next);render();notify()}};
}
export function bindColor(id,{value,label='背景色',onChange=()=>{},presets=[]}){
 return bindPalette(id,{colors:[value],label,max:1,onChange:values=>onChange(values[0]),presets:presets.map(p=>({label:p.label,colors:[p.value]}))});
}
