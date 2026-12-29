/* Таблица подходов: одна и та же в программе, на тренировке и в истории */
import { fmt, num, uid, setText } from './store.js';
import { ic } from './icons.js';
import { sortable, swipeable, move, growIn, shrinkOut, anim, SP } from './motion.js';
import { $, $$, menu, toast } from './ui.js';

/** opts: mode plan|work|hist, item(), prev(): подходы прошлого раза, change(), check(set) */
export function mountSets(host, o) {
  const work = o.mode === 'work', S = () => o.item().sets;
  const val = (v, d) => v == null ? '' : fmt(v, d).replace(/\s/g, '');
  const row = (s, i, cur) => {
    const p = o.prev?.()?.[i];
    return `<div class="sw set ${work ? 'work' : ''} ${s.done ? 'done' : ''} ${i === cur ? 'cur' : ''}" data-id="${s.id}"><div class="del">${ic('trash', 20)}</div><div class="fg">
<button class="num" data-a="smenu" aria-label="Подход ${i + 1}: переместить или удалить">${ic('grip', 16)}<b>${i + 1}</b></button>
${work ? `<span class="prev">${p ? setText(p) : 'нет'}</span>` : ''}
<input class="n" inputmode="decimal" autocomplete="off" data-i="w" aria-label="Вес, подход ${i + 1}" placeholder="0" value="${val(s.w, 2)}">
<input class="n" inputmode="numeric" autocomplete="off" data-i="r" aria-label="Повторы, подход ${i + 1}" placeholder="0" value="${val(s.r, 0)}">
${work ? `<button class="chk" data-a="check" role="checkbox" aria-checked="${!!s.done}" aria-label="Подход ${i + 1} сделан">${ic('check', 20)}</button>` : ''}</div></div>`;
  };
  const cur = () => work ? S().findIndex(s => !s.done) : -1;
  const draw = () => {
    const c = cur();
    host.innerHTML = `<div class="sets"><div class="sethead ${work ? 'work' : ''}"><span>№</span>${work ? '<span>Прошлый</span>' : ''}<span>Кг</span><span>Раз</span>${work ? '<span></span>' : ''}</div><div class="slist">${S().map((s, i) => row(s, i, c)).join('')}</div><button class="addset" data-a="add">${ic('plus', 18)}Добавить подход</button></div>`;
  };
  const mark = () => { const c = cur(); $$('.set', host).forEach((r, i) => { r.classList.toggle('cur', i === c); $('.num b', r).textContent = i + 1; }); };
  const setOf = el => { const id = el.closest('.set').dataset.id; return S().find(s => s.id === id); };
  const rowAt = i => $$('.set', host)[i];
  const remove = i => {
    const [s] = S().splice(i, 1); o.change(); draw();
    toast('Подход удалён', () => { S().splice(i, 0, s); o.change(); if (host.isConnected) { draw(); growIn(rowAt(i)); } });
  };
  const put = (i, s) => { S().splice(i, 0, s); o.change(); draw(); growIn(rowAt(i)); };
  host._on = {
    add: () => { const l = S().at(-1), p = o.prev?.()?.[S().length]; put(S().length, { id: uid(), w: l?.w ?? p?.w ?? null, r: l?.r ?? p?.r ?? 10 }); },
    'i:w': el => { setOf(el).w = num(el.value); o.change(); },
    'i:r': el => { const n = num(el.value); setOf(el).r = n == null ? null : Math.round(n); o.change(); },
    check: el => {
      const s = setOf(el), r = el.closest('.set');
      if (!s.done && !s.r) { const i = $('[data-i=r]', r); i.focus(); anim(i, [{ transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], SP.quick); return; }
      s.done = !s.done; r.classList.toggle('done', s.done); el.setAttribute('aria-checked', s.done);
      if (s.done) anim(el, [{ transform: 'scale(.6)' }, { transform: 'none' }], SP.bouncy);
      // введённый вес переносим в следующие пустые подходы
      if (s.done && s.w) S().slice(S().indexOf(s) + 1).forEach(x => { if (x.w == null && !x.done) { x.w = s.w; $(`[data-id="${x.id}"] [data-i=w]`, host).value = val(x.w, 2); } });
      mark(); o.change(); o.check?.(s);
    },
    smenu: el => {
      const s = setOf(el), i = S().indexOf(s), n = S().length, sw = t => { move(S(), i, t); o.change(); draw(); };
      menu([
        { t: 'Повторить подход', i: 'copy', f: () => put(i + 1, { id: uid(), w: s.w, r: s.r }) },
        ...(i > 0 ? [{ t: 'Выше', i: 'up', f: () => sw(i - 1) }] : []),
        ...(i < n - 1 ? [{ t: 'Ниже', i: 'down', f: () => sw(i + 1) }] : []),
        { t: 'Удалить подход', i: 'trash', danger: true, f: async () => { await shrinkOut(rowAt(i)); remove(i); } },
      ], `Подход ${i + 1}`);
    },
  };
  if (!host._bound) {
    host._bound = true;
    sortable(host, { item: '.set', handle: '.num', end: (a, b) => { move(host._S(), a, b); host._draw(); host._ch(); } });
    swipeable(host, { item: '.set', skip: '.num', del: i => host._rm(i) });
  }
  Object.assign(host, { _S: S, _draw: draw, _ch: () => o.change(), _rm: remove });
  draw();
}
