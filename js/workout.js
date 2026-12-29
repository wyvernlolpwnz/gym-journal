import { state, save, saveActive, uid, esc, fmt, plural, W, clock, dur, exById, last, totals, exSub } from './store.js';
import { thumb } from './body.js';
import { ic } from './icons.js';
import { anim, SP, calm, sortable, swipeable, move } from './motion.js';
import { $, $$, push, sheet, menu, toast, grow } from './ui.js';
import { pickExercises, openExercise } from './library.js';
import { mountSets } from './sets.js';
import { newItem, noteBox, noteOn, restRow } from './home.js';

let page = null;
const shape = its => JSON.stringify(its.map(i => [i.ex, i.rest, i.sets.length]));

export function startWorkout(day) {
  if (state.active) { toast('Тренировка уже идёт'); return openWorkout(); }
  const items = (day?.items || []).map(i => {
    const p = last(i.ex), fresh = p && p.t > (i.edited || 0);
    // если после прошлой тренировки план не меняли, подставляем веса с неё
    return { id: uid(), ex: i.ex, rest: i.rest, sets: i.sets.map((s, k) => { const v = fresh ? p.sets[k] || p.sets.at(-1) : s; return { id: uid(), w: fresh ? v.w ?? null : s.w, r: v.r ?? s.r, done: false }; }) };
  });
  state.active = { id: uid(), dayId: day?.id || null, name: day?.name || 'Свободная тренировка', start: Date.now(), at: 0, items, plan: shape(items), rest: null };
  saveActive(); unlock(); openWorkout();
  if (!items.length) addEx();
}
/* ---------- Отдых: таймер, звук, экран ---------- */
let ac = null, lock = null, wantLock = false;
function unlock() { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch {} }
function beep() {
  if (!state.settings.sound || !ac || ac.state !== 'running') return;
  [[0, 880], [.18, 880], [.36, 1320]].forEach(([t, f]) => { const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.35, s + .01); g.gain.exponentialRampToValueAtTime(.001, s + .16); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + .18); });
}
async function awake(on) {
  wantLock = on;
  try {
    if (on && !lock && document.visibilityState === 'visible') { const l = await navigator.wakeLock?.request('screen'); if (!l) return; lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); if (!wantLock) l.release(); }
    if (!on && lock) { const l = lock; lock = null; await l.release(); }
  } catch {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (state.active?.rest) awake(true); tick(); } });
function rest(sec) {
  const a = state.active;
  a.rest = sec > 0 ? { end: Date.now() + sec * 1000, len: sec } : null; saveActive(); awake(!!a.rest); showRest(); tick();
}
function shiftRest(d) {
  const r = state.active?.rest; if (!r) return;
  r.end += d * 1000; r.len = Math.max(r.len + d, (r.end - Date.now()) / 1000);
  if (r.end <= Date.now()) return rest(0);
  saveActive(); tick();
}
function showRest() {
  const f = page && $('.rest', page.el); if (!f) return;
  const on = !!state.active?.rest; if (f.classList.contains('on') === on) return;
  f.classList.toggle('on', on); f.inert = !on;
}
function tick() {
  const a = state.active, mini = $('#mini');
  if (!a) return;
  let left = null;
  if (a.rest) {
    left = (a.rest.end - Date.now()) / 1000;
    if (left <= 0) { const late = left < -3; a.rest = null; saveActive(); awake(false); left = null; showRest(); if (!late) { beep(); toast('Отдых закончился'); } }
  }
  const el = clock((Date.now() - a.start) / 1000);
  if (page) {
    $('[data-t]', page.el).textContent = el;
    if (left != null) { $('[data-left]', page.el).textContent = clock(Math.ceil(left)); $('.ring .v', page.el).style.strokeDashoffset = 1 - Math.min(1, left / a.rest.len); }
  }
  if (mini._on) { $('[data-t]', mini).textContent = left != null ? clock(Math.ceil(left)) : el; mini.classList.toggle('resting', left != null); }
}
setInterval(tick, 250);

