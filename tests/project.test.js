import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultState, restoreProject, createProjectSnapshot } from '../src/lib/project.js';
import { calculateSystem } from '../src/lib/calculator.js';

const item = {id:'a',fittingId:'fitting-2',diameterId:'d075',quantity:2};

test('small decimal lengths survive a reload without exponent notation', () => {
  const initial = {...createDefaultState(), realLength:'0,0000001'};
  const restored = restoreProject(createProjectSnapshot(initial));
  assert.equal(restored.realLength, '0.0000001');
  assert.equal(calculateSystem([], restored.realLength).totalLength, 1e-7);
});

test('stored row identifiers and malformed project fields are not trusted', () => {
  const row = {...item, id:'unexpected'};
  const state = restoreProject({version:1, rows:[row,row], projectName:{}, example:'false'});
  assert.deepEqual(state.rows.map(r => r.id), ['saved-0','saved-1']);
  assert.equal(state.projectName, '');
  assert.equal(state.example, false);
});

test('saving an invalid length draft preserves items and the last valid length', () => {
  const draft = {...createDefaultState(),rows:[item],realLength:'-1',projectName:'Sistema residencial'};
  const restored = restoreProject(JSON.parse(JSON.stringify(createProjectSnapshot(draft,'10,7'))));
  assert.equal(restored.realLength,'10.7');
  assert.equal(restored.rows.length,1);
  assert.equal(restored.projectName,'Sistema residencial');
  assert.ok(Math.abs(calculateSystem(restored.rows,restored.realLength).totalLength - 13.1) < 1e-10);
  assert.equal(draft.realLength,'-1');
});

test('restored numeric-string quantities are normalized before adding more items', () => {
  const restored = restoreProject({...createDefaultState(),version:1,rows:[{...item,quantity:'2'}],realLength:'1,25'});
  assert.equal(restored.rows[0].quantity,2);
  assert.equal(restored.rows[0].quantity + 1,3);
  assert.equal(restored.realLength,'1.25');
});

test('a valid new length replaces the old saved length and blank length means zero', () => {
  assert.equal(createProjectSnapshot({...createDefaultState(),realLength:'0,125'},'10').realLength,'0.125');
  assert.equal(createProjectSnapshot({...createDefaultState(),realLength:''},'10').realLength,'0');
});

test('invalid persisted rows and unsupported formats are rejected', () => {
  assert.throws(() => restoreProject({version:2,rows:[]}));
  assert.throws(() => restoreProject({version:1,rows:[{...item,quantity:10000}],realLength:0}));
  assert.throws(() => restoreProject({version:1,rows:[{...item,fittingId:'missing'}],realLength:0}));
  assert.throws(() => restoreProject({version:1,rows:[item],realLength:-1}));
});

test('defaults are independent and persisted UI choices are constrained', () => {
  const first = createDefaultState();
  first.rows.push(item);
  assert.deepEqual(createDefaultState().rows,[]);
  const restored = restoreProject({...createDefaultState(),version:1,unit:'other',material:'other',diameterId:'missing',projectAuthor:'a'.repeat(200)});
  assert.equal(restored.unit,'in');
  assert.equal(restored.material,'PVC');
  assert.equal(restored.diameterId,'d075');
  assert.equal(restored.projectAuthor.length,150);
});
