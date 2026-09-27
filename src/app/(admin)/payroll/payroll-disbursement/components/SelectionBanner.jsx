'use client'

import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatCurrency } from '@/utils/numberFormatter'

/**
 * What is ticked, across every page, and the way to widen it to everyone matching.
 *
 * When the whole page is ticked and more rows match than the page shows, it offers "Select
 * all N matching" — the way to pick a batch bigger than one page without paging through it.
 */
const SelectionBanner = ({ selection, totalMatching = 0, pageSize = 0, children }) => {
  const { count } = selection
  const amount = selection.rows.reduce((sum, row) => sum + (parseFloat(row.outstanding) || 0), 0)
  const allMatching = count > 0 && count >= totalMatching
  const offerAll = selection.pageAllSelected && !allMatching && totalMatching > pageSize

  return (
    <div className="d-flex align-items-center gap-2 flex-wrap w-100">
      <span className="d-inline-flex align-items-center gap-2 rounded-pill px-3 py-1 bg-primary-subtle text-primary fs-13">
        <IconifyIcon icon="solar:checklist-minimalistic-broken" />
        <strong>{count}</strong> selected{allMatching && totalMatching > 0 ? ' — everyone matching' : ''}
        <span className="text-body">·</span>
        <span className="font-monospace fw-semibold">{formatCurrency(amount)}</span> owed
      </span>
      {offerAll && (
        <AppButton size="sm" variant="link" className="px-1" loading={selection.loadingAll}
          onClick={selection.selectAllMatching}>
          Select all {totalMatching} matching
        </AppButton>
      )}
      {count > 0 && (
        <AppButton size="sm" variant="link" className="px-1 text-muted" onClick={selection.clear}>
          Clear
        </AppButton>
      )}
      <div className="ms-auto d-flex align-items-center gap-2">{children}</div>
    </div>
  )
}

export default SelectionBanner
