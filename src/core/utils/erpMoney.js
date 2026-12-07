/**
 * erpMoney — Exact Fixed-Point Financial Arithmetic Engine (BigInt)
 *
 * Eliminates IEEE-754 floating-point drift across PO, Sales, Inventory,
 * BOQ/Budget, Production, and Accounting document calculations.
 *
 * Internally operates at configurable decimal scale (default 4 decimal places: 10^4)
 * with deterministic half-away-from-zero rounding to requested display/posting precision.
 */

const DEFAULT_SCALE = 4;

function pow10(n) {
  let result = 1n;
  for (let i = 0; i < n; i += 1) result *= 10n;
  return result;
}

/**
 * Parses a numeric/string input into BigInt fixed-point integer units at `scale` decimals.
 * Invalid, null, undefined, or empty inputs return `0n`.
 */
export function toUnits(value, scale = DEFAULT_SCALE) {
  if (value === null || value === undefined || value === '') return 0n;
  if (typeof value === 'bigint') return value;

  let str = typeof value === 'number'
    ? (Number.isFinite(value) ? value.toFixed(scale + 4) : '0')
    : String(value).replace(/,/g, '').trim();

  if (!str) return 0n;

  // Handle scientific notation strings (e.g. "1e-5")
  if (/[eE]/.test(str)) {
    const num = Number(str);
    if (!Number.isFinite(num)) return 0n;
    str = num.toFixed(scale + 4);
  }

  let negative = false;
  if (str.startsWith('-')) {
    negative = true;
    str = str.slice(1);
  } else if (str.startsWith('+')) {
    str = str.slice(1);
  }

  if (!/^\d+(\.\d+)?$/.test(str)) return 0n;

  const [wholePart, fracPart = ''] = str.split('.');
  const paddedFrac = fracPart.padEnd(scale + 1, '0');
  const mainFrac = paddedFrac.slice(0, scale);
  const roundDigit = Number(paddedFrac[scale] || '0');

  let units = BigInt(wholePart || '0') * pow10(scale) + BigInt(mainFrac || '0');
  if (roundDigit >= 5) {
    units += 1n;
  }

  return negative ? -units : units;
}

/**
 * Scales a BigInt unit count from `fromScale` to `toScale` with half-away-from-zero rounding.
 */
function rescaleUnits(units, fromScale, toScale) {
  if (fromScale === toScale) return units;
  if (toScale > fromScale) {
    return units * pow10(toScale - fromScale);
  }
  const diff = fromScale - toScale;
  const divisor = pow10(diff);
  const negative = units < 0n;
  const abs = negative ? -units : units;
  const quotient = abs / divisor;
  const remainder = abs % divisor;
  const rounded = remainder * 2n >= divisor ? quotient + 1n : quotient;
  return negative ? -rounded : rounded;
}

/**
 * Converts BigInt units at `scale` into a fixed decimal string with `decimals` places.
 */
export function toDecimalString(units, decimals = 2, scale = DEFAULT_SCALE) {
  const scaled = rescaleUnits(units, scale, decimals);
  const negative = scaled < 0n;
  const abs = negative ? -scaled : scaled;
  const factor = pow10(decimals);

  if (decimals === 0) {
    return `${negative && abs !== 0n ? '-' : ''}${abs.toString()}`;
  }

  const whole = abs / factor;
  const frac = (abs % factor).toString().padStart(decimals, '0');
  return `${negative && abs !== 0n ? '-' : ''}${whole.toString()}.${frac}`;
}

/**
 * Converts BigInt units at `scale` back into a JavaScript Number rounded to `decimals`.
 */
export function fromUnits(units, decimals = 2, scale = DEFAULT_SCALE) {
  return Number(toDecimalString(units, decimals, scale));
}

/**
 * Rounds any numeric/string value cleanly to `decimals` (default 2) using BigInt half-up rounding.
 */
export function roundMoney(value, decimals = 2) {
  const scale = Math.max(DEFAULT_SCALE, decimals + 2);
  return fromUnits(toUnits(value, scale), decimals, scale);
}

/**
 * Exact decimal addition.
 */
export function addMoney(a, b, decimals = 2) {
  const scale = Math.max(DEFAULT_SCALE, decimals + 2);
  const sum = toUnits(a, scale) + toUnits(b, scale);
  return fromUnits(sum, decimals, scale);
}

/**
 * Exact decimal subtraction (`a - b`).
 */
export function subMoney(a, b, decimals = 2) {
  const scale = Math.max(DEFAULT_SCALE, decimals + 2);
  const diff = toUnits(a, scale) - toUnits(b, scale);
  return fromUnits(diff, decimals, scale);
}

/**
 * Exact decimal multiplication (`a * b`).
 */
export function mulMoney(a, b, decimals = 2) {
  const scale = Math.max(DEFAULT_SCALE, decimals + 2);
  const prod = toUnits(a, scale) * toUnits(b, scale);
  return fromUnits(prod, decimals, scale * 2);
}

/**
 * Exact decimal division (`a / b`). Returns 0 when divisor is 0.
 */
export function divMoney(a, b, decimals = 2) {
  const scale = Math.max(DEFAULT_SCALE, decimals + 2);
  const divisor = toUnits(b, scale);
  if (divisor === 0n) return 0;
  const dividend = toUnits(a, scale) * pow10(scale);
  const negative = (dividend < 0n) !== (divisor < 0n);
  const absDiv = dividend < 0n ? -dividend : dividend;
  const absBy = divisor < 0n ? -divisor : divisor;
  const quotient = absDiv / absBy;
  const rem = absDiv % absBy;
  const rounded = rem * 2n >= absBy ? quotient + 1n : quotient;
  return fromUnits(negative ? -rounded : rounded, decimals, scale);
}

