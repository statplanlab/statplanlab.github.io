import {estimate6,precision6,numeric6} from '../../dist/planning6.js';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const rows=[],prs=[];
function rec(method,groups,kind,confidence){const r=estimate6({method,groups,kind,confidence});rows.push({method,kind,confidence,encoded:groups.map(g=>g.N+':'+g.values.join(',')).join('|'),...r});return r;}
for(const confidence of [.8,.9,.95,.99,.999]){
 for(const N of [4,10,100]){
  for(const y of [[1,2,5,8],[0,0,1,1],[3,3,3,3]])for(const method of ['srs','systematic'])rec(method,[{N,values:y}],y.every(x=>x===0||x===1)?'proportion':'mean',confidence);
 }
 for(const groups of [
  [{N:20,values:[1,3,5]},{N:30,values:[8,9,12,14]}],
  [{N:3,values:[1,4,7]},{N:6,values:[3,9]}],
  [{N:1,values:[2]},{N:10,values:[4,5,6]}],
  [{N:3,values:[1]},{N:7,values:[4,8]}],
  [{N:2,values:[0,0]},{N:4,values:[0,0]}],
  [{N:5,values:[0,1,1]},{N:12,values:[0,0,1,1]}],
  [{N:2,values:[1,2]},{N:2,values:[7,8]}]
 ])rec('stratified',groups,groups.flatMap(g=>g.values).every(x=>x===0||x===1)?'proportion':'mean',confidence);
 rec('srs',[{N:1,values:[7]}],'mean',confidence);
 rec('srs',[{N:5,values:[7]}],'mean',confidence);
 for(const N of [null,100,500])for(const n of [10,50,100])for(const deff of [.5,1,2])for(const kind of ['mean','proportion']){
  const p={N,n,deff,kind,confidence,p:.3,sd:12};prs.push({...p,...precision6(p)});
 }
}
function combinations(a,k){if(k===0)return [[]];if(a.length<k)return [];return combinations(a.slice(1),k-1).map(v=>[a[0],...v]).concat(combinations(a.slice(1),k));}
let enumCount=0;
for(const [p1,p2,n1,n2] of [[[1,2,6,9],[10,12,18],2,2],[[0,0,1,1],[0,1,1],2,2],[[1,2,3],[7,10,15,19],3,2]]){
 const trueMean=[...p1,...p2].reduce((s,x)=>s+x,0)/(p1.length+p2.length),est=[],va=[];
 for(const y1 of combinations(p1,n1))for(const y2 of combinations(p2,n2)){
  const r=estimate6({method:'stratified',groups:[{N:p1.length,values:y1},{N:p2.length,values:y2}]});est.push(r.estimate);va.push(r.variance);enumCount++;
 }
 const avg=x=>x.reduce((a,b)=>a+b,0)/x.length;
 assert(Math.abs(avg(est)-trueMean)<1e-12);assert(Math.abs(avg(est.map(x=>(x-trueMean)**2))-avg(va))<1e-12);
}
const base={method:'srs',groups:[{N:10,values:[1,2]}],kind:'mean'};
const invalid=[()=>estimate6({...base,groups:[{N:1,values:[1,2]}]}),()=>estimate6({...base,groups:[{N:10,values:[]}]}),()=>estimate6({...base,groups:[{N:10,values:[null,1]}]}),()=>estimate6({...base,groups:[{N:10,values:[true,1]}]}),()=>estimate6({...base,kind:'proportion'}),()=>estimate6({...base,confidence:.5}),()=>estimate6({...base,method:'other'}),()=>numeric6('1,000.2'),()=>numeric6(''),()=>precision6({n:101,N:100}),()=>precision6({n:100,deff:0}),()=>precision6({n:100,p:1})];
invalid.forEach(f=>assert.throws(f));assert.equal(numeric6('1,25'),1.25);assert.equal(numeric6('-2.5e2'),-250);
function save(name,data){const cols=Object.keys(data[0]);writeFileSync(process.argv[2]+'/'+name+'.tsv',cols.join('\t')+'\n'+data.map(r=>cols.map(k=>r[k]??'').join('\t')).join('\n')+'\n');}
save('estimation',rows);save('precision',prs);console.log(JSON.stringify({estimation:rows.length,precision:prs.length,enumerated:enumCount,invalid:invalid.length}));
