// Observations made in web calculators on 2026-12-20, Chile time.
// This reruns StatPlanLab locally against recorded values, not the external sites.
import {sampleSize,epiInference,powerT,requiredNT,powerAdvanced} from '../../dist/engine.js';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
const out=process.argv[2];if(!out)throw Error('Audit path required');
const rows=[];
const record=(tool,id,mode,params,reference,actual,tol,source,notes='',diagnostic=false)=>{
 rows.push({tool,id,mode,params,reference,actual,tolerance:tol,error:actual-reference,status:diagnostic?'DIAGNOSTICO':Math.abs(actual-reference)<=tol?'APROBADO':'FALLO',source,notes})
};
const sm='https://www.surveymonkey.com/learn/research-and-analysis/sample-size-calculator/';
for(const [N,margin,ref] of [[500,.05,218],[1000,.03,517],[10000,.05,370],[100000,.05,383]]){
 const a={N,margin,confidence:.95,p:.5,deff:1,response:1};
 record('SurveyMonkey','SM-'+N,'observado_web_2026-12-20',JSON.stringify(a),ref,sampleSize(a).n,0,sm,'p=.5 supuesto conservador; DEFF=1; respuesta=100%');
}
const oe='https://www.openepi.com/SampleSize/SSPropor.htm';
for(const [confidence,ref] of [[.8,162],[.9,264],[.95,370],[.97,450],[.99,623],[.999,978],[.9999,1316]]){
 const a={N:10000,margin:.05,confidence,p:.5,deff:1,response:1};
 record('OpenEpi','OE-SS-'+confidence,'observado_web_2026-12-20',JSON.stringify(a),ref,sampleSize(a).n,0,oe,confidence===.9999?'Diferencia de 1; causa exacta no verificada (posible constante crítica/redondeo). No se fuerza coincidencia.':'OpenEpi v3, SSPropor',confidence===.9999);
}
const table={a:40,b:60,c:20,d:80,design:'cohort',confidence:.95,zero:'none'},m=epiInference(table).metrics,
 epi='https://www.openepi.com/TwobyTwo/TwobyTwo.htm',p=JSON.stringify(table);
for(const [id,ref,actual,tol,note,diag] of [
 ['RR',2,m.rr.estimate,0,'Estimación cruda',false],['RR-L',1.263,m.rr.ci[0],.0005,'Taylor/Katz mostrado con 3 decimales',false],['RR-U',3.167,m.rr.ci[1],.0005,'Taylor/Katz mostrado con 3 decimales',false],
 ['OR',2.667,m.or.estimate,.0005,'OR de productos cruzados, no CMLE',false],['OR-L',1.417,m.or.ci[0],.0005,'Taylor/Woolf mostrado con 3 decimales',false],['OR-U',5.02,m.or.ci[1],.005,'Taylor/Woolf mostrado con 2 decimales',false],
 ['RD',.2,m.rd.estimate,1e-12,'Diferencia de riesgos (escala 0 a 1)',false],['R1',.4,m.r1.estimate,1e-12,'Riesgo expuestos',false],['R0',.2,m.r0.estimate,1e-12,'Riesgo no expuestos',false],
 ['RD-L',.07605,m.rd.ci[0],0,'Taylor en OpenEpi vs Newcombe/Wilson en StatPlanLab: métodos distintos',true],['RD-U',.324,m.rd.ci[1],0,'Taylor vs Newcombe/Wilson',true],
 ['R1-L',.3093,m.r1.ci[0],0,'Taylor vs Wilson; no es equivalencia de intervalos',true],['R1-U',.4981,m.r1.ci[1],0,'Taylor vs Wilson',true],
 ['R0-L',.1326,m.r0.ci[0],0,'Taylor vs Wilson',true],['R0-U',.2896,m.r0.ci[1],0,'Taylor vs Wilson',true]
])record('OpenEpi','OE-2x2-'+id,'observado_web_2026-12-20',p,ref,actual,tol,epi,note,diag);
const a={design:'independent',tails:2,alpha:.05,d:.5,target:.8};
record('G*Power','GP-T-01','ejemplo_publicado',JSON.stringify(a),64,requiredNT(a),0,'https://pmc.ncbi.nlm.nih.gov/articles/PMC8441096/','n por grupo; no se ejecutó G*Power');
const csv=s=>'"'+String(s??'').replaceAll('"','""')+'"',keys=Object.keys(rows[0]);
writeFileSync(join(out,'comparacion_referentes.csv'),keys.join(',')+'\n'+rows.map(r=>keys.map(k=>csv(r[k])).join(',')).join('\n')+'\n');
const pending=[
 ['G*Power','Pruebas t: 1 muestra, pares, dos grupos, a priori y potencia fija','Misma cola, d, alfa, n por grupo o pares, N2/N1=1; registrar versión y salida de protocolo.'],
 ['G*Power','Proporciones y correlación','Métodos no necesariamente equivalentes; cotejar solo si el modelo y los supuestos coinciden.'],
 ['OpenEpi','Más tablas 2×2, celdas cero, intervalos','Fisher, mid-P, CMLE y ajustes no disponibles en este prototipo. Comparar crudos, diseños e IC homólogos.'],
 ['SurveyMonkey','Más valores extremos y niveles de confianza','No equiparar tabla sugerida redondeada con calculadora; registrar devolución y resolución de z.'],
 ['Excel / LibreOffice','Apertura manual del XLSX exportado','Abrir archivo sintético de auditoría; verificar hojas, ceros iniciales, tipos y ausencia de fórmulas ejecutadas.'],
 ['Psicofácil / StatSuite','Cohen, Hedges, Glass y otras herramientas','Comparar parámetros y variantes, signo, correcciones y redondeo; registrar versión/URL.']
];
writeFileSync(join(out,'comparaciones_pendientes.csv'),'programa,alcance,protocolo,observado_por,fecha_version,resultado_externo,estado\n'+pending.map(r=>[...r,'','','','PENDIENTE'].map(csv).join(',')).join('\n')+'\n');
console.log('External recorded benchmarks:',rows.filter(r=>r.status==='APROBADO').length,'passed;',rows.filter(r=>r.status==='DIAGNOSTICO').length,'diagnostics.');
if(rows.some(r=>r.status==='FALLO'))process.exitCode=1;
