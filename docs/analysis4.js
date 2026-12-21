// StatPlanLab stage 04: conditional 2x2 inference and sampling designs.
import {normCDF,sampleIndices} from './engine.js';
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const err=(es,en)=>es+' / '+en;
const MAX_SUPPORT=20000;
export function inference4({a,b,c,d,confidence=.95}){
 const v=[a,b,c,d];
 assert(v.every(x=>integer(x,0,1e9))&&v.reduce((s,x)=>s+x,0)<=1e9&&v.some(x=>x>0),err('Tabla inválida','Invalid table'));
 assert(Number.isFinite(confidence)&&confidence>=.5&&confidence<=.9999,err('Confianza inválida','Invalid confidence'));
 const n1=a+b,n2=c+d,m1=a+c,m2=b+d,N=n1+n2;
 if([n1,n2,m1,m2].some(x=>x===0))return {status:'empty-margin',pearson:null,exact:null};
 const expected=[n1*m1/N,n1*m2/N,n2*m1/N,n2*m2/N];
 const X2=v.reduce((s,o,i)=>s+(o-expected[i])**2/expected[i],0);
 const Y2=v.reduce((s,o,i)=>s+Math.max(0,Math.abs(o-expected[i])-.5)**2/expected[i],0);
 const pearson={statistic:X2,p:2*normCDF(-Math.sqrt(X2)),yates:Y2,pYates:2*normCDF(-Math.sqrt(Y2)),phi:Math.sqrt(X2/N),minExpected:Math.min(...expected)};
 const lo=Math.max(0,m1-n2),hi=Math.min(n1,m1),length=hi-lo+1,obs=a-lo;
 if(length>MAX_SUPPORT)return {status:'support-limit',pearson,exact:null,length};
 // Relative weights for the conditional noncentral hypergeometric distribution.
 const logw=new Float64Array(length);
 for(let i=1;i<length;i++){
  const x=lo+i-1;
  logw[i]=logw[i-1]+Math.log(n1-x)+Math.log(m1-x)-Math.log(x+1)-Math.log(n2-m1+x+1);
 }
 function evaluate(logOR,probabilityOrder=false){
  let max=-Infinity;
  for(let i=0;i<length;i++){const z=logw[i]+logOR*(i-obs);if(z>max)max=z;}
  let sum=0,left=0,right=0,mean=0,p=0;
  const cutoff=logw[obs]+Math.log1p(1e-7);
  for(let i=0;i<length;i++){
   const weight=Math.exp(logw[i]+logOR*(i-obs)-max);sum+=weight;mean+=(i-obs)*weight;
   if(i<=obs)left+=weight;if(i>=obs)right+=weight;
   if(probabilityOrder&&logw[i]<=cutoff)p+=weight;
  }
  return {left:left/sum,right:right/sum,mean:mean/sum,p:Math.min(1,p/sum)};
 }
 // Root of an increasing function of log odds. Exact boundary estimates are 0 or infinity.
 function root(f){
  let low=-1,high=1;
  while(f(low)>0&&low>-512)low*=2;
  while(f(high)<0&&high<512)high*=2;
  if(f(low)>0||f(high)<0)throw Error(err('Raíz fuera del rango numérico','Root outside numerical range'));
  for(let i=0;i<64;i++){let mid=(low+high)/2;if(f(mid)>=0)high=mid;else low=mid;}
  return Math.exp((low+high)/2);
 }
 const alpha=(1-confidence)/2;
 const estimate=obs===0?0:obs===length-1?null:root(x=>evaluate(x).mean);
 const lower=obs===0?0:root(x=>evaluate(x).right-alpha);
 const upper=obs===length-1?null:root(x=>alpha-evaluate(x).left);
 return {status:'ok',pearson,length,exact:{p:evaluate(0,true).p,estimate,lower,upper,estimateInfinite:estimate===null,upperInfinite:upper===null}};
}
function sizing(N,n,seed){
 assert(integer(N,1,100000)&&integer(n,1,N),err('Tamaño inválido; marco de hasta 100.000 filas','Invalid size; frame up to 100,000 rows'));
 assert(integer(seed,0,4294967295),err('Semilla inválida','Invalid seed'));
}
export function systematicFromOffset(N,n,R){
 assert(integer(N,1,100000)&&integer(n,1,N)&&integer(R,0,N-1),err('Inicio sistemático inválido','Invalid systematic start'));
 // Integer-phase equivalent of a fractional interval, exact first-order inclusion n/N.
 return Array.from({length:n},(_,j)=>Math.floor((R+j*N)/n));
}
export function systematic4(N,n,seed){
 sizing(N,n,seed);const offset=sampleIndices(N,1,seed)[0];
 return {indices:systematicFromOffset(N,n,offset),method:'systematic',offset,interval:N/n,probability:n/N,weight:N/n};
}
export function stratified4(labels,n,seed){
 assert(Array.isArray(labels),err('Estratos inválidos','Invalid strata'));
 const N=labels.length;sizing(N,n,seed);
 const groups=new Map();
 labels.forEach((value,i)=>{
  assert(['string','number','boolean'].includes(typeof value)&&!(typeof value==='string'&&!value.trim())&&(typeof value!=='number'||Number.isFinite(value)),err('Estrato vacío o inválido; revise el marco','Empty or invalid stratum; review the frame'));
  const key=JSON.stringify([typeof value,value]);if(!groups.has(key))groups.set(key,{label:value,rows:[]});groups.get(key).rows.push(i);
 });
 assert(groups.size<=1000,err('Máximo 1.000 estratos','Maximum 1,000 strata'));
 const a=[...groups.values()].map((g,i)=>({...g,order:i,N:g.rows.length,n:Math.floor(n*g.rows.length/N),remainder:(n*g.rows.length)%N,seed:(seed+Math.imul(i+1,0x9e3779b9))>>>0}));
 let rest=n-a.reduce((t,g)=>t+g.n,0);
 for(const g of [...a].sort((x,y)=>y.remainder-x.remainder||x.order-y.order)){if(rest<=0)break;g.n++;rest--;}
 assert(a.every(g=>g.n>0),err('Algún estrato queda sin muestra: aumente n o redefina estratos','A stratum has zero allocation: increase n or redefine strata'));
 const indices=[],pi=new Float64Array(N),weight=new Float64Array(N);
 for(const g of a){
  for(const i of g.rows){pi[i]=g.n/g.N;weight[i]=g.N/g.n;}
  indices.push(...sampleIndices(g.N,g.n,g.seed).map(j=>g.rows[j]));
 }
 return {method:'stratified',indices,pi,weight,strata:a.map(g=>({label:g.label,N:g.N,n:g.n,probability:g.n/g.N,weight:g.N/g.n,seed:g.seed}))};
}
