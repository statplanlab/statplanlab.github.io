// StatPlanLab 06: finite-population estimation from SRS or independently sampled strata.
import {normInv,studentTCritical} from './engine.js';
const check=(x,msg)=>{if(!x)throw Error(msg)};
const int=(x,l,h)=>Number.isInteger(x)&&x>=l&&x<=h;
const conf=x=>check(Number.isFinite(x)&&x>=.8&&x<=.999,'Confianza 80–99,9% / Confidence 80–99.9%');
const kinds=['mean','proportion'];
export function numeric6(v){
 if(typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1e12)return v;
 if(typeof v==='string'&&/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?$/.test(v.trim())){
   const x=Number(v.trim().replace(',','.'));if(Number.isFinite(x)&&Math.abs(x)<=1e12)return x;
 }
 throw Error('Dato vacío o no numérico (sin separador de miles; |x| ≤ 10¹²) / Missing or nonnumeric value (no thousands separator; |x| ≤ 10¹²)');
}
export function estimate6({method,groups,kind='mean',confidence=.95}){
 conf(confidence);check(kinds.includes(kind)&&['srs','stratified','systematic'].includes(method),'Método inválido / Invalid method');
 check(Array.isArray(groups)&&groups.length>=1&&groups.length<=1000&&(method==='stratified'||groups.length===1),'Estratos inválidos / Invalid strata');
 const g=groups.map(({N,values})=>{
  check(int(N,1,100000)&&Array.isArray(values)&&int(values.length,1,N),'Tamaños inválidos / Invalid sizes');
  const y=values.map(numeric6),n=y.length;
  check(kind==='mean'||y.every(x=>x===0||x===1),'Proporción: solo 0 y 1 / Proportion: only 0 and 1');
  // Center first to avoid cancellation when the observations have a large common offset.
  const center=y[0],mean=center+y.reduce((s,x)=>s+(x-center),0)/n;
  const ss=y.reduce((s,x)=>s+(x-mean)**2,0);
  return {N,n,mean,ss,s2:n>1?ss/(n-1):null,w:N/n};
 });
 const N=g.reduce((s,h)=>s+h.N,0),n=g.reduce((s,h)=>s+h.n,0);
 check(N<=100000,'Marco máximo 100.000 / Maximum frame 100,000');
 const center=g[0].mean,estimate=center+g.reduce((s,h)=>s+h.N/N*(h.mean-center),0);
 const kishN=N*N/g.reduce((s,h)=>s+h.n*h.w*h.w,0),kishDeff=n/kishN;
 const out={N,n,estimate,total:N*estimate,kishN,kishDeff,groups:g.length,variance:null,se:null,df:null,critical:null,lower:null,upper:null,deff:null,srsVariance:null,margin:null,status:'ok'};
 if(n===N)return {...out,status:'census',variance:0,se:0,lower:estimate,upper:estimate,margin:0};
 if(method==='systematic')return {...out,status:'systematic'};
 if(g.some(h=>h.n===1&&h.N>1))return {...out,status:'singleton'};
 const variance=g.reduce((s,h)=>s+(h.n===h.N?0:(h.N/N)**2*(1-h.n/h.N)*h.s2/h.n),0);
 const df=g.reduce((s,h)=>s+(h.n<h.N?h.n-1:0),0),se=Math.sqrt(variance);
 // Unbiased estimator of finite-population S²: HT second moment minus bias-corrected squared mean.
 const cm=g.reduce((s,h)=>s+h.N/N*(h.ss/h.n+(h.mean-estimate)**2),0);
 const ref=(1-n/N)/n*N/(N-1)*(cm+variance);
 Object.assign(out,{variance,se,df,srsVariance:ref,deff:ref>0?variance/ref:null});
 if(variance===0)return {...out,status:'zero-variance'};
 const critical=studentTCritical({df,alpha:1-confidence,tails:2}),margin=critical*se;
 return {...out,critical,margin,lower:kind==='proportion'?Math.max(0,estimate-margin):estimate-margin,upper:kind==='proportion'?Math.min(1,estimate+margin):estimate+margin};
}
export function precision6({N=null,n,kind='proportion',p=.5,sd=1,confidence=.95,deff=1}){
 conf(confidence);check(kinds.includes(kind)&&int(n,1,10000000)&&(N===null||int(N,n,10000000)),'Tamaños inválidos / Invalid sizes');
 check(Number.isFinite(deff)&&deff>0&&deff<=100,'DEFF debe estar en (0,100] / DEFF must be in (0,100]');
 check(kind==='proportion'?Number.isFinite(p)&&p>0&&p<1:Number.isFinite(sd)&&sd>0&&sd<=1e12,'Variabilidad inválida / Invalid variability');
 const z=-normInv((1-confidence)/2),fpc=N===null?1:N===1?0:(N-n)/(N-1);
 const variance=(kind==='proportion'?p*(1-p):sd*sd)*fpc*deff/n;
 return {variance,se:Math.sqrt(variance),margin:z*Math.sqrt(variance),fpc,z,nominalEffectiveN:n/deff};
}
