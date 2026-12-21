const finite=(x,name)=>{if(!Number.isFinite(x))throw Error(name+' debe ser numérico.');return x};
const prob=(x,name)=>{finite(x,name);if(x<=0||x>=1)throw Error(name+' debe estar entre 0 y 1 (sin extremos).');return x};
const integer=(x,name,min=1)=>{finite(x,name);if(!Number.isSafeInteger(x)||x<min)throw Error(name+' debe ser un entero ≥ '+min+'.');return x};
// Normal tail from the regularized incomplete gamma function at a = 1/2.
// Evaluate the small tail directly (series for small argument, continued fraction otherwise).
const NORMAL_TOL=2*Number.EPSILON, CF_MIN=1e-300;
function positiveNormalTail(x){
  if(x===0)return .5;
  if(x===Infinity||x>=40)return 0;
  if(!Number.isFinite(x))return NaN;
  const y=x*x/2;
  if(y===0)return .5;
  const factor=Math.exp(-y+.5*Math.log(y)-.5*Math.log(Math.PI));
  if(y<1.5){
    let term=2,sum=2;
    for(let k=1;k<10000;k++){
      term*=y/(k+.5);sum+=term;
      if(Math.abs(term)<=Math.abs(sum)*NORMAL_TOL)return Math.max(0,Math.min(.5,.5*(1-factor*sum)));
    }
  }else{
    let b=y+.5,c=1/CF_MIN,d=1/b,h=d;
    for(let k=1;k<10000;k++){
      const a=-k*(k-.5);b+=2;
      d=a*d+b;if(Math.abs(d)<CF_MIN)d=CF_MIN;
      c=b+a/c;if(Math.abs(c)<CF_MIN)c=CF_MIN;
      d=1/d;const step=d*c;h*=step;
      if(Math.abs(step-1)<=NORMAL_TOL)return Math.max(0,Math.min(.5,.5*factor*h));
    }
  }
  throw Error('Convergencia numérica no alcanzada.');
}
export function normCDF(x){const q=positiveNormalTail(Math.abs(x));return x<0?q:1-q}
function normalSF(x){const q=positiveNormalTail(Math.abs(x));return x<0?1-q:q}
export function normInv(p){
  prob(p,'Probabilidad');if(p===.5)return 0;
  const q=p<.5?p:1-p;let lo=0,hi=40;
  for(let i=0;i<80;i++){
    const mid=lo+(hi-lo)/2;
    if(mid===lo||mid===hi)break;
    if(positiveNormalTail(mid)>q)lo=mid;else hi=mid;
  }
  const z=lo+(hi-lo)/2;return p<.5?-z:z;
}
const oneOf=(x,choices,message)=>{if(!choices.includes(x))throw Error(message)};
function powerOptions(design,tails){
 oneOf(design,['independent','one','paired'],'Diseño de potencia no válido.');
 oneOf(tails,[1,2],'Número de colas no válido.');
}
export function sampleSize({N=null,confidence=.95,margin=.05,p=.5,deff=1,response=1,kind='proportion',sd=1}){
 oneOf(kind,['proportion','mean'],'Tipo de estimación no válido.');
 prob(confidence,'Confianza');finite(margin,'Margen');if(margin<=0||(kind==='proportion'&&margin>=1))throw Error('Margen de error no válido.');if(kind==='proportion')prob(p,'Proporción');else if(!Number.isFinite(sd)||sd<=0)throw Error('Desviación estándar positiva requerida.');
 if(N!==null)integer(N,'Población');if(!Number.isFinite(deff)||deff<1)throw Error('Efecto de diseño ≥ 1.');if(!Number.isFinite(response)||response<=0||response>1)throw Error('Respuesta entre 0 y 100%.');
 const z=-normInv((1-confidence)/2),variance=kind==='proportion'?p*(1-p):sd*sd,n0=z*z*variance/(margin*margin),adjusted=n0*deff,corrected=N===null?adjusted:adjusted/(1+(adjusted-1)/N),n=Math.max(1,Math.ceil(corrected)),invite=Math.ceil(n/response);
 if(!Number.isSafeInteger(n)||!Number.isSafeInteger(invite))throw Error('Resultado fuera del rango del prototipo.');return {n,z,n0,invite,corrected,feasible:N===null||invite<=N};
}
export function effectIndependent({m1,m2,s1,s2,n1,n2}){[m1,m2,s1,s2].forEach(x=>finite(x,'Estadístico'));integer(n1,'n₁',2);integer(n2,'n₂',2);if(s1<0||s2<0)throw Error('Desviaciones estándar no negativas.');const df=n1+n2-2,pooled=Math.sqrt(((n1-1)*s1*s1+(n2-1)*s2*s2)/df);if(!(pooled>0&&Number.isFinite(pooled)))throw Error('DE combinada positiva requerida.');const d=(m1-m2)/pooled;return {d,g:d*(1-3/(4*df-1)),glass:s2>0?(m1-m2)/s2:null,pooled}}
export function effectPaired({m1,m2,s1,s2,r,n}){integer(n,'Pares',2);[m1,m2,s1,s2,r].forEach(x=>finite(x,'Estadístico'));if(s1<0||s2<0||r<-1||r>1)throw Error('DE no negativas y correlación entre −1 y 1.');const variance=s1*s1+s2*s2-2*r*s1*s2;if(variance<=0)throw Error('Varianza de diferencias positiva requerida.');const dz=(m1-m2)/Math.sqrt(variance),dav=(m1-m2)/((s1+s2)/2),drms=(m1-m2)/Math.sqrt((s1*s1+s2*s2)/2);return {dz,dav,drms,gz:dz*(1-3/(4*(n-1)-1))}}
export function powerNormal({d,n,alpha=.05,tails=2,design='independent'}){powerOptions(design,tails);finite(d,'Efecto');integer(n,'Tamaño',2);prob(alpha,'α');const delta=Math.abs(d)*Math.sqrt(design==='independent'?n/2:n),z=-normInv(alpha/tails);return Math.max(0,Math.min(1,normalSF(z-delta)+(tails===2?normCDF(-z-delta):0)))}
export function requiredN({d,target=.8,alpha=.05,tails=2,design='independent'}){powerOptions(design,tails);prob(target,'Potencia');prob(alpha,'α');if(target<=alpha)throw Error('Potencia objetivo debe superar α.');if(!Number.isFinite(d)||Math.abs(d)<=0)throw Error('Efecto distinto de cero requerido.');let lo=2,hi=2;while(powerNormal({d,n:hi,alpha,tails,design})<target){if(hi===10000000)throw Error('Fuera de rango.');hi=Math.min(10000000,hi*2)}while(lo<hi){const mid=Math.floor((lo+hi)/2);if(powerNormal({d,n:mid,alpha,tails,design})>=target)hi=mid;else lo=mid+1}return lo}
export function sampleIndices(N,n,seed){integer(N,'Población');integer(n,'Muestra');if(n>N)throw Error('La muestra excede el marco elegible.');if(N>=4294967296)throw Error('Marco demasiado grande.');if(!Number.isSafeInteger(seed)||seed<0||seed>4294967295)throw Error('Semilla: entero de 0 a 4294967295.');let s=seed>>>0;function next(){s=(s+0x9e3779b9)>>>0;let x=s;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);return (x^(x>>>15))>>>0}function uniform(m){const limit=Math.floor(4294967296/m)*m;let x;do{x=next()}while(x>=limit);return x%m}const a=Array.from({length:N},(_,i)=>i);for(let i=0;i<n;i++){let j=i+uniform(N-i);[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,n)}
export function epi2x2(a,b,c,d){[a,b,c,d].forEach(x=>integer(x,'Frecuencia',0));if(!(a+b>0&&c+d>0))throw Error('Ambos grupos requieren observaciones.');let r1=a/(a+b),r0=c/(c+d);return {r1,r0,rd:r1-r0,rr:r0>0?r1/r0:null,or:b*c>0?a*d/(b*c):null}}

