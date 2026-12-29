// id | название | оборудование | основные мышцы | вспомогательные мышцы
export const MUSCLES = {
  ch: 'Грудь', la: 'Широчайшие', tr: 'Трапеции', lb: 'Поясница', de: 'Плечи', bi: 'Бицепс', ti: 'Трицепс',
  fo: 'Предплечья', ab: 'Пресс', gl: 'Ягодицы', qu: 'Квадрицепс', ha: 'Бицепс бедра', ca: 'Икры',
};
export const GROUPS = [
  ['Грудь', ['ch']], ['Спина', ['la', 'tr', 'lb']], ['Плечи', ['de']], ['Бицепс', ['bi']], ['Трицепс', ['ti']],
  ['Ноги', ['qu', 'ha', 'gl', 'ca']], ['Пресс', ['ab']], ['Предплечья', ['fo']],
];
export const EQUIP = { b: 'Штанга', d: 'Гантели', m: 'Тренажёр', c: 'Блок', w: 'Свой вес', k: 'Гиря' };

const RAW = `
bench|Жим лёжа|b|ch|ti de
bench-inc|Жим лёжа на наклонной скамье|b|ch|de ti
bench-dec|Жим лёжа вниз головой|b|ch|ti
bench-pause|Жим лёжа с паузой|b|ch|ti de
db-bench|Жим гантелей лёжа|d|ch|ti de
db-bench-inc|Жим гантелей на наклонной скамье|d|ch|de ti
db-bench-dec|Жим гантелей вниз головой|d|ch|ti
db-fly|Разводка гантелей лёжа|d|ch|de
db-fly-inc|Разводка гантелей на наклонной скамье|d|ch|de
pullover|Пуловер с гантелью|d|ch la|ti
smith-bench|Жим лёжа в Смите|m|ch|ti de
smith-inc|Жим в Смите на наклонной скамье|m|ch|de ti
chest-press|Жим от груди в тренажёре|m|ch|ti de
chest-press-inc|Жим вверх в тренажёре на грудь|m|ch|de ti
pec-deck|Бабочка|m|ch|de
crossover|Кроссовер сверху вниз|c|ch|de
crossover-low|Кроссовер снизу вверх|c|ch|de
crossover-mid|Сведение рук в кроссовере|c|ch|de
cable-fly-inc|Сведение на блоке лёжа на наклонной|c|ch|de
pushup|Отжимания|w|ch|ti de
pushup-inc|Отжимания с руками на возвышении|w|ch|ti
pushup-dec|Отжимания с ногами на возвышении|w|ch|de ti
pushup-wide|Отжимания широким хватом|w|ch|ti
dips-chest|Отжимания на брусьях на грудь|w|ch|ti de
deadlift|Становая тяга|b|lb gl ha|la tr fo
rack-pull|Тяга с плинтов|b|lb tr|gl la
row-bb|Тяга штанги в наклоне|b|la|bi tr lb
row-bb-rev|Тяга штанги в наклоне обратным хватом|b|la bi|tr
row-pendlay|Тяга Пендли|b|la|tr bi
row-tbar|Тяга Т-грифа|b|la|tr bi
row-db|Тяга гантели одной рукой|d|la|bi tr
row-db-bench|Тяга гантелей лёжа на наклонной скамье|d|la tr|bi
row-cable|Тяга нижнего блока к поясу|c|la|bi tr
row-cable-one|Тяга нижнего блока одной рукой|c|la|bi
row-machine|Горизонтальная тяга в тренажёре|m|la|tr bi
row-hammer|Рычажная тяга сверху|m|la|bi
row-smith|Тяга в наклоне в Смите|m|la|tr bi
row-inv|Горизонтальные подтягивания|w|la|bi tr
pulldown|Тяга верхнего блока к груди|c|la|bi
pulldown-close|Тяга верхнего блока узким хватом|c|la|bi
pulldown-rev|Тяга верхнего блока обратным хватом|c|la bi|
pulldown-neutral|Тяга верхнего блока параллельным хватом|c|la|bi
pulldown-straight|Тяга верхнего блока прямыми руками|c|la|ti
pullup|Подтягивания|w|la|bi tr
chinup|Подтягивания обратным хватом|w|la bi|
pullup-neutral|Подтягивания параллельным хватом|w|la|bi
pullup-assist|Подтягивания в гравитроне|m|la|bi
hyperext|Гиперэкстензия|w|lb|gl ha
hyperext-m|Разгибание спины в тренажёре|m|lb|gl
goodmorning|Наклоны со штангой|b|lb ha|gl
shrug-bb|Шраги со штангой|b|tr|fo
shrug-db|Шраги с гантелями|d|tr|fo
shrug-smith|Шраги в Смите|m|tr|fo
face-pull|Тяга каната к лицу|c|de tr|
ohp|Жим штанги стоя|b|de|ti
ohp-seated|Жим штанги сидя|b|de|ti
push-press|Швунг жимовой|b|de|ti qu
landmine-press|Жим штанги одной рукой в упоре|b|de|ch ti
upright-row|Тяга штанги к подбородку|b|de tr|
front-raise-bb|Подъём штанги перед собой|b|de|
db-press|Жим гантелей сидя|d|de|ti
db-press-stand|Жим гантелей стоя|d|de|ti
arnold|Жим Арнольда|d|de|ti
lateral|Махи гантелями в стороны|d|de|
lateral-seated|Махи гантелями в стороны сидя|d|de|
front-raise|Подъём гантелей перед собой|d|de|
rear-fly|Махи гантелями в наклоне|d|de|tr
upright-row-db|Тяга гантелей к подбородку|d|de tr|
lateral-cable|Махи в сторону на блоке|c|de|
front-raise-cable|Подъём перед собой на блоке|c|de|
rear-cable|Обратное разведение в кроссовере|c|de|tr
upright-row-cable|Тяга блока к подбородку|c|de tr|
shoulder-machine|Жим вверх в тренажёре|m|de|ti
shoulder-smith|Жим сидя в Смите|m|de|ti
lateral-machine|Махи в стороны в тренажёре|m|de|
rear-deck|Обратная бабочка|m|de|tr
pike-pushup|Отжимания уголком|w|de|ti
press-kb|Жим гири стоя|k|de|ti
curl-bb|Подъём штанги на бицепс|b|bi|fo
curl-ez|Подъём EZ-штанги на бицепс|b|bi|fo
curl-preacher|Сгибания на скамье Скотта|b|bi|fo
curl-reverse|Подъём штанги обратным хватом|b|fo bi|
curl-drag|Подъём штанги вдоль тела|b|bi|
curl-db|Подъём гантелей на бицепс|d|bi|fo
curl-alt|Попеременный подъём гантелей|d|bi|fo
curl-hammer|Молотки|d|bi fo|
curl-inc|Подъём гантелей на наклонной скамье|d|bi|
curl-conc|Концентрированный подъём|d|bi|
curl-spider|Паучьи сгибания|d|bi|
curl-zottman|Сгибания Зоттмана|d|bi fo|
curl-cable|Сгибания на нижнем блоке|c|bi|fo
curl-rope|Молотки на блоке с канатом|c|bi fo|
curl-cable-high|Сгибания на верхнем блоке|c|bi|
curl-bayesian|Сгибание на блоке стоя спиной|c|bi|
curl-machine|Сгибания на бицепс в тренажёре|m|bi|
close-bench|Жим лёжа узким хватом|b|ti|ch de
skull|Французский жим лёжа|b|ti|
french-seated|Французский жим сидя|b|ti|
db-skull|Французский жим с гантелями лёжа|d|ti|
db-overhead|Разгибание гантели из-за головы|d|ti|
kickback|Разгибание руки назад с гантелью|d|ti|
pushdown|Разгибание рук на блоке|c|ti|
pushdown-rope|Разгибание рук на блоке с канатом|c|ti|
pushdown-one|Разгибание одной руки на блоке|c|ti|
overhead-cable|Разгибание из-за головы на блоке|c|ti|
dips|Отжимания на брусьях|w|ti|ch de
dips-bench|Обратные отжимания от скамьи|w|ti|de
pushup-close|Отжимания узким хватом|w|ti|ch
dips-machine|Отжимания в тренажёре|m|ti|ch
triceps-machine|Разгибания на трицепс в тренажёре|m|ti|
squat|Приседания со штангой|b|qu gl|ha lb
squat-front|Фронтальные приседания|b|qu|gl ab
squat-box|Приседания на ящик|b|qu gl|ha
squat-smith|Приседания в Смите|m|qu gl|
hack|Гакк-приседания|m|qu|gl
leg-press|Жим ногами|m|qu gl|ha
leg-press-one|Жим одной ногой|m|qu gl|ha
leg-ext|Разгибание ног|m|qu|
adductor|Сведение ног в тренажёре|m|qu|
abductor|Разведение ног в тренажёре|m|gl|
goblet|Приседания с гантелью у груди|d|qu gl|
bulgarian|Болгарские выпады|d|qu gl|ha
lunge-db|Выпады с гантелями|d|qu gl|ha
lunge-walk|Выпады в ходьбе|d|qu gl|ha
lunge-back|Обратные выпады с гантелями|d|gl qu|ha
stepup|Зашагивания на скамью|d|qu gl|
lunge-bb|Выпады со штангой|b|qu gl|ha
squat-bw|Приседания без веса|w|qu gl|
pistol|Приседания на одной ноге|w|qu gl|
rdl|Румынская тяга|b|ha gl|lb
rdl-db|Румынская тяга с гантелями|d|ha gl|lb
rdl-one|Румынская тяга на одной ноге|d|ha gl|
sumo|Становая тяга сумо|b|gl ha qu|lb
stiff|Мёртвая тяга на прямых ногах|b|ha|gl lb
leg-curl|Сгибание ног лёжа|m|ha|
leg-curl-seat|Сгибание ног сидя|m|ha|
leg-curl-one|Сгибание одной ноги стоя|m|ha|
nordic|Нордические сгибания|w|ha|
hip-thrust|Ягодичный мост со штангой|b|gl|ha
glute-bridge|Ягодичный мост|w|gl|ha
hip-machine|Ягодичный мост в тренажёре|m|gl|ha
glute-kick|Отведение ноги назад на блоке|c|gl|ha
pull-through|Протяжка на блоке между ног|c|gl ha|
swing|Махи гирей|k|gl ha|lb de
squat-kb|Приседания с гирей|k|qu gl|
calf-stand|Подъём на носки стоя|m|ca|
calf-seat|Подъём на носки сидя|m|ca|
calf-press|Подъём на носки в жиме ногами|m|ca|
calf-db|Подъём на носки с гантелями|d|ca|
calf-bb|Подъём на носки со штангой|b|ca|
calf-bw|Подъём на носки на одной ноге|w|ca|
crunch|Скручивания|w|ab|
crunch-rev|Обратные скручивания|w|ab|
crunch-bike|Велосипед|w|ab|
crunch-dec|Скручивания на наклонной скамье|w|ab|
situp|Подъём корпуса|w|ab|
leg-raise|Подъём ног в висе|w|ab|fo
knee-raise|Подъём коленей в висе|w|ab|
leg-raise-lying|Подъём ног лёжа|w|ab|
ab-wheel|Ролик для пресса|w|ab|la
crunch-cable|Скручивания на блоке|c|ab|
woodchop|Дровосек на блоке|c|ab|
crunch-machine|Скручивания в тренажёре|m|ab|
twist|Русские скручивания|d|ab|
side-bend|Наклоны в сторону с гантелью|d|ab|
wrist-curl|Сгибание запястий со штангой|b|fo|
wrist-ext|Разгибание запястий со штангой|b|fo|
wrist-db|Сгибание запястий с гантелями|d|fo|
`;
const list = s => s ? s.split(' ') : [];
export const BASE = RAW.trim().split('\n').map(l => {
  const [id, n, eq, m, s] = l.split('|');
  return { id, n, eq, m: list(m), s: list(s) };
});
