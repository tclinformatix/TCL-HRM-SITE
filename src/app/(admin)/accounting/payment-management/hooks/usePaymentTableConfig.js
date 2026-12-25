'use client'

import { useMemo } from 'react'
import {
  defineColumn,
  makeBadgeColumn,
  makeCodeColumn,
  makeCurrencyColumn,
  makeDateColumn,
  makeStatusColumn,
} from '@/core'

/**
 * Column + row-action config for the payment register (SmartTableSection / TableView).
 * Lifecycle transitions (submit/release/post/cancel/reverse) live on the detail page
 * where their confirmation modals are hosted; the row exposes view (row click) + history.
 */
export const usePaymentTableConfig = ({ onHistory } = {}) => {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'payment_no',
        label: 'Payment No',
        asBadge: false,
        copyable: true,
        underlineOnHover: true,
      }),
      makeBadgeColumn({
        key: 'payment_type',
        label: 'Type',
        align: 'start',
        variant: 'secondary',
        displayKey: 'payment_type_display',
      }),
      defineColumn({
        key: 'payee_name',
        label: 'Payee',
        getValue: (row, val) => val || row?.supplier_name,
        render: (val) => val || '—',
      }),
      makeCodeColumn({
        key: 'bank_account_number',
        label: 'Bank A/C',
        asBadge: false,
        copyable: false,
      }),
      makeCurrencyColumn({
        key: 'amount',
        label: 'Amount',
        symbol: null,
        currencyKey: 'currency_code',
        allowNegative: true,
      }),
      makeDateColumn({
        key: 'payment_date',
        label: 'Date',
      }),
      makeStatusColumn(),
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'history',
        onClick: (row) => onHistory?.(row),
      },
    ],
    [onHistory]
  )

  return {
    columns,
    actions,
  }
}

export default usePaymentTableConfig
