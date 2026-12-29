import { calm } from './motion.js';
import { fmt, date } from './store.js';

const nice = (lo, hi, n) => {
  if (hi - lo < 1e-6) { const p = Math.max(1, hi * .05); lo -= p; hi += p; }
  const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map(x => x * p).find(x => x >= raw - 1e-9);
  return { lo: Math.max(0, Math.floor(lo / st + 1e-9) * st), hi: Math.ceil(hi / st - 1e-9) * st, st };
};
let gid = 0;
/** Линейный график. pts: [{t, v}], sel: индекс, onSel(i), f: подпись значения */
export function lineChart(host, { pts, sel, onSel, f, d = 1, height = 212 }) {
  if (!pts.length) { host.innerHTML = '<p class="none">Пока нет данных</p>'; host._s = null; return; }
  const Wd = host.clientWidth || 360, H = height, B = 26, T = 14, n = pts.length, V = pts.map(p => p.v);
  const { lo, hi, st } = nice(Math.min(...V), Math.max(...V), 4), tick = [];
  for (let v = lo; v <= hi + st / 9; v += st) tick.push(v);
  const L = Math.max(...tick.map(v => fmt(v, 2).length)) * 7.4 + 10, R = 12;
  const t0 = pts[0].t, span = pts[n - 1].t - t0;
  const X = i => span ? L + (pts[i].t - t0) / span * (Wd - L - R) : (L + Wd - R) / 2, Y = v => T + (hi - v) / (hi - lo) * (H - B - T);
  const P = pts.map((p, i) => [X(i), Y(p.v)]), id = 'g' + ++gid, long = span > 300 * 864e5;
  const lab = i => date(pts[i].t, long ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' }).replace(' г.', '');
  let xl = n === 1 ? [[0, 'middle']] : [[0, 'start'], [n - 1, 'end']];
  if (n > 2) { const mid = P.findIndex(p => p[0] >= (L + Wd) / 2); if (mid > 0 && P[mid][0] - L > 90 && Wd - R - P[mid][0] > 90) xl.push([mid, 'middle']); }
  host.innerHTML = `<svg class="lc" width="${Wd}" height="${H}" viewBox="0 0 ${Wd} ${H}" role="slider" tabindex="0" aria-label="График" aria-valuemin="1" aria-valuemax="${n}">
<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#3d82ff" stop-opacity=".38"/><stop offset="1" stop-color="#3d82ff" stop-opacity="0"/></linearGradient></defs>
${tick.map(v => `<path d="M${L} ${Y(v)}H${Wd}" class="gl"/><text x="${L - 9}" y="${Y(v) + 4}" text-anchor="end">${fmt(v, 2)}</text>`).join('')}
${xl.map(([i, a]) => `<text x="${P[i][0]}" y="${H - 5}" text-anchor="${a}">${lab(i)}</text>`).join('')}
<path class="ar" fill="url(#${id})"/><path class="ln"/><g class="dots">${n <= 45 ? P.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3"/>`).join('') : ''}</g>
<g class="mk"><path d="M0 ${T - 6}V${H - B}"/></g><circle class="mp" r="6.5"/></svg>`;
  const svg = host.firstElementChild, ln = svg.querySelector('.ln'), ar = svg.querySelector('.ar'), mk = svg.querySelector('.mk'), mp = svg.querySelector('.mp'), dots = svg.querySelector('.dots');
  const base = H - B, put = a => { const s = a.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'); ln.setAttribute('d', 'M' + s); ar.setAttribute('d', `M${s}L${a.at(-1)[0]} ${base}L${a[0][0]} ${base}Z`); };
  const at = x => { let j = 1; while (j < n - 1 && P[j][0] < x) j++; const [a, b] = [P[j - 1], P[j]], k = b[0] === a[0] ? 1 : (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; };
  if (n > 1) {
    const S = Array.from({ length: 91 }, (_, i) => { const x = L + i / 90 * (Wd - R - L); return [x, at(x)]; });
    const old = host._s?.length === S.length ? host._s : S.map(p => [p[0], base]);
    host._s = S;
    if (calm()) put(P);
    else {
      dots.classList.add('wait'); const s = performance.now();
      const step = t => {
        if (!ln.isConnected) return;
        const p = Math.min(1, Math.max(0, (t - s) / 460)), e = 1 - (1 - p) ** 4;
        if (p < 1) { put(S.map((q, i) => [q[0], old[i][1] + (q[1] - old[i][1]) * e])); requestAnimationFrame(step); }
        else { put(P); dots.classList.remove('wait'); }
      };
      put(old); requestAnimationFrame(step);
    }
  } else host._s = null;
  let cur = -1;
  const pick = (i, tell = true) => {
    i = Math.max(0, Math.min(n - 1, i)); if (i === cur) return; cur = i;
    mk.style.transform = `translateX(${P[i][0]}px)`; mp.style.transform = `translate(${P[i][0]}px,${P[i][1]}px)`;
    svg.setAttribute('aria-valuenow', i + 1); svg.setAttribute('aria-valuetext', `${date(pts[i].t)}: ${f(pts[i].v)}`);
    if (tell) onSel?.(i);
  };
  pick(sel ?? n - 1, false); requestAnimationFrame(() => svg.classList.add('live'));
  const near = e => { const x = (e.clientX - svg.getBoundingClientRect().left) * Wd / svg.getBoundingClientRect().width; let b = 0; P.forEach((p, i) => { if (Math.abs(p[0] - x) < Math.abs(P[b][0] - x)) b = i; }); pick(b); };
  svg.addEventListener('pointerdown', near);
  svg.addEventListener('pointermove', e => { if (e.pressure > 0 || e.buttons) near(e); });
  svg.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); pick(cur + k); } });
}
/** Столбики. data: [{l, v, on}] */
export function barChart(host, { data, sel, onSel, f }) {
  const max = Math.max(...data.map(d => d.v), 1e-9), many = data.length > 9;
  host.innerHTML = `<div class="bars">${data.map((d, i) => `<button class="col${d.on ? ' on' : ''}${i === sel ? ' sel' : ''}" aria-label="${d.a || d.l}: ${f(d.v)}"><span class="bv">${!many && d.v ? f(d.v) : ''}</span><span class="ct"><i style="height:${Math.max(d.v ? 3 : 1, d.v / max * 100)}%;animation-delay:${i * 22}ms"></i></span><span class="cl">${!many || i % 2 === (data.length - 1) % 2 ? d.l : ''}</span></button>`).join('')}</div>`;
  const bs = [...host.querySelectorAll(".col")];
  bs.forEach((b, i) => b.addEventListener('click', () => { bs.forEach(x => x.classList.toggle('sel', x === b)); onSel(i); }));
}
export function spark(v) {
  if (v.length < 2) return '';
  const lo = Math.min(...v), hi = Math.max(...v), y = x => hi === lo ? 14 : 25 - (x - lo) / (hi - lo) * 22;
  return `<svg class="spark" width="64" height="28" viewBox="0 0 64 28" aria-hidden="true"><polyline points="${v.map((x, i) => `${(2 + i / (v.length - 1) * 60).toFixed(1)},${y(x).toFixed(1)}`).join(' ')}"/></svg>`;
}
