import {unzip,openWorkbook,createWorkbook,zip,parseCSV} from '../../dist/xlsx.js';
import {sampleIndices,sampleSize,requiredNT} from '../../dist/engine.js';
const results=[],evidence={};
const test=async(name,fn)=>{try{if(await fn()!==true)throw Error('unexpected result');results.push({name,ok:true})}catch(e){results.push({name,ok:false,detail:String(e.message||e)})}};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const rejects=async(fn,pattern)=>{try{await fn();return false}catch(e){return pattern.test(e.message)}};
const bytes=async name=>{const r=await fetch('../fixtures/synthetic/'+name);if(!r.ok)throw Error('fixture HTTP '+r.status);return r.arrayBuffer()};
const base=async ()=>new Uint8Array(await createWorkbook([{name:'Marco',rows:[['ID','valor'],['0001',2],['=1+2',false]]}]).arrayBuffer());
const asB64=async blob=>{let a=new Uint8Array(await blob.arrayBuffer()),s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const waitFor=async(fn,desc)=>{for(let i=0;i<200;i++){if(fn())return;await pause(25)}throw Error('Timeout: '+desc)};
let fixture,inline,book;
await test('XLSX externo comprimido y dos hojas',async()=>{fixture=await bytes('stage02-shared.xlsx');book=await openWorkbook(fixture);return equal(book.sheets.map(s=>s.name),['Marco síntético','Otra hoja'])});
await test('42 filas y encabezado físico 3',()=>{let d=book.read(0);return d.headerRow===3&&d.rows.length===42&&d.rows[0].row===4&&d.rows[5].row===9&&d.rows[6].row===11&&d.rows[41].row===46});
await test('Texto, Unicode, número, lógico y fórmula en caché',()=>{let d=book.read(0);return equal(d.header,['ID','Texto','Valor','Activo','Fórmula'])&&equal(d.rows[0].values,['0001','Árbol & <test>',2.25,true,3])&&equal(d.rows[1].values,['0002','=2+2',4.5,false,''])&&d.formulas===1&&d.missingFormulas===0});
await test('Hoja secundaria y hoja inválida',async()=>equal(book.read(1).rows[0].values,['otra','independiente'])&&await rejects(()=>book.read(2),/Hoja XLSX/));
await test('XLSX externo inline, sin caché, filas discontinuas',async()=>{inline=await bytes('stage02-inline.xlsx');let b=await openWorkbook(inline),d=b.read(0);return equal(d.rows.map(r=>r.row),[2,3,5])&&d.formulas===1&&d.missingFormulas===1&&equal(d.rows[0].values,['0007','Español ñ & < >',1.125,false,''])&&equal(d.rows[1].values,['','','','',''])&&equal(d.rows[2].values,['0009','',-10,'',''])});
await test('Exportación XLSX almacenada y texto no ejecutable',async()=>{let b=await openWorkbook((await base()).buffer),d=b.read(0);return equal(d.rows.map(r=>r.values),[['0001',2],['=1+2',false]])&&d.formulas===0});
await test('CSV UTF-8, comillas, líneas físicas y ceros',()=>{const d=parseCSV('\uFEFFID;Texto\r\n0001;"a;b"\r\n0002;"línea\n2"\r\n0003;"a""b"');return equal(d.rows.map(r=>r.row),[2,3,5])&&equal(d.rows.map(r=>r.values),[['0001','a;b'],['0002','línea\n2'],['0003','a"b']])});
await test('ZIP CRC incorrecto rechazado',async()=>{let b=await base(),v=new DataView(b.buffer);b[30+v.getUint16(26,true)+v.getUint16(28,true)+3]^=1;return rejects(()=>unzip(b.buffer),/CRC/)});
await test('ZIP truncado rechazado',async()=>{let b=await base();return rejects(()=>unzip(b.slice(0,-10).buffer),/XLSX no válido/)});
await test('ZIP ruta insegura rechazada',async()=>rejects(async()=>unzip(await zip({'../bad':'data'}).arrayBuffer()),/Nombre ZIP/));
await test('ZIP directorio incoherente rechazado',async()=>{let b=await base(),v=new DataView(b.buffer);v.setUint32(b.length-22+12,0,true);return rejects(()=>unzip(b.buffer),/Directorio ZIP/)});
await test('ZIP duplicado rechazado',async()=>{let b=await zip({a:'1',b:'2'}).arrayBuffer(),v=new DataView(b),u=new Uint8Array(b),start=v.getUint32(b.byteLength-6,true),second=start+47,pos=v.getUint32(second+42,true);u[second+46]=97;u[pos+30]=97;return rejects(()=>unzip(b),/duplicado/)});
const E=new TextEncoder(),D=new TextDecoder();
const replaceXML=async (name,fn)=>{let m=await unzip((await base()).buffer),o=Object.fromEntries(m);o[name]=E.encode(fn(D.decode(o[name])));return zip(o).arrayBuffer()};
const sheet='xl/worksheets/sheet1.xml';
await test('XML DTD bloqueada',async()=>rejects(async()=>{let b=await replaceXML(sheet,s=>s.replace('<worksheet','<!DOCTYPE worksheet [<!ENTITY x "test">]><worksheet'));(await openWorkbook(b)).read(0)},/DTD/));
await test('Referencia de celda inválida bloqueada',async()=>rejects(async()=>{let b=await replaceXML(sheet,s=>s.replace('r="A2"','r="A9"'));(await openWorkbook(b)).read(0)},/Referencia/));
await test('Celda duplicada bloqueada',async()=>rejects(async()=>{let b=await replaceXML(sheet,s=>s.replace('r="B2"','r="A2"'));(await openWorkbook(b)).read(0)},/duplicada/));
await test('Índice compartido inexistente bloqueado',async()=>rejects(async()=>{let b=await replaceXML(sheet,s=>s.replace(/<c r="A2".*?<\/c>/,'<c r="A2" t="s"><v>999</v></c>'));(await openWorkbook(b)).read(0)},/texto compartido/));
await test('Valor lógico inválido bloqueado',async()=>rejects(async()=>{let b=await replaceXML(sheet,s=>s.replace('t="b"><v>0','t="b"><v>2'));(await openWorkbook(b)).read(0)},/lógico/));
await test('Valor numérico inválido bloqueado',async()=>rejects(async()=>{let b=await replaceXML(sheet,s=>s.replace('<v>2</v>','<v>Infinity</v>'));(await openWorkbook(b)).read(0)},/numérico/));
await test('Límite de columnas',async()=>rejects(async()=>{let b=await replaceXML(sheet,s=>s.replace('r="B2"','r="SS2"'));(await openWorkbook(b)).read(0)},/512 columnas/));
await test('Muestra referencia reproducible',()=>equal(sampleIndices(42,5,2026),[2,17,28,41,14]));
await test('G*Power ejemplo publicado 64/grupo',()=>requiredNT({design:'independent',tails:2,alpha:.05,d:.5,target:.8})===64);
await test('SurveyMonkey resultado inicial 383 (N=100000, 95%, 5%)',()=>sampleSize({kind:'proportion',N:100000,confidence:.95,margin:.05,p:.5,deff:1,response:1}).n===383);
let w,doc,get,route,change,loadFile,ids,captured=[];
await test('App real: navegación, guía y cabecera ES',async()=>{
 const iframe=document.getElementById('app');iframe.src='../../dist/index.html#inicio';
 await waitFor(()=>iframe.contentDocument?.querySelector('#nav button'),'app load');
 w=iframe.contentWindow;doc=w.document;get=id=>doc.getElementById(id);
 change=(id,value)=>{get(id).value=value;get(id).dispatchEvent(new w.Event('change',{bubbles:true}))};
 route=async id=>{let el=doc.querySelector('nav [data-go="'+id+'"]');if(!el)throw Error('route '+id);el.click();await waitFor(()=>w.location.hash==='#'+id&&doc.querySelector('nav [data-go="'+id+'"]')?.getAttribute('aria-current')==='page','route '+id)};
 change('language-select','es');
 const home=get('crumb').textContent==='General'&&doc.querySelectorAll('.module').length===6;
 await route('muestra');return home&&get('crumb').textContent==='Planificación'&&doc.querySelector('details')!==null&&get('out').textContent.includes('370')
});
await test('Cargar archivo real en control XLSX y advertir duplicados',async()=>{
 await route('seleccion');loadFile=async (filename,data)=>{const file=new w.File([data],filename,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),dt=new w.DataTransfer();dt.items.add(file);get('file').files=dt.files;get('file').dispatchEvent(new w.Event('change',{bubbles:true}));await waitFor(()=>get('status')&&!get('status').textContent.includes('Leyendo archivo')&&!get('status').textContent.includes('Reading file'),'upload '+filename)};
 await loadFile('stage02-shared.xlsx',fixture);
 if(!get('status').textContent.includes('42')||!get('status').textContent.includes('Encabezado: fila 3'))return false;
 change('idcheck','0');return get('warning').textContent.includes('1 repeticiones')&&doc.querySelectorAll('#tableout tbody tr').length===25;
});
await test('Selección real, mismo seed y filtro/paginación',()=>{
 get('sn').value=5;get('seed').value=2026;get('draw').click();
 ids=()=>[...doc.querySelectorAll('#tableout tbody tr')].map(x=>Number(x.cells[0].textContent));
 if(!equal(ids(),[6,19,22,33,46])||!doc.querySelectorAll('#tableout tr.selected').length)return false;
 get('draw').click();if(!equal(ids(),[6,19,22,33,46]))return false;
 change('filter','excluded');if(ids().length!==25||doc.querySelectorAll('#tableout tr.selected').length)return false;
 get('next').click();if(ids().length!==12)return false;
 change('filter','selected');return equal(ids(),[6,19,22,33,46]);
});
await test('Descarga desde botón real, XLSX muestra/auditoría/marco',async()=>{
 const oldURL=w.URL.createObjectURL.bind(w.URL),oldClick=w.HTMLAnchorElement.prototype.click;
 w.URL.createObjectURL=blob=>{captured.push(blob);return oldURL(blob)};
 w.HTMLAnchorElement.prototype.click=function(){if(!this.download)return oldClick.call(this)};
 get('full').checked=true;get('xlsx').click();
 if(captured.length!==1)return false;
 const blob=captured[0],ab=new Uint8Array(await blob.arrayBuffer()).slice().buffer;let wb=await openWorkbook(ab);
 const samp=wb.read(0),audit=wb.read(1),frame=wb.read(2),meta=Object.fromEntries(audit.rows.map(r=>r.values));
 evidence.xlsx=await asB64(blob);
 return equal(wb.sheets.map(s=>s.name),['Muestra','Auditoria','Marco'])&&samp.rows.length===5&&equal(samp.rows.map(r=>r.values[0]),[6,22,33,46,19])&&equal(samp.rows.map(r=>r.values[1]),[1,2,3,4,5])&&frame.rows.length===42&&frame.rows.filter(r=>r.values[1]===1).length===5&&meta.Marco===42&&meta.Muestra===5&&meta.Semilla===2026&&/^[0-9a-f]{64}$/.test(meta['SHA-256']);
});
await test('Cambiar idioma conserva selección y logo',()=>{
 const logo=doc.querySelector('.brand img').getAttribute('src');change('language-select','en');return equal(ids(),[6,19,22,33,46])&&get('crumb').textContent==='Planning'&&get('xlsx').textContent.includes('Download sample')&&doc.querySelector('.brand img').getAttribute('src')===logo;
});
await test('Asistente de informes con selección y descarga TXT',async()=>{
 await route('informes');change('report-source','seleccion');change('report-style','technical');
 const draft=get('report-text').value;if(!draft.includes('2026')||!draft.includes('42')||!draft.includes('5'))return false;
 get('download-report').click();if(captured.length!==2)return false;
 evidence.report=await captured[1].text();return evidence.report===draft;
});
await test('Hoja secundaria invalida selección anterior',async()=>{await route('seleccion');change('sheet','1');return get('status').textContent.includes('1 records')&&!get('xlsx')&&ids().length===1});
await test('Importación inline advierte fórmula sin caché en inglés',async()=>{await loadFile('stage02-inline.xlsx',inline);return get('status').textContent.includes('lack cached values')&&ids().length===3});
await test('CSV real invalida XLSX y conserva textos',async()=>{await loadFile('qa.csv','ID;texto\r\n0001;"a;b"\r\n0002;=1+2');return ids().length===2&&doc.querySelector('#tableout tbody').textContent.includes('0001')&&!get('sheet')});
await test('Rechazo CSV no UTF-8, sin resultados residuales',async()=>{await loadFile('bad.csv',new Uint8Array([0xff,0xfe,0x61]));return get('status').textContent.includes('CSV is not valid UTF-8')&&!get('xlsx')&&!get('draw')});
await test('Archivo XLSX corrupto genera aviso en inglés',async()=>{await loadFile('bad.xlsx',new Uint8Array([1,2,3]));return get('status').textContent.includes('Invalid XLSX or exceeds 35 MB')&&!get('draw')});
await test('Cambio a demo cancela lectura pendiente',async()=>{
 const input=get('file'),f=new w.File([fixture],'late.xlsx'),dt=new w.DataTransfer();dt.items.add(f);input.files=dt.files;
 input.dispatchEvent(new w.Event('change',{bubbles:true}));get('demo').click();await pause(400);return get('status').textContent.includes('Example frame')&&!get('sheet')
});
await test('Inicio inglés conserva General y tarjetas',async()=>{await route('inicio');return get('crumb').textContent==='General'&&doc.querySelectorAll('.module').length===6});
await test('Distribuciones t: lienzo no vacio, valor critico y potencia conservada',async()=>{
 await route('potencia');
 const c=get('distribution-canvas'),g=c?.getContext('2d');
 return c&&g&&c.width>0&&[...g.getImageData(0,0,c.width,c.height).data].some((v,i)=>i%4!==3&&v<200)&&
   get('power-distribution').textContent.includes('Central and noncentral Student t')&&
   get('power-distribution').textContent.includes('1.9789706')&&get('out').textContent.includes('128');
});
await test('Grafica: descarga PNG desde boton',()=>{
 let name='',href='';const previous=w.HTMLAnchorElement.prototype.click;
 w.HTMLAnchorElement.prototype.click=function(){name=this.download;href=this.href};
 try{get('download-distribution').click();}finally{w.HTMLAnchorElement.prototype.click=previous}
 return /StatPlanLab_t_64[.]png$/.test(name)&&href.startsWith('data:image/png;base64,')&&href.length>1000;
});
await test('Grafica: unilateral, espanol y t no central',()=>{
 get('tails').value='1';get('calculate').click();change('language-select','es');
 return get('tails').value==='1'&&get('power-distribution').textContent.includes('t de Student central y no central')&&
   get('power-distribution').textContent.includes('Error tipo II')&&get('download-distribution').textContent.includes('Descargar');
});
await test('Grafica: aproximacion normal y familias ampliadas',()=>{
 get('method').value='normal';get('calculate').click();
 if(!get('power-distribution').textContent.includes('Modelo normal aproximado'))return false;
 get('family').value='proportions';get('calculate').click();
 if(!get('distribution-canvas')||!get('power-distribution').textContent.includes('Valor crítico z'))return false;
 get('family').value='correlation';get('calculate').click();change('language-select','en');
 return get('power-distribution').textContent.includes('Approximate normal model')&&get('power-distribution').textContent.includes('Critical value z');
});
await test('03 ANOVA a priori, igual asignacion',async()=>{
 await route('potencia');change('language-select','en');get('family').value='anova';get('s3mode').value='a';get('calculate').click();
 return get('out').textContent.includes('159')&&get('chart').width>0&&!get('s3groups').hidden;
});
await test('03 Chi cuadrado a priori',()=>{get('family').value='chi';get('s3effect').value='.3';get('calculate').click();return get('out').textContent.includes('133')&&!get('s3chi').hidden;});
await test('03 Regresion a priori',()=>{get('family').value='regression';get('s3effect').value='.25';get('calculate').click();return get('out').textContent.includes('58')&&!get('s3reg').hidden;});
await test('03 Cohorte RR y retencion',()=>{get('family').value='cohort';get('s3response').value='80';get('calculate').click();return get('out').textContent.includes('164')&&get('out').textContent.includes('206')&&get('out').textContent.includes('0.4');});
await test('03 Casos-controles OR',()=>{get('family').value='casecontrol';get('s3response').value='100';get('calculate').click();return get('out').textContent.includes('344')&&get('out').textContent.includes('0.33333');});
await test('03 Sensibilidad t bilingue',()=>{get('family').value='t-sensitivity';get('s3n').value='120';get('calculate').click();const en=get('out').textContent.includes('0.36315');change('language-select','es');return en&&get('out').textContent.includes('Efecto mínimo detectable')&&get('s3mode').value==='s';});
await test('03 Informe metodologico de sensibilidad en espanol',async()=>{await route('informes');change('report-source','potencia');return get('report-text').value.includes('efecto indicado es el mínimo detectable')&&get('report-text').value.includes('240');});
await test('03 Regreso a potencia t original',async()=>{await route('potencia');get('family').value='means';get('calculate').click();return get('out').textContent.includes('128')&&get('distribution-canvas').width>0;});
const spacedActions=()=>{const row=get('out').querySelector('.result-actions'),buttons=[...row.querySelectorAll('.btn')];if(w.getComputedStyle(row).display!=='flex'||parseFloat(w.getComputedStyle(row).gap)<12||buttons.length<2)return false;return buttons.every((b,i)=>{if(!i)return true;const x=buttons[i-1].getBoundingClientRect(),y=b.getBoundingClientRect();return y.left-x.right>=11||y.top-x.bottom>=11;});};
await test('03 visual potencia: botones separados',()=>spacedActions());
await test('03 visual potencia avanzada: tres acciones separadas',()=>{get('family').value='anova';get('s3mode').value='a';get('calculate').click();return get('out').querySelectorAll('.result-actions .btn').length===3&&spacedActions();});
await test('03 visual epidemiologia: acciones ES EN y formulario',async()=>{await route('epi');change('language-select','es');const es=spacedActions()&&doc.querySelector('.epi-plan-actions').getBoundingClientRect().bottom+11<=get('calculate').getBoundingClientRect().top;change('language-select','en');return es&&spacedActions();});
await test('03 visual movil: botones apilados sin contacto',async()=>{const iframe=document.getElementById('app'),width=iframe.style.width;try{iframe.style.width='420px';await pause(150);const row=get('out').querySelector('.result-actions'),bs=[...row.querySelectorAll('.btn')];return spacedActions()&&bs.length===2&&bs[1].getBoundingClientRect().top>=bs[0].getBoundingClientRect().bottom+11;}finally{iframe.style.width=width;}});
await test('04 Fisher exacta y OR condicional en tabla 2x2',async()=>{
 await route('epi');change('language-select','es');const out=get('epi-tests4').textContent;
 return out.includes('Fisher bilateral')&&out.includes('0,003192')&&out.includes('2,6534')&&out.includes('5,3132');
});
await test('04 Ceros: Fisher usa frecuencias originales',()=>{
 get('ea').value=0;get('eb').value=15;get('ec').value=4;get('ed').value=10;get('calculate').click();
 const before=get('epi-tests4').textContent;change('epi-zero','half');get('calculate').click();
 return before.includes('Fisher')&&before===get('epi-tests4').textContent;
});
await test('04 Informe de epidemiologia exacta',async()=>{await route('informes');change('report-source','epi');return get('report-text').value.includes('Fisher bilateral')&&get('report-text').value.includes('OR condicional');});
await test('04 Seleccion sistematica reproducible',async()=>{
 await route('seleccion');get('demo').click();change('sample-method','systematic');get('sn').value=10;get('seed').value=2026;get('draw').click();
 const first=ids();get('draw').click();return first.length===10&&equal(first,ids())&&get('design-summary').textContent.includes('Salto fraccionario');
});
await test('04 Estratos proporcionales y pesos',()=>{
 change('sample-method','stratified');change('stratum','3');get('sn').value=10;get('draw').click();
 const a=[...get('strata-allocation').querySelectorAll('tbody tr')].map(x=>Number(x.cells[2].textContent));
 return equal(a,[4,3,3])&&ids().length===10;
});
await test('04 XLSX estratificado: pesos y hoja Estratos',async()=>{
 const count=captured.length;get('full').checked=true;get('xlsx').click();if(captured.length!==count+1)return false;
 const ab=new Uint8Array(await captured[count].arrayBuffer()).slice().buffer,wb=await openWorkbook(ab),sample=wb.read(0),st=wb.read(2);
 return equal(wb.sheets.map(x=>x.name),['Muestra','Auditoria','Estratos','Marco'])&&sample.header.includes('_pi_diseno')&&sample.header.includes('_peso_diseno')&&st.rows.length===3&&sample.rows.every(row=>Math.abs(row.values[2]*row.values[3]-1)<1e-9);
});
await test('04 Cambio de idioma conserva metodo, estratos y muestra',()=>{
 const before=ids();change('language-select','en');return get('sample-method').value==='stratified'&&get('design-summary').textContent.includes('Allocation by stratum')&&equal(ids(),before);
});
await test('04 Estrato sin asignacion: rechazo y sin exportacion',()=>{
 get('sn').value=1;get('draw').click();return !get('xlsx')&&get('tableout').textContent.includes('zero allocation');
});
await test('05 t desigual a priori razon 1 a 2',async()=>{
 await route('potencia');change('language-select','es');get('family').value='t5';get('calculate').click();
 const o=get('out').textContent;return o.includes('144')&&o.includes('48')&&o.includes('96')&&o.includes('80,214')&&get('chart').width>0;
});
await test('05 t desigual potencia fija y sensibilidad',()=>{
 get('s5mode').value='p';get('calculate').click();if(!get('out').textContent.includes('84,6258'))return false;
 get('s5mode').value='s';get('calculate').click();return get('out').textContent.includes('0,469987')&&get('out').textContent.includes('Efecto mínimo detectable');
});
await test('05 cambio de idioma conserva razon y tamanos',()=>{
 change('language-select','en');return get('family').value==='t5'&&get('s5mode').value==='s'&&get('out').textContent.includes('Minimum detectable effect')&&get('out').textContent.includes('0.469987');
});
await test('05 informe t desigual en ingles',async()=>{
 await route('informes');change('report-source','potencia');return get('report-text').value.includes('n₁ = 60')&&get('report-text').value.includes('n₂ = 90')&&get('report-text').value.includes('common variance');
});
await test('05 proporciones h desigual y retencion',async()=>{
 await route('potencia');get('family').value='h5';get('s5mode').value='a';get('s5r1').value='80';get('s5r2').value='75';get('calculate').click();
 const o=get('out').textContent;return o.includes('144')&&o.includes('80.743')&&o.includes('Group 1 invitations')&&o.includes('128')&&o.includes('Not an exact binomial test');
});
await test('05 cohorte y casos-controles desiguales',()=>{
 get('family').value='cohort5';get('calculate').click();if(!get('out').textContent.includes('180'))return false;
 get('family').value='casecontrol5';get('calculate').click();return get('out').textContent.includes('378')&&get('s5mode').querySelector('[value=s]').disabled;
});
await test('05 rechazo de asignacion y regreso al calculo original',()=>{
 get('s5a').value='0';get('calculate').click();if(get('s5png'))return false;
 get('family').value='means';get('calculate').click();return get('out').textContent.includes('128')&&get('distribution-canvas').width>0;
});
await test('06 precision prevista con FPC y DEFF',async()=>{
 await route('muestra');change('language-select','es');
 const a=get('p6output').textContent;if(!a.includes('4,99979'))return false;
 change('p6deff','0.5');return get('p6output').textContent.includes('3,53539')&&get('p6output').textContent.includes('740');
});
await test('06 precision censo y bilingue',()=>{
 change('p6N','370');change('language-select','en');return get('p6deff').value==='0.5'&&get('p6N').value==='370'&&get('p6output').textContent.includes('Expected margin of error')&&get('p6output').textContent.includes('0 pp');
});
await test('06 MAS estimacion media y DEFF',async()=>{
 await route('seleccion');get('demo').click();change('sample-method','srs');get('sn').value=10;get('seed').value=2026;get('draw').click();change('e6column','2');
 const o=get('e6metrics')?.textContent??'';return o.includes('45.8')&&o.includes('3.182766')&&o.includes('Weighted estimate')&&get('e6status').textContent.includes('Approximate t-Wald');
});
await test('06 exportacion XLSX de estimacion',async()=>{
 const c=captured.length;get('e6download').click();if(captured.length!==c+1)return false;
 const ab=new Uint8Array(await captured[c].arrayBuffer()).slice().buffer,wb=await openWorkbook(ab),d=wb.read(0);
 return wb.sheets[0].name==='Estimate'&&d.rows.some(r=>r.values[0]==='estimate'&&Math.abs(r.values[1]-45.8)<1e-9)&&d.rows.some(r=>r.values[0]==='method'&&r.values[1]==='srs');
});
await test('06 estratificado estimacion ponderada y Kish',()=>{
 change('sample-method','stratified');change('stratum','3');get('sn').value=10;get('draw').click();change('e6column','2');const o=get('e6metrics')?.textContent??'';
 return o.includes('38.454167')&&o.includes('0.598809')&&o.includes('9.897');
});
await test('06 informe ponderado y cambio de idioma',async()=>{
 change('language-select','es');if(!get('e6metrics')?.textContent.includes('38,454167'))return false;
 await route('informes');change('report-source','seleccion');return get('report-text').value.includes('Estimación ponderada')&&get('report-text').value.includes('DEFF frente a MAS');
});
await test('06 sistematico sin varianza y rechazo no numerico',async()=>{
 await route('seleccion');change('sample-method','systematic');get('sn').value=10;get('draw').click();change('e6column','2');if(!get('e6status')?.textContent.includes('no se estima la varianza'))return false;
 change('e6column','0');return !get('e6download')&&get('e6status').textContent.includes('no numérico');
});
await test('06 invalida estimacion al cambiar muestra',()=>{
 change('e6column','2');if(!get('e6download'))return false;
 get('sn').value=11;get('sn').dispatchEvent(new w.Event('input',{bubbles:true}));return get('estimate6-panel').hidden&&!get('e6download');
});
await test('07 guia de objetivos y limites ES',async()=>{
 change('language-select','es');await route('guia');change('goal','paired');
 return get('goal').options.length===18&&get('guide7-recommendation').textContent.includes('dentro de cada par')&&get('guide7-action').querySelector('[data-go="potencia"]')!==null;
});
await test('07 guia conserva objetivo EN',()=>{
 change('language-select','en');
 return get('goal').value==='paired'&&get('guide7-recommendation').textContent.includes('within-pair differences')&&get('guide7-checks').textContent.includes('d_z');
});
await test('07 diseno no implementado sin acceso engañoso',()=>{
 change('goal','unsupported');return get('guide7-recommendation').textContent.includes('not implemented')&&!get('guide7-action');
});
await test('07 informe de sesion independiente ES',async()=>{
 change('language-select','es');await route('muestra');await route('lab');await route('informes');
 if(!get('session7-download').disabled)return false;
 change('report-style','technical');get('session7-generate').click();
 const draft=get('session7-text').value;
 return !get('session7-download').disabled&&draft.includes('Informe de sesión')&&draft.includes('mismo estudio')&&draft.includes('Cálculo del tamaño muestral')&&draft.includes('Exploración de precisión de una media');
});
await test('07 descarga respeta edicion TXT',async()=>{
 const c=captured.length;get('session7-text').value+='\nRevision sintetica 07';get('session7-download').click();
 return captured.length===c+1&&(await captured[c].text())===get('session7-text').value;
});
await test('07 regeneracion en ingles y aviso',()=>{
 change('language-select','en');if(!get('session7-download').disabled)return false;
 get('session7-generate').click();const draft=get('session7-text').value;
 return draft.includes('Session report')&&draft.includes('same study')&&draft.includes('Sample size calculation')&&!draft.includes('Revision sintetica 07');
});
// Stage 10.11: checks in the actual local browser, not a mock DOM.
const lumi1011=rgb=>{const parts=rgb.match(/[\d.]+/g).slice(0,3).map(x=>Number(x)/255);return parts.map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)};
const ratio1011=(a,b)=>{let x=lumi1011(a),y=lumi1011(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
await test('10.11 contraste resultados ES y EN',async()=>{
 evidence.contrast1011=[];
 for(const language of ['es','en']){
  change('language-select',language);await route('muestra');
  for(const selector of ['.primary small','.primary span','.metric span']){
   const elements=[...get('out').querySelectorAll(selector)];
   if(!elements.length)throw Error('Missing '+selector+' '+language);
   for(const el of elements){
    const fg=w.getComputedStyle(el).color,bg=w.getComputedStyle(el.closest('.primary,.metric')).backgroundColor;
    const contrast=ratio1011(fg,bg);evidence.contrast1011.push({language,selector,fg,bg,contrast});
    if(contrast<4.5)throw Error(selector+' '+language+' '+contrast.toFixed(3));
   }
  }
 }
 return true;
});
await test('10.11 enlace salto y foco sin cambiar ruta',async()=>{
 for(const language of ['es','en']){
  change('language-select',language);await route('muestra');
  const skip=get('skip-content'),hash=w.location.hash,before=get('out').textContent;
  if(skip.textContent!==(language==='es'?'Saltar al contenido principal':'Skip to main content')||skip.hash!=='#content')return false;
  skip.focus();if(doc.activeElement!==skip)return false;
  skip.click();if(doc.activeElement!==get('content')||w.location.hash!==hash||get('out').textContent!==before)return false;
 }
 return true;
});
await test('10.11 marca navega a inicio',async()=>{
 await route('muestra');const b=doc.querySelector('button.brand[data-go="inicio"]');
 if(!b)return false;b.focus();if(doc.activeElement!==b)return false;
 b.click();await waitFor(()=>w.location.hash==='#inicio'&&get('crumb').textContent==='General','brand home');
 return true;
});
await test('10.11 alcance visible bilingue',async()=>{
 for(const language of ['es','en']){
  change('language-select',language);await route('acerca');
  const t=get('content').textContent;
  if(!t.includes('0.1.0')||!t.includes('ANOVA')||!t.includes('Fisher')||!t.includes('Welch')||!t.includes('MIT'))return false;
 }
 return true;
});
const report={browser:navigator.userAgent,checks:results,passed:results.filter(r=>r.ok).length,failed:results.filter(r=>!r.ok).length,evidence};
document.getElementById('status').textContent=report.passed+' aprobados; '+report.failed+' fallos.';
document.getElementById('result').textContent=JSON.stringify({checks:results,browser:report.browser},null,2);
document.documentElement.dataset.finished='true';
// A standalone preview has no collector. A local driver receives exclusively synthetic evidence.
if(location.search.includes('collector=')){try{await fetch('/__qa_result?'+location.search.slice(1),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(report)})}catch(e){document.getElementById('status').textContent+=' No se pudo registrar evidencia: '+e.message}}
