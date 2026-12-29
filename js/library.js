import { state, save, uid, esc, fmt, plural, W, date, allEx, exById, exSub, exGroups, best, last, setText, sessions, METRICS } from './store.js';
import { MUSCLES, GROUPS, EQUIP } from './exercises.js';
import { thumb, figure, exColors } from './body.js';
import { ic } from './icons.js';
import { SP, anim, countUp } from './motion.js';
import { $, $$, push, sheet, menu, toast, bar, segments, setSegment } from './ui.js';
import { lineChart } from './charts.js';
import { noteBox, noteOn } from './home.js';
import { openHistory } from './progress.js';
import { grow } from './ui.js';

/* ---------- Список с поиском, общий для вкладки и выбора ---------- */
const norm = s => s.toLowerCase().replace(/ё/g, 'е');
function mountList(root, { pick, head }) {
  const f = root._f ||= { q: '', g: '', e: '' };
  const bests = new Map(); // лучший результат считаем один раз на отрисовку
  for (const w of state.history) for (const i of w.items) for (const s of i.sets) { const b = bests.get(i.ex); if (!b || (s.w || 0) > (b.w || 0) || ((s.w || 0) === (b.w || 0) && s.r > b.r)) bests.set(i.ex, s); }
  root.innerHTML = `${head}<div class="find"><label class="search">${ic('search', 20)}<input type="search" id="${pick ? 'pq' : 'lq'}" data-i="q" placeholder="Найти упражнение" autocomplete="off" value="${esc(f.q)}" enterkeyhint="search"></label>
<div class="chips" data-r="g">${[['', 'Все'], ['own', 'Мои'], ...GROUPS.map(g => [g[0], g[0]])].map(([k, t]) => `<button data-a="g" data-k="${k}" aria-pressed="${f.g === k}">${t}</button>`).join('')}</div>
<div class="chips sm">${Object.entries(EQUIP).map(([k, t]) => `<button data-a="e" data-k="${k}" aria-pressed="${f.e === k}">${t}</button>`).join('')}</div></div><div class="elist"></div>`;
  const box = $('.elist', root), all = allEx();
  const draw = () => {
    const q = norm(f.q).split(/\s+/).filter(Boolean);
    const r = all.filter(e => (!f.g || (f.g === 'own' ? e.own : exGroups(e).includes(f.g))) && (!f.e || e.eq === f.e) && q.every(w => norm(`${e.n} ${EQUIP[e.eq]}`).includes(w)));
    box.innerHTML = r.map(e => { const b = bests.get(e.id), on = pick?.has(e.id); return `<button class="ex row ${on ? 'on' : ''}" data-a="ex" data-id="${e.id}" ${pick ? `aria-pressed="${on}"` : ''}>${thumb(e)}<span class="grow"><b>${esc(e.n)}</b><small>${esc(exSub(e))}${b ? `<br><span class="bl">Лучшее: ${setText(b)}</span>` : ''}</small></span>${pick ? `<span class="tick">${ic('check', 18)}</span>` : ic('right', 18)}</button>`; }).join('')
      || `<div class="none tall">Ничего не нашлось<br><button class="link" data-a="own">${f.q ? `Создать «${esc(f.q)}»` : 'Создать своё упражнение'}</button></div>`;
  };
  draw();
  const chip = (k, el) => { const v = el.dataset.k; f[k] = f[k] === v ? '' : v; $$('button', el.parentNode).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === f[k])); draw(); anim(box, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], SP.quick); };
  return { 'i:q': el => { f.q = el.value; draw(); }, g: el => chip('g', el), e: el => chip('e', el) };
}
export function renderLibrary(root) {
  const on = mountList(root, { head: `<header class="big"><div><small>${plural(allEx().length, W.ex)}</small><h1>Упражнения</h1></div><button class="round" data-a="own" aria-label="Создать упражнение">${ic('plus')}</button></header>` });
  root._on = { ...on, ex: el => openExercise(el.dataset.id), own: () => editExercise(null, () => renderLibrary(root), root._f.q) };
}
export function pickExercises(cb) {
  const sel = new Set(); let f;
  const l = push({
    up: true, cls: 'pick',
    html: () => `<header class="bar"><button class="round" data-a="back" aria-label="Закрыть">${ic('x', 20)}</button><div class="bt"><b>Выбери упражнения</b></div><button class="round" data-a="own" aria-label="Создать упражнение">${ic('plus')}</button></header><div class="scroll body lib"></div><footer class="foot hid"><button class="btn" data-a="ok"></button></footer>`,
    on: {
      ok: async () => { const ids = [...sel]; await l.close(); cb(ids); },
      own: () => editExercise(null, e => { sel.add(e.id); l.render(); upd(); }, f?.q),
    },
    ready: el => { const r = $('.lib', el); r._f = f; const on = mountList(r, { pick: sel, head: '' }); f = r._f; r._on = { ...on, ex: b => { const id = b.dataset.id, a = !sel.has(id); a ? sel.add(id) : sel.delete(id); b.classList.toggle('on', a); b.setAttribute('aria-pressed', a); if (a) anim($('.tick', b), [{ transform: 'scale(.5)' }, { transform: 'none' }], SP.bouncy); upd(); } }; upd(el); },
  });
  function upd(el = l.el) { $('.foot', el).classList.toggle('hid', !sel.size); if (sel.size) $('[data-a=ok]', el).textContent = `Добавить ${plural(sel.size, W.ex)}`; }
}
/* ---------- Своё упражнение ---------- */
function editExercise(ex, cb, name = '') {
  const d = ex ? { ...ex, m: [...ex.m], s: [...ex.s] } : { id: 'my-' + uid(), n: name, eq: 'b', m: [], s: [], own: true };
  const fig = () => ['front', 'back'].map(s => figure(s, exColors(d))).join('');
  const mus = k => Object.entries(MUSCLES).map(([m, t]) => `<button data-a="${k}" data-k="${m}" aria-pressed="${d[k].includes(m)}">${t}</button>`).join('');
  const l = sheet({
    title: ex ? 'Изменить упражнение' : 'Своё упражнение',
    html: () => `<input class="field" id="exn" data-i="n" placeholder="Название" maxlength="60" value="${esc(d.n)}" aria-describedby="exerr"><p class="err" id="exerr" aria-live="polite"></p><div class="figs">${fig()}</div>
<h3>Основные мышцы</h3><div class="chips wrap">${mus('m')}</div><h3>Вспомогательные</h3><div class="chips wrap sm">${mus('s')}</div><h3>Оборудование</h3><div class="chips wrap">${Object.entries(EQUIP).map(([k, t]) => `<button data-a="eq" data-k="${k}" aria-pressed="${d.eq === k}">${t}</button>`).join('')}</div><button class="btn" data-a="ok">Сохранить</button>`,
    on: {
      'i:n': el => { d.n = el.value; $('.err', l.el).textContent = ''; },
      m: el => tog('m', 's', el), s: el => tog('s', 'm', el),
      eq: el => { d.eq = el.dataset.k; $$('[data-a=eq]', l.el).forEach(b => b.setAttribute('aria-pressed', b === el)); },
      ok: () => {
        d.n = d.n.trim();
        if (!d.n || !d.m.length) { $('.err', l.el).textContent = d.n ? 'Выбери хотя бы одну основную мышцу' : 'Напиши название'; $('.shb', l.el).scrollTo({ top: 0, behavior: 'smooth' }); return; }
        if (ex) Object.assign(ex, d); else state.custom.push(d);
        save('custom'); l.close(); cb(d); toast(ex ? 'Упражнение изменено' : 'Упражнение создано');
      },
    },
  });
  function tog(a, b, el) {
    const m = el.dataset.k; d[a] = d[a].includes(m) ? d[a].filter(x => x !== m) : [...d[a], m]; d[b] = d[b].filter(x => x !== m);
    for (const k of ['m', 's']) $$(`[data-a=${k}]`, l.el).forEach(x => x.setAttribute('aria-pressed', d[k].includes(x.dataset.k)));
    $('.figs', l.el).innerHTML = fig();
  }
}
/* ---------- Экран упражнения с подробной статистикой ---------- */
const PERIODS = [['30', 'Месяц'], ['91', '3 месяца'], ['365', 'Год'], ['0', 'Всё время']];
export function openExercise(id) {
  const e = exById(id); let period = '91', metric = null, i = -1, P = [];
  const l = push({
    html: () => {
      const n = sessions(id).length;
      return `${bar(esc(e.n), { right: e.own ? `<button class="round" data-a="menu" aria-label="Действия">${ic('more')}</button>` : '' })}
<div class="scroll body"><div class="card exfig"><div class="figs">${figure('front', exColors(e))}${figure('back', exColors(e))}</div><div class="grow"><small>Работают</small><b>${e.m.map(m => MUSCLES[m]).join(', ') || 'не указано'}</b>${e.s.length ? `<small>Помогают</small><span>${e.s.map(m => MUSCLES[m]).join(', ')}</span>` : ''}<small>Оборудование</small><span>${EQUIP[e.eq]}</span></div></div>
${n ? `${segments('met', Object.entries(METRICS).map(([k, m]) => [k, m.t]), metric ||= sessions(id).some(s => s.sets.some(x => x.w)) ? 'rm' : 'reps')}
<div class="card ch"><div class="row base"><b class="fig" data-now></b><span class="bl" data-diff></span></div><small data-lab></small><div class="cbox"></div></div>
${segments('per', PERIODS, period, 'thin')}<div class="card pt"></div><div class="tiles four"><div><small>Начало</small><b data-s="a"></b></div><div><small>Среднее</small><b data-s="b"></b></div><div><small>Лучшее</small><b data-s="c"></b></div><div><small>Тренировок</small><b data-s="d"></b></div></div>
<div class="sec"><h2>Все тренировки</h2></div><div class="card rows">${sessions(id).reverse().slice(0, 40).map(s => `<button class="row" data-a="hist" data-id="${s.id}"><span class="grow"><b>${date(s.t, { day: 'numeric', month: 'long', year: 'numeric' }).replace(' г.', '')}</b><small>${s.sets.map(setText).join(', ')}</small></span>${ic('right', 18)}</button>`).join('')}</div>` : `<div class="none tall">Здесь появятся графики, когда сделаешь это упражнение хотя бы раз</div>`}
${noteBox(id)}</div>`;
    },
    on: {
      ...noteOn(id), met: el => { metric = setSegment(el); draw(); }, per: el => { period = setSegment(el); i = -1; draw(); }, hist: el => openHistory(el.dataset.id),
      menu: () => menu([{ t: 'Изменить', i: 'edit', f: () => editExercise(state.custom.find(x => x.id === id), () => l.render()) }, { t: 'Удалить упражнение', i: 'trash', danger: true, f: () => { const x = state.custom.find(x => x.id === id); x.hidden = true; save('custom'); l.close(); toast('Упражнение удалено, история осталась', () => { x.hidden = false; save('custom'); window.dispatchEvent(new Event('refresh')); }); } }], e.n),
    },
    ready: el => { grow($('textarea', el)); if ($('.cbox', el)) draw(el); },
  });
  function draw(el = l.el) {
    const M = METRICS[metric], u = M.u ? ' ' + M.u : '', f = v => fmt(v, M.d) + u, from = +period ? Date.now() - period * 864e5 : 0;
    P = sessions(id).filter(s => s.t >= from).map(s => ({ ...s, v: M.f(s.sets) }));
    if (i < 0 || i >= P.length) i = P.length - 1;
    const V = P.map(p => p.v), d = V.length > 1 ? V.at(-1) - V[0] : 0, q = s => $(s, el);
    $('[data-lab]', el).textContent = P.length ? M.l : 'За этот период тренировок не было';
    if (P.length) countUp(q('[data-now]'), V.at(-1), f); else { q('[data-now]').textContent = 'Нет данных'; q('[data-now]')._v = 0; }
    q('[data-diff]').textContent = V.length > 1 ? `${d > 0 ? '+' : d < 0 ? '−' : ''}${f(Math.abs(d))} за период` : '';
    const S = V.length ? [f(V[0]), f(V.reduce((a, b) => a + b) / V.length), f(Math.max(...V)), P.length] : ['–', '–', '–', 0];
    ['a', 'b', 'c', 'd'].forEach((k, n) => { q(`[data-s=${k}]`).textContent = S[n]; });
    lineChart(q('.cbox'), { pts: P, sel: i, f, onSel: n => { i = n; point(); } });
    const point = () => {
      const b = q('.pt'); if (!P.length) { b.hidden = true; return; } b.hidden = false; const p = P[i];
      b.innerHTML = `<div class="row"><b>${date(p.t, { weekday: 'short', day: 'numeric', month: 'long' })}</b><span class="or">${f(p.v)}</span></div><div class="ptsets">${p.sets.map((s, n) => `<div><small>${n + 1}</small><b>${s.w ? `${fmt(s.w, 2)}×${s.r}` : s.r}</b></div>`).join('')}</div>`;
    };
    point();
  }
}
