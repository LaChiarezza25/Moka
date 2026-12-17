export const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
export const today = () => iso(new Date());
export const month = (d) => d.slice(0, 7);
export const date = (d) => new Date(d + 'T12:00:00');
export const monthId = (m) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1;
export const shift = (m, n) => {
  let i = monthId(m) + n;
  return Math.floor(i / 12) + '-' + pad((i % 12) + 1);
};
export const days = (m) => new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
export const money = (n) => (n / 100).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
export const decimal = (n) => String(n / 100).replace('.', ',');
export function cents(raw) {
  const s = String(raw ?? '')
    .trim()
    .replace(/[€\s]/g, '')
    .replace(/\.(?=\d{3}(?:\.|,|$))/g, '')
    .replace(',', '.');
  return !s ? 0 : /^-?\d+(\.\d{0,2})?$/.test(s) && Math.abs(+s) < 1e10 ? Math.round(+s * 100) : NaN;
}
export const sum = (arr, fn = (x) => x.amount) => arr.reduce((a, x) => a + fn(x), 0);
export const defaults = [
  ['Casa', 'home'],
  ['Spesa', 'cart'],
  ['Locali', 'cup'],
  ['Trasporti', 'car'],
  ['Bollette', 'zap'],
  ['Abbonamenti', 'tv'],
  ['Svago', 'music'],
  ['Salute', 'heart'],
  ['Shopping', 'bag'],
  ['Viaggi', 'plane'],
  ['Lavoro', 'case'],
  ['Altro', 'tag'],
];
export const initial = () =>
  Object.fromEntries(
    [
      ...defaults.map(([name, icon], i) => ({ id: icon, name, icon, color: i % 8, group: 'category' })),
      ...['Carta', 'Contanti'].map((name, i) => ({
        name,
        id: 'acc' + i,
        group: 'account',
        balance: 0,
        icon: i ? 'cash' : 'card',
        color: i * 2,
      })),
    ].map((r) => [r.id, { ...r, t: 0 }]),
  );
export const rows = (db, g) => Object.values(db).filter((r) => r.group === g && !r.deleted);
export function dates(r, m) {
  if (month(r.start) > m || (r.end && month(r.end) < m)) return [];
  let since = monthId(m) - monthId(r.start),
    list = [];
  if (!r.every) {
    if (!since) list = [r.start];
  } else if (r.unit === 'week' || r.unit === 'day') {
    const first = m + '-01',
      delta = (Date.parse(first) - Date.parse(r.start)) / 864e5,
      period = (r.unit === 'week' ? 7 : 1) * r.every;
    for (let d = 1 + ((period - (delta % period)) % period); d <= days(m); d += period)
      list.push(m + '-' + pad(d));
  } else if (since % r.every === 0) list = [m + '-' + pad(Math.min(+r.start.slice(-2), days(m)))];
  return list.filter((d) => d >= r.start && (!r.end || d <= r.end));
}
export const statusKey = (id, d) => id + '@' + d;
export function monthly(db, m) {
  return rows(db, 'entry')
    .flatMap((r) =>
      dates(r, m).flatMap((d) => {
        const s = db[statusKey(r.id, d)];
        return s?.skip ? [] : [{ ...r, d, done: !!s?.done }];
      }),
    )
    .sort((a, b) => a.d.localeCompare(b.d));
}
export function settled(db) {
  return rows(db, 'status')
    .filter((s) => s.done && !s.skip)
    .flatMap((s) => {
      const r = db[s.parent];
      return r && !r.deleted && dates(r, month(s.d)).includes(s.d)
        ? [{ ...r, d: s.d, done: true }]
        : [];
    });
}
export const amountFor = (r, id) =>
  r.acc === id
    ? r.kind === 'in'
      ? r.amount
      : -r.amount
    : r.to === id && r.kind === 'move'
      ? r.amount
      : 0;
