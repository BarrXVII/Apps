// node copertine.js scala [nome=battuta,nome=battuta...] : copertine in profilo/copertine/ (prove in bozze/cop/ se scala<1).
// Nella griglia TikTok mostra solo la fascia centrale 3:4 (y 240-1680) e in basso a sinistra le visualizzazioni: il titolo finisce a y 1540.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const B={nicotina:.7,caffe:1.5,botti:1.6,coca:1.5,canna:2.8,pepe:1.5,tattoo:1.5,letto:1.5,energy:3,sbornia:1.2,gelo:2.4,amore:1.5,gas:1.5,emme:2.5,calmanti:1.5,liquirizia:1.5,sushi:1.5,paralisi:1.6,notte:2.6,dita:1.6,brufoli:1.5,svapo:1.5};
const T={nicotina:[[['w','SIGARETTA',100]],[['o','DA UBRIACO?',170]]],dita:[[['w','SCROCCHI',100]],[['o','LE DITA?',170]]],brufoli:[[['w','SCHIACCI',100]],[['g','UN BRUFOLO?',170]]],paralisi:[[['w','TI SVEGLI E',100]],[['r','NON TI MUOVI',170]]]};
const s=+(process.argv[2]||1),Q=process.argv[3]?process.argv[3].split(',').map(x=>x.split('=')).map(([n,b])=>[n,+(b||B[n])]):Object.entries(B);
const dir=path.join(__dirname,s<1?'bozze/cop':'profilo/copertine');fs.mkdirSync(dir,{recursive:true});
const COP=`
export function copertina(g,righe){const O=OPZ,F=O.font,b=10.2;g.globalAlpha=1;g.fontKerning='none';const R0=righe||L[0].r,R=R0.map(r=>{const col=r.some(w=>w[0]!='w');let k=(col?(R0.length>2?165:235):125)/Math.max(...r.map(w=>w[2]));const W=r.reduce((a,w)=>{g.font=w[2]*k+'px '+F;return a+g.measureText(w[1]).width},0)+(r.length-1)*Math.max(...r.map(w=>w[2]))*k*.24;if(W>900)k*=900/W;return r.map(w=>[w[0],w[1],w[2]*k,'cade',0])});
 const H=R.reduce((a,r)=>a+Math.max(...r.map(w=>w[2]))*1.04,0),y=1555-H,v=g.createLinearGradient(0,y-180,0,y+60);v.addColorStop(0,'rgba(5,3,14,0)');v.addColorStop(1,'rgba(5,3,14,.55)');g.fillStyle=v;g.fillRect(0,y-180,1080,1920);parole(g,b*BAR,BAR,[{a:0,f:99,x:540,y,via:'vola',r:R}],O)}`;
(async()=>{const M={'.js':'text/javascript','.html':'text/html','.json':'application/json'};
 const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(__dirname,u);let d;try{d=fs.readFileSync(f)}catch{r.writeHead(404);return r.end()}
  if(u.endsWith('/scritte.js')){d=d.toString();d+=COP.replace('OPZ',d.match(/parole\(g,t,BAR,L,(\{[^}]*\})/)[1])}
  if(u.endsWith('/index.html')){d=d.toString().replace('const {scritte}=','const {copertina}=').replace(/scritte\(g,t,o(,k)?\)/,'copertina(g,window.righe)')}
  r.writeHead(200,{'content-type':M[path.extname(f)]||'application/octet-stream'});r.end(d)}).listen(0);
 const fai=async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});for(let q;q=Q.shift();){const [n,bt]=q,p=await b.newPage();p.on('pageerror',e=>console.log(n,e.message));
   try{await p.goto(`http://localhost:${srv.address().port}/${n=='nicotina'?'':n+'/'}index.html?s=${s}`);await p.waitForFunction('window.pronto',null,{timeout:60000});
   const d=await p.evaluate(async([b,r,u])=>{window.righe=r;const {BAR}=await import(u);return scatta(b*BAR,.93)},[bt,T[n]||null,(n=='nicotina'?'':'/'+n)+'/scene.js']);fs.writeFileSync(`${dir}/${n}${s<1?'@'+bt:''}.jpg`,Buffer.from(d,'base64'))}catch(e){console.log(n,e.message.slice(0,300))}await p.close()}await b.close()};
 await Promise.all([fai(),fai(),fai()]);srv.close()})();
