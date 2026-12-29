import { state, save, clock, iso, backup, restore, wipe } from './store.js';
import { ic } from './icons.js';
import { $, sheet, confirmSheet, toast } from './ui.js';

const refresh = () => window.dispatchEvent(new Event('refresh'));
export function openSettings() {
  const l = sheet({
    title: 'Настройки',
    html: () => `<div class="card row stepper"><span class="grow">Отдых по умолчанию<small>Для новых упражнений</small></span><span class="row"><button class="round" data-a="rest" data-k="-15" aria-label="Меньше">−</button><b class="tn" data-rest>${clock(state.settings.rest)}</b><button class="round" data-a="rest" data-k="15" aria-label="Больше">+</button></span></div>
<label class="card row sws"><span class="grow">Звук в конце отдыха<small>Если экран включён</small></span><input type="checkbox" class="switch" data-i="sound" ${state.settings.sound ? 'checked' : ''}></label>
<h3>Резервная копия</h3><p class="hint">Все данные хранятся только на этом телефоне. Если удалить приложение, они пропадут, поэтому иногда сохраняй копию в «Файлы».</p>
<button class="btn soft" data-a="out">${ic('share', 20)}Сохранить копию</button><label class="btn grey">${ic('import', 20)}Восстановить из копии<input type="file" accept=".json,application/json" data-i="file" class="vh"></label>
<button class="btn text danger" data-a="wipe">Удалить все данные</button>`,
    on: {
      rest: el => { state.settings.rest = Math.max(15, Math.min(600, state.settings.rest + +el.dataset.k)); $('[data-rest]', l.el).textContent = clock(state.settings.rest); save('settings'); },
      'c:sound': el => { state.settings.sound = el.checked; save('settings'); },
      out: async () => {
        const name = `trenirovki-${iso()}.json`, file = new File([backup()], name, { type: 'application/json' });
        try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); toast('Копия сохранена');
      },
      'c:file': async el => {
        const f = el.files[0]; if (!f) return; const text = await f.text(); el.value = '';
        confirmSheet('Текущие данные заменятся данными из копии', 'Восстановить', async () => { try { const ok = await restore(text); if (ok) toast('Данные восстановлены'); l.close(); refresh(); } catch { toast('Это не файл резервной копии'); } });
      },
      wipe: () => confirmSheet('Удалить программу, историю и замеры? Вернуть их можно будет только из копии', 'Удалить всё', async () => { await wipe(); l.close(); refresh(); toast('Данные удалены'); }),
    },
  });
}