export function renderMini() {
  const m = $('#mini'), a = state.active, was = !m.hidden;
  if (!a) { m._on = null; if (was) anim(m, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(30px) scale(.9)', opacity: 0 }], SP.quick).done.then(() => { m.hidden = !state.active; }); return; }
  const done = a.items.flatMap(i => i.sets).filter(s => s.done).length, all = a.items.flatMap(i => i.sets).length;
  m.innerHTML = `<button data-a="open"><span class="pulse"></span><span class="grow"><b>${esc(a.name)}</b><small>${done} из ${plural(all, ['подхода', 'подходов', 'подходов'])}</small></span><b class="tn" data-t></b>${ic('up', 18)}</button>`;
  m._on = { open: () => openWorkout() }; m.hidden = false; tick();
  if (!was) anim(m, [{ transform: 'translateY(40px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], SP.bouncy);
}
/* ---------- Экран тренировки ---------- */
export function openWorkout() {
  if (page || !state.active) return;
  const a = state.active; a.at = Math.min(a.at, Math.max(0, a.items.length - 1));
  page = push({
    up: true, cls: 'wo', closed: () => { page = null; renderMini(); },
    html: () => `<header class="bar"><button class="round" data-a="back" aria-label="Свернуть">${ic('down')}</button><div class="bt"><b class="tn" data-t>0:00</b><small>${esc(a.name)}</small></div><button class="pill" data-a="finish">Закончить</button></header>
<div class="prog"></div><div class="scroll body exo"></div>
<footer class="foot"><div class="rest" inert><div class="ri"><button class="round lg" data-a="less" aria-label="Минус 15 секунд">−15</button><div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="53"/><circle class="v" cx="60" cy="60" r="53" pathLength="1"/></svg><div><b class="tn" data-left>0:00</b><button data-a="skip">Пропустить</button></div></div><button class="round lg" data-a="more" aria-label="Плюс 15 секунд">+15</button></div></div><button class="btn" data-a="next"></button></footer>`,
    on: {
      finish, less: () => shiftRest(-15), more: () => shiftRest(15), skip: () => rest(0),
      next: () => { if (a.at < a.items.length - 1) go(a.at + 1); else if (!a.items.length) addEx(); else finish(); },
      seg: el => go(+el.dataset.k), all: listSheet, addex: addEx,
      exmenu: () => {
        const it = a.items[a.at];
        menu([
          { t: 'Статистика упражнения', i: 'chart', f: () => openExercise(it.ex) }, { t: 'Время отдыха', i: 'timer', f: () => restSheet(it) },
          { t: 'Порядок и список упражнений', i: 'list', f: listSheet }, { t: 'Убрать упражнение', i: 'trash', danger: true, f: () => rmEx(a.at) },
        ], exById(it.ex).n);
      },
      stat: () => openExercise(a.items[a.at].ex),
    },

  });
  page.render = () => { const h = $('.exo', page.el), t = h.scrollTop; drawEx(); h.scrollTop = t; };
  drawEx(); showRest(); tick();
}
function restSheet(it) {
  const l = sheet({ cls: 'small', title: 'Отдых между подходами', html: () => restRow(it.rest), on: { rest: el => { it.rest = Math.max(0, Math.min(900, it.rest + +el.dataset.k)); saveActive(); $('[data-rest]', l.el).textContent = clock(it.rest); } } });
}
function progress() {
  const a = state.active, p = $('.prog', page.el);
  p.innerHTML = `<div class="ps">${a.items.map((i, k) => { const d = i.sets.filter(s => s.done).length; return `<button data-a="seg" data-k="${k}" aria-label="${esc(exById(i.ex).n)}" class="${k === a.at ? 'cur' : ''}"><i><u style="transform:scaleX(${i.sets.length ? d / i.sets.length : 0})"></u></i></button>`; }).join('')}</div><button class="link" data-a="all">${a.items.length ? `${a.at + 1} из ${a.items.length}` : 'Список'}${ic('list', 18)}</button>`;
  const lastOne = a.at >= a.items.length - 1, it = a.items[a.at], b = $('[data-a=next]', page.el);
  b.textContent = !a.items.length ? 'Добавить упражнения' : lastOne ? 'Закончить тренировку' : 'Следующее упражнение';
  b.classList.toggle('quiet', !!it && it.sets.some(s => !s.done));
}
function drawEx() {
  if (!page || !state.active) return;
  const a = state.active, h = $('.exo', page.el), it = a.items[a.at];
  progress();
  if (!it) { h.innerHTML = '<div class="none tall">Добавь первое упражнение, и можно начинать</div>'; h._on = null; return; }
  const e = exById(it.ex), prev = last(it.ex);
  h.innerHTML = `<div class="exh"><button class="grow row" data-a="stat">${thumb(e, 'lg')}<span class="grow"><h2>${esc(e.n)}</h2><small>${esc(exSub(e))}</small></span></button><button class="round" data-a="exmenu" aria-label="Действия с упражнением">${ic('more')}</button></div>${noteBox(it.ex)}<div class="card setbox"></div>`;
  h._on = noteOn(it.ex); h.scrollTop = 0;
  requestAnimationFrame(() => { const t = $('textarea', h); if (t) grow(t); });
  mountSets($('.setbox', h), {
    mode: 'work', item: () => it, prev: () => prev?.sets, change: () => { saveActive(); progress(); },
    check: s => { unlock(); if (s.done) { if (a.items.some(i => i.sets.some(x => !x.done))) rest(it.rest); } else rest(0); },
  });
}
async function go(k) {
  const a = state.active, dir = Math.sign(k - a.at); if (!dir) return;
  document.activeElement?.blur?.();
  const h = $('.exo', page.el); a.at = k; saveActive();
  if (!calm()) await anim(h, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-60 * dir}px)`, opacity: 0 }], SP.quick, { duration: 120, easing: 'ease-in' }).done;
  drawEx(); anim(h, [{ transform: `translateX(${90 * dir}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], SP.smooth);
}
function addEx() {
  pickExercises(ids => { const a = state.active; if (!a) return; const n = a.items.length; a.items.push(...ids.map(x => { const i = newItem(x); i.sets.forEach(s => { s.done = false; }); return i; })); if (!n || !a.items[a.at]) a.at = n; saveActive(); drawEx(); });
}
function rmEx(i) {
  const a = state.active, [it] = a.items.splice(i, 1); if (i < a.at || a.at >= a.items.length) a.at = Math.max(0, a.at - 1); saveActive(); drawEx();
  toast('Упражнение убрано', () => { if (state.active !== a) return; a.items.splice(i, 0, it); a.at = i; saveActive(); drawEx(); });
}
function listSheet() {
  const a = state.active;
  const l = sheet({
    title: 'Упражнения', closed: () => state.active && drawEx(),
    html: () => `<div class="ilist">${a.items.map((i, k) => { const e = exById(i.ex), d = i.sets.filter(s => s.done).length; return `<div class="sw icard"><div class="del">${ic('trash')}</div><div class="fg card row ${k === a.at ? 'sel' : ''}"><button class="grip" aria-label="Переместить">${ic('grip', 18)}</button><button class="grow row" data-a="go" data-k="${k}">${thumb(e)}<span class="grow"><b>${esc(e.n)}</b><small>${d} из ${plural(i.sets.length, ['подхода', 'подходов', 'подходов'])}</small></span>${d && d === i.sets.length ? `<span class="or">${ic('check')}</span>` : ''}</button></div></div>`; }).join('')}</div><button class="btn soft" data-a="add">${ic('plus', 20)}Добавить упражнения</button>`,
    on: { go: el => { const k = +el.dataset.k; l.close(); go(k); }, add: async () => { await l.close(); addEx(); } },
    ready: (b, first) => {
      if (!first) return;
      sortable(b, { item: '.icard', handle: '.grip', end: (x, y) => { const cur = a.items[a.at]; move(a.items, x, y); a.at = a.items.indexOf(cur); saveActive(); l.render(); } });
      swipeable(b, { item: '.icard', skip: '.grip', del: i => { rmEx(i); l.render(); } });
    },
  });
}
/* ---------- Завершение ---------- */
function finish() {
  const a = state.active, done = a.items.map(i => ({ ...i, sets: i.sets.filter(s => s.done) })).filter(i => i.sets.length);
  const t = totals([{ start: a.start, end: Date.now(), items: done }]), left = a.items.flatMap(i => i.sets).filter(s => !s.done).length;
  const day = state.days.find(d => d.id === a.dayId), diff = day && a.items.length && shape(a.items) !== a.plan;
  let keep = false;
  const ask = diff ? 'Сохранить изменения в программу' : !day && a.items.length ? 'Сохранить как новый день программы' : '';
  const l = sheet({
    title: done.length ? 'Закончить тренировку?' : 'Нет отмеченных подходов',
    html: () => `${done.length ? `<div class="tiles"><div><small>Время</small><b>${dur(t.ms)}</b></div><div><small>Подходы</small><b>${t.sets}</b></div><div><small>Поднято</small><b>${fmt(t.vol, 0)} кг</b></div></div>` : '<p class="hint">Отметь хотя бы один подход, чтобы сохранить тренировку в истории.</p>'}
${done.length && left ? `<p class="hint">Не отмечено: ${plural(left, W.set)}. Они не попадут в историю.</p>` : ''}
${done.length && ask ? `<label class="card row sws"><span class="grow">${ask}<small>${diff ? 'Ты менял упражнения или подходы' : 'Упражнения и подходы попадут в программу'}</small></span><input type="checkbox" class="switch" data-i="keep"></label>` : ''}
${done.length ? '<button class="btn" data-a="ok">Сохранить</button>' : ''}<button class="btn grey" data-a="close">Продолжить тренировку</button><button class="btn text danger" data-a="drop">Удалить без сохранения</button>`,
    on: {
      'c:keep': el => { keep = el.checked; },
      drop: () => { l.close(); const keepA = a; end(); toast('Тренировка удалена', () => { if (state.active) return; state.active = keepA; saveActive(); renderMini(); window.dispatchEvent(new Event('refresh')); }); },
      ok: async () => {
        const clean = its => its.map(i => ({ id: uid(), ex: i.ex, rest: i.rest, edited: 0, sets: i.sets.map(s => ({ id: uid(), w: s.w, r: s.r })) }));
        const w = { id: a.id, dayId: a.dayId, name: a.name, start: a.start, end: Date.now(), items: done.map(i => ({ id: i.id, ex: i.ex, sets: i.sets.map(s => ({ id: s.id, w: s.w, r: s.r })) })) };
        if (keep && day) day.items = clean(a.items);
        if (keep && !day) { const d = { id: uid(), name: 'Новый день', wd: null, items: clean(a.items), edited: 0 }; state.days.push(d); w.dayId = d.id; }
        state.history.push(w);
        if (!await save('history', 'days')) { state.history.pop(); return; }
        l.close(); end(); toast('Тренировка сохранена');
      },
    },
  });
}
function end() { awake(false); state.active = null; saveActive(); page?.close(); renderMini(); window.dispatchEvent(new Event('refresh')); }
