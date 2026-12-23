// node render.js episodio uscita.mp4   oppure   node render.js episodio --shots cartella t1,t2,...
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{spawn,execFileSync}=require('child_process');
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.woff2':'font/woff2','.wav':'audio/wav'};
const EP=process.argv[2];process.argv.splice(2,1);
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(__dirname,path.normalize(q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||''});fs.createReadStream(f).pipe(r)}).listen(0);
const url=`http://localhost:${srv.address().port}/reel.html?ep=${EP}`,b=await chromium.launch();
const open=async()=>{const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(url);const N=await p.evaluate(()=>init());return[p,N]};
const shot=(p,n,q=.93)=>p.evaluate(([n,q])=>{renderFrame(n);return document.getElementById('c').toDataURL('image/jpeg',q).slice(23)},[n,q]).then(s=>Buffer.from(s,'base64'));
if(process.argv[2]=='--shots'){const ts=process.argv[4].split(',').map(Number),d=process.argv[3];fs.mkdirSync(d,{recursive:true});const W=4;await Promise.all([...Array(W).keys()].map(async w=>{const[p]=await open();for(let i=w;i<ts.length;i+=W)fs.writeFileSync(`${d}/${String(i).padStart(3,'0')}.jpg`,await shot(p,Math.round(ts[i]*30)))}));await b.close();srv.close();return}
const outF=process.argv[2]||'reel.mp4',W=4,tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'reel-'));let done=0;
await Promise.all([...Array(W).keys()].map(async w=>{const[p,N]=await open(),a=Math.floor(N*w/W),z=Math.floor(N*(w+1)/W);const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-threads','1','-preset','fast','-crf','20','-maxrate','7.5M','-bufsize','15M','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',`${tmp}/${w}.mp4`],{stdio:['pipe','inherit','inherit']});
for(let n=a;n<z;n++){const j=await shot(p,n);if(!ff.stdin.write(j))await new Promise(r=>ff.stdin.once('drain',r));if(++done%150==0)console.log(done,'/',N)}ff.stdin.end();await new Promise(r=>ff.on('close',r))}));
fs.writeFileSync(`${tmp}/l.txt`,[...Array(W).keys()].map(w=>`file '${tmp}/${w}.mp4'`).join('\n'));
execFileSync('ffmpeg',['-v','error','-y','-f','concat','-safe','0','-i',`${tmp}/l.txt`,'-i',path.join(__dirname,'episodi',EP,'audio.wav'),'-c:v','copy','-af','volume=-1.8dB','-c:a','aac','-b:a','192k','-ar','48000','-shortest','-movflags','+faststart',outF]);fs.rmSync(tmp,{recursive:true});await b.close();srv.close()})();
