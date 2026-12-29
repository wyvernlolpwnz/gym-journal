import { state, save, uid, esc, fmt, plural, W, WD, WDF, wd, monday, addDays, day0, date, dur, clock, exById, dayMuscles, estimate, nextDay, doneOn, byWeekday, last } from './store.js';
import { dayFigure, thumb } from './body.js';
import { ic } from './icons.js';
import { sortable, swipeable, move, growIn } from './motion.js';
import { $, $$, push, sheet, menu, toast, bar, grow } from './ui.js';
import { pickExercises, openExercise } from './library.js';
import { startWorkout, openWorkout } from './workout.js';
import { openSettings } from './settings.js';
import { mountSets } from './sets.js';

export function renderHome(root) {
  const m = monday(), today = wd(), nd = nextDay(), a = state.active;
  const week = WD.map((t, i) => {
    const from = +addDays(m, i), to = +addDays(m, i + 1), done = state.history.some(w => w.start >= from && w.start < to), plan = state.days.some(d => d.wd === i);
    return `<div class="${done ? 'done' : plan ? 'plan' : ''} ${i === today ? 'today' : ''}"><span>${t}</span><i>${done ? ic('check', 18) : new Date(from).getDate()}</i></div>`;
  }).join('');
  const done = state.history.filter(w => w.start >= +m).length, total = state.days.length;
  const card = d => `<div class="sw dcard" data-id="${d.id}"><div class="del">${ic('trash')}</div><div class="fg card row"><button class="grip" aria-label="Переместить">${ic('grip', 18)}</button><button class="grow row" data-a="day"><span class="th">${dayFigure(dayMuscles(d))}</span><span class="grow"><b>${esc(d.name)}</b><small>${d.items.length ? `${plural(d.items.length, W.ex)}, ${dur(estimate(d))}` : 'Пока без упражнений'}</small></span>${d.wd != null ? `<em class="tag ${doneOn(d.id, +m) ? 'ok' : ''}">${doneOn(d.id, +m) ? ic('check', 14) : ''}${WD[d.wd]}</em>` : doneOn(d.id, +m) ? `<em class="tag ok">${ic('check', 14)}</em>` : ''}</button></div></div>`;
  root.innerHTML = `<header class="big"><div><small>${date(Date.now(), { weekday: 'long', day: 'numeric', month: 'long' })}</small><h1>Тренировка</h1></div><button class="round" data-a="settings" aria-label="Настройки">${ic('gear')}</button></header>
<div class="card week"><div class="row"><b>Эта неделя</b><span class="or">${total ? `${done} из ${Math.max(total, done)}` : plural(done, W.tr)}</span></div><div class="wk">${week}</div></div>
${nd ? `<div class="hero"><div class="hf">${dayFigure(dayMuscles(nd.day), 'all')}</div><div class="ht"><small>${nd.when}</small><h2>${esc(nd.day.name)}</h2><p>${plural(nd.day.items.length, W.ex)}<br>${nd.day.items.length ? dur(estimate(nd.day)) : ''}</p></div>
<button class="btn" data-a="${a ? 'resume' : nd.day.items.length ? 'start' : 'edit'}">${a ? 'Продолжить тренировку' : nd.day.items.length ? 'Начать тренировку' : 'Добавить упражнения'}</button></div>`
      : `<div class="hero empty"><div class="hf">${dayFigure({ ch: 2, de: 2, qu: 2, ab: 1, bi: 1 }, 'all')}</div><div class="ht"><h2>Собери свою программу</h2><p>Создай день и добавь в него упражнения</p></div><button class="btn" data-a="new">Создать первый день</button></div>`}
${state.days.length ? `<div class="sec"><h2>Моя программа</h2><button class="link" data-a="new">${ic('plus', 18)}День</button></div><div class="dlist">${state.days.map(card).join('')}</div>` : ''}
${a ? '' : `<button class="btn grey" data-a="free">Тренировка без программы</button>`}`;
  const byId = el => state.days.find(d => d.id === el.closest('.dcard').dataset.id);
  root._on = {
    settings: openSettings, new: newDay, day: el => openDay(byId(el)), start: () => startWorkout(nd.day), edit: () => openDay(nd.day), resume: () => openWorkout(), free: () => startWorkout(null),
  };
  if (!root._b) {
    root._b = true;
    sortable(root, { item: '.dcard', handle: '.grip', end: (x, y) => { move(state.days, x, y); save('days'); renderHome(root); } });
    swipeable(root, { item: '.dcard', skip: '.grip', del: i => delDay(state.days[i], () => renderHome(root)) });
  }
}
function delDay(d, after) {
  const i = state.days.indexOf(d); state.days.splice(i, 1); save('days'); after();
  toast(`День «${d.name}» удалён`, () => { state.days.splice(i, 0, d); save('days'); after(); });
}
function newDay() {
  const used = state.days.map(d => d.wd), free = [0, 2, 4, 1, 3, 5, 6].find(x => !used.includes(x)) ?? null;
  const d = { id: uid(), name: free == null ? `День ${state.days.length + 1}` : WDF[free], wd: free, items: [], edited: Date.now() };
  state.days.push(d); save('days'); openDay(d);
}
const itemSub = i => {
  const r = i.sets.map(s => s.r).filter(Boolean), w = i.sets.map(s => s.w).filter(Boolean), rng = (a, d) => { const lo = Math.min(...a), hi = Math.max(...a); return lo === hi ? fmt(lo, d) : `${fmt(lo, d)}–${fmt(hi, d)}`; };
  return `${plural(i.sets.length, W.set)}${r.length ? ` по ${rng(r, 0)}` : ''}${w.length ? `, ${rng(w, 2)} кг` : ''}`;
};
export const newItem = ex => { const p = last(ex); return { id: uid(), ex, rest: state.settings.rest, edited: 0, sets: (p?.sets || [1, 2, 3].map(() => ({ w: null, r: 10 }))).map(s => ({ id: uid(), w: s.w, r: s.r })) }; };

