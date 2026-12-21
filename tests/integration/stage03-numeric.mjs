import {evaluate3,required3,sensitivity3,minimum3} from '../../dist/planning3.js';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const base={groups:3,predictors:5,tested:2,df:4,n:120,alpha:.05,effect:.25,p0:.2,ratio:2,design:'independent',tails:2,target:.8};
const families=['anova','regression','chi','cohort','casecontrol'];
const rows=[];
function record(kind,p,prev=null){const r=evaluate3(p);rows.push({kind,...p,power:r.power,critical:r.critical??null,lambda:r.lambda??null,df1:r.df1??null,df2:r.df2??null,p1:r.p1??null,previous:prev});}
for(const family of families)for(const alpha of [.01,.05,.1])for(const n of [30,120,600])for(const effect of [.1,.25,.6]){
 record('fixed',{...base,family,alpha,n,effect,ratio:effect===.1?1.2:effect===.25?2:3});
}
for(const family of families)for(const target of [.8,.9])for(const effect of [.15,.35,.65]){
 const p={...base,family,target,effect,ratio:effect===.15?1.5:effect===.35?2:3};
 const n=required3(p),step=family==='anova'?p.groups:['casecontrol','cohort'].includes(family)?2:1;
 record('required',{...p,n},n>minimum3(p)?evaluate3({...p,n:n-step}).power:null);
}
for(const family of ['anova','chi','regression','t-sensitivity'])for(const n of [30,120,600])for(const target of [.8,.9]){
 const p={...base,family,n,target};
 const effect=sensitivity3(p);record('sensitivity',{...p,effect});
}
for(const design of ['one','paired','independent'])for(const tails of [1,2])record('sensitivity',{...base,family:'t-sensitivity',design,tails,effect:sensitivity3({...base,family:'t-sensitivity',design,tails})});
const bad=[
 {...base,family:'anova',n:121},{...base,family:'anova',groups:1},{...base,family:'regression',tested:6},{...base,family:'chi',df:0},{...base,family:'chi',effect:3},{...base,family:'cohort',ratio:10},{...base,family:'casecontrol',p0:0},{...base,family:'cohort',n:121},{...base,family:'anova',alpha:0},{...base,family:'chi',n:100000,effect:1}
];
for(const p of bad)assert.throws(()=>evaluate3(p));
assert.throws(()=>required3({...base,family:'anova',effect:0}));
assert.throws(()=>required3({...base,family:'cohort',ratio:1}));
assert.throws(()=>sensitivity3({...base,family:'chi',target:.01}));
assert.equal(required3({...base,family:'anova',groups:3,effect:.25,target:.8}),159);
assert.equal(required3({...base,family:'chi',df:4,effect:.3,target:.8}),133);
const cols=Object.keys(rows[0]);writeFileSync(process.argv[2],cols.join('\t')+'\n'+rows.map(r=>cols.map(k=>r[k]??'').join('\t')).join('\n')+'\n');
console.log(JSON.stringify({numericCases:rows.length,invalid:bad.length+3}));
