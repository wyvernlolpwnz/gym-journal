import { state, save, uid, esc, fmt, plural, W, WD, date, dur, day0, addDays, monday, iso, fromIso, DAY, exById, totals, groupSets, sessions, METRICS, num, setText } from './store.js';
import { figure, thumb } from './body.js';
import { ic } from './icons.js';
import { SP, anim, countUp, shrinkOut, swipeable } from './motion.js';
import { $, $$, push, sheet, menu, toast, bar, segments, setSegment } from './ui.js';
import { lineChart, barChart, spark } from './charts.js';
import { openExercise } from './library.js';
import { mountSets } from './sets.js';

let tab = 'all', per = '28', met = 'w', month = null, shown = 20;
const TABS = [['all', 'Обзор'], ['log', 'История'], ['body', 'Тело']];
const between = (a, b) => state.history.filter(w => w.start >= a && w.start < b);

export function renderProgress(root) {
  root.innerHTML = `<header class="big"><div><small>${plural(state.history.length, W.tr)} всего</small><h1>Прогресс</h1></div></header>${segments('tab', TABS, tab)}<div class="pane"></div>`;
  const pane = $('.pane', root), draw = () => ({ all: overview, log: history, body: bodyPane })[tab](pane);
  root._on = { tab: async el => { const a = TABS.findIndex(t => t[0] === tab); tab = setSegment(el); const d = Math.sign(TABS.findIndex(t => t[0] === tab) - a); draw(); if (d) anim(pane, [{ transform: `translateX(${d * 50}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }]); } };
  draw();
}
/* ---------- Обзор ---------- */
function overview(p) {
  if (!state.history.length) { p._on = null; p.innerHTML = `<div class="card first">${figure('front', { ch: '#2a55a3', qu: '#2a55a3', de: '#3d82ff' })}<h2>Здесь будет твоя статистика</h2><p>Графики, объём и карта мышц появятся после первой тренировки.</p></div>`; return; }
  p.innerHTML = `${segments('per', [['28', '4 недели'], ['91', '3 месяца'], ['365', 'Год'], ['0', 'Всё время']], per, 'thin')}
<div class="tiles two2"><div><small>Тренировки</small><b data-v="n"></b><em></em></div><div><small>Время</small><b data-v="ms"></b><em></em></div><div><small>Подходы</small><b data-v="sets"></b><em></em></div><div><small>Поднято</small><b data-v="vol"></b><em></em></div></div>
<div class="card"><div><h3 data-bt></h3><small data-bs></small></div><div class="bbox"></div></div>
<div class="card"><div><h3>Подходы по мышцам</h3><small data-ml></small></div><div class="mbox"></div></div>
<div class="card heat"><div class="row base"><h3>Карта мышц</h3><small>последние 7 дней</small></div><div class="figs"></div><div class="lg"><span>меньше</span><i></i><span>больше</span></div></div>
<div class="sec"><h2>По упражнениям</h2></div><div class="card rows exs"></div>`;
  const wk = totals(between(+addDays(day0(), -6), Infinity)).mus, mx = Math.max(1, ...Object.values(wk));
  const col = Object.fromEntries(Object.entries(wk).map(([m, n]) => [m, `color-mix(in oklab, #79adff ${Math.round(n / mx * 100)}%, #23427a)`]));
  $('.heat .figs', p).innerHTML = figure('front', col) + figure('back', col);
  const cnt = new Map(); state.history.forEach(w => w.items.forEach(i => cnt.set(i.ex, (cnt.get(i.ex) || 0) + 1)));
  $('.exs', p).innerHTML = [...cnt].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([id, n]) => { const e = exById(id), s = sessions(id), M = s.some(x => METRICS.rm.f(x.sets)) ? METRICS.rm : METRICS.reps, v = s.slice(-12).map(x => M.f(x.sets)); return `<button class="row" data-a="ex" data-id="${id}">${thumb(e)}<span class="grow"><b>${esc(e.n)}</b><small>${plural(n, W.tr)}</small></span>${spark(v)}<b class="sv">${fmt(v.at(-1), M.d === 0 ? 0 : 0)}<small>${M.u || 'раз'}</small></b></button>`; }).join('');
  const draw = () => {
    const now = +addDays(day0(), 1), n = +per, a = n ? +addDays(now, -n) : 0, cur = totals(between(a, now)), prev = n ? totals(between(+addDays(a, -n), a)) : null;
    const F = { n: v => fmt(v, 0), ms: v => dur(v), sets: v => fmt(v, 0), vol: v => v >= 1e4 ? `${fmt(v / 1000)} т` : `${fmt(v, 0)} кг` };
    for (const k in F) {
      const b = $(`[data-v=${k}]`, p), em = b.nextElementSibling; if (cur[k]) countUp(b, cur[k], F[k]); else { b.textContent = '0'; b._v = 0; }
      const d = prev?.[k] ? Math.round((cur[k] - prev[k]) / prev[k] * 100) : null; em.textContent = d == null ? '' : `${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d)}%`; em.className = d > 0 ? 'bl' : '';
    }
    // столбики: недели для коротких периодов, месяцы для длинных
    const byM = n === 365 || !n, B = [];
    if (byM) { const d = new Date(), first = new Date(Math.min(...state.history.map(w => w.start))), c = n ? 12 : Math.min(24, Math.max(6, (d.getFullYear() - first.getFullYear()) * 12 + d.getMonth() - first.getMonth() + 1)); for (let i = c - 1; i >= 0; i--) { const s = new Date(d.getFullYear(), d.getMonth() - i, 1), e = new Date(d.getFullYear(), d.getMonth() - i + 1, 1); B.push({ s, e, l: date(s, { month: 'short' }).replace('.', '').slice(0, 3), a: date(s, { month: 'long', year: 'numeric' }), on: true }); } }
    else { const c = n === 28 ? 8 : 13, m = monday(); for (let i = c - 1; i >= 0; i--) { const s = addDays(m, -7 * i), e = addDays(s, 7); B.push({ s, e, l: date(s, { day: '2-digit', month: '2-digit' }), a: `${date(s, { day: 'numeric', month: 'short' })} – ${date(addDays(e, -1), { day: 'numeric', month: 'short' })}`, on: n !== 28 || i < 4 }); } }
    B.forEach(b => { b.t = totals(between(+b.s, +b.e)); b.v = b.t.vol / 1000; });
    $('[data-bt]', p).textContent = byM ? 'Объём по месяцам' : 'Объём по неделям';
    const tell = i => { const b = B[i]; $('[data-bs]', p).textContent = `${b.a}: ${fmt(b.v)} т, ${plural(b.t.sets, W.set)}`; }; tell(B.length - 1);
    barChart($('.bbox', p), { data: B, sel: B.length - 1, onSel: tell, f: v => fmt(v) });
    const g = groupSets(between(a, now)), o = n ? groupSets(between(+addDays(a, -n), a)) : null, top = Math.max(1, ...Object.values(g));
    $('[data-ml]', p).textContent = prev?.n ? 'Справа разница с прошлым периодом' : '';
    $('.mbox', p).innerHTML = Object.entries(g).sort((x, y) => y[1] - x[1]).map(([k, v], i) => { const d = prev?.n ? v - o[k] : null; return `<div class="mr"><span>${k}</span><div><i style="width:${v / top * 100}%;animation-delay:${i * 25}ms"></i></div><b>${v}</b><em class="${d > 0 ? 'bl' : ''}">${d == null ? '' : d > 0 ? '+' + d : d < 0 ? '−' + -d : '0'}</em></div>`; }).join('');
  };
  p._on = { per: el => { per = setSegment(el); draw(); }, ex: el => openExercise(el.dataset.id) };
  draw();
}
/* ---------- История ---------- */
function history(p) {
  month ||= new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const H = [...state.history].sort((a, b) => b.start - a.start);
  const row = w => { const t = totals([w]); return `<button class="card row hrow" data-a="open" data-id="${w.id}"><span class="dt"><b>${new Date(w.start).getDate()}</b><small>${date(w.start, { month: 'short' }).replace('.', '')}</small></span><span class="grow"><b>${esc(w.name)}</b><small>${dur(t.ms)}, ${plural(t.sets, W.set)}, ${fmt(t.vol, 0)} кг</small></span>${ic('right', 18)}</button>`; };
  const cal = () => {
    const s = monday(+month), days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(), off = (month.getDay() + 6) % 7, by = {};
    H.forEach(w => { const d = new Date(w.start); if (d.getFullYear() === month.getFullYear() && d.getMonth() === month.getMonth()) (by[d.getDate()] ||= []).push(w); });
    const td = new Date(), t = td.getFullYear() === month.getFullYear() && td.getMonth() === month.getMonth() ? td.getDate() : 0;
    const name = date(month, { month: 'long', year: 'numeric' }).replace(' г.', '');
    return `<div class="row"><h3>${name[0].toUpperCase() + name.slice(1)}</h3><span class="row"><button class="round" data-a="mv" data-k="-1" aria-label="Предыдущий месяц">${ic('back', 18)}</button><button class="round" data-a="mv" data-k="1" aria-label="Следующий месяц">${ic('right', 18)}</button></span></div><div class="cg">${WD.map(x => `<small>${x}</small>`).join('')}${'<span></span>'.repeat(off)}${Array.from({ length: days }, (_, i) => by[i + 1] ? `<button data-a="cday" data-id="${by[i + 1].map(w => w.id).join(' ')}" class="${i + 1 === t ? 'today' : ''}" aria-label="${i + 1}, есть тренировка">${i + 1}</button>` : `<span class="${i + 1 === t ? 'today' : ''}">${i + 1}</span>`).join('')}</div>`;
  };
  p.innerHTML = `<div class="card cal">${cal()}</div>${H.length ? `<div class="hl">${H.slice(0, shown).map(row).join('')}</div>${H.length > shown ? '<button class="btn grey" data-a="more">Показать ещё</button>' : ''}` : '<div class="none tall">Тренировок пока нет</div>'}`;
  p._on = {
    mv: el => { const k = +el.dataset.k; month = new Date(month.getFullYear(), month.getMonth() + k, 1); const c = $('.cal', p); c.innerHTML = cal(); anim($('.cg', c), [{ transform: `translateX(${k * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }]); },
    open: el => openHistory(el.dataset.id), more: () => { shown += 30; history(p); },
    cday: el => { const ids = el.dataset.id.split(' '); if (ids.length === 1) openHistory(ids[0]); else menu(ids.map(id => { const w = state.history.find(x => x.id === id); return { t: `${w.name}, ${date(w.start, { hour: '2-digit', minute: '2-digit' })}`, i: 'dumbbell', f: () => openHistory(id) }; }), 'Тренировки за день'); },
  };
}
export function openHistory(id) {
  const w = state.history.find(x => x.id === id); if (!w) return;
  const head = () => { const t = totals([w]); return `<div><small>Время</small><b>${dur(t.ms)}</b></div><div><small>Подходы</small><b>${t.sets}</b></div><div><small>Поднято</small><b>${fmt(t.vol, 0)} кг</b></div>`; };
  const l = push({
    html: () => `${bar(esc(w.name), { sub: date(w.start, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), right: `<button class="round" data-a="menu" aria-label="Действия">${ic('more')}</button>` })}<div class="scroll body"><div class="tiles">${head()}</div>${w.items.map((i, k) => { const e = exById(i.ex); return `<div class="card hx"><button class="row" data-a="ex" data-id="${i.ex}">${thumb(e)}<span class="grow"><b>${esc(e.n)}</b></span>${ic('right', 18)}</button><div class="setbox" data-n="${k}"></div></div>`; }).join('')}</div>`,
    ready: el => $$('.setbox', el).forEach(b => { const it = w.items[b.dataset.n]; mountSets(b, { mode: 'hist', item: () => it, change: () => { save('history'); $('.tiles', el).innerHTML = head(); } }); }),
    on: {
      ex: el => openExercise(el.dataset.id),
      menu: () => menu([{ t: 'Удалить тренировку', i: 'trash', danger: true, f: () => { const n = state.history.indexOf(w); state.history.splice(n, 1); save('history'); l.close(); toast('Тренировка удалена', () => { state.history.splice(n, 0, w); save('history'); window.dispatchEvent(new Event('refresh')); }); } }], w.name),
    },
  });
}
/* ---------- Тело ---------- */
const BM = [['w', 'Вес', 'кг'], ['chest', 'Грудь', 'см'], ['waist', 'Талия', 'см'], ['biceps', 'Бицепс', 'см'], ['thigh', 'Бедро', 'см']];
function bodyPane(p) {
  const all = [...state.body].sort((a, b) => a.d < b.d ? -1 : 1), ser = k => all.filter(e => e[k] != null).map(e => ({ t: +fromIso(e.d), v: e[k] }));
  if (!all.length) p.innerHTML = `<div class="card first">${figure('front', { ch: '#3d82ff', bi: '#3d82ff', ab: '#2a55a3', qu: '#2a55a3' })}<h2>Следи за весом и замерами</h2><p>Записывай хотя бы раз в неделю, и здесь появится график.</p></div><button class="btn" data-a="add">Записать первый замер</button>`;
  else p.innerHTML = `<div class="tiles bm">${BM.map(([k, t, u]) => { const s = ser(k), v = s.at(-1)?.v, d = s.length > 1 ? v - s[0].v : 0; return `<button data-a="met" data-k="${k}" aria-pressed="${met === k}"><small>${t}</small><b>${v == null ? '–' : `${fmt(v)} ${u}`}</b><em>${s.length > 1 ? `${d > 0 ? '+' : d < 0 ? '−' : ''}${fmt(Math.abs(d))} ${u}` : ''}</em></button>`; }).join('')}</div><div class="card ch"><div class="row base"><b class="fig" data-now></b><span class="or" data-d></span></div><small data-lab></small><div class="cbox"></div></div><button class="btn" data-a="add">Записать замер</button><div class="sec"><h2>Записи</h2></div><div class="blist">${[...all].reverse().map(e => `<div class="sw brow" data-id="${e.id}"><div class="del">${ic('trash')}</div><button class="fg card row" data-a="edit"><span class="grow"><b>${date(fromIso(e.d), { day: 'numeric', month: 'long', year: 'numeric' }).replace(' г.', '')}</b><small>${BM.filter(([k]) => e[k] != null).map(([k, t, u]) => `${t.toLowerCase()} ${fmt(e[k])} ${u}`).join(', ')}</small></span>${ic('right', 18)}</button></div>`).join('')}</div>`;
  const draw = () => {
    const [, t, u] = BM.find(b => b[0] === met), s = ser(met), f = v => `${fmt(v)} ${u}`, now = $('[data-now]', p), dd = $('[data-d]', p);
    $('[data-lab]', p).textContent = met === 'w' ? 'Вес тела' : `${t}, обхват`;
    if (s.length) countUp(now, s.at(-1).v, f); else now.textContent = 'Нет данных';
    dd.textContent = s.length ? date(s.at(-1).t, { day: 'numeric', month: 'short' }) : '';
    lineChart($('.cbox', p), { pts: s, f, onSel: i => { now._v = s[i].v; now._run = 0; now.textContent = f(s[i].v); dd.textContent = date(s[i].t, { day: 'numeric', month: 'short' }); } });
  };
  p._on = { add: () => editBody(null), edit: el => editBody(state.body.find(e => e.id === el.closest('.brow').dataset.id)), met: el => { met = el.dataset.k; $$('[data-a=met]', p).forEach(b => b.setAttribute('aria-pressed', b === el)); draw(); } };
  if (all.length) { draw(); const bl = $('.blist', p); swipeable(bl, { item: '.brow', del: (i, r) => delBody(state.body.find(e => e.id === r.dataset.id)) }); }
}
const refresh = () => window.dispatchEvent(new Event('refresh'));
function delBody(e) { const i = state.body.indexOf(e); state.body.splice(i, 1); save('body'); refresh(); toast('Запись удалена', () => { state.body.splice(i, 0, e); save('body'); refresh(); }); }
function editBody(e) {
  const lastV = k => [...state.body].sort((a, b) => a.d < b.d ? 1 : -1).find(x => x[k] != null)?.[k];
  const l = sheet({
    title: e ? 'Изменить замер' : 'Новый замер',
    html: () => `<label class="card row fr"><span class="grow">Дата</span><input type="date" id="bd" value="${e?.d || iso()}" max="${iso()}"></label>${BM.map(([k, t, u]) => `<label class="card row fr"><span class="grow">${t}</span><input class="n" id="b-${k}" inputmode="decimal" autocomplete="off" placeholder="${e ? '' : lastV(k) == null ? '' : fmt(lastV(k))}" value="${e?.[k] == null ? '' : fmt(e[k])}"><span class="un">${u}</span></label>`).join('')}<p class="hint">Заполняй только то, что измерил.</p><p class="err" aria-live="polite"></p><button class="btn" data-a="ok">Сохранить</button>${e ? '<button class="btn text danger" data-a="rm">Удалить запись</button>' : ''}`,
    on: {
      rm: () => { l.close(); delBody(e); },
      ok: () => {
        const o = { id: e?.id || uid(), d: $('#bd', l.el).value || iso() }; BM.forEach(([k]) => { const v = num($('#b-' + k, l.el).value); if (v) o[k] = v; });
        if (Object.keys(o).length < 3) { $('.err', l.el).textContent = 'Заполни хотя бы одно поле'; return; }
        if (e) state.body[state.body.indexOf(e)] = o;
        else { const same = state.body.find(x => x.d === o.d); if (same) Object.assign(same, { ...o, id: same.id }); else state.body.push(o); }
        save('body'); l.close(); toast('Замер сохранён');
      },
    },
  });
}