export function openDay(day) {
  const ch = () => { day.edited = Date.now(); save('days'); };
  const l = push({
    html: () => `${bar('Редактор дня', { right: `<button class="round" data-a="menu" aria-label="Действия с днём">${ic('more')}</button>` })}
<div class="scroll body"><input class="title" data-i="name" aria-label="Название дня" value="${esc(day.name)}" placeholder="Название дня" maxlength="40">
<div class="wdp" role="group" aria-label="День недели">${WD.map((t, i) => `<button data-a="wd" data-k="${i}" aria-pressed="${day.wd === i}">${t}</button>`).join('')}</div>
${day.items.length ? `<p class="hint">${plural(day.items.length, W.ex)}, ${plural(day.items.reduce((a, i) => a + i.sets.length, 0), W.set)}, примерно ${dur(estimate(day))}</p>` : ''}
<div class="ilist">${day.items.map(i => { const e = exById(i.ex); return `<div class="sw icard" data-id="${i.id}"><div class="del">${ic('trash')}</div><div class="fg card row"><button class="grip" aria-label="Переместить">${ic('grip', 18)}</button><button class="grow row" data-a="item">${thumb(e)}<span class="grow"><b>${esc(e.n)}</b><small>${itemSub(i)}</small><small>${ic('timer', 14)} ${clock(i.rest)}</small></span>${ic('right', 18)}</button></div></div>`; }).join('')}</div>
${day.items.length ? '' : '<div class="none tall">Добавь упражнения из базы или создай свои</div>'}
<button class="btn soft" data-a="add">${ic('plus', 20)}Добавить упражнения</button></div>
${day.items.length && !state.active ? '<footer class="foot"><button class="btn" data-a="start">Начать тренировку</button></footer>' : ''}`,
    on: {
      'i:name': el => { day.name = el.value.trim() || 'Без названия'; ch(); },
      wd: el => {
        const k = +el.dataset.k, was = day.wd; day.wd = was === k ? null : k;
        if (day.wd != null && (WDF.includes(day.name) || /^День \d+$/.test(day.name))) { day.name = WDF[day.wd]; $('.title', l.el).value = day.name; }
        $$('[data-a=wd]', l.el).forEach((b, i) => b.setAttribute('aria-pressed', i === day.wd)); ch();
      },
      add: () => pickExercises(ids => { const n = day.items.length; day.items.push(...ids.map(newItem)); ch(); l.render(); $$('.icard', l.el).slice(n).forEach(growIn); }),
      item: el => openItem(day.items.find(i => i.id === el.closest('.icard').dataset.id), ch, () => l.render(), i => rm(i)),
      start: async () => { await l.close(); startWorkout(day); },
      menu: () => menu([
        { t: 'Скопировать день', i: 'copy', f: () => { const c = JSON.parse(JSON.stringify(day)); c.id = uid(); c.wd = null; c.name = `${day.name}, копия`; c.items.forEach(i => { i.id = uid(); i.sets.forEach(s => { s.id = uid(); }); }); state.days.splice(state.days.indexOf(day) + 1, 0, c); save('days'); l.close(); toast('День скопирован'); } },
        { t: 'Удалить день', i: 'trash', danger: true, f: async () => { delDay(day, () => window.dispatchEvent(new Event('refresh'))); l.close(); } },
      ], day.name),
    },
    ready: (el, first) => {
      if (!first) return;
      sortable(el, { item: '.icard', handle: '.grip', end: (a, b) => { move(day.items, a, b); ch(); } });
      swipeable(el, { item: '.icard', skip: '.grip', del: i => rm(day.items[i]) });
    },
  });
  const rm = it => { const i = day.items.indexOf(it); day.items.splice(i, 1); ch(); l.render(); toast('Упражнение убрано', () => { day.items.splice(i, 0, it); ch(); if (l.el.isConnected) l.render(); else window.dispatchEvent(new Event('refresh')); }); };
}
export const restRow = v => `<div class="card row stepper"><span class="row">${ic('timer')}Отдых</span><span class="row"><button class="round" data-a="rest" data-k="-15" aria-label="Меньше на 15 секунд">−</button><b class="tn" data-rest>${clock(v)}</b><button class="round" data-a="rest" data-k="15" aria-label="Больше на 15 секунд">+</button></span></div>`;
export const noteBox = ex => `<label class="card note">${ic('note', 20)}<textarea rows="1" data-i="note" placeholder="Заметка: хват, высота сиденья…" maxlength="500">${esc(state.notes[ex] || '')}</textarea></label>`;
export const noteOn = ex => ({ 'i:note': el => { grow(el); if (el.value.trim()) state.notes[ex] = el.value; else delete state.notes[ex]; save('notes'); } });

function openItem(it, ch, after, rm) {
  const e = exById(it.ex);
  const l = sheet({
    title: e.n, closed: after,
    html: () => `<div class="setbox"></div>${restRow(it.rest)}${noteBox(it.ex)}<div class="two"><button class="btn grey" data-a="stat">${ic('chart', 20)}Статистика</button><button class="btn grey danger" data-a="rm">${ic('trash', 20)}Убрать</button></div>`,
    ready: b => { mountSets($('.setbox', b), { mode: 'plan', item: () => it, change: () => { it.edited = Date.now(); ch(); } }); grow($('textarea', b)); },
    on: {
      ...noteOn(it.ex),
      rest: el => { it.rest = Math.max(0, Math.min(900, it.rest + +el.dataset.k)); $('[data-rest]', l.el).textContent = clock(it.rest); ch(); },
      stat: () => openExercise(it.ex), rm: async () => { await l.close(); rm(it); },
    },
  });
}
