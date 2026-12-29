/* Фигура человека: половина тела, вторая получается отражением */
const N = 'n'; // нейтральные части
const HEAD = [[N, 'M60 4C52 4 49.5 10 50 17C50.5 24 55 30 60 30Z']];
const ARM = [[N, 'M14.8 117Q11 124 13.5 130Q17.5 133 20 126L20.8 118Z']];
const LEGS_N = [[N, 'M41 166.5Q47 163.5 52.6 166.5Q53.5 170 52.5 173Q47 177 41 173Q40 170 41 166.5Z'], [N, 'M43 220H49.5L50.5 227Q44 231 37.5 229Q38.5 224 43 220Z']];
const FRONT = [...HEAD, ...ARM, ...LEGS_N,
  [N, 'M53.5 27Q54 34 50.5 37L60 41V31Q56 30.5 53.5 27Z'],
  ['tr', 'M49.5 37Q46 41 38 42.3L59 44.2V42Z'],
  ['de', 'M36.5 43Q25 43.5 23 57Q22.8 63 25 66Q31 60 34.5 52.5Q38 46.5 43 44.2Z'],
  ['ch', 'M59.2 46L45 45.6Q38.5 49 35.6 57Q35 66 42 69Q52 71 59.2 66Z'],
  ['bi', 'M24.6 68Q21 76 22 86Q26 91 30 87Q34 78 33.6 60Q30 65 24.6 68Z'],
  ['fo', 'M21.6 89Q16 99 15 115.5L20.8 116.5Q27 103 29.6 90.5Q25.5 93 21.6 89Z'],
  ['ab', 'M36.8 70Q42 72.6 47.8 72.6L47.4 96L49.6 111L41 106Q40 88 36.8 70Z'],
  ['ab', 'M50.6 73H59.2V80.6H50Q49.6 76 50.6 73ZM50 82.6H59.2V90.6H49.6ZM49.6 92.6H59.2V100.6H50ZM50.2 102.6H59.2V121Q53 116 51.2 111Z'],
  [N, 'M40.6 108.6L50 113.8Q53 119 59.2 123.6V129L55 129.6Q47 118 40 113.6Z'],
  ['qu', 'M39 116Q34 130 36.6 150Q38 159 41.4 163.6L45 162.6Q48.8 145 46.2 129Q43 120.5 39 116Z'],
  ['qu', 'M47.6 124Q52 131.6 58 132Q58.6 148 53 163.4L47.2 162.6Q50.8 145 47.6 124Z'],
  ['ca', 'M41 175.4Q37 187 41 202L43.4 217.6H46.4Q46 196 46.6 178Q43.6 177.6 41 175.4Z'],
  ['ca', 'M48.8 177.8Q51 177.4 52.8 175.4Q54.6 182 53 189Q49.6 202 49.2 217.6H48Z'],
];
const BACK = [...HEAD, ...ARM, ...LEGS_N,
  ['tr', 'M54.6 28.6Q54 36.4 48 39.6Q43.6 42 37 43L44.4 48Q54 60 59.4 85V31Q56.6 31 54.6 28.6Z'],
  ['de', 'M35.6 43.8Q25 44.4 23 58L25 66Q31 60 35.6 55.4L42.6 49Z'],
  ['la', 'M43.4 51.2Q38 56 36.2 59.4Q36 77 42.6 90.6L58.4 102.4V88Q53 64 43.4 51.2Z'],
  ['lb', 'M42.8 93.4L58.6 105.4V117Q50 113.4 41.2 110Q42.8 101 42.8 93.4Z'],
  ['ti', 'M24.6 68Q21 76 22 86Q26 91 30 87Q34 78 33.6 60Q30 65 24.6 68Z'],
  ['fo', 'M21.6 89Q16 99 15 115.5L20.8 116.5Q27 103 29.6 90.5Q25.5 93 21.6 89Z'],
  ['gl', 'M40.6 112.4Q36 120 37.4 131.4Q47 138.6 58.8 131.6V119.4Q50 115.6 40.6 112.4Z'],
  ['ha', 'M37.8 134.4Q35.8 150 40 164L45.6 163.6Q48 150 47.4 138.4Q42 137.4 37.8 134.4Z'],
  ['ha', 'M49.6 138.4Q54.4 137 58.4 134.4Q58.6 150 52.8 164L47.8 163.6Q50.2 150 49.6 138.4Z'],
  ['ca', 'M41 175.2Q36.4 185 41 198L44 217.6H46.2L46.4 178.2Q43.4 177.6 41 175.2Z'],
  ['ca', 'M48.4 178.2Q51 177.6 52.8 175.2Q56 184 53.4 194Q49.8 205 49.2 217.6H48Z'],
];
const CROP = { all: '6 0 108 234', up: '9 30 102 102', leg: '7 112 106 106' };
const BACKSIDE = ['la', 'tr', 'lb', 'ti', 'ha', 'gl', 'ca'], LEGS = ['qu', 'ha', 'gl', 'ca'];

/** level: { мышца: css-цвет } */
export function figure(side, color, crop = 'all', neutral = '#3f434d') {
  const P = (side === 'back' ? BACK : FRONT).map(([m, d]) => `<path d="${d}" fill="${color[m] || neutral}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${CROP[crop]}" aria-hidden="true">${P}<g transform="matrix(-1 0 0 1 120 0)">${P}</g></svg>`;
}
export const LV = { 2: '#3d82ff', 1: '#2a55a3' };
export const levels = c => Object.fromEntries(Object.entries(c).map(([m, l]) => [m, LV[l]]));
export const exColors = e => levels({ ...Object.fromEntries(e.s.map(m => [m, 1])), ...Object.fromEntries(e.m.map(m => [m, 2])) });
export const sideOf = ms => BACKSIDE.includes(ms[0]) ? 'back' : 'front';
const cache = new Map();
export function thumb(e, cls = '') {
  const k = e.m + '|' + e.s;
  if (!cache.has(k)) cache.set(k, 'data:image/svg+xml,' + encodeURIComponent(figure(sideOf(e.m), exColors(e), LEGS.includes(e.m[0]) ? 'leg' : 'up')));
  return `<span class="th ${cls}"><img src="${cache.get(k)}" alt="" loading="lazy" decoding="async"></span>`;
}
/** Главная сторона и кадр для целого дня */
export function dayFigure(c, crop) {
  const main = Object.keys(c).filter(m => c[m] === 2), b = main.filter(m => BACKSIDE.includes(m)).length;
  const legs = main.filter(m => LEGS.includes(m)).length;
  return figure(b > main.length / 2 ? 'back' : 'front', levels(c), crop || (legs > main.length / 2 ? 'leg' : 'up'));
}
