/* Пружины, как в iOS: кривая считается по затуханию и превращается в linear() */
const canLinear = CSS.supports('transition-timing-function', 'linear(0, 1)');
function spring(d, bounce = 0) {
  const w = 2 * Math.PI / d, z = 1 - bounce, T = Math.min(1.1, 6.2 / (z * w)), pts = [];
  for (let i = 0; i <= 48; i++) {
    const t = T * i / 48;
    let x;
    if (z >= 1) x = 1 - Math.exp(-w * t) * (1 + w * t);
    else { const wd = w * Math.sqrt(1 - z * z); x = 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)); }
    pts.push(+x.toFixed(4));
  }
  pts[48] = 1;
  return { duration: Math.round(T * 1000), easing: canLinear ? `linear(${pts.join(',')})` : 'cubic-bezier(.2,.9,.25,1)' };
}
export const SP = { smooth: spring(.4), quick: spring(.28), bouncy: spring(.42, .28), soft: spring(.55, .12) };
for (const [k, v] of Object.entries(SP)) document.documentElement.style.setProperty('--' + k, `${v.duration}ms ${v.easing}`);
const mq = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => mq.matches;
export function anim(el, frames, sp = SP.smooth, o = {}) {
  const a = el.animate(frames, { ...sp, ...o, ...(calm() ? { duration: 1, delay: 0 } : {}) });
  a.done = a.finished.catch(() => {});
  return a;
}
/** Плавное появление строки */
export const growIn = el => {
  if (!el) return;
  const h = el.offsetHeight, m = getComputedStyle(el).marginTop;
  el.style.overflow = 'hidden';
  anim(el, [{ height: 0, marginTop: 0, opacity: 0 }, { height: h + 'px', marginTop: m, opacity: 1 }], SP.quick).done.then(() => { el.style.overflow = ''; });
};
export const shrinkOut = el => {
  const h = el.offsetHeight, m = getComputedStyle(el).marginTop;
  el.style.overflow = 'hidden'; el.style.minHeight = 0;
  return anim(el, [{ height: h + 'px', marginTop: m, opacity: 1 }, { height: 0, marginTop: 0, opacity: 0, paddingTop: 0, paddingBottom: 0 }], SP.quick, { fill: 'forwards' }).done;
};
export function countUp(el, to, f) {
  const from = el._v ?? 0; el._v = to;
  if (calm() || from === to) { el.textContent = f(to); return; }
  const t0 = performance.now(); el._run = t0;
  const step = t => {
    if (el._run !== t0) return;
    const p = Math.min(1, Math.max(0, (t - t0) / 480)), e = 1 - (1 - p) ** 4;
    el.textContent = f(p < 1 ? from + (to - from) * e : to);
    if (p < 1) requestAnimationFrame(step);
  };
  el.textContent = f(from);
  requestAnimationFrame(step);
}
let swallowUntil = 0;
document.addEventListener('click', e => { if (performance.now() < swallowUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
const swallow = () => { swallowUntil = performance.now() + 60; };

/** Перетаскивание строк за ручку */
export function sortable(root, { item, handle, end }) {
  root.addEventListener('pointerdown', e => {
    const h = e.target.closest(handle);
    if (!h || e.button) return;
    const el = h.closest(item), list = el.parentNode, els = [...list.children].filter(x => x.matches(item));
    if (els.length < 2) return;
    const from = els.indexOf(el), sc = el.closest('.scroll'), y0 = e.clientY, s0 = sc?.scrollTop || 0;
    const R = els.map(x => ({ t: x.offsetTop, h: x.offsetHeight })), gap = R[1].t - R[0].t - R[0].h;
    let on = false, to = from, y = y0, raf = 0, d = 0;
    const frame = () => {
      if (sc) { const b = sc.getBoundingClientRect(); if (y < b.top + 90) sc.scrollTop -= 7; else if (y > b.bottom - 110) sc.scrollTop += 7; }
      d = y - y0 + ((sc?.scrollTop || 0) - s0);
      const lo = R[0].t - R[from].t - 16, hi = R.at(-1).t + R.at(-1).h - R[from].t - R[from].h + 16;
      d = Math.max(lo, Math.min(hi, d));
      el.style.transform = `translateY(${d}px) scale(1.025)`;
      const c = R[from].t + R[from].h / 2 + d; let n = from;
      R.forEach((r, j) => { const mid = r.t + r.h / 2; if (j > from && c > mid - r.h * .25) n = j; if (j < from && c < mid + r.h * .25) n = Math.min(n, j); });
      if (n !== to) { to = n; els.forEach((x, j) => { if (j !== from) x.style.transform = j > from && j <= to ? `translateY(${-(R[from].h + gap)}px)` : j < from && j >= to ? `translateY(${R[from].h + gap}px)` : ''; }); }
      raf = requestAnimationFrame(frame);
    };
    const move = ev => {
      y = ev.clientY;
      if (!on && Math.abs(y - y0) > 5) { on = true; list.classList.add('sorting'); el.classList.add('drag'); raf = requestAnimationFrame(frame); }
    };
    const up = async () => {
      h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
      if (!on) return;
      cancelAnimationFrame(raf); swallow();
      const shift = to > from ? R[to].t + R[to].h - R[from].h - R[from].t : R[to].t - R[from].t;
      el.style.transform = `translateY(${shift}px)`;
      await anim(el, [{ transform: `translateY(${d}px) scale(1.025)` }, { transform: `translateY(${shift}px)` }], SP.quick).done;
      list.classList.remove('sorting'); el.classList.remove('drag');
      els.forEach(x => { x.style.transform = ''; });
      if (to !== from) { list.insertBefore(el, to > from ? els[to].nextSibling : els[to]); end(from, to, el); }
    };
    h.setPointerCapture(e.pointerId);
    h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  });
}
export const move = (a, from, to) => { a.splice(to, 0, a.splice(from, 1)[0]); };

/** Смахивание влево для удаления: внутри строки .sw лежит .fg */
export function swipeable(root, { item, skip, del }) {
  root.addEventListener('pointerdown', e => {
    const row = e.target.closest(item);
    if (!row || e.button || (skip && e.target.closest(skip))) return;
    const fg = row.querySelector('.fg'), x0 = e.clientX, y0 = e.clientY; let on = false, dx = 0;
    const mv = ev => {
      dx = ev.clientX - x0;
      if (!on) {
        if (Math.abs(ev.clientY - y0) > 10) return off();
        if (dx > -10) return;
        on = true; row.classList.add('swiping'); try { row.setPointerCapture(ev.pointerId); } catch {}
        document.activeElement?.blur?.();
      }
      dx = Math.min(0, dx); fg.style.transform = `translateX(${dx}px)`; row.classList.toggle('armed', dx < -96);
    };
    const off = () => { row.removeEventListener('pointermove', mv); row.removeEventListener('pointerup', up); row.removeEventListener('pointercancel', cancel); };
    const back = () => { fg.style.transform = ''; anim(fg, [{ transform: `translateX(${dx}px)` }, { transform: 'none' }], SP.quick).done.then(() => row.classList.remove('swiping', 'armed')); };
    const cancel = () => { off(); if (on) back(); };
    const up = async () => {
      off(); if (!on) return; swallow();
      if (dx > -96) return back();
      const w = row.offsetWidth; fg.style.transform = `translateX(${-w}px)`;
      await anim(fg, [{ transform: `translateX(${dx}px)` }, { transform: `translateX(${-w}px)` }], SP.quick, { duration: 170 }).done;
      const list = [...row.parentNode.querySelectorAll(':scope > ' + item)], i = list.indexOf(row);
      await shrinkOut(row); del(i, row);
    };
    row.addEventListener('pointermove', mv); row.addEventListener('pointerup', up); row.addEventListener('pointercancel', cancel);
  });
}
