const getSafeNumber = (value) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export const formatNumber = (value, options = {}) => {
  const { locale = 'en-US', minimumFractionDigits = 3, maximumFractionDigits = 3 } = options

  // The minimum defaults to 3, so passing only `{ maximumFractionDigits: 0 }` —
  // the natural way to ask for a whole number — leaves min > max, and Intl
  // throws "maximumFractionDigits value is out of range", taking the page with
  // it. Honour the caller's explicit maximum instead of blowing up.
  const safeMinimum = Math.min(minimumFractionDigits, maximumFractionDigits)

  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: safeMinimum,
    maximumFractionDigits,
  }).format(getSafeNumber(value))
}

export const formatAmount = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })

// Money, not quantity.
//
// `formatAmount` is the ERP's 3-decimal format, which is right for quantities
// (inventory issues part-units) and wrong for currency: a contract renders as
// "133,338,106.040 BDT", where the third decimal is a thousandth of a taka and
// exists only because the column shares a helper with stock counts. This is the
// same function at 2 places, so the two uses can diverge without a sweep
// through 500-odd call sites.
export const formatMoney = (value) => formatNumber(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const formatCurrency = (amount) => {
  if (amount === undefined || amount === null || amount === '') return '৳0.00'
  const val = Math.max(0, parseFloat(amount));
  return `৳${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export const ceilTo3Decimals = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  // Trim binary float noise before ceiling: 2.007 * 1000 is 2007.0000000000002, which a
  // bare Math.ceil turned into 2.008 — about 1 in 100 three-decimal amounts were saved one
  // thousandth too high. Genuine extra decimals (2.0071) still round up.
  return Math.ceil(Number((parsed * 1000).toFixed(6))) / 1000;
};

export const formatCeil3Decimals = (value) => {
  return formatNumber(ceilTo3Decimals(value), { minimumFractionDigits: 3, maximumFractionDigits: 3 });
};
