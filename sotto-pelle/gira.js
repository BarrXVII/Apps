// node gira.js prova 0.5 "1,2,3"   -> fotogrammi singoli in bozze/   |   node gira.js film 1 -> tutti i fotogrammi in fotogrammi/
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const BASE=path.join(__dirname,process.env.VIDEO||'.');
const [,,modo='prova',scala='.5',lista='',FPSs='30',PROC='3']=process.argv,FPS=+FPSs;
(async()=>{const T={'.js':'text/javascript','.html':'text/html','.json':'application/json'};
 const srv=http.createServer((q,r)=>{const f=path.join(__dirname,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(d)})}).listen(0);
 const url=`http://localhost:${srv.address().port}/${process.env.VIDEO?process.env.VIDEO+'/':''}index.html?s=${scala}`;const dir=path.join(BASE,modo=='film'?'fotogrammi':'bozze');fs.mkdirSync(dir,{recursive:true});
 let coda,tot;const apri=async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('console',m=>{if(m.type()=='error'||/THREE|rror/.test(m.text()))console.log(m.text().slice(0,900))});p.on('pageerror',e=>console.log(e.stack));await p.goto(url);await p.waitForFunction('window.pronto',null,{timeout:60000});return [b,p]};
 const [b0,p0]=await apri();const dur=await p0.evaluate('DURATA');
 if(modo=='film'){const n=Math.round(dur*FPS);const [da,a]=lista?lista.split('-').map(Number):[0,n];coda=[...Array(n).keys()].filter(i=>i>=da&&i<a).map(i=>[i/FPS,String(i).padStart(4,'0')]).filter(([,k])=>!fs.existsSync(`${dir}/${k}.jpg`))}
 else coda=lista.split(',').map((t,i)=>[+t,'p'+String(i).padStart(3,'0')]);
 tot=coda.length;const t0=Date.now();let fatti=0;
 const lavora=async([b,p])=>{for(let q;q=coda.shift();){const d=await p.evaluate(t=>scatta(t),q[0]);fs.writeFileSync(`${dir}/${q[1]}.jpg`,Buffer.from(d,'base64'));if(++fatti%50==0)console.log(fatti,'/',tot,((Date.now()-t0)/fatti|0)+'ms')}await b.close()};
 await Promise.all([lavora([b0,p0]),...(tot>20?[...Array(+PROC-1)].map(()=>apri().then(lavora)):[])]);console.log('fatti',tot,'in',(Date.now()-t0)/1000,'s');srv.close()})();