// Exact t-test model evaluated numerically (conditional normal over independent chi).
// See R stats documentation, TDist and power.t.test. No remote service or simulation.
// The permitted n is bounded so that the numerical domain remains explicit.
const T_MAX_N=10000000, T_MIN_ALPHA=.0001, T_MAX_ALPHA=.9999;
const tCache=new Map();
function stirlingCorrection(a){
 const inv=1/a,s=inv*inv;
 return inv*(1/12+s*(-1/360+s*(1/1260+s*(-1/1680+s*(1/1188+s*(-691/360360+s/156))))));
}
function logGammaHalf(x){
 // df/2 is an integer or half integer. Small values use exact recurrence.
 if(x>=8)return (x-.5)*Math.log(x)-x+.5*Math.log(2*Math.PI)+stirlingCorrection(x);
 let z=x,ans=0;
 while(z>1){z-=1;ans+=Math.log(z);}
 return ans+(z===.5?.5*Math.log(Math.PI):0);
}
function logBetaHalf(a){
 if(a<8)return logGammaHalf(a)+.5*Math.log(Math.PI)-logGammaHalf(a+.5);
 const ratio=.5*Math.log(a)+a*Math.log1p(.5/a)-.5+stirlingCorrection(a+.5)-stirlingCorrection(a);
 return .5*Math.log(Math.PI)-ratio;
}
function betaFraction(a,b,x){
 // Modified Lentz evaluation of the standard incomplete-beta fraction.
 let d=1-(a+b)*x/(a+1);
 if(Math.abs(d)<CF_MIN)d=CF_MIN;
 d=1/d;let c=1,h=d;
 const upd=co=>{d=1+co*d;if(Math.abs(d)<CF_MIN)d=CF_MIN;c=1+co/c;if(Math.abs(c)<CF_MIN)c=CF_MIN;d=1/d;return d*c};
 for(let m=1;m<=10000;m++){
  const mm=2*m;
  h*=upd(m*(b-m)*x/((a+mm-1)*(a+mm)));
  const f=upd(-(a+m)*(a+b+m)*x/((a+mm)*(a+mm+1)));
  h*=f;
  if(Math.abs(f-1)<=8*Number.EPSILON)return h;
 }
 throw Error('Convergencia numérica no alcanzada.');
}
function centralTTailPositive(t,df){
 if(t===0)return .5;
 const a=df/2,b=.5;
 const y=t*t/(df+t*t),x=df/(df+t*t);
 if(x===0)return 0;
 if(y===0)return .5;
 const front=Math.exp(a*(x<.5?Math.log(x):Math.log1p(-y))+b*Math.log(y)-logBetaHalf(a));
 // Compute the beta probability from the numerically favorable side.
 const ib=x<(a+1)/(a+b+2)?front*betaFraction(a,b,x)/a:1-front*betaFraction(b,a,y)/b;
 return .5*Math.max(0,Math.min(1,ib));
}
export function studentTCritical({df,alpha=.05,tails=2}){
 integer(df,'Grados de libertad');oneOf(tails,[1,2],'Número de colas no válido.');
 if(df>2*T_MAX_N||!Number.isFinite(alpha)||alpha<T_MIN_ALPHA||alpha>T_MAX_ALPHA)throw Error('Parámetros fuera del rango del método t.');
 const key=df+'|'+alpha+'|'+tails;
 if(tCache.has(key))return tCache.get(key);
 const tail=alpha/tails;
 let z=0;
 if(tail!==.5){
  const q=Math.min(tail,1-tail);
  let lo=0,hi=1;
  while(centralTTailPositive(hi,df)>q){hi*=2;if(hi>1e6)throw Error('Parámetros fuera del rango del método t.');}
  for(let i=0;i<60;i++){const mid=lo+(hi-lo)/2;if(mid===lo||mid===hi)break;if(centralTTailPositive(mid,df)>q)lo=mid;else hi=mid;}
  z=(lo+(hi-lo)/2)*(tail>.5?-1:1);
 }
 if(tCache.size>=512)tCache.clear();
 tCache.set(key,z);return z;
}
function log1pmx(t){
 if(Math.abs(t)>=.01)return Math.log1p(t)-t;
 // log(1+t)-t, evaluated without subtraction near zero.
 let term=-t*t/2,sum=term;
 for(let k=3;k<30;k++){term*=-t*(k-1)/k;sum+=term;if(Math.abs(term)<=Number.EPSILON*Math.abs(sum))break;}
 return sum;
}
function chiModeLogDensity(df){
 if(df===1)return .5*Math.log(2/Math.PI);
 const a=df/2;
 if(a>=8)return (a-.5)*Math.log1p(-.5/a)+.5-.5*Math.log(Math.PI)-stirlingCorrection(a);
 const m=Math.sqrt(df-1);
 return (df-1)*Math.log(m)-m*m/2-(a-1)*Math.log(2)-logGammaHalf(a);
}
function gaussLegendre(order){
 const nodes=[],weights=[];
 for(let j=1;j<=order;j++){
  let x=Math.cos(Math.PI*(j-.25)/(order+.5)),derivative=0;
  for(let iter=0;iter<30;iter++){
   let p0=1,p1=x;
   for(let k=2;k<=order;k++){const p=((2*k-1)*x*p1-(k-1)*p0)/k;p0=p1;p1=p;}
   derivative=order*(x*p1-p0)/(x*x-1);
   const next=x-p1/derivative;
   if(Math.abs(next-x)<=2*Number.EPSILON){x=next;break;}
   x=next;
  }
  let p0=1,p1=x;
  for(let k=2;k<=order;k++){const p=((2*k-1)*x*p1-(k-1)*p0)/k;p0=p1;p1=p;}
  derivative=order*(x*p1-p0)/(x*x-1);
  nodes.push(x);weights.push(2/((1-x*x)*derivative*derivative));
 }
 return {nodes,weights};
}
const T_QUAD=gaussLegendre(16);
function conditionalTPower(df,critical,delta,tails){
 const mode=Math.sqrt(df-1),logMode=chiModeLogDensity(df);
 const lower=-Math.min(mode,14),upper=14,scale=critical/Math.sqrt(df);
 // Partition the domain into small intervals and put extra breakpoints near
 // sharp conditional-normal transitions (especially df=1 and very small alpha).
 const parts=[lower,upper];
 for(let x=lower+.75;x<upper;x+=.75)parts.push(x);
 if(scale!==0){
   for(const signedDelta of tails===2?[delta,-delta]:[delta]){
    const center=signedDelta/scale-mode,w=1/Math.abs(scale);
    for(const k of [-12,-8,-4,-2,-1,0,1,2,4,8,12]){
     const u=center+k*w;if(u>lower&&u<upper)parts.push(u);
    }
   }
 }
 parts.sort((a,b)=>a-b);
 let sum=0;
 for(let j=1;j<parts.length;j++){
  const half=(parts[j]-parts[j-1])/2;
  if(!(half>0))continue;
  const mid=parts[j-1]+half;
  let subtotal=0;
  for(let k=0;k<T_QUAD.nodes.length;k++){
   const u=mid+half*T_QUAD.nodes[k],x=mode+u;
   if(x<=0&&df>1)continue;
   const ld=df===1?logMode-.5*x*x:logMode+(df-1)*log1pmx(u/mode)-.5*u*u;
   const density=Math.exp(ld);
   if(density===0)continue;
   const prob=normalSF(scale*x-delta)+(tails===2?normalSF(scale*x+delta):0);
   subtotal+=T_QUAD.weights[k]*density*prob;
  }
  sum+=half*subtotal;
 }
 if(!Number.isFinite(sum)||sum< -1e-9||sum>1+1e-9)throw Error('Convergencia numérica no alcanzada.');
 return Math.max(0,Math.min(1,sum));
}
export function powerT({d,n,alpha=.05,tails=2,design='independent'}){
 powerOptions(design,tails);finite(d,'Efecto');integer(n,'Tamaño',2);
 if(n>T_MAX_N||!Number.isFinite(alpha)||alpha<T_MIN_ALPHA||alpha>T_MAX_ALPHA)throw Error('Parámetros fuera del rango del método t.');
 const df=design==='independent'?2*n-2:n-1;
 const delta=Math.abs(d)*Math.sqrt(design==='independent'?n/2:n);
 if(!Number.isFinite(delta))throw Error('Parámetros fuera del rango del método t.');
 if(delta===0)return alpha;
 const critical=studentTCritical({df,alpha,tails});
 return conditionalTPower(df,critical,delta,tails);
}
export function requiredNT({d,target=.8,alpha=.05,tails=2,design='independent'}){
 powerOptions(design,tails);prob(target,'Potencia');
 if(!Number.isFinite(alpha)||alpha<T_MIN_ALPHA||alpha>T_MAX_ALPHA)throw Error('Parámetros fuera del rango del método t.');
 if(target<=alpha)throw Error('Potencia objetivo debe superar α.');
 if(!Number.isFinite(d)||Math.abs(d)<=0)throw Error('Efecto distinto de cero requerido.');
 // Under the anticipated-direction alternative, power grows with n.
 const calc=n=>powerT({d,n,alpha,tails,design});
 let lo=2,hi=2;
 while(calc(hi)<target){
  if(hi===T_MAX_N)throw Error('Fuera de rango.');
  hi=Math.min(T_MAX_N,hi*2);
 }
 while(lo<hi){const mid=Math.floor((lo+hi)/2);if(calc(mid)>=target)hi=mid;else lo=mid+1;}
 return lo;
}

