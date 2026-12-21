// StatPlanLab: read-only visualisation of the statistical model.
// The validated engine supplies critical values; this module does not change sample size or power.
import {studentTCritical,normInv,advancedEffect} from './engine.js';
const normalDensity=x=>Math.exp(-.5*x*x)/Math.sqrt(2*Math.PI);
const NODES=[-.9602898564975363,-.7966664774136267,-.525532409916329,-.1834346424956498,.1834346424956498,.525532409916329,.7966664774136267,.9602898564975363];
const WEIGHTS=[.1012285362903763,.2223810344533745,.3137066458778873,.362683783378362,.362683783378362,.3137066458778873,.2223810344533745,.1012285362903763];
function log1pmx(v){
 if(Math.abs(v)>.01)return Math.log1p(v)-v;
 let sum=-v*v/2,term=sum;
 for(let k=3;k<30;k++){term*=-(k-1)*v/k;sum+=term;if(Math.abs(term)<=Number.EPSILON*Math.abs(sum))break;}
 return sum;
}
// Conditional density: T=(Z+delta)/(sqrt(V/df)), V~chi-square(df), Z~N(0,1).
// Integrate over sqrt(V) in coordinates centered at the chi mode. The omitted
// chi mass is negligible at 12 units from the mode; normalize quadrature weights.
export function tDensityFactory(df,maxAbsX=80){
 if(!Number.isSafeInteger(df)||df<1||!Number.isFinite(maxAbsX)||maxAbsX<=0||maxAbsX>100)throw Error('density domain');
 const mode=Math.sqrt(df-1),lo=-Math.min(mode,12),hi=12;
 const step=Math.min(.25,1.5*Math.sqrt(df)/Math.max(1,maxAbsX));
 const count=Math.ceil((hi-lo)/step),half=(hi-lo)/(2*count),scales=[],weights=[];
 let sum=0;
 for(let j=0;j<count;j++){
  const mid=lo+(2*j+1)*half;
  for(let k=0;k<NODES.length;k++){
   const u=mid+half*NODES[k],r=mode+u;
   if(r<=0)continue;
   const ld=df===1?-.5*r*r:(df-1)*log1pmx(u/mode)-.5*u*u;
   const weight=half*WEIGHTS[k]*Math.exp(ld);
   scales.push(r/Math.sqrt(df));weights.push(weight);sum+=weight;
  }
 }
 if(!(sum>0&&Number.isFinite(sum)))throw Error('density quadrature');
 return (x,delta=0)=>{
  if(!Number.isFinite(x)||Math.abs(x)>maxAbsX+1e-9||!Number.isFinite(delta))throw Error('density evaluation');
  let y=0;
  for(let i=0;i<scales.length;i++)y+=weights[i]*scales[i]*normalDensity(x*scales[i]-delta);
  return y/sum;
 };
}
export function distributionModel(params,n){
 const family=params.family||'means',exact=family==='means'&&params.method==='t';
 const ind=params.design==='independent';
 const effect=family==='means'?Math.abs(params.d):Math.abs(advancedEffect(params));
 const delta=effect*Math.sqrt(family==='correlation'?n-3:family==='proportions'||ind?n/2:n);
 const df=exact?(ind?2*n-2:n-1):null;
 const critical=exact?studentTCritical({df,alpha:params.alpha,tails:params.tails}):-normInv(params.alpha/params.tails);
 const cutoffs=params.tails===2?[-critical,critical]:[critical];
 const x0=-Math.max(5,Math.abs(critical)+1);
 const x1=Math.max(5,delta+5*(exact?Math.sqrt(1+delta*delta/(2*df)):1)+(exact&&df<5?2:0),Math.abs(critical)+1);
 const available=Number.isFinite(delta)&&Number.isFinite(critical)&&Number.isFinite(x0)&&Number.isFinite(x1)&&Math.max(Math.abs(x0),Math.abs(x1))<=80&&x1-x0<=100;
 return {exact,df,delta,critical,cutoffs,x0,x1,available,tails:params.tails};
}
export function distributionGrid(m,count=384){
 if(!m.available||!Number.isSafeInteger(count)||count<32||count>2048)throw Error('plot range');
 const maxX=Math.max(Math.abs(m.x0),Math.abs(m.x1));
 const density=m.exact?tDensityFactory(m.df,maxX):(x,d)=>normalDensity(x-d);
 const xs=Array.from({length:count+1},(_,i)=>m.x0+(m.x1-m.x0)*i/count);
 xs[0]=m.x0;xs[xs.length-1]=m.x1;
 xs.push(...m.cutoffs,0,m.delta);
 return [...new Set(xs.filter(x=>x>=m.x0&&x<=m.x1))].sort((a,b)=>a-b).map(x=>({x,h0:density(x,0),h1:density(x,m.delta)}));
}
const palette={h0:'#214d70',h1:'#0f8594',alpha:'#ca8631',beta:'#8465aa',power:'#43a8a3',grid:'#e1e8ed',axis:'#64798a'};
const region=(x,m)=>m.tails===2?Math.abs(x)>m.critical:x>m.critical;
function draw(canvas,m,grid,p,params,L,fmt){
 const w=Math.max(300,Math.floor(canvas.clientWidth||500)),h=318,scale=Math.max(2,Math.min(3,globalThis.devicePixelRatio||1));
 canvas.width=Math.round(w*scale);canvas.height=h*scale;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
 ctx.scale(scale,scale);
 ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
 const l=43,r=w-16,t=47,b=h-64;
 const ymax=Math.max(...grid.map(q=>Math.max(q.h0,q.h1)))*1.13;
 const X=x=>l+(x-m.x0)*(r-l)/(m.x1-m.x0),Y=y=>b-y*(b-t)/ymax;
 ctx.font='12px system-ui';ctx.textAlign='left';
 // H0 and H1 style-coded legend survives the PNG export.
 ctx.strokeStyle=palette.h0;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(l,13);ctx.lineTo(l+23,13);ctx.stroke();
 ctx.fillStyle=palette.h0;ctx.fillText('H₀',l+29,17);
 ctx.strokeStyle=palette.h1;ctx.setLineDash([6,4]);ctx.beginPath();ctx.moveTo(l+71,13);ctx.lineTo(l+94,13);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle=palette.h1;ctx.fillText('H₁',l+100,17);
 ctx.fillStyle=palette.axis;ctx.fillText(L('Densidad','Density'),l,36);
 ctx.font='11px system-ui';ctx.lineWidth=1;
 for(let i=0;i<=4;i++){const y=ymax*i/4,py=Y(y);ctx.strokeStyle=palette.grid;ctx.beginPath();ctx.moveTo(l,py);ctx.lineTo(r,py);ctx.stroke();ctx.fillStyle=palette.axis;ctx.fillText(fmt(y,2),3,py+3);}
 const area=(points,key,color)=>{
  if(points.length<2)return;
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(X(points[0].x),b);
  for(const q of points)ctx.lineTo(X(q.x),Y(q[key]));
  ctx.lineTo(X(points[points.length-1].x),b);ctx.closePath();ctx.fill();
 };
 // Split at exact critical values; select a region by its midpoint, not boundary rounding.
 const boundaries=[m.x0,...m.cutoffs,m.x1].sort((a,b)=>a-b);
 for(let j=1;j<boundaries.length;j++){
  const a=boundaries[j-1],z=boundaries[j],points=grid.filter(q=>q.x>=a&&q.x<=z),reject=region((a+z)/2,m);
  area(points,'h1',reject?'#43a8a34c':'#8465aa50');
  if(reject)area(points,'h0','#ca863165');
 }
 ctx.strokeStyle='#899aab';ctx.lineWidth=1.35;ctx.beginPath();ctx.moveTo(l,t);ctx.lineTo(l,b);ctx.lineTo(r,b);ctx.stroke();
 const range=m.x1-m.x0,raw=range/(w<390?4:6),base=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].find(k=>k*base>=raw)*base;
 ctx.fillStyle=palette.axis;ctx.textAlign='center';
 for(let i=Math.ceil(m.x0/step);i<=Math.floor(m.x1/step);i++){
  const x=i*step,px=X(x);ctx.strokeStyle='#899aab';ctx.beginPath();ctx.moveTo(px,b);ctx.lineTo(px,b+4);ctx.stroke();
  ctx.fillText(fmt(x,2),px,b+17);
 }
 for(const cut of m.cutoffs){
  ctx.strokeStyle='#a36a25';ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(X(cut),t);ctx.lineTo(X(cut),b);ctx.stroke();ctx.setLineDash([]);
 }
 const line=(key,color,dash)=>{
  ctx.strokeStyle=color;ctx.lineWidth=2.35;ctx.setLineDash(dash);ctx.beginPath();
  grid.forEach((q,i)=>i?ctx.lineTo(X(q.x),Y(q[key])):ctx.moveTo(X(q.x),Y(q[key])));ctx.stroke();ctx.setLineDash([]);
 };
 line('h0',palette.h0,[]);line('h1',palette.h1,[6,4]);
 ctx.fillStyle=palette.axis;ctx.font='12px system-ui';ctx.fillText(m.exact?'t':'z',(l+r)/2,b+34);
 // Short probability labels in exported graph. Exact values are from the engine, not the plot.
 const probs=[['α',params.alpha,palette.alpha],['β',1-p,palette.beta],['1−β',p,palette.h1]];
 ctx.textAlign='left';ctx.font='11px system-ui';
 const sw=(r-l)/3;
 probs.forEach(([label,val,color],i)=>{const x=l+i*sw;ctx.fillStyle=color;ctx.fillRect(x,h-15,9,7);ctx.fillText(label+' '+fmt(val*100,1)+'%',x+13,h-8);});
}
export function renderPowerDistribution(params,n,p,L,fmt){
 const host=document.getElementById('power-distribution');if(!host)return;
 host.innerHTML='<h3>'+L('Distribuciones y regiones críticas','Distributions and critical regions')+'</h3>';
 try{
  const m=distributionModel(params,n),model=m.exact?L('t de Student central y no central','Central and noncentral Student t'):L('Modelo normal aproximado','Approximate normal model');
  const cLabel=m.exact?'t':'z',cut=m.tails===2?'±'+fmt(m.critical,7):fmt(m.critical,7);
  host.innerHTML+='<p class="distribution-model">'+model+'</p>'+
    '<div class="distribution-detail"><div><span>'+L('Valor crítico ','Critical value ')+cLabel+'</span><strong>'+cut+'</strong></div>'+
    '<div><span>'+L('No centralidad δ','Noncentrality δ')+'</span><strong>'+fmt(m.delta,7)+'</strong></div></div>';
  if(!m.available){
   host.innerHTML+='<p class="distribution-limit">'+L('Distribución fuera del intervalo de visualización. Los resultados numéricos no se modifican.','Distribution outside the display range. Numerical results are unchanged.')+'</p>';return;
  }
  const graphLabel=L('Densidad bajo H₀ y H₁; regiones de rechazo y no rechazo.','Density under H₀ and H₁; rejection and non-rejection regions.');
  host.innerHTML+='<canvas id="distribution-canvas" class="distribution-canvas" role="img" aria-label="'+graphLabel+'"></canvas>'+
   '<div class="distribution-probs">'+
   '<div class="dist-alpha"><span>α · '+L('Error tipo I','Type I error')+'</span><strong>'+fmt(params.alpha*100,2)+'%</strong></div>'+
   '<div class="dist-beta"><span>β · '+L('Error tipo II','Type II error')+'</span><strong>'+fmt((1-p)*100,2)+'%</strong></div>'+
   '<div class="dist-power"><span>1 − β · '+L('Potencia','Power')+'</span><strong>'+fmt(p*100,2)+'%</strong></div></div>'+
   '<p class="distribution-explain">'+L('H₀: ausencia del efecto; H₁: efecto previsto. Las líneas verticales delimitan la región de rechazo. Las áreas representan probabilidades; el eje muestra un intervalo finito.','H₀: no effect; H₁: anticipated effect. Vertical lines mark the rejection region. Shaded areas represent probabilities; the axis displays a finite interval.')+'</p>'+
   '<button type="button" id="download-distribution" class="btn">'+L('Descargar gráfica PNG','Download chart PNG')+'</button>';
  const canvas=document.getElementById('distribution-canvas'),grid=distributionGrid(m);
  draw(canvas,m,grid,p,params,L,fmt);
  document.getElementById('download-distribution').onclick=()=>{
   const a=document.createElement('a');a.download='StatPlanLab_'+(m.exact?'t':'z')+'_'+n+'.png';a.href=canvas.toDataURL('image/png');a.click();
  };
 }catch(e){
  host.innerHTML='<h3>'+L('Distribuciones y regiones críticas','Distributions and critical regions')+'</h3>'+
   '<p class="distribution-limit">'+L('No se pudo representar la distribución. Los resultados numéricos se conservan.','The distribution could not be displayed. Numerical results are retained.')+'</p>';
 }
}
