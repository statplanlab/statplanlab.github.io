import assert from 'node:assert/strict';
import {guide7Options,guide7,composeReport,composeSession7} from '../../dist/reports.js';
const expected={muestra:'muestra',potencia:'potencia',paired:'potencia',one:'potencia',proportions:'potencia',correlation:'potencia',anova:'potencia',chi:'potencia',regression:'potencia',cohort:'potencia',casecontrol:'potencia',efecto:'efecto',seleccion:'seleccion',systematic:'seleccion',stratified:'seleccion',epi:'epi',precision:'muestra',unsupported:null};
let guideChecks=0,reportChecks=0,invalidChecks=0;
for(const lang of ['es','en']){
 const opt=guide7Options(lang);assert.deepEqual(opt.map(x=>x[0]),Object.keys(expected));
 for(const [id,label] of opt){const r=guide7(id,lang);assert.equal(r.target,expected[id]);assert.equal(r.label,label);assert.ok(r.recommendation&&r.checks&&r.limits);guideChecks++;}
}
for(const id of Object.keys(expected)){assert.notEqual(guide7(id,'es').label,guide7(id,'en').label);}
const sample={N:42,n:5,seed:2026,method:'srs',inference6:{column:'SECRET_COLUMN_123',kind:'mean',confidence:.95,result:{estimate:12.5,total:525,se:2,lower:8,upper:17,deff:1,kishN:5,status:'ok'}},filename:'SECRET_FILE.xlsx',rows:[['SECRET_ROW']]};
const lab={n:100,s:10,confidence:.95,se:1,e:1.96};
for(const lang of ['es','en'])for(const style of ['academic','student','technical']){
 const one=composeReport('seleccion',sample,lang,style),other=composeReport('lab',lab,lang,style);
 const report=composeSession7(new Map([['lab',lab],['seleccion',sample]]),lang,style);
 assert.deepEqual(report.ids,['seleccion','lab']);assert.equal(report.count,2);
 assert.ok(report.text.includes(one.text)&&report.text.includes(other.text));
 assert.match(report.text,/2026/);assert.doesNotMatch(report.text+one.prompt,/SECRET_COLUMN|SECRET_FILE|SECRET_ROW/);
 assert.match(report.text,lang==='es'?/estudios?\b|mismo estudio/:/same study/);
 assert.match(one.prompt,lang==='es'?/No inventes/:/Do not invent/);
 reportChecks++;
}
for(const call of [()=>guide7('bad'),()=>guide7('muestra','xx'),()=>guide7Options('xx'),()=>composeSession7(new Map()),()=>composeSession7({},'es'),()=>composeSession7(new Map([['lab',lab]]),'es','bad'),()=>composeSession7(new Map([['lab',lab]]),'xx')]){assert.throws(call);invalidChecks++;}
console.log(JSON.stringify({guideChecks,reportChecks,invalidChecks}));