// Stage 01.04: unadjusted association for independent 2×2 counts.
// Point estimates use observed counts. Optional 0.5 correction only for ratios,
// only when a cell is zero and every row/column margin is positive.
// No fabricated population risks for outcome-sampled case-control data.
export function epiInference({a,b,c,d,design='cohort',confidence=.95,zero='none'}){
 oneOf(design,['cohort','cross','casecontrol'],'Diseño epidemiológico no válido.');
 oneOf(zero,['none','half'],'Corrección de ceros no válida.');
 [a,b,c,d].forEach(x=>integer(x,'Frecuencia',0));
 const counts=[a,b,c,d],n1=a+b,n0=c+d,m1=a+c,m0=b+d,N=n1+n0;
 if(N>1e9)throw Error('Máximo 1000000000 observaciones.');
 prob(confidence,'Confianza');
 if(confidence<.5||confidence>.9999)throw Error('Confianza epidemiológica entre 50 y 99,99%.');
 if(N===0)throw Error('La tabla requiere observaciones.');
 // An empty group prevents a between-group comparison in cohort/cross-sectional
 // studies. In case-control studies require both outcome groups.
 if(design==='casecontrol'?(m1===0||m0===0):(n1===0||n0===0))
   throw Error('Ambos grupos del diseño requieren observaciones.');
 const z=-normInv((1-confidence)/2),hasZero=counts.some(x=>x===0),
   emptyMargin=[n1,n0,m1,m0].some(x=>x===0),
   correctionApplied=zero==='half'&&hasZero&&!emptyMargin,
   corrected=correctionApplied?counts.map(x=>x+.5):counts.slice();
 const expected=[n1*m1/N,n1*m0/N,n0*m1/N,n0*m0/N];
 const ratio=(num,den)=>den===0?{estimate:null,status:num===0?'undefined':'infinite'}:
    {estimate:num/den,status:num===0?'zero':'finite'};
 const logCI=(estimate,se)=>[Math.exp(Math.log(estimate)-z*se),Math.exp(Math.log(estimate)+z*se)];
 const wilson=(x,n)=>{
   const p=x/n,q=z*z/n,center=(p+q/2)/(1+q),half=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/(1+q);
   return [x===0?0:Math.max(0,center-half),x===n?1:Math.min(1,center+half)];
 };
 const [A,B,C,D]=corrected;
 const rrRaw=n1&&n0?ratio(a*n0,c*n1):{estimate:null,status:'undefined'};
 const orRaw=ratio(a*d,b*c);
 const orUsed=ratio(A*D,B*C);
 const orCI=!emptyMargin&&orUsed.status==='finite'&&corrected.every(x=>x>0)
    ?logCI(orUsed.estimate,Math.sqrt(1/A+1/B+1/C+1/D)):null;
 const metrics={or:{...orRaw,used:orUsed,ci:orCI,method:'woolf'}};
 if(design!=='casecontrol'){
   const p1=a/n1,p0=c/n0,delta=p1-p0,ci1=wilson(a,n1),ci0=wilson(c,n0);
   const rrUsed=ratio(A*(C+D),C*(A+B));
   // Equivalent to (1/A-1/(A+B))+(1/C-1/(C+D)), avoiding cancellation.
   const rrCI=!emptyMargin&&rrUsed.status==='finite'&&A>0&&C>0
      ?logCI(rrUsed.estimate,Math.sqrt(B/(A*(A+B))+D/(C*(C+D)))):null;
   metrics.rr={...rrRaw,used:rrUsed,ci:rrCI,method:'katz'};
   metrics.r1={estimate:p1,ci:ci1,method:'wilson'};
   metrics.r0={estimate:p0,ci:ci0,method:'wilson'};
   metrics.rd={estimate:delta,ci:[Math.max(-1,delta-Math.hypot(p1-ci1[0],ci0[1]-p0)),
      Math.min(1,delta+Math.hypot(ci1[1]-p1,p0-ci0[0]))],method:'newcombe'};
 }
 return {design,confidence,zero,counts,N,margins:[n1,n0,m1,m0],expected,hasZero,emptyMargin,
    sparse:expected.some(x=>x<5),correctionApplied,ratioCounts:corrected,metrics};
}

