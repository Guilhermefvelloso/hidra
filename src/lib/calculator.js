import { DIAMETERS, FITTINGS } from '../data/catalog.js';

const fittingById = new Map(FITTINGS.map((fitting) => [fitting.id, fitting]));
const diameterById = new Map(DIAMETERS.map((diameter) => [diameter.id, diameter]));

/** Parse a plain decimal value; locale thousands separators are intentionally unsupported. */
export function parseDecimal(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new RangeError('Informe um número finito.');
    return value;
  }
  if (typeof value !== 'string' || !/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(value.trim())) {
    throw new TypeError('Informe um número, usando vírgula ou ponto como separador decimal.');
  }
  const result = Number(value.trim().replace(',', '.'));
  if (!Number.isFinite(result)) throw new RangeError('Informe um número finito.');
  return result;
}

/** Diameter IDs remain identical when the interface changes its display unit. */
export function getUnitLength(fittingId, diameterId) {
  const fitting = fittingById.get(fittingId);
  if (!fitting) throw new RangeError('Componente ou combinação de material não encontrado na tabela.');
  if (!diameterById.has(diameterId)) throw new RangeError('Diâmetro não encontrado na tabela.');
  const value = fitting.values[diameterId];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new RangeError('Comprimento equivalente indisponível para este componente e diâmetro.');
  }
  return value;
}

export const MAX_QUANTITY = 9999;

export function parseQuantity(value) {
  if (typeof value === 'string' && !/^[+]?\d+(?:[.,]0*)?$/.test(value.trim())) {
    throw new RangeError('Informe uma quantidade inteira de 1 a 9.999.');
  }
  const quantity = parseDecimal(value);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    throw new RangeError('Informe uma quantidade inteira de 1 a 9.999.');
  }
  return quantity;
}

export function parseRealLength(value) {
  const length = typeof value === 'string' && !value.trim() ? 0 : parseDecimal(value);
  if (length < 0) throw new RangeError('O comprimento real não pode ser negativo.');
  if (length * 100 > Number.MAX_SAFE_INTEGER) throw new RangeError('Comprimento acima do limite numérico.');
  return length || 0;
}

// Every source value has at most two decimal places. Fail instead of rounding
// a future, more precise catalog silently.
function centimeters(meters) {
  const cm = Math.round(meters * 100);
  if (!Number.isSafeInteger(cm) || cm / 100 !== meters) {
    throw new RangeError('Precisão do catálogo incompatível com a escala em centímetros.');
  }
  return cm;
}

// Add using the decimal scale of the real length, including sub-centimetre
// digits. For example, 1.20 + 0.005 must reach Intl as 1.205.
function addCentimeters(length, cm) {
  if (!cm) return length;
  const [mantissa, exponent = '0'] = String(length).split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  const places = fraction.length - Number(exponent);
  const scale = Math.max(2, places);
  const real = BigInt(whole + fraction) * 10n ** BigInt(scale - places);
  const equivalent = BigInt(cm) * 10n ** BigInt(scale - 2);
  return Number(String(real + equivalent) + 'e-' + scale);
}

/**
 * Equivalent length in metres: Le = sum(quantity × table lookup).
 * Real pipe length is supplied separately; no flow or pressure loss is inferred.
 * Rows are not merged or mutated. Every accessory retains its source traceability.
 */
export function calculateSystem(rows, realLength = 0) {
  if (!Array.isArray(rows)) throw new TypeError('A lista de componentes é inválida.');
  const length = parseRealLength(realLength);
  let totalQuantity = 0;
  let totalCm = 0;

  const items = rows.map((row) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new TypeError('Um componente da lista é inválido.');
    }
    const unitLength = getUnitLength(row.fittingId, row.diameterId);
    const fitting = fittingById.get(row.fittingId);
    const diameter = diameterById.get(row.diameterId);
    if (fitting.straight) throw new RangeError('Informe tubos retos no campo de comprimento real.');
    const quantity = parseQuantity(row.quantity);
    const subtotalCm = quantity * centimeters(unitLength);
    const subtotal = subtotalCm / 100;
    totalCm += subtotalCm;
    totalQuantity += quantity;
    return { ...row, quantity, fitting, diameter, unitLength, subtotal };
  });
  if (!Number.isSafeInteger(totalQuantity) || !Number.isSafeInteger(totalCm)) {
    throw new RangeError('O resultado excede o limite numérico.');
  }
  const totalEquivalent = totalCm / 100;
  const totalLength = addCentimeters(length, totalCm);
  return { items, totalEquivalent, realLength: length, totalLength, totalQuantity };
}

const meterFormats = new Map();

/** Localized display only. Calculations retain full numeric precision. */
export function formatMeters(value, decimals = 2) {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 12) {
    throw new RangeError('O número de casas decimais deve estar entre 0 e 12.');
  }
  if (!meterFormats.has(decimals)) {
    meterFormats.set(
      decimals,
      new Intl.NumberFormat('pt-BR', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }),
    );
  }
  return meterFormats.get(decimals).format(parseDecimal(value));
}
