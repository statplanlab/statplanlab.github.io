// StatPlanLab 05: two independent groups, unequal allocation.
import {powerT,studentTCritical,normCDF,normInv} from './engine.js';
const assert=(ok,s)=>{if(!ok)throw Error(s)};
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const finite=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const epi=p=>['cohort5','casecontrol5'].includes(p.family);
const families=['t5','h5','cohort5','casecontrol5'];
export function allocation5(a,b){
 assert(int(a,1,20)&&int(b,1,20),'Razón: enteros 1–20 / Ratio: integers 1–20');
 let x=a,y=b;while(y){[x,y]=[y,x%y];}return [a/x,b/x];
}
function params(p){
 assert(families.includes(p.family)&&finite(p.alpha,.001,.2)&&[1,2].includes(p.tails),'Parámetros inválidos / Invalid parameters');
 if(epi(p)){
  assert(p.tails===2&&finite(p.p0,.0001,.9999)&&Number.isFinite(p.ratio)&&p.ratio>0,'Riesgo basal o razón inválidos / Invalid baseline or ratio');
  const p1=p.family==='cohort5'?p.p0*p.ratio:p.p0*p.ratio/(1-p.p0+p.p0*p.ratio);
  assert(finite(p1,.0001,.9999),'Proporción derivada fuera de rango / Implied proportion out of range');
  return p1;
 }
 assert(finite(p.effect,0,p.family==='h5'?Math.PI:4),'Efecto fuera de rango / Effect out of range');
}
export function evaluate5(p){
 const p1=params(p),{n1,n2,alpha,tails}=p;
 assert(int(n1,2,100000)&&int(n2,2,100000)&&n1+n2<=100000,'Tamaños: enteros ≥2; total ≤100000 / Sizes: integers ≥2; total ≤100000');
 const total=n1+n2,ne=1/(1/n1+1/n2);
 let power,critical,delta,df=null;
 if(p.family==='t5'){
  df=total-2;delta=p.effect*Math.sqrt(ne);critical=studentTCritical({df,alpha,tails});
  // Same df and noncentrality as a one-sample t model. This reuses the validated integrator.
  power=powerT({design:'one',n:df+1,d:delta/Math.sqrt(df+1),alpha,tails});
 }else if(p.family==='h5'){
  delta=p.effect*Math.sqrt(ne);critical=-normInv(alpha/tails);
  power=normCDF(delta-critical)+(tails===2?normCDF(-critical-delta):0);
 }else{
  const p0=p.p0,bar=(n1*p1+n2*p0)/total;
  critical=-normInv(alpha/2);
  const s0=Math.sqrt(bar*(1-bar)*(1/n1+1/n2)),s1=Math.sqrt(p1*(1-p1)/n1+p0*(1-p0)/n2),d=Math.abs(p1-p0);
  power=normCDF((d-critical*s0)/s1)+normCDF((-d-critical*s0)/s1);
 }
 return {power:Math.max(0,Math.min(1,power)),critical,delta:delta??null,df,n1,n2,total,p1:p1??null,ne};
}
function target(p){assert(finite(p.target,.001,.999)&&p.target>p.alpha,'Potencia objetivo inválida / Invalid target power');}
export function required5(p){
 const p1=params(p);target(p);
 assert(epi(p)?p1!==p.p0:p.effect>0,'Efecto no nulo requerido / Nonzero effect required');
 const [a,b]=allocation5(p.a,p.b),min=Math.max(Math.ceil(2/a),Math.ceil(2/b)),cap=Math.floor(100000/(a+b));
 const evalK=k=>evaluate5({...p,n1:a*k,n2:b*k});
 let lo=min,hi=min;if(evalK(min).power>=p.target)return {...evalK(min),a,b,k:min,min};
 while(hi<cap&&evalK(hi).power<p.target)hi=Math.min(cap,hi*2);
 assert(evalK(hi).power>=p.target,'Objetivo fuera del rango / Target outside range');
 while(hi-lo>1){const m=Math.floor((lo+hi)/2);if(evalK(m).power>=p.target)hi=m;else lo=m;}
 return {...evalK(hi),a,b,k:hi,min};
}
export function sensitivity5(p){
 assert(!epi(p),'Sensibilidad no disponible / Sensitivity unavailable');target(p);
 let lo=0,hi=p.family==='h5'?Math.PI:4;const pow=e=>evaluate5({...p,effect:e}).power;
 assert(pow(hi)>=p.target,'Objetivo fuera del rango de efectos / Target outside effect range');
 for(let i=0;i<53;i++){const m=(lo+hi)/2;if(pow(m)>=p.target)hi=m;else lo=m;}
 return hi;
}
