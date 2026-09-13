import { useMemo } from 'react'
import StatusBadge from '@/components/ui/StatusBadge'

/**
 * Columns and row actions for the Banks table.
 *
 * The row itself and the view action both drill into the bank's accounts —
 * "open this bank" means "show me what it holds". Branches are a separate,
 * explicitly-labelled action, because registering one is an administrative
 * side-task rather than the thing a user came to the row to do.
 */
export const useBankTableConfig = ({ openEdit, onOpenAccounts, onManageBranches, canManageBranches = true, canAddBranches = false }) => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Bank',
        underlineOnHover: true,
        render: (v) => (
          <span className="fw-semibold">
            {v || '—'}
          </span>
        ),
      },
      { key: 'short_name', label: 'Short Name', render: (v) => v || '—' },
      { key: 'swift_code', label: 'SWIFT', render: (v) => <small className="text-muted">{v || '—'}</small> },
      { key: 'country', label: 'Country', render: (v) => v || '—' },
      {
        // Branches are optional, so a bank without any is nudged, never flagged
        // as an error: a muted prompt that opens the same dialog the action
        // column does, and a plain count once there is something to count.
        key: 'branch_count',
        label: 'Branches',
        align: 'center',
        render: (value, record) => {
          const count = Number(value ?? 0)
          if (count > 0) return <span className="badge bg-light text-dark border">{count}</span>
          if (!canAddBranches) return <span className="text-muted">—</span>
          return (
            <button
              type="button"
              className="btn btn-link btn-sm p-0 text-muted text-decoration-none fs-12"
              onClick={(e) => {
                e.stopPropagation()
                onManageBranches?.(record)
              }}>
              + Add
            </button>
          )
        },
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (v, record) => (
          <StatusBadge
            value={v}
            status_display={record?.status_display || record?.status_label}
          />
        ),
      },
    ],
    [onManageBranches, canAddBranches],
  )

  const actions = useMemo(
    () => {
      const rowActions = [
        {
          key: 'view',
          label: 'View Accounts',
          title: 'View this bank\u2019s accounts',
          onClick: onOpenAccounts,
          visible: Boolean(onOpenAccounts),
        },
        {
          key: 'edit',
          onClick: openEdit,
        },
      ]
      if (canManageBranches) {
        rowActions.push({
          key: 'branches',
          label: 'Branches',
          title: canAddBranches ? 'View or add bank branches' : 'View bank branches',
          icon: 'solar:map-point-add-broken',
          variant: 'soft-primary',
          onClick: onManageBranches,
        })
      }
      return rowActions
    },
    [openEdit, onOpenAccounts, onManageBranches, canManageBranches, canAddBranches],
  )

  return { columns, actions }
}
