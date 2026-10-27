import { formatMoney } from '@/utils/numberFormatter'

export const CUSTOMER_TYPES = [
  { value: 'COMPANY', label: 'Company' },
  { value: 'INDIVIDUAL', label: 'Individual' },
  { value: 'GOVERNMENT', label: 'Government / Public body' },
  { value: 'INTERCOMPANY', label: 'Sister concern (inter-company)' },
  { value: 'WALK_IN', label: 'Walk-in / Cash customer' },
]

export const ADDRESS_TYPES = [
  { value: 'BILLING', label: 'Billing' },
  { value: 'SHIPPING', label: 'Shipping' },
  { value: 'SITE', label: 'Delivery site' },
]

export const STATUS_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
]

export const HOLD_OPTIONS = [
  { value: 'true', label: 'On credit hold' },
  { value: 'false', label: 'Not on hold' },
]

export const typeLabel = (value) => CUSTOMER_TYPES.find((t) => t.value === value)?.label || value

/** Amounts owed read positive; money we hold for the customer reads as a credit. */
export const balanceText = (value) => {
  const n = Number(value || 0)
  if (n === 0) return '0.00'
  return n > 0 ? formatMoney(n) : `${formatMoney(-n)} Cr`
}

export const money = (value) => formatMoney(Number(value || 0))

/** "Net 30", "50% now, 50% at 60 days", "2/10 net 30". */
export const describeTerm = (term) => {
  if (term.installments?.length) {
    return term.installments.map((i) => `${Number(i.percent)}% at ${i.due_days}d`).join(', ')
  }
  const base = Number(term.due_days) === 0 ? 'Due on invoice' : `Net ${term.due_days}`
  return Number(term.discount_percent) > 0 ? `${Number(term.discount_percent)}/${term.discount_days} ${base.toLowerCase()}` : base
}
