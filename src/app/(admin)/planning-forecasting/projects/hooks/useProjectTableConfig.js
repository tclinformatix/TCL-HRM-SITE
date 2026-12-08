import { useMemo } from 'react'
import { AppBadge, formatCeil3Decimals, formatDateText } from '@/core'
import EntityLink from '@/components/planning/EntityLink'

export const useProjectTableConfig = ({ onView } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'project_name',
        label: 'Project',
        underlineOnHover: true,
        whiteSpace: 'normal',
        width: 280,
        render: (value, row) => (
          <div className="d-flex flex-column">
            <EntityLink
              type="project"
              id={row.project_code}
              label={value || row.project_code}
              plain
            />
            <small className="text-muted font-monospace">{row.project_code}</small>
          </div>
        ),
      },
      {
        key: 'project_type_name',
        label: 'Type',
        align: 'center',
        width: 145,
        render: (value) => (
          <AppBadge variant="secondary" size="sm" className="font-monospace">
            {value || '—'}
          </AppBadge>
        ),
      },
      {
        key: 'manager_name',
        label: 'Manager',
        width: 180,
        render: (value) => <span className="text-dark fs-13">{value || '—'}</span>,
      },
      {
        key: 'location_name',
        label: 'Location',
        width: 150,
        render: (value) => <span className="text-dark fs-13">{value || '—'}</span>,
      },
      {
        key: 'project_value',
        label: 'Value',
        align: 'end',
        width: 140,
        render: (value) => (
          <span className="font-monospace fs-13 text-dark">
            {value !== null && value !== undefined ? formatCeil3Decimals(value) : '—'}
          </span>
        ),
      },
      {
        key: 'works_count',
        label: 'Works',
        align: 'center',
        width: 80,
        render: (value) => <span className="font-monospace fs-13 text-dark">{value ?? 0}</span>,
      },
      {
        key: 'created_at',
        label: 'Created At',
        align: 'center',
        width: 130,
        render: (value) => (
          <span className="fs-13 text-muted">{value ? formatDateText(value) : '—'}</span>
        ),
      },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'open',
        label: 'Open Workspace',
        icon: 'solar:arrow-right-up-broken',
        variant: 'soft-primary',
        permission: 'view',
        onClick: onView,
      },
    ],
    [onView]
  )

  return { columns, actions, searchPlaceholder: 'Search by project code, project name...' }
}

export default useProjectTableConfig
