import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {sampleSize,effectIndependent,effectPaired,powerNormal,requiredN,sampleIndices,epi2x2,epiInference,normCDF,normInv,powerT,requiredNT,studentTCritical} from '../dist/engine.js';
import {createWorkbook,parseCSV,unzip} from '../dist/xlsx.js';
import {writeFile} from 'node:fs/promises';
let count=0;const ok=(x,m)=>{assert.ok(x,m);count++},near=(a,b,t=1e-6)=>ok(Math.abs(a-b)<t,a+' vs '+b);
ok(sampleSize({N:10000}).n===370);ok(sampleSize({}).n===385);ok(sampleSize({N:10,margin:.01,response:.5}).feasible===false);ok(sampleSize({kind:'mean',sd:10,margin:2}).n===97);
let e=effectIndependent({m1:25,m2:20,s1:10,s2:10,n1:50,n2:50});near(e.d,.5);near(e.g,.49616368286445,1e-9);near(e.glass,.5);
let p=effectPaired({m1:25,m2:20,s1:10,s2:10,n:50,r:.5});near(p.dz,.5);near(p.dav,.5);
// 01.02: normal precision, two rounding boundaries and validated option codes.
near(normCDF(-4),0.00003167124183311998,1e-14);
near(normInv(.99995),3.8905918864131204,1e-12);
near(normInv(.5),0,1e-14);
ok(sampleSize({kind:'proportion',N:500,confidence:.9999,margin:.05,p:.1}).n===261);
ok(sampleSize({kind:'proportion',N:500,confidence:.9999,margin:.05,p:.9}).n===261);
let pu=effectPaired({m1:25,m2:20,s1:5,s2:10,n:30,r:.5});
near(pu.dav,5/7.5,1e-12);near(pu.drms,5/Math.sqrt(62.5),1e-12);
for(const fn of [()=>sampleSize({kind:'unknown'}),()=>powerNormal({d:.5,n:20,tails:3}),()=>powerNormal({d:.5,n:20,design:'unknown'}),()=>requiredN({d:.5,target:.8,tails:3}),()=>requiredN({d:.5,target:.8,design:'unknown'})]){assert.throws(fn);count++}
let n=requiredN({d:.5,target:.8,alpha:.05,tails:2});ok(n===63);ok(powerNormal({d:.5,n,alpha:.05,tails:2})>=.8);ok(powerNormal({d:.5,n:n-1,alpha:.05,tails:2})<.8);near(powerNormal({d:0,n:100,alpha:.05,tails:2}),.05);
// 01.03: noncentral t reference values and minimum integer n.
near(studentTCritical({df:1,alpha:.05,tails:2}),12.706204736432095,1e-8);
near(studentTCritical({df:10,alpha:.05,tails:2}),2.2281388519649385,1e-9);
near(powerT({d:.5,n:64,alpha:.05,tails:2,design:'independent'}),.8014595579287094,1e-8);
ok(requiredNT({d:.5,target:.8,alpha:.05,tails:2,design:'independent'})===64);
ok(requiredNT({d:.5,target:.8,alpha:.05,tails:2,design:'paired'})===34);
ok(requiredNT({d:.5,target:.8,alpha:.05,tails:2,design:'one'})===34);
ok(powerT({d:0,n:10,alpha:.05,tails:2})===.05);
ok(powerT({d:.5,n:63,alpha:.05,tails:2})<.8);
ok(powerT({d:.5,n:64,alpha:.05,tails:2})>=.8);
near(powerT({d:.5,n:64,alpha:.05,tails:2}),powerT({d:-.5,n:64,alpha:.05,tails:2}),1e-12);
for(const fn of [()=>powerT({d:.5,n:20,alpha:.000001}),()=>powerT({d:.5,n:10000001}),()=>requiredNT({d:0,target:.8}),()=>requiredNT({d:.5,target:.01,alpha:.05}),()=>powerT({d:.5,n:20,tails:3}),()=>powerT({d:.5,n:20,design:'unknown'})]){assert.throws(fn);count++}
let draw=sampleIndices(100,37,2026);ok(draw.length===37&&new Set(draw).size===37&&draw.every(i=>i>=0&&i<100));ok(JSON.stringify(draw)===JSON.stringify(sampleIndices(100,37,2026)));ok(JSON.stringify(draw)!==JSON.stringify(sampleIndices(100,37,2027)));ok(new Set(sampleIndices(20,20,0)).size===20);
for(const fn of [()=>sampleIndices(10,11,0),()=>effectIndependent({m1:1,m2:2,s1:-1,s2:1,n1:10,n2:10}),()=>sampleSize({N:0}),()=>requiredN({d:0,target:.8})]){assert.throws(fn);count++}
let r=epi2x2(40,60,20,80);near(r.rr,2);near(r.or,8/3);near(r.rd,.2);
// 01.04: design-aware tables, Wilson/Newcombe and log-ratio intervals.
const ep=(opts={})=>epiInference({a:40,b:60,c:20,d:80,...opts});
let q=ep();near(q.metrics.rr.estimate,2);near(q.metrics.or.estimate,8/3);near(q.metrics.rd.estimate,.2);
near(q.metrics.rr.ci[0],1.2630063644030507,1e-10);near(q.metrics.rr.ci[1],3.167046590371353,1e-10);
ok(q.metrics.rd.ci[0]<.2&&q.metrics.rd.ci[1]>.2);
ok(Object.keys(ep({design:'casecontrol'}).metrics).join(',')==='or');
ok(ep({design:'cross'}).metrics.rr.method==='katz');
let zr=ep({a:0});ok(zr.metrics.rr.status==='zero'&&zr.metrics.or.status==='zero'&&zr.metrics.rr.ci===null);
let zi=ep({c:0});ok(zi.metrics.rr.status==='infinite'&&zi.metrics.or.status==='infinite'&&zi.metrics.or.ci===null);
let zz=ep({a:0,c:0,zero:'half'});ok(zz.emptyMargin&&!zz.correctionApplied&&zz.metrics.rr.status==='undefined');
ok(zz.metrics.rd.ci[0]<0&&zz.metrics.rd.ci[1]>0);
let zc=ep({c:0,zero:'half'});ok(zc.correctionApplied&&zc.metrics.rr.status==='infinite'&&zc.metrics.rr.used.status==='finite');
near(zc.metrics.rr.used.estimate,(40.5/101)/(.5/81),1e-10);
ok(zc.metrics.rr.ci[0]>0&&zc.metrics.rr.ci[1]>zc.metrics.rr.ci[0]);
near(zc.metrics.rd.estimate,zi.metrics.rd.estimate);ok(JSON.stringify(zc.metrics.rd)===JSON.stringify(zi.metrics.rd));
ok(!ep({zero:'half'}).correctionApplied);
ok(ep({a:0,b:0,design:'casecontrol'}).metrics.or.status==='undefined');
for(const o of [{design:'paired'},{zero:'auto'},{confidence:.49},{confidence:1},{a:-1},{b:.1},{c:NaN},{d:1e9},{a:0,b:0},{design:'casecontrol',a:0,c:0}]){assert.throws(()=>ep(o));count++}
let csv=parseCSV('ID;Comuna\n001;"Curicó; Chile"\n002;Molina');ok(csv.rows.length===2&&csv.rows[0].values[1]==='Curicó; Chile');
const book=createWorkbook([{name:'Muestra',rows:[['ID','Comuna','n','Lógico','Texto'],['001','Curicó',3,true,'=1+1']]},{name:'Auditoria',rows:[['Semilla',2026]]}]);
const buffer=await book.arrayBuffer();const entries=await unzip(buffer);ok(entries.has('xl/worksheets/sheet1.xml'));await writeFile(join(tmpdir(), 'statplanlab_test.xlsx'),new Uint8Array(buffer));console.log(count+' controles superados')