// Phase 01.07: normal approximations for independent proportions and Pearson r (H0=0).
export function advancedEffect({family,p1,p2,rho}){
 if(family==='proportions'){prob(p1,'p₁');prob(p2,'p₂');return 2*(Math.asin(Math.sqrt(p1))-Math.asin(Math.sqrt(p2)))}
 if(family==='correlation'){finite(rho,'r');if(Math.abs(rho)>=1)throw Error('Correlación entre −1 y 1 (sin extremos).');return Math.atanh(rho)}
 throw Error('Diseño de potencia no válido.');
}
export function powerAdvanced({family,p1,p2,rho,n,alpha=.05,tails=2}){
 oneOf(tails,[1,2],'Número de colas no válido.');prob(alpha,'α');
 const effect=advancedEffect({family,p1,p2,rho});
 integer(n,'Tamaño',family==='correlation'?4:2);
 if(n>10000000)throw Error('Fuera de rango.');
 const delta=Math.abs(effect)*Math.sqrt(family==='correlation'?n-3:n/2),z=-normInv(alpha/tails);
 return Math.max(0,Math.min(1,normalSF(z-delta)+(tails===2?normCDF(-z-delta):0)));
}
export function requiredNAdvanced(params){
 const {family,alpha=.05,target=.8}=params;
 prob(target,'Potencia');prob(alpha,'α');if(target<=alpha)throw Error('Potencia objetivo debe superar α.');
 if(advancedEffect(params)===0)throw Error('Efecto distinto de cero requerido.');
 let lo=family==='correlation'?4:2,hi=lo;
 while(powerAdvanced({...params,n:hi})<target){if(hi===10000000)throw Error('Fuera de rango.');hi=Math.min(10000000,hi*2)}
 while(lo<hi){const mid=Math.floor((lo+hi)/2);if(powerAdvanced({...params,n:mid})>=target)hi=mid;else lo=mid+1}
 return lo;
}
