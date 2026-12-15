import { useMemo } from 'react'
import {
  AppBadge,
  defineColumn,
  makeBooleanColumn,
  makeQuantityColumn,
  makeTextColumn,
  smartHumanizeLabel,
} from '@/core'

export const useCalendarTableConfig = () => {
  const columns = useMemo(
    () => [
      makeTextColumn({
        key: 'name',
        label: 'Name',
        weight: 'semibold',
        underlineOnHover: true,
        whiteSpace: 'normal',
        width: 240,
      }),
      defineColumn({
        key: 'calendar_type',
        label: 'Type',
        align: 'center',
        render: (v) => (
          <AppBadge variant="secondary" size="sm" className="text-capitalize font-monospace">
            {v ? smartHumanizeLabel(v) : '—'}
          </AppBadge>
        ),
      }),
      makeBooleanColumn({
        key: 'is_default',
        label: 'Default',
        falseVariant: 'danger',
        pill: false,
      }),
      makeTextColumn({
        key: 'timezone',
        label: 'Timezone',
      }),
      makeQuantityColumn({
        key: 'workday_count',
        label: 'Workdays',
        align: 'center',
        decimals: 0,
        nullDisplay: '0',
        weight: 'normal',
      }),
      makeQuantityColumn({
        key: 'holiday_count',
        label: 'Holidays',
        align: 'center',
        decimals: 0,
        nullDisplay: '0',
        weight: 'normal',
      }),
    ],
    []
  )

  return { columns, searchPlaceholder: 'Search calendars by name...' }
}

export default useCalendarTableConfig
