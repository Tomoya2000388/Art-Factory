// 数式の読み取り。文字列をJavaScriptとして実行することはなく、許可した変数・関数・演算子だけを解釈する。
// 結果はGLSLの式（GPU用）と、数値を計算する関数（CPU用）の2通りで取り出せる。
const FN={sin:1,cos:1,tan:1,asin:1,acos:1,atan:[1,2],sinh:1,cosh:1,tanh:1,exp:1,log:1,sqrt:1,abs:1,sign:1,floor:1,fract:1,min:2,max:2,mod:2,pow:2,step:2,mix:3,clamp:3,smoothstep:3,length:2};
const JS={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:(a,b)=>b===undefined?Math.atan(a):Math.atan2(a,b),sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,exp:x=>Math.exp(Math.min(x,60)),log:x=>Math.log(Math.max(x,1e-12)),sqrt:x=>Math.sqrt(Math.max(x,0)),abs:Math.abs,sign:Math.sign,floor:Math.floor,fract:x=>x-Math.floor(x),min:Math.min,max:Math.max,mod:(a,b)=>b?a-b*Math.floor(a/b):0,pow:(a,b)=>power(a,b),step:(a,b)=>b<a?0:1,mix:(a,b,t)=>a+(b-a)*t,clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),smoothstep:(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)},length:Math.hypot};
const power=(a,b)=>a<0&&Number.isInteger(b)?Math.pow(a,b):Math.pow(Math.max(a,0),b);
const CONST={pi:Math.PI,e:Math.E,tau:Math.PI*2};
// 式の中で使う補助関数。GPU側のシェーダーに入れておく
export const FORMULA_GLSL=`
float f_pow(float a,float b){float r=round(b);return a<0.&&abs(b-r)<1e-5?(mod(abs(r),2.)<.5?1.:-1.)*pow(-a,b):pow(max(a,0.),b);}
float f_div(float a,float b){return a/(abs(b)<1e-6?(b<0.?-1e-6:1e-6):b);}
float f_ok(float x){return isnan(x)||isinf(x)?0.:x;}
`;
export class FormulaError extends Error{}
const MAX_LEN=300,MAX_DEPTH=40,MAX_NODES=200;
export function parseFormula(text,vars){
 const src=String(text).trim();
 if(!src)throw new FormulaError('式が空です。');
 if(src.length>MAX_LEN)throw new FormulaError(`式が長すぎます（${MAX_LEN}文字まで）。`);
 const tokens=[],re=/\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)|([A-Za-z_][A-Za-z_0-9]*)|(\*\*|[-+*/^(),]))/y;
 while(re.lastIndex<src.length){const at=re.lastIndex,m=re.exec(src);if(!m){if(/^\s*$/.test(src.slice(at)))break;throw new FormulaError(`「${src.slice(at).trim()[0]}」は使えない文字です。`)}
  tokens.push(m[1]!==undefined?{n:Number(m[1])}:m[2]!==undefined?{id:m[2]}:{op:m[3]==='**'?'^':m[3]})}
 let i=0,depth=0,nodes=0;
 const peek=op=>tokens[i]?.op===op,take=op=>peek(op)&&(i++,true),need=op=>{if(!take(op))throw new FormulaError(`「${op}」が足りません。`)};
 const node=(n)=>{if(++nodes>MAX_NODES)throw new FormulaError('式が複雑すぎます。');return n};
 const deep=fn=>{if(++depth>MAX_DEPTH)throw new FormulaError('かっこが深すぎます。');const r=fn();depth--;return r};
 function sum(){return deep(()=>{let a=product();for(;;){if(take('+'))a=node({t:'+',a,b:product()});else if(take('-'))a=node({t:'-',a,b:product()});else return a}})}
 function product(){let a=unary();for(;;){if(take('*'))a=node({t:'*',a,b:unary()});else if(take('/'))a=node({t:'/',a,b:unary()});else if(tokens[i]&&(tokens[i].n!==undefined||tokens[i].id||peek('(')))a=node({t:'*',a,b:unary()});else return a}}
 function unary(){return deep(()=>{if(take('-'))return node({t:'neg',a:unary()});if(take('+'))return unary();const a=atom();if(take('^'))return node({t:'^',a,b:unary()});return a})}
 function atom(){
  const k=tokens[i++];if(!k)throw new FormulaError('式が途中で終わっています。');
  if(k.n!==undefined){if(!Number.isFinite(k.n))throw new FormulaError('数値が大きすぎます。');return node({t:'n',v:k.n})}
  if(k.op==='('){const a=sum();need(')');return a}
  if(k.id){
   if(Object.hasOwn(FN,k.id)&&peek('(')){need('(');const args=[sum()];while(take(','))args.push(sum());need(')');const n=[FN[k.id]].flat();if(!n.includes(args.length))throw new FormulaError(`${k.id} に渡す値は${n.join('か')}個です。`);return node({t:'f',f:k.id,args})}
   if(vars.includes(k.id))return node({t:'v',v:k.id});
   if(Object.hasOwn(CONST,k.id))return node({t:'n',v:CONST[k.id]});
   throw new FormulaError(`「${k.id}」は使えません。使える変数：${vars.join(' ')}`);
  }
  throw new FormulaError(`「${k.op}」の位置が正しくありません。`);
 }
 const tree=sum();if(i<tokens.length)throw new FormulaError(`「${tokens[i].op??tokens[i].id??tokens[i].n}」の位置が正しくありません。`);
 const num=v=>{const s=v.toPrecision(9).replace(/(\.\d*?)0+(?=e|$)/,'$1');return /[.e]/.test(s)?s:s+'.'};
 const glsl=(n,map)=>{switch(n.t){
  case 'n':return num(n.v);case 'v':return map[n.v]??n.v;case 'neg':return `(-${glsl(n.a,map)})`;
  case '^':if(n.b.t==='n'&&[2,3,4].includes(n.b.v)&&n.a.t==='v'){const x=glsl(n.a,map);return '('+Array(n.b.v).fill(x).join('*')+')'}return `f_pow(${glsl(n.a,map)},${glsl(n.b,map)})`;
  case '/':return `f_div(${glsl(n.a,map)},${glsl(n.b,map)})`;
  case 'f':{const a=n.args.map(x=>glsl(x,map));if(n.f==='pow')return `f_pow(${a})`;if(n.f==='length')return `length(vec2(${a}))`;if(n.f==='log')return `log(max(${a},1e-12))`;if(n.f==='sqrt')return `sqrt(max(${a},0.))`;if(n.f==='exp')return `exp(min(${a},60.))`;if(n.f==='asin'||n.f==='acos')return `${n.f}(clamp(${a},-1.,1.))`;return `${n.f}(${a})`}
  default:return `(${glsl(n.a,map)}${n.t}${glsl(n.b,map)})`}};
 const run=(n,s)=>{switch(n.t){
  case 'n':return n.v;case 'v':return s[n.v];case 'neg':return -run(n.a,s);case '+':return run(n.a,s)+run(n.b,s);case '-':return run(n.a,s)-run(n.b,s);case '*':return run(n.a,s)*run(n.b,s);
  case '/':{const b=run(n.b,s);return run(n.a,s)/(Math.abs(b)<1e-6?(b<0?-1e-6:1e-6):b)}case '^':return power(run(n.a,s),run(n.b,s));case 'f':return JS[n.f](...n.args.map(x=>run(x,s)))}};
 return {glsl:(map={})=>glsl(tree,map),eval:scope=>{const v=run(tree,scope);return Number.isFinite(v)?v:0}};
}
