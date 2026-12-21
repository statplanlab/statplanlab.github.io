import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {distributionModel,distributionGrid,tDensityFactory} from '../../dist/power-chart.js';
import {powerT,powerNormal,powerAdvanced,studentTCritical} from '../../dist/engine.js';
const fixture=JSON.parse(readFileSync(new URL('../fixtures/synthetic/power-density-reference.json',import.meta.url),'utf8'));
let maxError=0,checked=0;const factories=new Map();
for(const [df,delta,x,ref] of fixture.rows){
 if(!factories.has(df))factories.set(df,tDensityFactory(df,80));
 const y=factories.get(df)(x,delta),err=Math.abs(y-ref);
 assert.ok(Number.isFinite(y)&&y>=0);
 // SciPy's nct.pdf is less accurate in very small tails; use an absolute plus relative bound.
 assert.ok(err<=2e-9+2e-8*Math.abs(ref),JSON.stringify({df,delta,x,y,ref,err}));
 maxError=Math.max(maxError,err);checked++;
}
const scenarios=[
 [{family:'means',method:'t',design:'independent',d:.5,alpha:.05,tails:2},64],
 [{family:'means',method:'t',design:'one',d:.4,alpha:.05,tails:1},50],
 [{family:'means',method:'t',design:'paired',d:.6,alpha:.01,tails:2},30],
 [{family:'means',method:'t',design:'paired',d:0,alpha:.05,tails:2},2],
 [{family:'means',method:'t',design:'one',d:.5,alpha:.6,tails:1},10],
 [{family:'means',method:'normal',design:'independent',d:.5,alpha:.05,tails:2},64],
 [{family:'proportions',design:'independent',p1:.5,p2:.35,alpha:.05,tails:2},128],
 [{family:'correlation',design:'one',rho:.3,alpha:.05,tails:1},85]
];
for(const [p,n] of scenarios){
 const m=distributionModel(p,n);assert.ok(m.available);
 assert.equal(m.cutoffs.length,p.tails);
 if(m.exact)assert.equal(m.critical,studentTCritical({df:m.df,alpha:p.alpha,tails:p.tails}));
 const grid=distributionGrid(m);assert.ok(grid.length>=385);
 assert.ok(grid.every(v=>Number.isFinite(v.h0)&&Number.isFinite(v.h1)&&v.h0>=0&&v.h1>=0));
 for(const cut of m.cutoffs)assert.ok(grid.some(v=>v.x===cut));
 if(p.d===0)assert.ok(grid.every(v=>v.h0===v.h1));
 // For moderate df or normal plots, integrate on a denser grid and compare engine probabilities.
 // The displayed x range is finite; this is not an inferential calculation, and heavy tails are omitted.
 if(!m.exact||m.df>=10){
  const points=distributionGrid(m,2048);let alpha=0,power=0;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],mid=(a.x+b.x)/2;
   const reject=p.tails===2?Math.abs(mid)>m.critical:mid>m.critical;
   if(reject){alpha+=(b.x-a.x)*(a.h0+b.h0)/2;power+=(b.x-a.x)*(a.h1+b.h1)/2;}
  }
  const fn=m.exact?powerT:p.family==='means'?powerNormal:powerAdvanced;
  assert.ok(Math.abs(alpha-p.alpha)<2e-4,JSON.stringify({p,n,alpha}));
  assert.ok(Math.abs(power-fn({...p,n}))<2e-4,JSON.stringify({p,n,power}));
 }
}
const outside=distributionModel({family:'means',method:'t',design:'one',d:.5,alpha:.0001,tails:2},2);
assert.equal(outside.available,false);
assert.throws(()=>distributionGrid(outside));
console.log(JSON.stringify({density_checks:checked,max_absolute_error:maxError,model_scenarios:scenarios.length,range_limit:'PASS'}));
