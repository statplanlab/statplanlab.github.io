// StatPlanLab 03: independent fixed-effect designs and epidemiological planning.
// Numerical range deliberately bounded. No external dependencies.
import {normCDF,normInv,powerT} from './engine.js';
const check=(q,msg)=>{if(!q)throw Error(msg)};
const int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
const clamp=x=>Math.max(0,Math.min(1,x));
const LMAX=10000,NMAX=100000;
function lg(z){
 const c=[676.5203681218851,-1259.1392167224028,771.3234287776531,-176.6150291621406,12.507343278686905,-.13857109526572012,9.984369578019572e-6,1.5056327351493116e-7];
 if(z<.5)return Math.log(Math.PI)-Math.log(Math.sin(Math.PI*z))-lg(1-z);
 z--;let x=.99999999999980993;for(let i=0;i<c.length;i++)x+=c[i]/(z+i+1);
 const t=z+7.5;return .5*Math.log(2*Math.PI)+(z+.5)*Math.log(t)-t+Math.log(x);
}
const eps=4e-14,tiny=1e-300;
function bf(a,b,x){
 let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap;if(Math.abs(d)<tiny)d=tiny;d=1/d;let h=d;
 for(let m=1;m<=10000;m++){
  let aa=m*(b-m)*x/((qam+2*m)*(a+2*m));d=1+aa*d;if(Math.abs(d)<tiny)d=tiny;c=1+aa/c;if(Math.abs(c)<tiny)c=tiny;d=1/d;h*=d*c;
  aa=-(a+m)*(qab+m)*x/((a+2*m)*(qap+2*m));d=1+aa*d;if(Math.abs(d)<tiny)d=tiny;c=1+aa/c;if(Math.abs(c)<tiny)c=tiny;d=1/d;let del=d*c;h*=del;if(Math.abs(del-1)<eps)return h;
 }throw Error('Beta: no convergence / sin convergencia.');
}
function ib(a,b,x){
 if(x<=0)return 0;if(x>=1)return 1;
 let k=Math.exp(lg(a+b)-lg(a)-lg(b)+a*Math.log(x)+b*Math.log1p(-x));
 return clamp(x<(a+1)/(a+b+2)?k*bf(a,b,x)/a:1-k*bf(b,a,1-x)/b);
}
function gq(a,x){
 if(x<=0)return 1;
 const k=Math.exp(a*Math.log(x)-x-lg(a));
 if(x<a+1){
  let s=1/a,t=s;for(let j=1;j<=100000;j++){t*=x/(a+j);s+=t;if(Math.abs(t)<=Math.abs(s)*eps)return clamp(1-k*s);}
 }else{
  let b=x+1-a,c=1/tiny,d=1/b,h=d;
  for(let i=1;i<=100000;i++){let an=-i*(i-a);b+=2;d=an*d+b;if(Math.abs(d)<tiny)d=tiny;c=b+an/c;if(Math.abs(c)<tiny)c=tiny;d=1/d;let del=d*c;h*=del;if(Math.abs(del-1)<eps)return clamp(k*h);}
 }throw Error('Gamma: no convergence / sin convergencia.');
}
function mixture(lambda,tail){
 if(lambda===0)return tail(0);
 check(lambda>=0&&lambda<=LMAX,'Noncentrality exceeds 10000 / No centralidad supera 10000.');
 const mu=lambda/2,j0=Math.floor(mu),p0=Math.exp(-mu+j0*Math.log(mu)-lg(j0+1));
 let sum=p0*tail(j0),mass=p0,p=p0;
 for(let j=j0-1;j>=0;j--){p*= (j+1)/mu;sum+=p*tail(j);mass+=p;if(j<mu-14*Math.sqrt(mu+1)-20)break;}
 p=p0;
 for(let j=j0+1;j<=Math.ceil(mu+14*Math.sqrt(mu+1)+20);j++){p*=mu/j;sum+=p*tail(j);mass+=p;}
 check(Math.abs(mass-1)<1e-9,'Poisson mixture: numerical mass error / error de masa numérica.');
 return clamp(sum/mass);
}
export function fTail(x,d1,d2,lambda=0){return mixture(lambda,j=>ib(d2/2,d1/2+j,d2/(d2+d1*x)))}
export function chiTail(x,df,lambda=0){return mixture(lambda,j=>gq(df/2+j,x/2))}
function quantile(tail,alpha){let lo=0,hi=1;while(tail(hi)>alpha){hi*=2;check(hi<1e12,'Critical value outside range / valor crítico fuera de rango.');}for(let i=0;i<80;i++){let mid=(lo+hi)/2;if(tail(mid)>alpha)lo=mid;else hi=mid;}return (lo+hi)/2;}
export function minimum3(p){
 if(p.family==='anova'){check(int(p.groups,2,30),'Groups: 2–30 / Grupos: 2–30.');return 2*p.groups;}
 if(p.family==='regression'){check(int(p.predictors,1,30)&&int(p.tested,1,p.predictors),'Predictors: 1–30; tested ≤ total / Predictores: 1–30; evaluados ≤ total.');return p.predictors+2;}
 if(p.family==='chi'){check(int(p.df,1,100),'Degrees of freedom: 1–100 / Grados de libertad: 1–100.');return 2;}
 if(p.family==='cohort'||p.family==='casecontrol')return 4;
 if(p.family==='t-sensitivity')return 2;
 throw Error('Unknown family / Familia desconocida.');
}
const step3=p=>p.family==='anova'?p.groups:p.family==='cohort'||p.family==='casecontrol'?2:1;
function basics(p){
 const min=minimum3(p); check(Number.isFinite(p.alpha)&&p.alpha>=.001&&p.alpha<=.2,'Alpha: 0.001–0.2 / Alfa: 0,001–0,2.');
 check(int(p.n,min,NMAX)&&p.n%step3(p)===0,'Invalid sample size or allocation / Tamaño o asignación no válidos.');return min;
}
export function epiProportions(p){
 check(Number.isFinite(p.p0)&&p.p0>0&&p.p0<1&&Number.isFinite(p.ratio)&&p.ratio>0,'Baseline proportion and ratio must be valid / Proporción basal y razón válidas.');
 const p1=p.family==='cohort'?p.p0*p.ratio:p.p0*p.ratio/(1-p.p0+p.p0*p.ratio);
 check(p1>0&&p1<1,'Implied proportion outside (0,1) / Proporción derivada fuera de (0,1).');
 return [p.p0,p1];
}
export function evaluate3(p){
 basics(p);
 if(p.family==='cohort'||p.family==='casecontrol'){
  const [p0,p1]=epiProportions(p),bar=(p0+p1)/2,n=p.n/2,z=-normInv(p.alpha/2),s0=Math.sqrt(2*bar*(1-bar)/n),s1=Math.sqrt((p0*(1-p0)+p1*(1-p1))/n),d=Math.abs(p1-p0),c=z*s0;
  return {power:clamp(normCDF((d-c)/s1)+normCDF((-d-c)/s1)),critical:z,p0,p1,perGroup:n,method:'pooled-normal'};
 }
 if(p.family==='t-sensitivity'){
  check(['independent','paired','one'].includes(p.design)&&[1,2].includes(p.tails),'Invalid t design / Diseño t inválido.');
  check(Number.isFinite(p.effect)&&p.effect>=0&&p.effect<=4,'Effect d: 0–4 / Efecto d: 0–4.');
  return {power:powerT({design:p.design,n:p.n,d:p.effect,alpha:p.alpha,tails:p.tails}),method:'noncentral-t'};
 }
 check(Number.isFinite(p.effect)&&p.effect>=0&&p.effect<=2,'Effect: 0–2 / Efecto: 0–2.');
 const lambda=p.n*(p.family==='regression'?p.effect:p.effect*p.effect);
 check(lambda<=LMAX,'Noncentrality exceeds 10000 / No centralidad supera 10000.');
 if(p.family==='chi'){const critical=quantile(x=>chiTail(x,p.df),p.alpha);return {power:chiTail(critical,p.df,lambda),critical,lambda,df1:p.df,method:'noncentral-chi-square'};}
 const df1=p.family==='anova'?p.groups-1:p.tested,df2=p.family==='anova'?p.n-p.groups:p.n-p.predictors-1;
 const critical=quantile(x=>fTail(x,df1,df2),p.alpha);
 return {power:fTail(critical,df1,df2,lambda),critical,lambda,df1,df2,method:'noncentral-F'};
}
export function required3(p){
 const min=minimum3(p),step=step3(p);
 check(Number.isFinite(p.target)&&p.target>p.alpha&&p.target<=.999,'Target must exceed alpha and be ≤ 99.9% / Potencia objetivo superior a alfa y ≤ 99,9%.');
 const epi=p.family==='cohort'||p.family==='casecontrol';
 const mult=epi?0:p.family==='regression'?p.effect:p.effect*p.effect;
 if(epi){const [a,b]=epiProportions(p);check(a!==b,'Nonzero difference required / Diferencia no nula requerida.');}
 else check(mult>0,'Nonzero effect required / Efecto no nulo requerido.');
 const cap=Math.floor(Math.min(NMAX,epi?NMAX:LMAX/mult)/step);
 let lo=min/step,hi=lo;
 const pow=i=>evaluate3({...p,n:i*step}).power;
 check(cap>=lo,'No feasible size / Sin tamaño factible.');
 if(pow(lo)>=p.target)return min;
 while(hi<cap&&pow(hi)<p.target)hi=Math.min(cap,hi*2);
 check(pow(hi)>=p.target,'Target outside supported range / Objetivo fuera del rango admitido.');
 while(hi-lo>1){const m=Math.floor((lo+hi)/2);if(pow(m)>=p.target)hi=m;else lo=m;}
 return hi*step;
}
export function sensitivity3(p){
 check(!['cohort','casecontrol'].includes(p.family),'Sensitivity unavailable for this family / Sensibilidad no disponible.');
 basics(p);check(Number.isFinite(p.target)&&p.target>p.alpha&&p.target<=.999,'Invalid target power / Potencia objetivo inválida.');
 let lo=0,cap=p.family==='t-sensitivity'?4:Math.min(2,p.family==='regression'?LMAX/p.n:Math.sqrt(LMAX/p.n));
 let hi=Math.min(.1,cap);const pow=effect=>evaluate3({...p,effect}).power;
 while(hi<cap&&pow(hi)<p.target)hi=Math.min(cap,hi*2);
 check(pow(hi)>=p.target,'Target outside supported effect range / Objetivo fuera del rango de efectos.');
 for(let i=0;i<52;i++){const m=(lo+hi)/2;if(pow(m)>=p.target)hi=m;else lo=m;}
 return hi;
}
