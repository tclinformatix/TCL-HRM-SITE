'use client'

import { memo } from 'react'
import AppButton from '@/components/ui/AppButton'
import { formatTaka } from '../utils/formatters'

/**
 * Floating tray for selection mode on the Daily Site tab. It stays put while the user
 * scrolls through long project cards, and always shows what the delete will remove
 * (lines, projects, taka) before they commit to it.
 */
const BulkDeleteBar = ({ count, projects, amount, total, onSelectAll, onClear, onExit, onDelete }) => (
  <div className="rs-bulk-bar" role="region" aria-label="Bulk actions">
    <div className="rs-bulk-bar__count" aria-live="polite">
      <span key={count} className="rs-bulk-bar__number">{count}</span>
      <div className="d-flex flex-column lh-sm">
        <span className="fw-semibold">{count === 1 ? 'line selected' : 'lines selected'}</span>
        <span className="small text-muted">
          {count ? `${projects} project${projects === 1 ? '' : 's'} · ${formatTaka(amount)}` : 'Tick rows, or a section header'}
        </span>
      </div>
    </div>
    <div className="rs-bulk-bar__actions">
      <AppButton variant="link" size="sm" className="text-muted" onClick={onExit}>
        Cancel
      </AppButton>
      {count > 0 ? (
        <AppButton variant="soft-secondary" size="sm" icon="solar:eraser-linear" onClick={onClear}>
          Clear
        </AppButton>
      ) : (
        <AppButton variant="soft-secondary" size="sm" icon="solar:checklist-minimalistic-linear" onClick={onSelectAll} disabled={!total}>
          Select all {total}
        </AppButton>
      )}
      <AppButton variant="danger" size="sm" icon="solar:trash-bin-minimalistic-bold" onClick={onDelete} disabled={!count}>
        Delete{count ? ` ${count}` : ''}
      </AppButton>
    </div>
  </div>
)

export default memo(BulkDeleteBar)
