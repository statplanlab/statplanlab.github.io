import {inference4,systematic4,systematicFromOffset,stratified4} from '../../dist/analysis4.js';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=process.argv[2];mkdirSync(dir,{recursive:true});
const rows=[],sys=[],strata=[];
function table(name,rows){const cols=Object.keys(rows[0]);writeFileSync(join(dir,name+'.tsv'),cols.join('\t')+'\n'+rows.map(r=>cols.map(k=>r[k]??'').join('\t')).join('\n')+'\n');}
function record(a,b,c,d,confidence=.95){
 if(a+b+c+d===0)return;
 const r=inference4({a,b,c,d,confidence}),p=r.pearson??{},x=r.exact??{};
 rows.push({a,b,c,d,confidence,status:r.status,chi:p.statistic,pChi:p.p,yates:p.yates,pYates:p.pYates,phi:p.phi,fisher:x.p,estimate:x.estimateInfinite?'Inf':x.estimate,lower:x.lower,upper:x.upperInfinite?'Inf':x.upper});
}
for(let a=0;a<=3;a++)for(let b=0;b<=3;b++)for(let c=0;c<=3;c++)for(let d=0;d<=3;d++)record(a,b,c,d);
for(const t of [[40,60,20,80],[1,9,11,3],[0,15,4,10],[5,0,0,12],[12,3,7,14],[400,600,200,800],[6,9,17,22],[1,200,30,100],[1000,1000,1000,1000],[5,50,70,3],[50000,50000,50000,50000]])for(const conf of [.9,.95,.99])record(...t,conf);
for(let N=2;N<=30;N++)for(let n=1;n<=N;n++){
 const counts=Array(N).fill(0);
 for(let R=0;R<N;R++){const a=systematicFromOffset(N,n,R);assert.equal(a.length,n);assert.equal(new Set(a).size,n);a.forEach(i=>{assert(i>=0&&i<N);counts[i]++;});}
 assert(counts.every(k=>k===n));
 const r=systematic4(N,n,2026);assert.deepEqual(r,systematic4(N,n,2026));sys.push({N,n,offset:r.offset,indices:r.indices.join('|'),probability:r.probability,weight:r.weight,phaseCounts:counts.join('|')});
}
let caseid=0;
for(const counts of [[12,18,10],[3,4,9],[11,11,11],[1,3,6],[30,5,8,20],[9,1,1]]){
 const N=counts.reduce((a,b)=>a+b,0);
 for(const n of [counts.length,Math.ceil(N/2),N]){
  const labels=counts.flatMap((k,i)=>Array(k).fill('G'+i));let r;
  try{r=stratified4(labels,n,2026);}catch(e){assert.match(e.message,/zero allocation/);continue;}
  assert.deepEqual(r,stratified4(labels,n,2026));assert.equal(r.indices.length,n);assert.equal(new Set(r.indices).size,n);
  caseid++;
  r.strata.forEach((g,i)=>{const count=r.indices.filter(j=>labels[j]===g.label).length;assert.equal(count,g.n);assert.equal(g.N,counts[i]);assert(r.indices.every(j=>j>=0&&j<N));assert(Math.abs(g.probability*g.weight-1)<1e-12);strata.push({caseid,N,n,group:i,Nh:g.N,nh:g.n,observed:count,pi:g.probability,w:g.weight,seed:g.seed});});
 }
}
const bad=[()=>inference4({a:-1,b:1,c:1,d:1}),()=>inference4({a:1.5,b:1,c:1,d:1}),()=>inference4({a:0,b:0,c:0,d:0}),()=>inference4({a:1,b:1,c:1,d:1,confidence:.1}),()=>systematic4(10,11,1),()=>systematic4(10,2,-1),()=>systematicFromOffset(10,2,10),()=>stratified4(['A','', 'B'],2,1),()=>stratified4(['A','B','C'],1,1),()=>stratified4([1,NaN],2,1)];
bad.forEach(fn=>assert.throws(fn));
assert.equal(inference4({a:1,b:2,c:0,d:0}).status,'empty-margin');
assert.equal(inference4({a:50000,b:50000,c:50000,d:50000}).status,'support-limit');
table('epi04',rows);table('systematic04',sys);table('strata04',strata);
console.log(JSON.stringify({epiCases:rows.length,systematicCases:sys.length,stratifiedCases:caseid,strataRows:strata.length,invalid:bad.length}));
