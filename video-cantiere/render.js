// node render.js episodio --shots cartella t1,t2   |   node render.js episodio uscita.mp4
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{spawn,execFileSync}=require('child_process');
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.woff2':'font/woff2'};
const EP=process.argv[2];process.argv.splice(2,1);
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(__dirname,path.normalize(q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||''});fs.createReadStream(f).pipe(r)}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const open=async()=>{const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&console.log(m.text()));await p.goto(`http://localhost:${srv.address().port}/index.html?ep=${EP}`);await p.waitForFunction(()=>window.pronto&&window.init);return[p,await p.evaluate(()=>init())]};
const shot=async(p,n,q=.95)=>Buffer.from(await p.evaluate(([n,q])=>{renderFrame(n);return document.getElementById('c').toDataURL('image/jpeg',q).slice(23)},[n,q]),'base64');
const W=4,A=process.argv;
if(A[2]=='--shots'){const ts=A[4].split(',').map(Number);fs.mkdirSync(A[3],{recursive:true});await Promise.all([...Array(Math.min(W,ts.length)).keys()].map(async w=>{const[p]=await open();for(let i=w;i<ts.length;i+=W)fs.writeFileSync(`${A[3]}/${String(i).padStart(3,'0')}.jpg`,await shot(p,Math.round(ts[i]*30)))}))}
else{const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'cantiere-'));let N;await Promise.all([...Array(W).keys()].map(async w=>{const[p,n]=await open();N=n;for(let i=w*2;i<n;i+=W*2){const j=await shot(p,i);for(const k of[i,i+1])if(k<n)fs.writeFileSync(`${tmp}/${String(k).padStart(5,'0')}.jpg`,j);if(i%100==0)console.log(i,'/',n)}}));
execFileSync('ffmpeg',['-v','error','-y','-framerate','30','-i',`${tmp}/%05d.jpg`,'-i',path.join(__dirname,EP,'audio.wav'),'-c:v','libx264','-preset','slow','-crf','18','-maxrate','12M','-bufsize','24M','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-ar','48000','-shortest','-movflags','+faststart',A[2]]);fs.rmSync(tmp,{recursive:true})}
await b.close();srv.close()})();
