// One place for the summarizer's number formats (the tabs used to carry four copies).

const amountFormat = new Intl.NumberFormat('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const quantityFormat = new Intl.NumberFormat('en-BD', { maximumFractionDigits: 3 })

export const formatAmount = (amount) => amountFormat.format(Number(amount) || 0)

export const formatTaka = (amount) => `৳${formatAmount(amount)}`

export const formatQuantity = (quantity) => quantityFormat.format(Number(quantity) || 0)

/** 95 -> "1m 35s", 12 -> "12s" */
export const formatDuration = (seconds) => {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const minutes = Math.floor(total / 60)
  return minutes ? `${minutes}m ${String(total % 60).padStart(2, '0')}s` : `${total}s`
}
