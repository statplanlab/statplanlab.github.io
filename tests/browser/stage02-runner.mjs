// Local QA only. Requires Node >=20 and installed Chromium/Chrome/Edge.
// Usage: node tests/browser/stage02-runner.mjs <audit-directory>
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const out=resolve(process.argv[2]||join(root,'validation','evidence','stage02-browser'));
mkdirSync(out,{recursive:true});
const candidates=[process.env.STATPLANLAB_BROWSER,
 join(process.env.ProgramFiles||'C:/Program Files','Google/Chrome/Application/chrome.exe'),
 join(process.env['ProgramFiles(x86)']||'C:/Program Files (x86)','Google/Chrome/Application/chrome.exe'),
 join(process.env.LOCALAPPDATA||'C:/','Google/Chrome/Application/chrome.exe'),
 join(process.env['ProgramFiles(x86)']||'C:/Program Files (x86)','Microsoft/Edge/Application/msedge.exe'),
 join(process.env.ProgramFiles||'C:/Program Files','Microsoft/Edge/Application/msedge.exe'),
 join(process.env.LOCALAPPDATA||'C:/','Microsoft/Edge/Application/msedge.exe'),
 '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
 '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
 '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/microsoft-edge'];
const browser=candidates.find(x=>x&&existsSync(x));
if(!browser){console.error('Chrome/Edge/Chromium no encontrado. Configura STATPLANLAB_BROWSER con la ruta completa del ejecutable antes de repetir.');process.exit(2)}
const routes=new Map();
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',png:'image/png',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
for(const rel of ['tests/browser/stage02.html','tests/browser/stage02-browser.js','tests/fixtures/synthetic/stage02-shared.xlsx','tests/fixtures/synthetic/stage02-inline.xlsx',...['index.html','style.css','app.js','engine.js','xlsx.js','brand-logo.png','icon.svg','reports.js','power-chart.js','planning3.js','analysis4.js','planning5.js','planning6.js'].map(f=>'dist/'+f)])routes.set('/'+rel,rel);
const expectedNames=["XLSX externo comprimido y dos hojas", "42 filas y encabezado físico 3", "Texto, Unicode, número, lógico y fórmula en caché", "Hoja secundaria y hoja inválida", "XLSX externo inline, sin caché, filas discontinuas", "Exportación XLSX almacenada y texto no ejecutable", "CSV UTF-8, comillas, líneas físicas y ceros", "ZIP CRC incorrecto rechazado", "ZIP truncado rechazado", "ZIP ruta insegura rechazada", "ZIP directorio incoherente rechazado", "ZIP duplicado rechazado", "XML DTD bloqueada", "Referencia de celda inválida bloqueada", "Celda duplicada bloqueada", "Índice compartido inexistente bloqueado", "Valor lógico inválido bloqueado", "Valor numérico inválido bloqueado", "Límite de columnas", "Muestra referencia reproducible", "G*Power ejemplo publicado 64/grupo", "SurveyMonkey resultado inicial 383 (N=100000, 95%, 5%)", "App real: navegación, guía y cabecera ES", "Cargar archivo real en control XLSX y advertir duplicados", "Selección real, mismo seed y filtro/paginación", "Descarga desde botón real, XLSX muestra/auditoría/marco", "Cambiar idioma conserva selección y logo", "Asistente de informes con selección y descarga TXT", "Hoja secundaria invalida selección anterior", "Importación inline advierte fórmula sin caché en inglés", "CSV real invalida XLSX y conserva textos", "Rechazo CSV no UTF-8, sin resultados residuales", "Archivo XLSX corrupto genera aviso en inglés", "Cambio a demo cancela lectura pendiente", "Inicio inglés conserva General y tarjetas", "Distribuciones t: lienzo no vacio, valor critico y potencia conservada", "Grafica: descarga PNG desde boton", "Grafica: unilateral, espanol y t no central", "Grafica: aproximacion normal y familias ampliadas", "03 ANOVA a priori, igual asignacion", "03 Chi cuadrado a priori", "03 Regresion a priori", "03 Cohorte RR y retencion", "03 Casos-controles OR", "03 Sensibilidad t bilingue", "03 Informe metodologico de sensibilidad en espanol", "03 Regreso a potencia t original", "03 visual potencia: botones separados", "03 visual potencia avanzada: tres acciones separadas", "03 visual epidemiologia: acciones ES EN y formulario", "03 visual movil: botones apilados sin contacto", "04 Fisher exacta y OR condicional en tabla 2x2", "04 Ceros: Fisher usa frecuencias originales", "04 Informe de epidemiologia exacta", "04 Seleccion sistematica reproducible", "04 Estratos proporcionales y pesos", "04 XLSX estratificado: pesos y hoja Estratos", "04 Cambio de idioma conserva metodo, estratos y muestra", "04 Estrato sin asignacion: rechazo y sin exportacion", "05 t desigual a priori razon 1 a 2", "05 t desigual potencia fija y sensibilidad", "05 cambio de idioma conserva razon y tamanos", "05 informe t desigual en ingles", "05 proporciones h desigual y retencion", "05 cohorte y casos-controles desiguales", "05 rechazo de asignacion y regreso al calculo original", "06 precision prevista con FPC y DEFF", "06 precision censo y bilingue", "06 MAS estimacion media y DEFF", "06 exportacion XLSX de estimacion", "06 estratificado estimacion ponderada y Kish", "06 informe ponderado y cambio de idioma", "06 sistematico sin varianza y rechazo no numerico", "06 invalida estimacion al cambiar muestra", "07 guia de objetivos y limites ES", "07 guia conserva objetivo EN", "07 diseno no implementado sin acceso engañoso", "07 informe de sesion independiente ES", "07 descarga respeta edicion TXT", "07 regeneracion en ingles y aviso"];
expectedNames.push("10.11 contraste resultados ES y EN","10.11 enlace salto y foco sin cambiar ruta","10.11 marca navega a inicio","10.11 alcance visible bilingue");
const expectedCount=expectedNames.length;
const nonce=randomBytes(24).toString('hex'),profile=mkdtempSync(join(tmpdir(),'statplanlab-qa-'));
let child,done=false,resolveResult,rejectResult;
const finished=new Promise((res,rej)=>{resolveResult=res;rejectResult=rej});
const fail=err=>{if(!done){done=true;rejectResult(err instanceof Error?err:Error(String(err)))}};
const server=createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method==='POST'&&u.pathname==='/__qa_result'&&u.searchParams.get('collector')===nonce&&!done){
  let data='',length=0;req.setEncoding('utf8');
  req.on('data',chunk=>{length+=Buffer.byteLength(chunk);if(length>4*1024*1024){req.destroy();fail('Informe QA excede límite.')}else data+=chunk});
  req.on('end',()=>{try{
   const r=JSON.parse(data);
   if(!Array.isArray(r.checks))throw Error('Informe QA sin lista de controles.');
   if(r.checks.length!==expectedCount)throw Error('Informe QA incompleto: recibidos '+r.checks.length+'; esperados '+expectedCount+'.');
   if(r.checks.some((x,i)=>!x||typeof x.ok!=='boolean'||x.name!==expectedNames[i]))throw Error('Identidad u orden de controles QA incorrectos.');
   const pass=r.checks.filter(x=>x.ok).length;
   if(pass!==r.passed||expectedCount-pass!==r.failed)throw Error('Conteos QA inconsistentes.');
   const e=r.evidence||{};delete r.evidence;
   writeFileSync(join(out,'browser_result.json'),JSON.stringify(r,null,2));
   const csv=x=>'"'+String(x??'').replaceAll('"','""')+'"';
   writeFileSync(join(out,'browser_checks.csv'),'caso,estado,detalle\n'+r.checks.map(x=>[x.name,x.ok?'APROBADO':'FALLO',x.detail??''].map(csv).join(',')).join('\n')+'\n');
   if(Array.isArray(e.contrast1011))writeFileSync(join(out,'contraste_real.json'),JSON.stringify(e.contrast1011,null,2));
   if(typeof e.xlsx==='string')writeFileSync(join(out,'muestra_sintetica.xlsx'),Buffer.from(e.xlsx,'base64'));
   if(typeof e.report==='string')writeFileSync(join(out,'informe_sintetico.txt'),e.report);
   res.writeHead(200,{'Content-Type':'text/plain'});res.end('OK');done=true;resolveResult(r);
  }catch(e){res.writeHead(400);res.end('Invalid result');fail(e)}});
 } else if(req.method==='GET'&&routes.has(u.pathname)){
  const f=routes.get(u.pathname);try{res.writeHead(200,{'Content-Type':mime[f.split('.').at(-1)]});res.end(readFileSync(join(root,f)))}catch{res.writeHead(404);res.end()}
 }else{res.writeHead(404);res.end()}
});
let logs='',timer;
try{
 await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});
 const addr=server.address(),url='http://127.0.0.1:'+addr.port+'/tests/browser/stage02.html?collector='+nonce;
 child=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-component-update','--disable-sync','--user-data-dir='+profile,url],{windowsHide:true,stdio:['ignore','ignore','pipe']});
 child.stderr.on('data',x=>{if(logs.length<100000)logs+=x.toString()});
 child.once('error',fail);child.once('exit',code=>{if(!done)fail('Navegador terminó con código '+code)});
 timer=setTimeout(()=>fail('Tiempo máximo de QA en navegador (120 s).'),120000);
 const r=await finished;
 console.log('Browser QA: '+r.passed+' / '+r.checks.length+'; '+r.failed+' failures.');
 for(const x of r.checks.filter(x=>!x.ok))console.error('FALLO: '+x.name+' | '+(x.detail||'sin detalle'));
 if(r.failed||!existsSync(join(out,'muestra_sintetica.xlsx'))||!existsSync(join(out,'informe_sintetico.txt')))process.exitCode=1;
}catch(e){console.error(e.message);process.exitCode=1}
finally{
 clearTimeout(timer);if(child&&!child.killed)try{child.kill()}catch{}
 server.closeAllConnections?.();server.close();
 writeFileSync(join(out,'browser_stderr.txt'),logs);try{rmSync(profile,{recursive:true,force:true,maxRetries:2,retryDelay:150})}catch{}
}
