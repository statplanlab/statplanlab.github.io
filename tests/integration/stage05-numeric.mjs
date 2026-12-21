import {evaluate5,required5,sensitivity5,allocation5} from '../../dist/planning5.js';
import {powerT,powerAdvanced} from '../../dist/engine.js';
import {evaluate3} from '../../dist/planning3.js';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const rows=[];
function rec(p,kind,r,extra={}){rows.push({...p,kind,...r,...extra});}
const base={alpha:.05,tails:2,effect:.5,p0:.2,ratio:2,target:.8,a:1,b:2};
for(const family of ['t5','h5','cohort5','casecontrol5']){
 for(const [n1,n2] of [[2,3],[5,20],[30,70],[90,60],[64,64],[1000,3000]]){
  for(const alpha of [.01,.05,.1])for(const e of [.2,.6]){
   const p={...base,family,n1,n2,alpha,effect:e,ratio:e===.2?1.5:2,tails:2};
   rec(p,'fixed',evaluate5(p));
   if(n1===n2&&family==='t5')assert(Math.abs(evaluate5(p).power-powerT({n:n1,d:e,alpha,tails:2,design:'independent'}))<1e-10);
   if(n1===n2&&['cohort5','casecontrol5'].includes(family))assert(Math.abs(evaluate5(p).power-evaluate3({...p,family:family.slice(0,-1),n:n1+n2}).power)<1e-10);
  }
 }
 if(['t5','h5'].includes(family))for(const [n1,n2] of [[2,2],[10,30],[90,60],[100,100]])for(const effect of [0,.5])rec({...base,family,n1,n2,tails:1,effect},'fixed',evaluate5({...base,family,n1,n2,tails:1,effect}));
 for(const [a,b] of [[1,1],[1,2],[3,2],[4,6]])for(const target of [.8,.9]){
  const p={...base,family,a,b,target},r=required5(p);rec(p,'required',r);
  assert(r.power>=target);if(r.k>r.min)assert(evaluate5({...p,n1:r.n1-r.a,n2:r.n2-r.b}).power<target);
 }
 if(['t5','h5'].includes(family))for(const [n1,n2] of [[5,10],[40,60],[90,60]])for(const tails of [1,2]){
  const p={...base,family,n1,n2,tails},effect=sensitivity5(p);rec({...p,effect},'sensitivity',evaluate5({...p,effect}));
 }
}
const bad=[()=>evaluate5({...base,family:'t5',n1:1,n2:20}),()=>evaluate5({...base,family:'t5',n1:2.5,n2:20}),()=>evaluate5({...base,family:'h5',n1:50000,n2:50001}),()=>evaluate5({...base,family:'h5',effect:4,n1:10,n2:20}),()=>evaluate5({...base,family:'cohort5',ratio:6,n1:10,n2:20}),()=>evaluate5({...base,family:'casecontrol5',tails:1,n1:10,n2:20}),()=>required5({...base,family:'t5',effect:0}),()=>required5({...base,family:'t5',a:0}),()=>required5({...base,family:'h5',target:.01}),()=>sensitivity5({...base,family:'cohort5',n1:10,n2:20})];
bad.forEach(fn=>assert.throws(fn));
assert.deepEqual(allocation5(4,6),[2,3]);
const keys=[...new Set(rows.flatMap(Object.keys))];writeFileSync(process.argv[2],keys.join('\t')+'\n'+rows.map(r=>keys.map(k=>r[k]??'').join('\t')).join('\n')+'\n');
console.log(JSON.stringify({cases:rows.length,fixed:rows.filter(r=>r.kind==='fixed').length,required:rows.filter(r=>r.kind==='required').length,sensitivity:rows.filter(r=>r.kind==='sensitivity').length,invalid:bad.length}));
