import { anim, SP, calm } from './motion.js';
import { esc } from './store.js';
import { ic } from './icons.js';

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), stage = $('#stage');

/* События: у каждого экрана свой набор действий _on, в разметке data-a (нажатие) и data-i (ввод) */
const find = (from, attr, pre = '') => {
  const el = from.closest?.(`[${attr}]`); if (!el) return;
  const name = pre + el.getAttribute(attr);
  for (let p = el; p; p = p.parentElement) if (p._on?.[name]) return p._on[name](el);
};
document.addEventListener('click', e => find(e.target, 'data-a'));
document.addEventListener('input', e => find(e.target, 'data-i', 'i:'));
document.addEventListener('change', e => find(e.target, 'data-i', 'c:'));
document.addEventListener('focusin', e => { if (e.target.matches('input.n')) setTimeout(() => e.target.select?.(), 0); });

/* ---------- Экраны ---------- */
const stack = []; // {el, kind, render, close}
const below = l => { const i = stack.indexOf(l); return i > 0 ? stack[i - 1].el : stage; };
let tabRender = () => {};
export const setTabRender = f => { tabRender = f; };
const refreshUnder = l => { const i = stack.indexOf(l); if (i > 0) { stack[i - 1].render?.(); if (stack[i - 1].kind === 'sheet') return; } if (i < 1 || stack.slice(0, i).every(x => x.kind === 'sheet')) tabRender(); };
export const topLayer = () => stack.at(-1);

/** Новый экран: справа, либо снизу (up) */
export function push({ cls = '', html, on = {}, ready, up = false, closed }) {
  document.activeElement?.blur?.();
  const el = document.createElement('section'); el.className = `page ${cls}`; el._on = on;
  const l = { el, kind: up ? 'up' : 'page' };
  l.render = first => {
    const sc = $('.scroll', el)?.scrollTop;
    if (html) { el.innerHTML = html(); if (sc) $('.scroll', el).scrollTop = sc; }
    ready?.(el, first === true, l);
  };
  const under = stack.at(-1)?.el || stage; stack.push(l); app.append(el);
  on.back ||= () => l.close();
  const off = up ? 'translateY(100%)' : 'translateX(100%)', uoff = up ? 'scale(.93)' : 'translateX(-28%)';
  l.render(true);
  under.inert = true;
  anim(under, [{ transform: 'none', opacity: 1 }, { transform: uoff, opacity: .55 }]);
  anim(el, [{ transform: off }, { transform: 'none' }]).done.then(() => { if (stack.includes(l)) under.classList.add('covered'); });
  l.close = async (from = 'none', p = 0) => {
    if (l.dead) return; l.dead = true;
    document.activeElement?.blur?.();
    const u = below(l); u.classList.remove('covered'); u.inert = false; refreshUnder(l);
    stack.splice(stack.indexOf(l), 1); el.inert = true;
    u.style.transform = u.style.opacity = '';
    anim(u, [{ transform: up ? `scale(${.93 + .07 * p})` : `translateX(${-28 * (1 - p)}%)`, opacity: .55 + .45 * p }, { transform: 'none', opacity: 1 }]);
    el.style.transform = off;
    await anim(el, [{ transform: from }, { transform: off }]).done;
    el.remove(); closed?.();
  };
  drag(l, up, () => below(l));
  return l;
}
/** Жест «назад» от левого края или вниз за шапку */
function drag(l, up, under) {
  const el = l.el;
  el.addEventListener('pointerdown', e => {
    if (e.button || (up ? !e.target.closest('.bar') || e.target.closest('button') : e.clientX > 26)) return;
    const a0 = up ? e.clientY : e.clientX, size = up ? el.offsetHeight : el.offsetWidth; let d = 0, on = false, v = 0, lt = e.timeStamp;
    const mv = ev => {
      const n = Math.max(0, (up ? ev.clientY : ev.clientX) - a0);
      if (!on) { if (n < 6) return; on = true; el.setPointerCapture(ev.pointerId); under().classList.remove('covered'); }
      v = (n - d) / Math.max(1, ev.timeStamp - lt); lt = ev.timeStamp; d = n;
      const p = d / size, u = under();
      el.style.transform = up ? `translateY(${d}px)` : `translateX(${d}px)`;
      u.style.transform = up ? `scale(${.93 + .07 * p})` : `translateX(${-28 * (1 - p)}%)`; u.style.opacity = .55 + .45 * p;
    };
    const end = () => {
      el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end);
      if (!on) return;
      const t = el.style.transform;
      if (d > size * .35 || v > .5) return l.close(t, d / size);
      el.style.transform = ''; anim(el, [{ transform: t }, { transform: 'none' }], SP.quick).done.then(() => { const u = under(); u.style.transform = u.style.opacity = ''; if (stack.includes(l) && !l.dead) u.classList.add('covered'); });
    };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  });
}
/** Лист снизу */
export function sheet({ title = '', html, on = {}, ready, cls = '', closed, action = '' }) {
  document.activeElement?.blur?.();
  const el = document.createElement('div'); el.className = 'shw'; el._on = on;
  el.innerHTML = `<div class="dim" data-a="close"></div><div class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title) || 'Меню'}"><div class="grab"><i></i></div>${title ? `<header class="shh"><h2>${esc(title)}</h2>${action || `<button class="round" data-a="close" aria-label="Закрыть">${ic('x', 18)}</button>`}</header>` : ''}<div class="scroll shb"></div></div>`;
  const s = $('.sheet', el), dim = $('.dim', el), l = { el, kind: 'sheet' };
  l.render = first => { const b = $('.shb', el), t = b.scrollTop; if (html) b.innerHTML = html(); b.scrollTop = t; ready?.(b, first === true, l); };
  const under = stack.at(-1)?.el || stage, scale = !under.classList.contains('shw') && !cls.includes('small');
  stack.push(l); app.append(el); l.render(true); under.inert = true;
  if (scale) under.classList.add('pushed');
  anim(dim, [{ opacity: 0 }, { opacity: 1 }], SP.quick);
  anim(s, [{ transform: 'translateY(100%)' }, { transform: 'none' }], SP.soft);
  l.close = async (y = 0) => {
    if (l.dead) return; l.dead = true;
    document.activeElement?.blur?.();
    const u = below(l); u.inert = false; u.classList.remove('pushed'); if (!cls.includes('small')) refreshUnder(l);
    stack.splice(stack.indexOf(l), 1); el.style.pointerEvents = 'none';
    dim.style.opacity = 0; s.style.transform = 'translateY(100%)';
    anim(dim, [{ opacity: 1 }, { opacity: 0 }], SP.quick);
    await anim(s, [{ transform: `translateY(${y}px)` }, { transform: 'translateY(100%)' }], SP.smooth).done;
    el.remove(); closed?.();
  };
  on.close ||= () => l.close();
  const h = $$('.grab,.shh', el);
  h.forEach(g => g.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    const y0 = e.clientY; let d = 0, v = 0, lt = e.timeStamp; g.setPointerCapture(e.pointerId);
    const mv = ev => { const n = ev.clientY - y0, c = n < 0 ? n / 6 : n; v = (c - d) / Math.max(1, ev.timeStamp - lt); lt = ev.timeStamp; d = c; s.style.transform = `translateY(${d}px)`; dim.style.opacity = 1 - Math.max(0, d) / s.offsetHeight; };
    const end = () => {
      g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', end); g.removeEventListener('pointercancel', end);
      if (d > s.offsetHeight * .3 || v > .5) return l.close(d);
      s.style.transform = dim.style.opacity = ''; if (d) anim(s, [{ transform: `translateY(${d}px)` }, { transform: 'none' }], SP.quick);
    };
    g.addEventListener('pointermove', mv); g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  }));
  return l;
}
addEventListener('keydown', e => { if (e.key === 'Escape') stack.at(-1)?.close(); });

