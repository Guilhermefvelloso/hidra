import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DIAMETERS, FITTINGS, SOURCE } from '../src/data/catalog.js';
import { exampleRows } from '../src/lib/project.js';
import { getUnitLength, calculateSystem } from '../src/lib/calculator.js';

const reference = JSON.parse(await readFile(new URL('./fixtures/planilha-referencia.json',import.meta.url),'utf8'));

test('all 1,088 lengths and 17 diameter headers match the saved workbook extract', () => {
  assert.equal(SOURCE.filename, reference.source);
  assert.equal(SOURCE.sheet, reference.sheet);
  assert.equal(SOURCE.unit, 'm');
  assert.equal(reference.rows.length, 64);
  assert.equal(reference.diameters.length, 17);
  assert.equal(FITTINGS.length, reference.rows.length);
  assert.equal(DIAMETERS.length, reference.diameters.length);
  for (const [index,diameter] of DIAMETERS.entries()) {
    assert.equal(diameter.label,reference.diameters[index].label);
    assert.ok(Math.abs(diameter.mm - diameter.inches * 25.4) < 1e-10);
  }
  for (const row of reference.rows) {
    const fitting = FITTINGS.find(item => item.sourceRow === row.sourceRow);
    assert.ok(fitting,`Missing source row ${row.sourceRow}`);
    assert.equal(fitting.name, row.name.replace(/\s+/g,' ').trim());
    assert.equal(fitting.material,row.material);
    for (const [index,diameter] of DIAMETERS.entries()) {
      assert.equal(getUnitLength(fitting.id,diameter.id),row.values[index],`${reference.sheet}!${reference.diameters[index].column}${row.sourceRow}`);
    }
  }
});

test('catalog has unique identifiers and every selectable cell supports the full quantity range', () => {
  assert.equal(new Set(DIAMETERS.map(d => d.id)).size, 17);
  assert.equal(new Set(FITTINGS.map(f => f.id)).size, 64);
  assert.deepEqual(FITTINGS.filter(f => f.straight).map(f => f.sourceRow), [64, 65]);
  for (const fitting of FITTINGS.filter(f => !f.straight)) {
    for (const diameter of DIAMETERS) {
      const item = {fittingId: fitting.id, diameterId: diameter.id, quantity: 9999};
      const result = calculateSystem([item]);
      const cm = Math.round(fitting.values[diameter.id] * 100);
      assert.equal(result.totalEquivalent, cm * item.quantity / 100);
    }
  }
});

test('inch fractions and mixed numbers represent the stated decimal inch values', () => {
  for (const diameter of DIAMETERS) {
    const parts = diameter.label.replace('"','').split(' ');
    const inches = parts.reduce((sum, part) => {
      const [numerator, denominator = 1] = part.split('/').map(Number);
      return sum + numerator / denominator;
    }, 0);
    assert.equal(diameter.inches, inches);
  }
});

test('the supplied 3/4-inch exercise gives 7.10 m of accessories and 17.80 m total', () => {
  const result = calculateSystem([
    {fittingId:'fitting-44',diameterId:'d075',quantity:1},
    {fittingId:'fitting-2',diameterId:'d075',quantity:5},
    {fittingId:'fitting-54',diameterId:'d075',quantity:2},
  ],'10,7');
  assert.ok(Math.abs(result.totalEquivalent - 7.1) < 1e-10);
  assert.ok(Math.abs(result.totalLength - 17.8) < 1e-10);
  assert.equal(result.totalQuantity,8);
  const example = calculateSystem(exampleRows(), '10,7');
  assert.deepEqual(example.items.map(item => item.subtotal), [0.9, 6, 0.2]);
  assert.equal(example.totalLength, 17.8);
});
