// StatPlanLab: local static preview; not a public hosting service.
import {createServer} from 'node:http';
import {readFile,writeFile,stat,rename} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {randomBytes} from 'node:crypto';
const [distArg,readyArg]=process.argv.slice(2);
if(!distArg||!readyArg)throw Error('Usage: node preview-local.mjs <dist> <ready-file>');
const dist=resolve(distArg),ready=resolve(readyArg);
const token=randomBytes(24).toString('hex');
const map=new Map(Object.entries({'index.html':'text/html; charset=utf-8','style.css':'text/css; charset=utf-8','app.js':'text/javascript; charset=utf-8','engine.js':'text/javascript; charset=utf-8','planning3.js':'text/javascript; charset=utf-8','analysis4.js':'text/javascript; charset=utf-8','planning5.js':'text/javascript; charset=utf-8','planning6.js':'text/javascript; charset=utf-8','power-chart.js':'text/javascript; charset=utf-8','reports.js':'text/javascript; charset=utf-8','xlsx.js':'text/javascript; charset=utf-8','brand-logo.png':'image/png','icon.svg':'image/svg+xml'}));
for(const name of ['index.html','style.css','app.js','engine.js'])if(!(await stat(join(dist,name))).isFile())throw Error('Missing '+name);
let timer;
function renew(){clearTimeout(timer);timer=setTimeout(()=>{server.closeAllConnections();server.close()},4*60*60*1000);}
const server=createServer(async(req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method==='GET'&&u.pathname==='/__stop'&&u.searchParams.get('token')===token){res.end('StatPlanLab stopped.');res.on('finish',()=>{clearTimeout(timer);server.closeAllConnections();server.close()});return;}
 if(!['GET','HEAD'].includes(req.method)){res.statusCode=405;res.end();return;}
 const name=u.pathname==='/'?'index.html':u.pathname.slice(1),mime=map.get(name);
 if(!mime){res.statusCode=404;res.end('Not found');return;}
 try{const data=await readFile(join(dist,name));renew();res.writeHead(200,{'Content-Type':mime,'Content-Length':data.length});res.end(req.method==='HEAD'?undefined:data);}
 catch{res.statusCode=404;res.end('Not found');}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
const url='http://127.0.0.1:'+server.address().port+'/';
try{await writeFile(ready+'.tmp',url+'\n'+url+'__stop?token='+token+'\n',{encoding:'utf8',flag:'wx'});await rename(ready+'.tmp',ready);}
catch(e){server.close();throw e;}
renew();
console.log('StatPlanLab: '+url);
