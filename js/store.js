import { BASE, MUSCLES, GROUPS, EQUIP } from './exercises.js';

/* ---------- Данные ---------- */
const KEYS = ['days', 'custom', 'history', 'body', 'notes', 'settings'];
const blank = () => ({ days: [], custom: [], history: [], body: [], notes: {}, settings: { rest: 90, sound: true } });
export const state = { ...blank(), active: null };

let dbp = null, onError = () => {};
export const setErrorHandler = f => { onError = f; };
const open = () => dbp ||= new Promise((ok, no) => {
  const q = indexedDB.open('gym-journal', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('kv');
  q.onsuccess = () => { q.result.onclose = () => { dbp = null; }; ok(q.result); };
  q.onerror = () => { dbp = null; no(q.error); };
});
async function tx(mode, run) {
  // iOS иногда рвёт соединение с базой, пока приложение в фоне: тогда открываем её заново
  for (let i = 0; ; i++) {
    try {
      const db = await open();
      return await new Promise((ok, no) => {
        const t = db.transaction('kv', mode), out = run(t.objectStore('kv'));
        t.oncomplete = () => ok(out);
        t.onerror = t.onabort = () => no(t.error);
      });
    } catch (e) { dbp = null; if (i) throw e; }
  }
}
export async function load() {
  const got = await tx('readonly', s => Object.fromEntries(KEYS.map(k => [k, s.get(k)])));
  const def = blank();
  for (const k of KEYS) state[k] = got[k].result ?? def[k];
  state.settings = { ...def.settings, ...state.settings };
  try { state.active = JSON.parse(localStorage.getItem('gym.active')); } catch { state.active = null; }
  navigator.storage?.persist?.().catch(() => {});
}
export async function save(...keys) {
  const copy = keys.map(k => [k, JSON.parse(JSON.stringify(state[k]))]);
  try { await tx('readwrite', s => copy.forEach(([k, v]) => s.put(v, k))); return true; }
  catch (e) { console.error(e); onError(); return false; }
}
export function saveActive() {
  try {
    if (state.active) localStorage.setItem('gym.active', JSON.stringify(state.active));
    else localStorage.removeItem('gym.active');
  } catch (e) { console.error(e); onError(); }
}
export const backup = () => JSON.stringify({ app: 'gym-journal', version: 1, saved: new Date().toISOString(), ...Object.fromEntries(KEYS.map(k => [k, state[k]])) });
export async function restore(text) {
  const d = JSON.parse(text);
  if (d?.app !== 'gym-journal' || !Array.isArray(d.days) || !Array.isArray(d.history)) throw new Error('format');
  const def = blank();
  for (const k of KEYS) state[k] = d[k] ?? def[k];
  state.settings = { ...def.settings, ...state.settings };
  return save(...KEYS);
}
export async function wipe() { Object.assign(state, blank(), { active: null }); saveActive(); return save(...KEYS); }

/* ---------- Мелочи ---------- */
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (n, d = 1) => (n ?? 0).toLocaleString('ru-RU', { maximumFractionDigits: d });
export const num = v => { const n = parseFloat(String(v).replace(',', '.').replace(/[^\d.]/g, '')); return Number.isFinite(n) ? Math.min(n, 9999) : null; };
export const plural = (n, [a, b, c]) => { const x = Math.abs(n) % 100, y = x % 10; return `${fmt(n)} ${x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c}`; };
export const W = { set: ['подход', 'подхода', 'подходов'], ex: ['упражнение', 'упражнения', 'упражнений'], tr: ['тренировка', 'тренировки', 'тренировок'] };
export const clock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, p = x => String(x).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(s % 60)}` : `${m}:${p(s % 60)}`; };
export const dur = ms => { const m = Math.max(1, Math.round(ms / 60000)), h = Math.floor(m / 60); return h ? `${h} ч${m % 60 ? ` ${m % 60} мин` : ''}` : `${m} мин`; };
export const date = (t, o = { day: 'numeric', month: 'long' }) => new Date(t).toLocaleDateString('ru-RU', o);
export const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export const WDF = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
export const wd = (d = new Date()) => (new Date(d).getDay() + 6) % 7;
export const DAY = 864e5;
export const day0 = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
export const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d; };
export const monday = (t = Date.now()) => addDays(day0(t), -wd(t));
export const iso = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

/* ---------- Упражнения ---------- */
const base = new Map(BASE.map(e => [e.id, e]));
export const exById = id => base.get(id) || state.custom.find(e => e.id === id) || { id, n: 'Удалённое упражнение', eq: 'w', m: [], s: [] };
export const allEx = () => [...state.custom.filter(e => !e.hidden), ...BASE].sort((a, b) => a.n.localeCompare(b.n, 'ru'));
export const groupOf = m => GROUPS.find(g => g[1].includes(m))?.[0];
export const exGroups = e => [...new Set(e.m.map(groupOf))].filter(Boolean);
export const exSub = e => [EQUIP[e.eq], e.m.map(m => MUSCLES[m]).join(', ').toLowerCase()].filter(Boolean).join(', ');

/* ---------- Подсчёты ---------- */
export const e1rm = s => s.w > 0 && s.r > 0 ? (s.r === 1 ? s.w : s.w * (1 + s.r / 30)) : 0;
export const METRICS = {
  rm: { t: 'Максимум', l: 'Расчётный максимум на 1 раз', u: 'кг', d: 1, f: s => Math.max(0, ...s.map(e1rm)) },
  w: { t: 'Вес', l: 'Самый большой рабочий вес', u: 'кг', d: 2, f: s => Math.max(0, ...s.map(x => x.w || 0)) },
  vol: { t: 'Объём', l: 'Поднято за тренировку', u: 'кг', d: 0, f: s => s.reduce((a, x) => a + (x.w || 0) * (x.r || 0), 0) },
  reps: { t: 'Повторы', l: 'Повторов за тренировку', u: '', d: 0, f: s => s.reduce((a, x) => a + (x.r || 0), 0) },
};
export const sessions = ex => state.history.filter(w => w.items.some(i => i.ex === ex && i.sets.length))
  .map(w => ({ id: w.id, t: w.start, sets: w.items.filter(i => i.ex === ex).flatMap(i => i.sets) })).sort((a, b) => a.t - b.t);
export const last = ex => sessions(ex).at(-1);
export function best(ex) {
  let b = null;
  for (const s of sessions(ex)) for (const x of s.sets) if (!b || (x.w || 0) > (b.w || 0) || ((x.w || 0) === (b.w || 0) && x.r > b.r)) b = x;
  return b;
}
export const setText = s => s.w ? `${fmt(s.w, 2)} × ${fmt(s.r)}` : `${fmt(s.r)} раз`;
export const totals = ws => {
  const o = { n: ws.length, ms: 0, sets: 0, vol: 0, mus: {} };
  for (const w of ws) {
    o.ms += w.end - w.start;
    for (const i of w.items) {
      o.sets += i.sets.length; o.vol += METRICS.vol.f(i.sets);
      for (const m of exById(i.ex).m) o.mus[m] = (o.mus[m] || 0) + i.sets.length;
    }
  }
  return o;
};
export const groupSets = ws => {
  const o = Object.fromEntries(GROUPS.map(g => [g[0], 0]));
  for (const w of ws) for (const i of w.items) for (const g of exGroups(exById(i.ex))) o[g] += i.sets.length;
  return o;
};
export const dayMuscles = day => {
  const c = {};
  day.items.forEach(i => { const e = exById(i.ex); e.m.forEach(m => c[m] = 2); e.s.forEach(m => c[m] ||= 1); });
  return c;
};
export const estimate = day => day.items.reduce((a, i) => a + i.sets.length * (45 + i.rest), 0) * 1000;
export const byWeekday = () => state.days.map((d, i) => [d, i]).sort((a, b) => (a[0].wd ?? 9) - (b[0].wd ?? 9) || a[1] - b[1]).map(x => x[0]);
export const doneOn = (dayId, from, to = Infinity) => state.history.some(w => w.dayId === dayId && w.start >= from && w.start < to);
/** Какая тренировка следующая: по дням недели, а если они не заданы, то по порядку */
export function nextDay() {
  const ds = state.days; if (!ds.length) return null;
  const planned = ds.filter(d => d.wd != null);
  if (planned.length) {
    const t = wd(), today = +day0();
    for (let k = 0; k < 8; k++) {
      const d = planned.find(d => d.wd === (t + k) % 7 && !(k === 0 && doneOn(d.id, today)));
      if (d) return { day: d, when: k === 0 ? 'Сегодня' : k === 1 ? 'Завтра' : date(addDays(day0(), k)) };
    }
  }
  const lastDone = [...state.history].sort((a, b) => b.start - a.start).find(w => ds.some(d => d.id === w.dayId));
  return { day: ds[lastDone ? (ds.findIndex(d => d.id === lastDone.dayId) + 1) % ds.length : 0], when: 'Следующая' };
}
