import test from 'node:test';
import assert from 'node:assert/strict';
import { DIAMETERS, FITTINGS } from '../src/data/catalog.js';
import { calculateSystem, formatMeters, getUnitLength, parseDecimal } from '../src/lib/calculator.js';

const row = (fittingId, diameterId, quantity, id = fittingId) => ({ id, fittingId, diameterId, quantity });
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} != ${expected}`);

test('source lookups match five independently read spreadsheet cells', () => {
  assert.equal(getUnitLength('fitting-2', 'd05'), 1); // Plan1!F2, PVC elbow 90°
  assert.equal(getUnitLength('fitting-2', 'd2'), 3.4); // Plan1!K2
  assert.equal(getUnitLength('fitting-3', 'd2'), 1.88); // Plan1!K3, Metal elbow 90°
  assert.equal(getUnitLength('fitting-53', 'd2'), 0.8); // Plan1!K53, PVC gate valve
  assert.equal(getUnitLength('fitting-62', 'd2'), 14); // Plan1!K62, Metal foot valve
});

test('material changes use the distinct spreadsheet row', () => {
  assert.equal(getUnitLength('fitting-2', 'd075'), 1.2);
  assert.equal(getUnitLength('fitting-3', 'd075'), 0.7);
});

test('accessory total and real length reproduce the independent 2-inch example', () => {
  const result = calculateSystem([row('fitting-2', 'd2', 2), row('fitting-53', 'd2', 1)], '10,0');
  close(result.totalEquivalent, 7.6);
  close(result.totalLength, 17.6);
  assert.equal(result.totalQuantity, 3);
  assert.equal(result.realLength, 10);
  assert.equal(result.items[0].fitting.sourceRow, 2);
  close(result.items[0].subtotal, 6.8);
});

test('empty systems and blank optional real length remain valid zero', () => {
  assert.deepEqual(calculateSystem([], ''), { items: [], totalEquivalent: 0, realLength: 0, totalLength: 0, totalQuantity: 0 });
  assert.equal(calculateSystem([], '0,125').totalLength, 0.125);
});

test('input data is not mutated and duplicate entries remain individually traceable', () => {
  const first = Object.freeze(row('fitting-53', 'd075', '3', 'a'));
  const second = Object.freeze(row('fitting-53', 'd075', 2, 'b'));
  const input = Object.freeze([first, second]);
  const result = calculateSystem(input);
  assert.equal(first.quantity, '3');
  assert.equal(result.items.length, 2);
  assert.equal(result.items[0].id, 'a');
  assert.equal(result.totalQuantity, 5);
  close(result.totalEquivalent, 1);
});

test('comma and dot decimals are accepted without silently parsing invalid text', () => {
  assert.equal(parseDecimal(' 10,75 '), 10.75);
  assert.equal(parseDecimal('10.75'), 10.75);
  assert.equal(parseDecimal(',5'), 0.5);
  assert.equal(parseDecimal(0), 0);
  for (const value of ['', ' ', '12m', '1.000,25', '1,000.25', '1e3', true, null, undefined, NaN, Infinity]) {
    assert.throws(() => parseDecimal(value), undefined, `Expected rejection for ${String(value)}`);
  }
});

test('missing component/diameter and unavailable material never become a zero lookup', () => {
  assert.throws(() => getUnitLength('not-in-table', 'd075'), /não encontrado/);
  assert.throws(() => getUnitLength('fitting-2', 'd777'), /não encontrado/);
  const yFilters = FITTINGS.filter((fitting) => fitting.name === 'Filtro Y');
  assert.ok(yFilters.length > 0);
  assert.ok(yFilters.every((fitting) => fitting.material === 'PVC'));
  assert.throws(() => getUnitLength('filtro-y-metal', 'd075'), /não encontrado/);
});

test('a missing lookup cell is unavailable, while an explicit numerical zero is valid', () => {
  const fitting = FITTINGS.find((item) => item.id === 'fitting-2');
  const original = fitting.values.d075;
  try {
    fitting.values.d075 = null;
    assert.throws(() => getUnitLength(fitting.id, 'd075'), /indisponível/);
    fitting.values.d075 = 0;
    assert.equal(getUnitLength(fitting.id, 'd075'), 0);
  } finally {
    fitting.values.d075 = original;
  }
});

test('invalid quantities, negative lengths and straight-pipe accessory rows are rejected', () => {
  for (const quantity of [0, -1, 0.5, '1,5', '', Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => calculateSystem([row('fitting-2', 'd075', quantity)]));
  }
  assert.throws(() => calculateSystem([], '-0,1'), /negativo/);
  assert.throws(() => calculateSystem(null), /lista/);
  assert.throws(() => calculateSystem([null]), /inválido/);
  assert.throws(() => calculateSystem([row('fitting-64', 'd075', 1)]), /comprimento real/);
});

test('display unit is presentation metadata, not a different calculation key', () => {
  const diameter = DIAMETERS.find((item) => item.id === 'd075');
  assert.equal(diameter.label, '3/4"');
  assert.equal(diameter.mm, 19.05);
  const originalId = diameter.id;
  const before = calculateSystem([row('fitting-2', originalId, 5)]).totalEquivalent;
  const after = calculateSystem([row('fitting-2', diameter.id, 5)]).totalEquivalent;
  assert.equal(before, 6);
  assert.equal(after, before);
});

test('rounding is applied only to display, not to input real length or totals', () => {
  const result = calculateSystem([row('fitting-3', 'd2', 3)], 0.12345);
  close(result.totalLength, 5.76345);
  assert.equal(result.realLength, 0.12345);
  assert.equal(formatMeters(result.totalLength), '5,76');
  assert.equal(formatMeters(1234.5), '1.234,50');
  assert.equal(formatMeters(0.125, 3), '0,125');
});

test('unusual supplied values remain unchanged instead of guessed corrections', () => {
  assert.equal(getUnitLength('fitting-21', 'd05'), 0.87); // Plan1!F21
  assert.equal(getUnitLength('fitting-31', 'd8'), 1.63); // Plan1!Q31
});

test('half-centimetre ties round only when displayed', () => {
  const rows = [row('fitting-2', 'd075', 1)];
  for (const [length, total, text] of [
    ['0,005', 1.205, '1,21'],
    ['0.045', 1.245, '1,25'],
    ['0.004999', 1.204999, '1,20'],
    ['0.0000001', 1.2000001, '1,20'],
  ]) {
    const result = calculateSystem(rows, length);
    assert.equal(result.totalLength, total);
    assert.equal(formatMeters(result.totalLength), text);
  }
});

test('quantity limits apply to every row, including numbers read from text', () => {
  const system = quantity => calculateSystem([row('fitting-2', 'd075', quantity)]);
  assert.equal(system('9999').totalEquivalent, 11998.8);
  for (const value of ['1.00000000000000001', '1e3', '9999,01', 10000, '10000']) {
    assert.throws(() => system(value), /quantidade/);
  }
  assert.throws(() => calculateSystem([], '9'.repeat(40)), /limite/);
});

test('mixed diameters retain individual lookups and exact centimetre totals', () => {
  const result = calculateSystem([row('fitting-2', 'd075', 3), row('fitting-3', 'd2', 4)], '0,12345');
  assert.deepEqual(result.items.map(item => item.subtotal), [3.6, 7.52]);
  assert.equal(result.totalEquivalent, 11.12);
  assert.equal(result.totalLength, 11.24345);
});
