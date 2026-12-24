/** I tasti sono macchie di sangue: ognuna diversa, a facce come tutto il resto, con le colature sotto. */
function dado(seme: number) { let s = seme * 7919 + 17; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
export function macchia(seme: number, grande = false) {
  const c = dado(seme), n = 20, p: [number, number][] = [], f = (x: number) => x.toFixed(1);
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + (c() - 0.5) * 0.12, r = i % 2 ? 46 + c() * 7 : 40 + c() * 4; p.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]); }
  let d = ''; for (let i = 0; i < n; i++) { const [x, y] = p[i], [u, v] = p[(i + 1) % n], mx = (x + u) / 2, my = (y + v) / 2; d += i ? `Q${f(x)} ${f(y)} ${f(mx)} ${f(my)}` : ''; if (!i) d = `M${f(mx)} ${f(my)}`; } d += `Q${f(p[0][0])} ${f(p[0][1])} ${f((p[0][0] + p[1][0]) / 2)} ${f((p[0][1] + p[1][1]) / 2)}Z`;
  const cola = [28 + c() * 8, 46 + c() * 8, 66 + c() * 8].map((x, i) => { const w = 3 + c() * 2.2, l = 100 + c() * (grande ? 9 : 12) - (i === 1 ? 0 : 5); return `<path class="cola" style="animation-delay:${f(-c() * 5)}s" d="M${f(x - w)} 82L${f(x - w * 0.7)} ${f(l - w)}Q${f(x - w)} ${f(l + w)} ${f(x)} ${f(l + w)}T${f(x + w * 0.7)} ${f(l - w)}L${f(x + w)} 82Z"/>`; }).join('');
  let facce = ''; for (let i = 0; i < n; i += 2) { const [x, y] = p[i], [u, v] = p[(i + 2) % n], k = c() * 0.26 + (y + v < 100 ? 0.04 : -0.1), q = (t: number, z: number) => f(50 + (t - 50) * z); facce += `<path fill="${k > 0.06 ? '#ff5a40' : '#1a0000'}" opacity="${f(Math.abs(k) * 10 / 10 + 0.06).replace(/^(\d)\.(\d)$/, '$1.$2')}" d="M50 50L${q(x, 0.94)} ${q(y, 0.94)}L${q(u, 0.94)} ${q(v, 0.94)}Z"/>`; }
  const gocce = [0, 1, 2, 3, 4].map(() => { const a = c() * 6.28, r = 52 + c() * 4; return `<circle class="schizzo" cx="${f(50 + Math.cos(a) * r)}" cy="${f(50 + Math.sin(a) * r * 0.9)}" r="${f(1.6 + c() * 2)}"/>`; }).join('');
  return `<svg class="macchia" viewBox="0 0 100 100" aria-hidden="true"><g class="bordo">${cola}<path d="${d}"/></g>${gocce}<g class="sangue">${cola}<path d="${d}"/></g>${facce}<path fill="#ffb0a0" opacity=".5" d="M22 34Q30 18 47 16Q34 24 27 37Z"/></svg>`;
}
export function vestiTasti() { document.querySelectorAll('.tondo').forEach((b, i) => b.insertAdjacentHTML('afterbegin', macchia(i + 3, b.classList.contains('grande')))); }
