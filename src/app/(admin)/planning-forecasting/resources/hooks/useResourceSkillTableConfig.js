import { useMemo } from 'react'
import {
  AppBadge,
  defineColumn,
  formatDateText,
  makeTextColumn,
} from '@/core'

export const useResourceSkillTableConfig = ({ onEdit, onDelete, onHistory } = {}) => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'skill_name',
        label: 'Skill',
        weight: 'medium',
        fallbackKeys: ['name'],
        underlineOnHover: true,
      }),
      makeTextColumn({
        key: 'skill_category',
        label: 'Category',
        fallbackKeys: ['category'],
      }),
      defineColumn({
        key: 'proficiency',
        label: 'Proficiency',
        align: 'center',
        render: (_, r) => (
          <>
            <AppBadge variant="info" size="sm" className="text-capitalize">
              {r.proficiency || '—'}
            </AppBadge>
            {r.proficiency_score != null && (
              <span className="text-muted small ms-1">({r.proficiency_score})</span>
            )}
          </>
        ),
      }),
      defineColumn({
        key: 'certified',
        label: 'Certified',
        align: 'center',
        render: (_, r) =>
          r.certified ? (
            <AppBadge variant="success" size="sm">
              Yes{r.certified_until ? ` · ${formatDateText(r.certified_until)}` : ''}
            </AppBadge>
          ) : (
            <span className="text-muted">—</span>
          ),
      }),
    ],
    []
  )

  const actions = useMemo(
    () => [
      ...(onEdit ? [{ key: 'edit', onClick: onEdit }] : []),
      ...(onDelete ? [{ key: 'delete', onClick: onDelete }] : []),
      ...(onHistory ? [{ key: 'history', onClick: onHistory }] : []),
    ],
    [onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useResourceSkillTableConfig
