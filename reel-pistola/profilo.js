// node profilo.js : foto profilo del Professor Lampo
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(__dirname,path.normalize(q.url));if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,f.endsWith('html')?{'content-type':'text/html'}:{});r.end(fs.readFileSync(f))}).listen(0);
const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log(e.message));await p.goto(`http://localhost:${srv.address().port}/reel.html`);await p.evaluate(()=>init());
const d=await p.evaluate(()=>{t=1.05;beat=2;c=sc.getContext('2d');c.setTransform(1,0,0,1,0,0);rays(540,960,'#c93f2c','#dc5a3c',18,.1);
 el(540,960,452,452,'#e9b551',16);mascotte(540,1890,1.78,{talk:.35,idea:.12,lx:0,ly:0,lp:'fist',rp:'point',lh:[-120,-60],rh:[166,-235],ra:-Math.PI/2});
 octx.setTransform(1,0,0,1,0,0);octx.filter='url(#b0)';octx.drawImage(sc,-5,-9,W+10,H+18);octx.filter='none';film(4);
 const q=mk(1080,1080);q.getContext('2d').drawImage(out,0,420,1080,1080,0,0,1080,1080);return q.toDataURL('image/png').slice(22)});
fs.writeFileSync('../professor-lampo/foto-profilo.png',Buffer.from(d,'base64'));await b.close();srv.close()})();