/** Меню действий: [{t, i, danger, f}] */
export function menu(items, title = '') {
  const on = {}; items.forEach((x, i) => { on['m' + i] = () => { l.close(); x.f(); }; });
  const l = sheet({ cls: 'small', on, html: () => `${title ? `<p class="mt">${esc(title)}</p>` : ''}<div class="menu">${items.map((x, i) => `<button data-a="m${i}" class="${x.danger ? 'danger' : ''}">${ic(x.i)}<span>${esc(x.t)}</span></button>`).join('')}</div><button class="btn grey" data-a="close">Отмена</button>` });
  return l;
}
export const confirmSheet = (text, yes, f) => menu([{ t: yes, i: 'trash', danger: true, f }], text);

let tl = null;
export function toast(text, undo) {
  clearTimeout(tl); $('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
  t.innerHTML = `<span>${esc(text)}</span>${undo ? '<button data-a="undo">Вернуть</button>' : ''}`;
  const hide = async () => { clearTimeout(tl); await anim(t, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-130%) scale(.9)', opacity: 0 }], SP.quick, { fill: 'forwards' }).done; t.remove(); };
  t._on = { undo: () => { undo(); hide(); } };
  app.append(t);
  anim(t, [{ transform: 'translateY(-130%) scale(.85)', opacity: 0 }, { transform: 'none', opacity: 1 }], SP.bouncy);
  tl = setTimeout(hide, undo ? 5000 : 2600);
}
/** Переключатель с плавающей подложкой */
export function segments(name, items, cur, cls = '') {
  return `<div class="seg ${cls}" role="group" style="--n:${items.length};--i:${items.findIndex(x => x[0] === cur)}"><i></i>${items.map(([k, t]) => `<button data-a="${name}" data-k="${k}" aria-pressed="${k === cur}">${t}</button>`).join('')}</div>`;
}
export function setSegment(btn) {
  const s = btn.parentNode, bs = $$('button', s);
  bs.forEach((b, i) => { b.setAttribute('aria-pressed', b === btn); if (b === btn) s.style.setProperty('--i', i); });
  return btn.dataset.k;
}
export const bar = (title, { left = 'back', right = '', sub = '' } = {}) => `<header class="bar"><button class="round" data-a="back" aria-label="Назад">${ic(left)}</button><div class="bt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${right || '<span class="round ghost"></span>'}</header>`;
/** Высота поля ввода по тексту */
export const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };

const vv = window.visualViewport;
if (vv) { const f = () => { const k = Math.max(0, innerHeight - vv.height - vv.offsetTop); document.documentElement.style.setProperty('--kb', k > 80 ? k + 'px' : '0px'); document.documentElement.classList.toggle('kb', innerHeight - vv.height > 80); }; vv.addEventListener('resize', f); vv.addEventListener('scroll', f); }
