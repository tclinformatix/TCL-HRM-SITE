const getSafeNumber = (value) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export const formatNumber = (value, options = {}) => {
  const { locale = 'en-US', minimumFractionDigits = 2, maximumFractionDigits = 2 } = options

  return new Intl.NumberFormat(locale, {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(getSafeNumber(value))
}

export const formatAmount = (value) => formatNumber(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
