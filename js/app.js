import { load, setErrorHandler } from './store.js';
import { ic } from './icons.js';
import { SP, anim, calm } from './motion.js';
import { $, $$, setTabRender, toast } from './ui.js';
import { renderHome } from './home.js';
import { renderLibrary } from './library.js';
import { renderProgress } from './progress.js';
import { renderMini } from './workout.js';

const TABS = [['home', 'Тренировка', 'dumbbell', renderHome], ['lib', 'Упражнения', 'list', renderLibrary], ['prog', 'Прогресс', 'chart', renderProgress]];
let cur = 0;
const views = $('#views'), nav = $('#nav');
views.innerHTML = TABS.map(([k]) => `<main class="scroll view" id="v-${k}" hidden><div class="in"></div></main>`).join('');
nav.innerHTML = `<i class="ind"></i>${TABS.map(([, t, i], n) => `<button data-a="tab" data-k="${n}" aria-current="${n === 0}">${ic(i, 24)}<span>${t}</span></button>`).join('')}`;
const V = $$('.view'), draw = () => { const v = V[cur], t = v.scrollTop; TABS[cur][3](v.firstElementChild); v.scrollTop = t; };
function show(n) {
  if (n === cur) { V[n].scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); return; }
  const a = V[cur], b = V[n], d = Math.sign(n - cur); cur = n;
  document.activeElement?.blur?.();
  $$('button', nav).forEach((x, i) => x.setAttribute('aria-current', i === n)); nav.style.setProperty('--i', n);
  anim($('.ind', nav), [{ scale: '1 1' }, { scale: '1.16 .9' }, { scale: '1 1' }], SP.quick);
  b.hidden = false; draw(); a.style.zIndex = 0; b.style.zIndex = 1; a.inert = true; b.inert = false;
  anim(a, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-d * 40}px)` }], SP.quick, { duration: 160, fill: 'forwards' }).done.then(() => { if (V[cur] !== a) a.hidden = true; a.getAnimations().forEach(x => x.cancel()); });
  anim(b, [{ opacity: 0, transform: `translateX(${d * 60}px)` }, { opacity: 1, transform: 'none' }], SP.smooth);
}
nav._on = { tab: el => show(+el.dataset.k) };
setTabRender(draw);
window.addEventListener('refresh', draw);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !document.activeElement?.matches('input,textarea')) draw(); });
setErrorHandler(() => toast('Не удалось сохранить. Проверь свободное место на телефоне'));

try {
  await load();
  V[0].hidden = false; draw(); renderMini();
  if (!calm()) anim($('#stage'), [{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], SP.smooth);
} catch (e) {
  console.error(e);
  views.innerHTML = '<div class="none tall">Не получилось открыть данные.<br>Закрой приложение полностью и запусти его снова.</div>';
}
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!local || location.search.includes('sw'))) navigator.serviceWorker.register('sw.js').catch(console.error);
