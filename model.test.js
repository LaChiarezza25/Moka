import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dates,
  amountFor,
  amortized,
  coefficient,
  estimate,
  sum,
  cents,
  initial,
  monthly,
  settled,
  merge,
  shift,
} from './src/model.js';
const plan = {
  id: 'a',
  group: 'entry',
  start: '2024-01-31',
  every: 1,
  unit: 'month',
  amount: 10001,
  kind: 'out',
  span: 12,
  acc: 'acc0',
  t: 1,
};
test('Il giorno della ricorrenza si ripristina dopo un mese corto', () => {
  assert.deepEqual(dates(plan, '2024-02'), ['2024-02-29']);
  assert.deepEqual(dates(plan, '2025-02'), ['2025-02-28']);
  assert.deepEqual(dates(plan, '2025-03'), ['2025-03-31']);
  assert.deepEqual(dates({ ...plan, end: '2025-03-30' }, '2025-03'), []);
});
test('Settimane, giorni e periodi multipli', () => {
  assert.deepEqual(dates({ ...plan, unit: 'week' }, '2024-02'), [
    '2024-02-07',
    '2024-02-14',
    '2024-02-21',
    '2024-02-28',
  ]);
  assert.equal(dates({ ...plan, unit: 'day' }, '2024-02').length, 29);
  assert.deepEqual(dates({ ...plan, every: 12 }, '2024-05'), []);
  assert.deepEqual(dates({ ...plan, every: 12 }, '2025-01'), ['2025-01-31']);
});
test('Un solo pagamento confermato, salto e modifica indipendenti', () => {
  const db = {
    ...initial(),
    a: plan,
    'a@2024-01-31': {
      id: 'a@2024-01-31',
      parent: 'a',
      d: plan.start,
      group: 'status',
      done: true,
      t: 2,
    },
    'a@2024-02-29': { parent: 'a', d: '2024-02-29', skip: true, group: 'status' },
  };
  assert.equal(settled(db).length, 1);
  assert.equal(monthly(db, '2024-01')[0].done, true);
  assert.equal(monthly(db, '2024-02').length, 0);
  assert.equal(monthly(db, '2024-03')[0].done, false);
  assert.equal(settled({ ...db, a: { ...plan, deleted: true } }).length, 0);
});
test('Ammortamenti al centesimo senza duplicare la spesa', () => {
  const quotas = Array.from(
    { length: 12 },
    (_, i) => amortized([{ ...plan, d: plan.start }], shift('2024-01', i))[0],
  );
  assert.equal(
    sum(quotas, (x) => x.quota),
    10001,
  );
  assert.equal(quotas[11].left, 0);
});
test('Giroconto a saldo totale neutro', () => {
  const transfer = { ...plan, kind: 'move', to: 'acc1' };
  assert.equal(amountFor(transfer, 'acc0') + amountFor(transfer, 'acc1'), 0);
});
test('Importi italiani', () => {
  assert.equal(cents('1.234,56 €'), 123456);
  assert.equal(cents('-2,05'), -205);
  assert.equal(cents('99.95'), 9995);
  assert.ok(Number.isNaN(cents('12,3,4')));
});
test('ATECO 2007 e parametri modificabili, soglia dei cinque anni', () => {
  assert.deepEqual(
    ['74.10', '59.11', '47.82', '46.1', '68', '55'].map(coefficient),
    [78, 67, 54, 62, 86, 40],
  );
  const t = {
    jobs: [
      { last: '10000', coef: 78 },
      { income: '1000', coef: 67 },
    ],
    deduct: '470',
    reduced: true,
    open: '2022',
    rate: '26.07',
    adv: '100',
    saved: '600',
    target: '',
  };
  const r = estimate(t, '2026');
  assert.equal(r.tax, 40000);
  assert.equal(r.social, 220813);
  assert.equal(r.gap, 190813);
  assert.equal(estimate(t, '2027').tax, 120000);
  assert.equal(estimate({ ...t, target: '500' }, '2026').gap, 0);
});
test('Unione sincronizzata e cancellazioni', () => {
  const a = { a: plan },
    b = { a: { ...plan, t: 2, deleted: true }, b: { ...plan, id: 'b' } };
  assert.deepEqual(merge(a, b), merge(b, a));
  assert.ok(merge(a, b).a.deleted);
});
