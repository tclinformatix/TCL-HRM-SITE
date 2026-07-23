const getSafeNumber = (value) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export const formatNumber = (value, options = {}) => {
  const { locale = 'en-US', minimumFractionDigits = 3, maximumFractionDigits = 3 } = options

  return new Intl.NumberFormat(locale, {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(getSafeNumber(value))
}

export const formatAmount = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })

export const formatCurrency = (amount) => {
  if (amount === undefined || amount === null || amount === '') return '৳0.00'
  return `৳${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export const ceilTo3Decimals = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.ceil(parsed * 1000) / 1000 : 0;
};

export const formatCeil3Decimals = (value) => {
  return formatNumber(ceilTo3Decimals(value), { minimumFractionDigits: 3, maximumFractionDigits: 3 });
};
