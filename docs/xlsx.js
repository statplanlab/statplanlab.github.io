const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true}),NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const MAX_RAW=100*1024*1024, MAX_ARCHIVE=35*1024*1024, MAX_CELLS=2000000, MAX_COLS=512;
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const safeName=n=>n.length>0&&!n.startsWith('/')&&!n.includes('\\')&&!n.includes('\0')&&!n.split('/').some(p=>p==='.'||p==='..')&&!/^[A-Za-z]:/.test(n);
const xml=s=>{if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('DTD y entidades XML no admitidas.');const p=new DOMParser().parseFromString(s,'application/xml');if(p.querySelector('parsererror'))throw Error('XML no válido.');return p};
const tags=(doc,name)=>[...doc.getElementsByTagNameNS('*',name)];
export async function unzip(buffer){
 if(!(buffer instanceof ArrayBuffer))throw Error('XLSX no válido.');
 const bytes=new Uint8Array(buffer),dv=new DataView(buffer);
 if(bytes.length<22||bytes.length>MAX_ARCHIVE)throw Error('XLSX no válido o supera 35 MB.');
 const u16=i=>dv.getUint16(i,true),u32=i=>dv.getUint32(i,true);
 let end=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){end=i;break}
 if(end<0)throw Error('XLSX no válido.');
 const count=u16(end+10),centralStart=u32(end+16),centralSize=u32(end+12);
 if(u16(end+4)||u16(end+6)||u16(end+8)!==count||count===65535||centralStart===0xffffffff||centralSize===0xffffffff)throw Error('ZIP64 o ZIP multidisco no compatible.');
 if(!count||count>5000)throw Error('ZIP demasiado complejo.');
 if(centralStart+centralSize!==end)throw Error('Directorio ZIP inválido.');
 let at=centralStart,map=new Map(),total=0;const regions=[];
 for(let i=0;i<count;i++){
  if(at+46>end||u32(at)!==0x02014b50)throw Error('Directorio ZIP inválido.');
  const flag=u16(at+8),method=u16(at+10),crc=u32(at+16),size=u32(at+20),raw=u32(at+24),nl=u16(at+28),ex=u16(at+30),co=u16(at+32),pos=u32(at+42);
  if(at+46+nl+ex+co>end||u16(at+34)!==0)throw Error('Directorio ZIP inválido.');
  const nameBytes=bytes.slice(at+46,at+46+nl);
  let name;try{name=dec.decode(nameBytes)}catch{throw Error('Nombre ZIP no válido.')}
  at+=46+nl+ex+co;
  if(!safeName(name)||map.has(name))throw Error('Nombre ZIP no válido o duplicado.');
  if(flag&1||flag&64)throw Error('Libro cifrado no compatible.');
  if(flag&~0x080e)throw Error('Indicadores ZIP no compatibles.');
  if(size===0xffffffff||raw===0xffffffff||pos===0xffffffff)throw Error('ZIP64 o ZIP multidisco no compatible.');
  total+=raw;if(total>MAX_RAW)throw Error('Máximo 100 MB descomprimidos.');
  if(pos+30>centralStart||u32(pos)!==0x04034b50)throw Error('Entrada inválida.');
  const lnl=u16(pos+26),lex=u16(pos+28),start=pos+30+lnl+lex;
  if(start>centralStart||start+size>centralStart||u16(pos+6)!==flag||u16(pos+8)!==method||!same(bytes.slice(pos+30,pos+30+lnl),nameBytes))throw Error('Entrada ZIP inconsistente.');
  if(!(flag&8)&&(u32(pos+14)!==crc||u32(pos+18)!==size||u32(pos+22)!==raw))throw Error('Entrada ZIP inconsistente.');
  let finish=start+size;
  if(flag&8){
   if(finish+12>centralStart)throw Error('Entrada ZIP inconsistente.');
   // Optional data-descriptor signature; distinguish from a CRC equal to the signature.
   let desc=finish;
   const plain=u32(desc)===crc&&u32(desc+4)===size&&u32(desc+8)===raw;
   if(!plain&&finish+16<=centralStart&&u32(desc)===0x08074b50)desc+=4;
   if(u32(desc)!==crc||u32(desc+4)!==size||u32(desc+8)!==raw)throw Error('Entrada ZIP inconsistente.');
   finish=desc+12;
  }
  regions.push([pos,finish]);
  let chunk=bytes.slice(start,start+size);
  if(method===8){
   if(typeof DecompressionStream!=='function')throw Error('Navegador sin descompresión XLSX.');
   let reader;try{reader=new Blob([chunk]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()}catch{throw Error('Navegador sin descompresión XLSX.')}
   let parts=[],len=0;try{while(true){let {done,value}=await reader.read();if(done)break;len+=value.length;if(len>raw){await reader.cancel();throw Error('Tamaño descomprimido inconsistente.')}parts.push(value)}}catch{throw Error('Datos ZIP dañados o tamaño inconsistente.')}
   chunk=new Uint8Array(len);let offset=0;for(const v of parts){chunk.set(v,offset);offset+=v.length}
  }else if(method!==0)throw Error('Compresión no compatible.');
  if(chunk.length!==raw)throw Error('Tamaño de entrada inconsistente.');
  if(crc32(chunk)!==crc)throw Error('CRC de ZIP incorrecto.');
  map.set(name,chunk);
 }
 if(at!==end)throw Error('Directorio ZIP inválido.');
 regions.sort((a,b)=>a[0]-b[0]);
 for(let i=1;i<regions.length;i++)if(regions[i][0]<regions[i-1][1])throw Error('Entradas ZIP superpuestas.');
 return map;
}
const text=(m,k)=>{if(!m.has(k))throw Error('No se encontró '+k);try{return dec.decode(m.get(k))}catch{throw Error('XML no válido.')}};
function resolve(base,target){
 if(typeof target!=='string'||!target||target.includes('\\')||target.includes(':')||target.includes('#')||target.includes('?'))throw Error('Relación XLSX no válida.');
 const a=target.startsWith('/')?[]:base.split('/');
 for(const part of target.split('/')){if(part==='..'){if(!a.length)throw Error('Relación XLSX no válida.');a.pop()}else if(part&&part!=='.')a.push(part)}
 const name=a.join('/');if(!safeName(name))throw Error('Relación XLSX no válida.');return name;
}
const strItem=x=>tags(x,'t').filter(t=>!t.closest('rPh')).map(t=>t.textContent).join('');
export async function openWorkbook(buffer){
 const map=await unzip(buffer),wb=xml(text(map,'xl/workbook.xml')),rels=xml(text(map,'xl/_rels/workbook.xml.rels'));
 const links=new Map();
 for(const r of tags(rels,'Relationship')){
  const id=r.getAttribute('Id');
  if(!id||links.has(id))throw Error('Relación XLSX no válida.');
  // External relationships are never followed. Only worksheet parts are imported.
  links.set(id,r.getAttribute('TargetMode')==='External'||!r.getAttribute('Type')?.endsWith('/worksheet')?null:resolve('xl',r.getAttribute('Target')));
 }
 const sheets=[];
 for(const sheet of tags(wb,'sheet')){
  const name=sheet.getAttribute('name'),id=sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||sheet.getAttribute('r:id');
  if(!name||!links.has(id))throw Error('Relación XLSX no válida.');
  const path=links.get(id);if(path===null)continue;
  if(!map.has(path)||sheets.some(s=>s.name===name||s.path===path))throw Error('Hoja XLSX no válida.');
  sheets.push({name,path});
 }
 if(!sheets.length)throw Error('Libro sin hojas utilizables.');
 const shared=map.has('xl/sharedStrings.xml')?tags(xml(text(map,'xl/sharedStrings.xml')),'si').map(strItem):[];
 return {sheets,read(index){
  if(!Number.isInteger(index)||index<0||index>=sheets.length)throw Error('Hoja XLSX no válida.');
  const doc=xml(text(map,sheets[index].path)),rows=[];let formulas=0,missingFormulas=0,prev=0,width=0;
  if(doc.documentElement.localName!=='worksheet')throw Error('Hoja XLSX no válida.');
  const sheetData=tags(doc,'sheetData')[0];if(!sheetData)throw Error('Hoja XLSX no válida.');
  for(const row of tags(sheetData,'row')){
   const rn=row.getAttribute('r')===null?prev+1:Number(row.getAttribute('r'));
   if(!Number.isInteger(rn)||rn<=prev||rn>1048576)throw Error('Número de fila XLSX no válido.');
   prev=rn;const cells=[],seen=new Set();let anyFormula=false,nextCol=0;
   for(const c of tags(row,'c')){
    const ref=c.getAttribute('r');let col=nextCol;
    if(ref!==null){const match=ref.match(/^([A-Z]+)([1-9][0-9]*)$/);if(!match||Number(match[2])!==rn)throw Error('Referencia de celda XLSX no válida.');col=0;for(const l of match[1])col=col*26+l.charCodeAt(0)-64;col--;}
    nextCol=col+1;
    if(col<0||col>=MAX_COLS)throw Error('Máximo 512 columnas.');
    if(seen.has(col))throw Error('Referencia de celda XLSX duplicada.');seen.add(col);
    const type=c.getAttribute('t'),raw=tags(c,'v')[0]?.textContent??'',formula=tags(c,'f').length>0;
    let value=raw;
    if(formula){formulas++;anyFormula=true;if(raw===''&&type!=='inlineStr')missingFormulas++}
    if(type==='s'){if(!/^(0|[1-9][0-9]*)$/.test(raw)||Number(raw)>=shared.length)throw Error('Índice de texto compartido no válido.');value=shared[Number(raw)]}
    else if(type==='inlineStr')value=strItem(c);
    else if(type==='b'){if(raw!=='0'&&raw!=='1')throw Error('Valor lógico XLSX no válido.');value=raw==='1'}
    else if(type==='e')value='[Error Excel: '+raw+']';
    else if(type==='str'||type==='d')value=raw;
    else if(type===null||type==='n'){if(raw!==''){if(!/^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[Ee][+-]?[0-9]+)?$/.test(raw)||!Number.isFinite(Number(raw)))throw Error('Valor numérico XLSX no válido.');value=Number(raw)}}
    else throw Error('Tipo de celda XLSX no compatible.');
    cells[col]=value;
   }
   if(anyFormula||cells.some(v=>v!==''&&v!==undefined)){
    rows.push({row:rn,cells});width=Math.max(width,cells.length);
    if(rows.length>100001)throw Error('Máximo 100.000 filas de datos.');
    if(width*rows.length>MAX_CELLS)throw Error('Máximo 2.000.000 celdas normalizadas.');
   }
  }
  if(rows.length<2)throw Error('Se requiere encabezado y datos.');
  const header=Array.from({length:width},(_,i)=>String(rows[0].cells[i]??'').trim()||'Columna '+(i+1));
  return {header,rows:rows.slice(1).map(r=>({row:r.row,values:Array.from({length:width},(_,i)=>r.cells[i]??'')})),formulas,missingFormulas,headerRow:rows[0].row};
 }};
}
const esc=v=>String(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
function col(i){let s='';for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s}
function sheetXml(rows){return '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="'+NS+'"><sheetData>'+rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>{if(v===null||v===undefined||v==='')return '';const ref=col(j)+(i+1);if(typeof v==='number'&&Number.isFinite(v))return '<c r="'+ref+'"><v>'+v+'</v></c>';if(typeof v==='boolean')return '<c r="'+ref+'" t="b"><v>'+(v?1:0)+'</v></c>';return '<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>'}).join('')+'</row>').join('')+'</sheetData></worksheet>'}
const crcTable=Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0});
function crc32(a){let c=0xffffffff;for(const b of a)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
export function zip(files){let parts=[],central=[],offset=0,csize=0;for(const [name,content] of Object.entries(files)){const n=enc.encode(name),d=typeof content==='string'?enc.encode(content):content,crc=crc32(d),h=new Uint8Array(30+n.length),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,crc,true);v.setUint32(18,d.length,true);v.setUint32(22,d.length,true);v.setUint16(26,n.length,true);h.set(n,30);let ch=new Uint8Array(46+n.length),cv=new DataView(ch.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint32(16,crc,true);cv.setUint32(20,d.length,true);cv.setUint32(24,d.length,true);cv.setUint16(28,n.length,true);cv.setUint32(42,offset,true);ch.set(n,46);central.push(ch);csize+=ch.length;parts.push(h,d);offset+=h.length+d.length}let end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,central.length,true);ev.setUint16(10,central.length,true);ev.setUint32(12,csize,true);ev.setUint32(16,offset,true);return new Blob([...parts,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
export function createWorkbook(sheets){const d='<?xml version="1.0" encoding="UTF-8"?>',rel='http://schemas.openxmlformats.org/package/2006/relationships',office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';let files={'[Content_Types].xml':d+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+sheets.map((s,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>','_rels/.rels':d+'<Relationships xmlns="'+rel+'"><Relationship Id="rId1" Type="'+office+'/officeDocument" Target="xl/workbook.xml"/></Relationships>','xl/workbook.xml':d+'<workbook xmlns="'+NS+'" xmlns:r="'+office+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+esc(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>','xl/_rels/workbook.xml.rels':d+'<Relationships xmlns="'+rel+'">'+sheets.map((s,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+office+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'</Relationships>'};sheets.forEach((s,i)=>files['xl/worksheets/sheet'+(i+1)+'.xml']=sheetXml(s.rows));return zip(files)}
// CSV: choose separator outside quoted fields in the first nonblank logical record.
// Keep physical line numbers (first line of each record); preserve numeric-looking strings.
export function parseCSV(s){
 if(typeof s!=='string')throw Error('CSV no válido o demasiado grande.');
 s=s.replace(/^\uFEFF/,'');
 let commas=0,semis=0,q=false,nonblank=false;
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(c==='"'){if(q&&s[i+1]==='"'){i++;continue}q=!q;nonblank=true}
  else if(!q&&(c==='\r'||c==='\n')){if(nonblank)break;commas=semis=0}
  else if(!q&&c===','){commas++;nonblank=true}
  else if(!q&&c===';'){semis++;nonblank=true}
  else if(c.trim())nonblank=true;
 }
 const delimiter=semis>commas?';':',',records=[];
 let row=[],v='',quoted=false,closed=false,line=1,start=1;
 const invalid=()=>{throw Error('CSV no válido o demasiado grande.')};
 const cell=()=>{row.push(v);if(row.length>512)throw Error('Máximo 512 columnas.');v='';closed=false};
 const record=()=>{cell();if(row.some(x=>x!==''))records.push({row:start,values:row});if(records.length>100001)invalid();row=[]};
 for(let i=0;i<s.length;i++){
  let c=s[i],newline=c==='\r'||c==='\n';
  if(quoted){
   if(c==='"'){if(s[i+1]==='"'){v+='"';i++}else{quoted=false;closed=true}}
   else if(newline){if(c==='\r'&&s[i+1]==='\n'){v+='\r\n';i++}else v+=c;line++}
   else v+=c;
  }else if(c===delimiter)cell();
  else if(newline){record();if(c==='\r'&&s[i+1]==='\n')i++;line++;start=line}
  else if(closed)invalid();
  else if(c==='"'){if(v!=='')invalid();quoted=true}
  else v+=c;
 }
 if(quoted)invalid();record();
 if(records.length<2)invalid();
 const width=records.reduce((m,r)=>Math.max(m,r.values.length),0);
 if(width*records.length>MAX_CELLS)throw Error('Máximo 2.000.000 celdas normalizadas.');
 return {header:Array.from({length:width},(_,i)=>records[0].values[i]||'Columna '+(i+1)),rows:records.slice(1).map(r=>({row:r.row,values:Array.from({length:width},(_,j)=>r.values[j]??'')})),formulas:0};
}
