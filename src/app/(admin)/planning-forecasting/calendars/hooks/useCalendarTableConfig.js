import { useMemo } from 'react'
import { AppBadge, smartHumanizeLabel } from '@/core'

export const useCalendarTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Name',
        underlineOnHover: true,
        whiteSpace: 'normal',
        width: 240,
        render: (v) => <span className="fw-semibold text-dark fs-13">{v || '—'}</span>,
      },
      {
        key: 'calendar_type',
        label: 'Type',
        align: 'center',
        render: (v) => (
          <AppBadge variant="secondary" size="sm" className="text-capitalize font-monospace">
            {v ? smartHumanizeLabel(v) : '—'}
          </AppBadge>
        ),
      },
      {
        key: 'is_default',
        label: 'Default',
        align: 'center',
        render: (v) => (
          <AppBadge variant={v ? 'success' : 'danger'} size="sm">
            {v ? 'Yes' : 'No'}
          </AppBadge>
        ),
      },
      {
        key: 'timezone',
        label: 'Timezone',
        render: (v) => <span className="text-dark fs-13">{v || '—'}</span>,
      },
      {
        key: 'workday_count',
        label: 'Workdays',
        align: 'center',
        render: (v) => <span className="font-monospace fs-13">{v ?? 0}</span>,
      },
      {
        key: 'holiday_count',
        label: 'Holidays',
        align: 'center',
        render: (v) => <span className="font-monospace fs-13">{v ?? 0}</span>,
      },
    ],
    []
  )

  return { columns, searchPlaceholder: 'Search calendars by name...' }
}

export default useCalendarTableConfig
