import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import formatDate from '@/utils/formatDate'

export const useResourceSkillTableConfig = ({ can, onEdit, onDelete, onHistory }) => {
  const columns = useMemo(
    () => [
      {
        key: 'skill_name',
        label: 'Skill',
        underlineOnHover: true,
        render: (v, r) => <span className="fw-medium text-dark fs-13">{r.skill_name || r.name || '—'}</span>,
      },
      {
        key: 'skill_category',
        label: 'Category',
        render: (v, r) => <span className="text-dark fs-13">{r.skill_category || r.category || '—'}</span>,
      },
      {
        key: 'proficiency',
        label: 'Proficiency',
        align: 'center',
        render: (v, r) => (
          <>
            <Badge bg="info" className="text-capitalize">
              {r.proficiency}
            </Badge>
            {r.proficiency_score != null && (
              <span className="text-muted small ms-1">({r.proficiency_score})</span>
            )}
          </>
        ),
      },
      {
        key: 'certified',
        label: 'Certified',
        align: 'center',
        render: (v, r) =>
          r.certified ? (
            <Badge bg="success">
              Yes{r.certified_until ? ` · ${formatDate(r.certified_until)}` : ''}
            </Badge>
          ) : (
            '—'
          ),
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: () => can.update,
        onClick: onEdit,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.update,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => can.auditView ?? true,
        onClick: onHistory,
      },
    ],
    [can.update, can.auditView, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useResourceSkillTableConfig
