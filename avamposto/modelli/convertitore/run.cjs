// uso: node run.cjs <url-glb|test> <cartella-uscita> [px] [frames]
const { chromium } = require('playwright'); const fs = require('fs'); const http = require('http'); const path = require('path');
const [, , url, outDir, px = '44', frames = '8', wpp = '0', cw = '0', ch = '0'] = process.argv;
const srv = http.createServer((q, s) => { const p = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); s.end(); return; }
    s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); s.end(d); }); }).listen(0, async () => {
  const port = srv.address().port; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage(); pg.on('pageerror', e => console.error('ERR', e.message)); pg.on('console', m => m.type() === 'error' && console.error(m.text()));
  await pg.goto(`http://127.0.0.1:${port}/render.html`); await pg.waitForFunction(() => window.ready);
  const views = JSON.parse(process.env.VIEWS || '{"side":1.5708}');
  const res = { clips: {} };
  for (const [vn, yaw] of Object.entries(views)) {
    const r1 = await pg.evaluate(o => window.renderModel(o), { url, px: +px, frames: +frames, wpp: +wpp, cw: +cw, ch: +ch, yaw });
    res.size = r1.size; res.ss = r1.ss; res.stride = r1.stride; if (r1.clips._feet) { console.log('piedi', JSON.stringify(r1.clips._feet)); delete r1.clips._feet; }
    for (const [k, v] of Object.entries(r1.clips)) res.clips[vn + '-' + k] = v;
  }
  fs.mkdirSync(outDir, { recursive: true });
  for (const [k, arr] of Object.entries(res.clips)) arr.forEach((d, i) => fs.writeFileSync(path.join(outDir, `${k.replace(/[^\w-]/g, '_')}_${i}.png`), Buffer.from(d.split(',')[1], 'base64')));
  fs.writeFileSync(path.join(outDir, 'meta.json'), JSON.stringify({ size: res.size, ss: res.ss, stride: res.stride, clips: Object.fromEntries(Object.entries(res.clips).map(([k, v]) => [k, v.length])) }));
  console.log('ok', JSON.stringify(res.size), Object.keys(res.clips)); await b.close(); srv.close();
});
