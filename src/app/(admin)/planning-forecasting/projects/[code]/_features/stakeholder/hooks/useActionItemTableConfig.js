import { useMemo } from 'react'
import { defineColumn, makeDateColumn } from '@/core'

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
      defineColumn({
        key: 'description',
        label: 'Description',
        whiteSpace: 'normal',
        render: (val) => <span className="fw-medium text-dark text-wrap text-break">{val || '—'}</span>
      }),
      defineColumn({
        key: 'owner',
        label: 'Owner',
        render: (val) => {
          if (!val || !stakeholderUtils?.employee) return '—'
          const emp = stakeholderUtils.employee.find((e) => String(e.employee_id) === String(val))
          return emp ? `${emp.employee_full_name} (${emp.employee_id})` : val
        }
      }),
      makeDateColumn({
        key: 'due_date',
        label: 'Due Date',
        tone: 'default',
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
      }),
      defineColumn({
        key: 'linked_item',
        label: 'Linked Asset',
        render: (_, row) => {
          const linkedRiskObj = risks.find((rk) => String(rk.id) === String(row.linked_risk))
          if (linkedRiskObj) return `Risk: ${linkedRiskObj.title}`

          const linkedIssueObj = issues.find((is) => String(is.id) === String(row.linked_issue))
          if (linkedIssueObj) return `Issue: ${linkedIssueObj.title}`

          return '—'
        }
      })
    ],
    [stakeholderUtils, risks, issues]
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView
      },
      {
        key: 'edit',
        onClick: onEdit
      },
      {
        key: 'delete',
        onClick: onDelete
      },
      {
        key: 'history',
        onClick: onHistory
      }
    ],
    [onView, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useActionItemTableConfig
