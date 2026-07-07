import { useMemo } from 'react'
import StatusBadge from '@/components/planning/StatusBadge'
import formatDate from '@/utils/formatDate'

export const useActionItemTableConfig = ({
  can,
  stakeholderUtils,
  risks,
  issues,
  onView,
  onEdit,
  onDelete,
  onHistory
}) => {
  const columns = useMemo(
    () => [
      {
        key: 'description',
        label: 'Description',
        whiteSpace: 'normal',
        render: (val) => <span className="fw-medium text-dark text-wrap text-break">{val || '—'}</span>
      },
      {
        key: 'owner',
        label: 'Owner',
        render: (val) => {
          if (!val || !stakeholderUtils?.employee) return '—'
          const emp = stakeholderUtils.employee.find((e) => String(e.employee_id) === String(val))
          return emp ? `${emp.employee_full_name} (${emp.employee_id})` : val
        }
      },
      {
        key: 'due_date',
        label: 'Due Date',
        render: (val) => (val ? formatDate(val) : '—')
      },
      {
        key: 'status',
        label: 'Status',
        render: (val) => <StatusBadge value={val} />
      },
      {
        key: 'linked_item',
        label: 'Linked Asset',
        render: (_, row) => {
          const linkedRiskObj = risks.find((rk) => String(rk.id) === String(row.linked_risk))
          if (linkedRiskObj) return `Risk: ${linkedRiskObj.title}`

          const linkedIssueObj = issues.find((is) => String(is.id) === String(row.linked_issue))
          if (linkedIssueObj) return `Issue: ${linkedIssueObj.title}`

          return '—'
        }
      }
    ],
    [stakeholderUtils, risks, issues]
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        visible: can?.view,
        onClick: onView
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-secondary',
        visible: can?.update,
        onClick: onEdit
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: can?.delete,
        onClick: onDelete
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can?.auditView,
        onClick: onHistory
      }
    ],
    [can?.view, can?.update, can?.delete, can?.auditView, onView, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useActionItemTableConfig