/**
 * Exact percentage calculation (`base * pct / 100`).
 */
export function percentOf(base, pct, decimals = 2) {
  const scale = Math.max(DEFAULT_SCALE, decimals + 2);
  const prod = toUnits(base, scale) * toUnits(pct, scale);
  // Divide by 100 (adds 2 to scale)
  return fromUnits(prod, decimals, scale * 2 + 2);
}

/**
 * Sums an array of numbers/strings (or objects via optional selector) without float drift.
 */
export function sumMoney(values = [], decimals = 2, selector = null) {
  if (!Array.isArray(values) || values.length === 0) return 0;
  const scale = Math.max(DEFAULT_SCALE, decimals + 2);
  let acc = 0n;
  for (const item of values) {
    const v = typeof selector === 'function' ? selector(item) : item;
    acc += toUnits(v, scale);
  }
  return fromUnits(acc, decimals, scale);
}

/**
 * Standard commercial line-item waterfall calculation:
 *   gross = qty * unitPrice
 *   discount = discountAmount || (gross * discountPct / 100)
 *   net = max(0, gross - discount)
 *   tax = net * (taxPct || vatPct) / 100
 *   ait = net * aitPct / 100
 *   total = net + tax - ait (or net + tax when ait is withholding tracked separately)
 */
export function computeLineTotal({
  quantity = 0,
  unitPrice = 0,
  discountPct = 0,
  discountAmount = null,
  taxPct = 0,
  vatPct = 0,
  aitPct = 0,
  deductAit = false,
  decimals = 2,
} = {}) {
  const gross = mulMoney(quantity, unitPrice, decimals);
  const discount =
    discountAmount !== null && discountAmount !== undefined && discountAmount !== ''
      ? roundMoney(discountAmount, decimals)
      : percentOf(gross, discountPct, decimals);
  const net = Math.max(0, subMoney(gross, discount, decimals));
  const effectiveTaxPct = Number(taxPct || 0) || Number(vatPct || 0);
  const tax = percentOf(net, effectiveTaxPct, decimals);
  const ait = percentOf(net, aitPct, decimals);
  const grossWithTax = addMoney(net, tax, decimals);
  const total = deductAit ? subMoney(grossWithTax, ait, decimals) : grossWithTax;

  return {
    gross,
    discount,
    net,
    tax,
    vat: tax,
    ait,
    total,
  };
}

/**
 * Aggregates line totals plus optional document-level adjustments (e.g. freight, rounding, discount).
 */
export function computeDocumentTotals(lines = [], adjustments = [], { decimals = 2 } = {}) {
  const computedLines = (lines || []).map((line) =>
    line && typeof line.net === 'number' && typeof line.total === 'number'
      ? line
      : computeLineTotal({
          quantity: line?.quantity ?? line?.qty ?? 0,
          unitPrice: line?.unit_price ?? line?.unitPrice ?? line?.rate ?? 0,
          discountPct: line?.discount_pct ?? line?.discountPct ?? line?.discount_percent ?? 0,
          discountAmount: line?.discount_amount ?? line?.discountAmount ?? null,
          taxPct: line?.tax_pct ?? line?.taxPct ?? line?.tax_rate ?? 0,
          vatPct: line?.vat_pct ?? line?.vatPct ?? line?.vat_rate ?? 0,
          aitPct: line?.ait_pct ?? line?.aitPct ?? 0,
          deductAit: Boolean(line?.deductAit),
          decimals,
        })
  );

  const subtotal = sumMoney(computedLines, decimals, (l) => l.gross ?? l.net ?? 0);
  const discountTotal = sumMoney(computedLines, decimals, (l) => l.discount ?? 0);
  const netTotal = sumMoney(computedLines, decimals, (l) => l.net ?? 0);
  const taxTotal = sumMoney(computedLines, decimals, (l) => l.tax ?? l.vat ?? 0);
  const aitTotal = sumMoney(computedLines, decimals, (l) => l.ait ?? 0);
  const linesGrandTotal = sumMoney(computedLines, decimals, (l) => l.total ?? 0);
  const adjustmentTotal = sumMoney(adjustments || [], decimals, (adj) => {
    if (typeof adj === 'number' || typeof adj === 'string') return adj;
    const amt = adj?.amount ?? 0;
    const sign = String(adj?.type || adj?.direction || '').toUpperCase() === 'DEDUCT' ? -1 : 1;
    return sign < 0 ? -Math.abs(Number(amt) || 0) : amt;
  });

  const grandTotal = addMoney(linesGrandTotal, adjustmentTotal, decimals);

  return {
    subtotal,
    discountTotal,
    netTotal,
    taxTotal,
    aitTotal,
    adjustmentTotal,
    grandTotal,
  };
}

/**
 * Checks whether Debit and Credit totals balance within an optional tolerance (default exact 0).
 */
export function isBalanced(debitTotal, creditTotal, { tolerance = 0, decimals = 2 } = {}) {
  const diff = Math.abs(subMoney(debitTotal, creditTotal, decimals));
  return diff <= Math.abs(Number(tolerance) || 0);
}

export const erpMoney = {
  toUnits,
  fromUnits,
  toDecimalString,
  round: roundMoney,
  add: addMoney,
  sub: subMoney,
  mul: mulMoney,
  div: divMoney,
  percentOf,
  sum: sumMoney,
  computeLineTotal,
  computeDocumentTotals,
  isBalanced,
};

export default erpMoney;
