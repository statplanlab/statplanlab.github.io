/* A lightweight DOM-contract smoke test, not a visual/browser test. */
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const map=new Map(), staticIds=new Set(), hashListeners=[];
class Element {
 constructor(id,tag='div',attrs=''){this.id=id;this.tagName=tag.toUpperCase();this.type=attrs.match(/\btype="([^"]*)"/)?.[1]??'';this.value=attrs.match(/\bvalue="([^"]*)"/)?.[1]??'';this._html='';this.checked=false;this.classList={toggle(){},remove(){}};this.dataset={};this.clientWidth=380;this.listeners={};}
 set innerHTML(html){this._html=html;if(this.id==='content')for(const key of [...map.keys()])if(!staticIds.has(key))map.delete(key);parse(html)}
 get innerHTML(){return this._html}
 insertAdjacentHTML(pos,html){assert.equal(pos,"beforeend");this._html+=html;parse(html)}
 setAttribute(){} removeAttribute(){} focus(){}
 addEventListener(type,fn){this.listeners[type]=fn}
 querySelectorAll(){return [...map.values()].filter(x=>!staticIds.has(x.id)&&['INPUT','SELECT'].includes(x.tagName))}
 click(){this.onclick?.()}
 getContext(){return {scale(){},fillRect(){},setLineDash(){},closePath(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){},arc(){},fill(){},measureText(s){return {width:String(s).length*6}}}}
}
function parse(html){
 for(const m of html.matchAll(/<(\w+)\b([^>]*\bid="([^"]+)"[^>]*)>/g)){let [,tag,attrs,id]=m;map.set(id,new Element(id,tag,attrs))}
 for(const m of html.matchAll(/<select\b[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){
  const opts=[...m[2].matchAll(/<option\s+value="([^"]*)"([^>]*)>/g)];
  if(opts.length&&map.has(m[1]))map.get(m[1]).value=(opts.find(o=>o[2].includes('selected'))??opts[0])[1];
 }
}
const read=readFileSync(new URL('../../dist/index.html',import.meta.url),'utf8');parse(read);
for(const k of map.keys())staticIds.add(k);
map.set('aside',new Element('aside'));staticIds.add('aside');
const get=s=>s.startsWith('#')?map.get(s.slice(1)):s==='aside'?map.get('aside'):s==='label[for=margin]'?(map.get(s)??(()=>{const e=new Element(s);map.set(s,e);return e})()):null;
globalThis.document={documentElement:{lang:'es'},title:'',querySelector:get,querySelectorAll:()=>[],getElementById:id=>map.get(id),addEventListener(){}};
globalThis.window={scrollTo(){},addEventListener(type,cb){if(type==='hashchange')hashListeners.push(cb)}};
globalThis.location={hash:'#inicio'};globalThis.devicePixelRatio=1;
const prefs=new Map();globalThis.localStorage={getItem:k=>prefs.get(k),setItem:(k,v)=>prefs.set(k,v)};
await import('../../dist/app.js');
const go=id=>{location.hash='#'+id;hashListeners.forEach(fn=>fn())};
const choose=value=>map.get('language-select').listeners.change({target:{value}});
assert.match(map.get('content').innerHTML,/Planifica tu investigación/);
assert.match(map.get('content').innerHTML,/Sobre el proyecto/);
assert.match(map.get('content').innerHTML,/Web académica de Carlos Martínez Matamala/);
const academicLink=()=>map.get('content').innerHTML.match(/<a id="academic-site"[^>]*href="([^"]+)"/)?.[1];
assert.equal(academicLink(),'https://cmartinezmatamala.github.io/');
assert.match(map.get('footer-tech').textContent,/Desarrollado con HTML/);
assert.match(map.get('footer-values').textContent,/ciencia abierta/);
assert.match(read,/© 2026 Carlos Martínez Matamala · Chile/);
assert.doesNotMatch(read,/Hosted on GitHub Pages/);
const heroImage=()=>map.get('content').innerHTML.match(/<img class="hero-icon-image"[^>]*>/)?.[0];
const brandImageES=heroImage();assert.match(brandImageES,/src="brand-logo.png"/);
go('informes');assert.match(map.get('content').innerHTML,/Aún no hay cálculos/);go('inicio');
choose('en');assert.equal(document.documentElement.lang,'en');assert.match(map.get('content').innerHTML,/Plan your research/);assert.equal(heroImage(),brandImageES);assert.match(map.get('content').innerHTML,/About the project/);assert.match(map.get('content').innerHTML,/academic website/);assert.equal(academicLink(),'https://cmartinezmatamala.github.io/');assert.match(map.get('footer-tech').textContent,/Built with HTML/);assert.match(map.get('footer-values').textContent,/open science/);assert.match(map.get('nav').innerHTML,/Sample selection/);assert.equal(prefs.get('statplanlab.language'),'en');
go('muestra');assert.match(map.get('footer-tech').textContent,/Built with HTML/);assert.match(map.get('content').innerHTML,/Sample size/);assert.match(map.get('out').innerHTML,/Minimum sample/);assert.match(map.get('out').innerHTML,/370/);
map.get('N').value='500';map.get('calculate').click();let englishValue=map.get('out').innerHTML.match(/<strong>(\d+)<\/strong>/)?.[1];assert.ok(englishValue);
choose('es');assert.match(map.get('footer-tech').textContent,/Desarrollado con HTML/);assert.equal(map.get('N').value,'500');assert.match(map.get('out').innerHTML,/Muestra mínima/);assert.equal(map.get('out').innerHTML.match(/<strong>(\d+)<\/strong>/)?.[1],englishValue);
choose('en');
for(const [id,text] of [['potencia','Total sample size'],['efecto',"Cohen's d"],['epi','Risk ratio'],['lab','Standard error'],['guia','Suggested guidance']]){
 go(id);assert.ok((map.get('out')?.innerHTML??'').includes(text)||map.get('content').innerHTML.includes(text),id+' failed');
}
go('potencia');assert.equal(map.get('method').value,'t');assert.match(map.get('out').innerHTML,/<strong>128<\/strong>/);
assert.match(map.get('power-distribution').innerHTML,/Central and noncentral Student t/);assert.ok(map.get('distribution-canvas'));assert.ok(map.get('download-distribution'));
map.get('method').value='normal';map.get('calculate').click();assert.match(map.get('out').innerHTML,/<strong>126<\/strong>/);
choose('es');assert.equal(map.get('method').value,'normal');assert.match(map.get('out').innerHTML,/Tamaño aproximado total/);
map.get('method').value='t';map.get('calculate').click();assert.match(map.get('out').innerHTML,/<strong>128<\/strong>/);
choose('en');assert.equal(map.get('method').value,'t');assert.match(map.get('out').innerHTML,/Noncentral t/);
// 01.04: design-specific measures, zero correction and state across languages.
go('epi');assert.match(map.get('out').innerHTML,/Risk ratio \(RR\)/);assert.match(map.get('out').innerHTML,/Newcombe/);
map.get('epi-design').value='cross';map.get('calculate').click();assert.match(map.get('out').innerHTML,/Prevalence ratio/);assert.doesNotMatch(map.get('out').innerHTML,/Risk ratio/);
map.get('epi-design').value='casecontrol';map.get('ec').value='0';map.get('epi-zero').value='half';map.get('epi-confidence').value='90';map.get('calculate').click();
assert.match(map.get('out').innerHTML,/Corrected estimate/);assert.match(map.get('out').innerHTML,/∞/);
assert.doesNotMatch(map.get('out').innerHTML,/Risk ratio|Prevalence ratio|Newcombe/);
choose('es');assert.equal(map.get('epi-design').value,'casecontrol');assert.equal(map.get('epi-zero').value,'half');assert.equal(map.get('epi-confidence').value,'90');assert.equal(map.get('ec').value,'0');assert.match(map.get('out').innerHTML,/Estimación corregida/);
go('informes');assert.match(map.get('report-text').value,/casos y controles no apareados/);assert.match(map.get('report-text').value,/corregida/);assert.doesNotMatch(map.get('report-text').value,/Razón de riesgos|Razón de prevalencias|Newcombe/);
choose('en');assert.match(map.get('report-text').value,/unmatched case-control/);assert.match(map.get('report-text').value,/corrected/);
go('epi');map.get('epi-design').value='casecontrol';map.get('ea').value='0';map.get('ec').value='0';map.get('calculate').click();assert.match(map.get('out').innerHTML,/Both design groups require observations/);
go('epi'); // restore a valid epidemiology report for the general regression test.
go('seleccion');map.get('demo').click();map.get('sn').value='10';map.get('draw').click();assert.match(map.get('tableout').innerHTML,/Selected/);assert.match(map.get('tableout').innerHTML,/10 rows/);
choose('es');assert.match(map.get('tableout').innerHTML,/10 filas/);
assert.ok(existsSync(new URL('../../dist/brand-logo.png',import.meta.url)));
go('informes');assert.match(map.get('report-text').value,/10 unidades/);assert.match(map.get('ai-prompt').value,/semilla reproducible 2026/);assert.doesNotMatch(map.get('ai-prompt').value,/P001|Curicó|Marco ficticio|municipality/i);
map.get('report-source').value='muestra';map.get('report-source').onchange();assert.match(map.get('report-text').value,/500 unidades/);assert.match(map.get('report-text').value,new RegExp(englishValue));
map.get('report-style').value='technical';map.get('report-style').onchange();assert.match(map.get('report-text').value,/n₀/);
choose('en');assert.equal(map.get('report-source').value,'muestra');assert.equal(map.get('report-style').value,'technical');assert.match(map.get('report-text').value,/500 units/);assert.match(map.get('ai-prompt').value,/Do not invent/);
map.get('report-source').value='potencia';map.get('report-source').onchange();assert.match(map.get('report-text').value,/a priori/i);assert.match(map.get('report-text').value,/power by the noncentral t distribution/);
map.get('report-source').value='efecto';map.get('report-source').onchange();assert.match(map.get('report-text').value,/Cohen’s d/);
map.get('report-source').value='epi';map.get('report-source').onchange();assert.match(map.get('report-text').value,/odds ratio/);
map.get('report-source').value='lab';map.get('report-source').onchange();assert.match(map.get('report-text').value,/theoretical standard error/);
go('muestra');map.get('margin').value='0';map.get('calculate').click();go('informes');assert.doesNotMatch(map.get('content').innerHTML,/<option value="muestra"/);
go('seleccion');map.get('clear').click();go('informes');assert.doesNotMatch(map.get('content').innerHTML,/<option value="seleccion"/);
console.log('ES/EN: navegación, cálculo, parámetros y selección conservada; prueba DOM-contract aprobada.');
go('potencia');map.get('family').value='proportions';map.get('calculate').click();
assert.match(map.get('out').innerHTML,/Approximate total size/);
assert.match(map.get('out').innerHTML,/Cohen/);
choose('es');assert.equal(map.get('family').value,'proportions');assert.match(map.get('out').innerHTML,/Tamaño aproximado total/);
go('informes');map.get('report-source').value='potencia';map.get('report-source').onchange();assert.match(map.get('report-text').value,/h de Cohen/);
go('potencia');map.get('family').value='correlation';map.get('calculate').click();assert.match(map.get('out').innerHTML,/Fisher z/);
choose('en');assert.equal(map.get('family').value,'correlation');assert.match(map.get('out').innerHTML,/Fisher z/);
go('informes');map.get('report-source').value='potencia';map.get('report-source').onchange();assert.match(map.get('report-text').value,/Pearson correlation/);
console.log('Advanced power families, ES/EN interface and report contract passed.');

// Educational page contract: each module has a bilingual pedagogical guide and
// a group-level breadcrumb; existing calculation title and result still render.
const groups={muestra:'Planning',potencia:'Planning',efecto:'Planning',seleccion:'Planning',epi:'Planning',lab:'Resources',guia:'Resources',informes:'Resources',acerca:'Resources'};
for(const [id,category] of Object.entries(groups)){
 go(id); assert.equal(map.get('crumb').textContent,category,id+' breadcrumb EN');
 const en=map.get('content').innerHTML;assert.match(en,/Methodological guide/);assert.match(en,/View formulas and examples/);assert.match(en,/method-formula/);assert.match(en,new RegExp('data-method="'+id+'"'));
 choose('es');assert.equal(map.get('crumb').textContent,category==='Planning'?'Planificación':'Recursos',id+' breadcrumb ES');
 const es=map.get('content').innerHTML;assert.match(es,/Guía metodológica/);assert.match(es,/Ver fórmulas y ejemplos/);assert.match(es,/method-formula/);assert.match(es,/Consideraciones:/);
 choose('en');
}
go('inicio');assert.equal(map.get('crumb').textContent,'General');assert.doesNotMatch(map.get('content').innerHTML,/id="method-guide"/);
choose('es');assert.equal(map.get('crumb').textContent,'General');
const eduCss=readFileSync(new URL('../../dist/style.css',import.meta.url),'utf8');
assert.match(eduCss,/\.project-copy\{display:block;width:100%/);assert.match(eduCss,/\.project-copy p\{max-width:none;width:100%/);assert.doesNotMatch(eduCss,/\.project-copy p\+p\{border-left/);
console.log('9 guías bilingües, categorías de navegación y distribución de inicio verificadas.');

// Intro copy: four substantive paragraphs, academic link and both languages.
function introText(){
 const html=map.get('content').innerHTML;
 const section=html.match(/<div class="project-copy">([\s\S]*?)<div class="project-actions">/);
 assert.ok(section,'Project intro exists');const paras=section[1].match(/<p>[^<]+<\/p>/g);
 assert.equal(paras?.length,4,'Four project paragraphs');
 return paras.join(' ');
}
const introEs=introText();assert.match(introEs,/finalidad formativa/);assert.match(introEs,/ciencia abierta/);
assert.match(introEs,/versión de escritorio/);
choose('en');const introEn=introText();assert.match(introEn,/educational purpose/);assert.match(introEn,/open science/);assert.match(introEn,/desktop version/);
choose('es');assert.equal(map.get('crumb').textContent,'General');
console.log('Sobre el proyecto: una columna de ancho completo y cuatro párrafos bilingües verificados.');

// Uniform primary actions and General breadcrumb in both languages.
assert.match(eduCss,/\.module\{background:#176a9d;border:1px solid #176a9d/);
assert.match(eduCss,/\.module strong\{color:#fff/);
assert.match(eduCss,/\.module em\{[^}]*color:#fff/);
assert.match(eduCss,/\.module:hover\{background:#10547e/);
const visualHome=map.get('content').innerHTML;
assert.equal((visualHome.match(/class="module"/g)||[]).length,6);
for (const language of ['es','en']){
 choose(language);go('inicio');assert.equal(map.get('crumb').textContent,'General');
 for (const id of ['muestra','potencia','efecto','epi']){
  go(id);
  const result=map.get('out').innerHTML;
  assert.match(result,/class="btn" id="report"/,id+' primary download action');
  assert.doesNotMatch(result,/class="btn secondary" id="report"/,id+' not secondary');
 }
 go('informes');
 const reportPage=map.get('content').innerHTML;
 assert.match(reportPage,/class="btn" id="download-report"/);
}
choose('es');go('inicio');
console.log('General ES/EN, seis tarjetas azules y los botones de descarga de informes verificados.');