export const normalized = (r) =>
  r.every
    ? Math.round((r.amount * (r.unit === 'week' ? 52 / 12 : r.unit === 'day' ? 365 / 12 : 1)) / r.every)
    : 0;
export function amortized(paid, m) {
  return paid
    .filter((r) => r.kind === 'out' && r.span > 1)
    .flatMap((r) => {
      const i = monthId(m) - monthId(r.d);
      if (i < 0 || i >= r.span) return [];
      const cumulative = (n) => Math.round((r.amount * n) / r.span);
      return [
        {
          ...r,
          quota: cumulative(i + 1) - cumulative(i),
          left: r.amount - cumulative(i + 1),
          number: i + 1,
        },
      ];
    });
}
export function coefficient(code) {
  let c = code.replace(/[.\s]/g, ''),
    n = +c.slice(0, 2);
  if (!/^\d{2,6}$/.test(c)) return '';
  if (/^461/.test(c)) return 62;
  if (/^478[2-9]/.test(c)) return 54;
  if (/^4781|^47[1-79]|^46[2-9]/.test(c) || [10, 11, 45, 55, 56].includes(n)) return 40;
  if ([41, 42, 43, 68].includes(n)) return 86;
  if ((n >= 64 && n <= 66) || (n >= 69 && n <= 75) || (n >= 85 && n <= 88)) return 78;
  return [4, 34, 40, 44, 46, 47, 48, 54, 57, 67, 76, 83, 89].includes(n) || n < 1 ? '' : 67;
}
export function estimate(t, y) {
  const gross = sum(t.jobs, (j) => cents(j.income || j.last)),
    base = Math.round(sum(t.jobs, (j) => (cents(j.income || j.last) * Number(j.coef)) / 100));
  const tax = Math.round(
    Math.max(0, base - cents(t.deduct)) * (t.reduced && +y - Number(t.open) < 5 ? 0.05 : 0.15),
  );
  const social = t.rate === 'manual' ? cents(t.manual) : Math.round((base * Number(t.rate)) / 100);
  const goal = t.target !== '' ? cents(t.target) : Math.max(0, tax + social - cents(t.adv));
  return { gross, base, tax, social, goal, gap: Math.max(goal - cents(t.saved), 0) };
}
export function merge(a, b) {
  const c = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (
      !/^[a-zA-Z0-9@-]+$/.test(k) ||
      v.id !== k ||
      !Number.isSafeInteger(v.t) ||
      !['account', 'category', 'entry', 'status', 'tax'].includes(v.group)
    )
      throw Error('Archivio non valido');
    if (
      !Object.hasOwn(c, k) ||
      v.t > c[k].t ||
      (v.t === c[k].t && JSON.stringify(v) > JSON.stringify(c[k]))
    )
      c[k] = v;
  }
  return c;
}
export function example(m) {
  const db = initial(),
    entries = [
      ['Stipendio', 235000, 'case', 1, 'in', 1],
      ['Affitto', 72000, 'home', 3, 'out', 1],
      ['Supermercato', 7340, 'cart', 7],
      ['Cinema', 2200, 'music', 11],
      ['Caffè e cornetti', 640, 'cup', 14],
      ['Compenso', 48500, 'case', 15, 'in'],
      ['Internet', 2690, 'zap', 20, 'out', 1],
      ['Palestra', 4500, 'heart', 23, 'out', 1],
      ['Assicurazione', 42000, 'car', 26, 'out', 12],
    ];
  entries.forEach(([name, amount, cat, day, kind = 'out', every = 0], i) => {
    const start = m + '-' + pad(day),
      id = 'ex' + i,
      key = statusKey(id, start);
    db[id] = {
      id,
      group: 'entry',
      kind,
      name,
      amount,
      start,
      cat,
      every,
      unit: 'month',
      span: every || 1,
      acc: cat === 'cup' ? 'acc1' : 'acc0',
    };
    db[key] = { id: key, group: 'status', d: start, parent: id, done: day < 19 };
  });
  return db;
}
