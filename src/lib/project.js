import { DIAMETERS } from '../data/catalog.js';
import { calculateSystem, parseRealLength } from './calculator.js';

export const STORAGE_KEY = 'hidra-calculation-v1';

export function createDefaultState() {
  return {
    rows: [],
    realLength: '0',
    material: 'PVC',
    diameterId: 'd075',
    unit: 'in',
    projectName: '',
    projectAuthor: '',
    example: false,
  };
}

function normalizeRows(rows) {
  if (!Array.isArray(rows) || rows.length > 2000) throw new RangeError('Lista salva inválida.');
  return calculateSystem(rows).items.map(({ fittingId, diameterId, quantity }, index) => ({
    id: `saved-${index}`,
    fittingId,
    diameterId,
    quantity,
  }));
}

// Keep decimal input editable even when Number.toString would use an exponent.
function lengthText(value) {
  const length = parseRealLength(value);
  const [mantissa, exponent] = String(length).split('e-');
  if (!exponent) return mantissa;
  return '0.' + '0'.repeat(Number(exponent) - 1) + mantissa.replace('.', '');
}

export function restoreProject(saved) {
  if (saved === null) return createDefaultState();
  if (!saved || saved.version !== 1) throw new TypeError('Formato do cálculo salvo inválido.');
  return {
    rows: normalizeRows(saved.rows),
    realLength: lengthText(saved.realLength ?? '0'),
    material: saved.material === 'Metal' ? 'Metal' : 'PVC',
    diameterId: DIAMETERS.some((d) => d.id === saved.diameterId) ? saved.diameterId : 'd075',
    unit: saved.unit === 'mm' ? 'mm' : 'in',
    projectName: typeof saved.projectName === 'string' ? saved.projectName.slice(0, 100) : '',
    projectAuthor: typeof saved.projectAuthor === 'string' ? saved.projectAuthor.slice(0, 150) : '',
    example: saved.example === true,
  };
}

export function createProjectSnapshot(state, lastValidRealLength = '0') {
  let realLength;
  try {
    realLength = lengthText(state.realLength);
  } catch {
    realLength = lengthText(lastValidRealLength);
  }
  return { ...state, rows: normalizeRows(state.rows), realLength, version: 1 };
}

export function createRowId() {
  return globalThis.crypto?.randomUUID?.() || `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function exampleRows() {
  // Plan1 rows for the supplied 3/4" exercise, independent of display names.
  return [
    [44, 1],
    [2, 5],
    [54, 2],
  ].map(([sourceRow, quantity]) => ({
    id: createRowId(),
    fittingId: `fitting-${sourceRow}`,
    diameterId: 'd075',
    quantity,
  }));
}
