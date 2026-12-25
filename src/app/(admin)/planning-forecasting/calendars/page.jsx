'use client'

import { useMemo } from 'react'
import { CrudListPage, useCrudList } from '@/core'
import { calendarApi } from './utils/calendarApi'
import { CALENDAR_CONFIG } from './config/module.config'
import { buildCalendarFormConfig } from './config/form.config'
import { useCalendarTableConfig } from './hooks/useCalendarTableConfig'

export default function CalendarsPage() {
  const crud = useCrudList(CALENDAR_CONFIG, calendarApi)
  const { columns } = useCalendarTableConfig()

  const formConfig = useMemo(
    () => buildCalendarFormConfig({ defaultCompanyId: crud.company }),
    [crud.company]
  )

  return (
    <CrudListPage
      config={CALENDAR_CONFIG}
      crud={crud}
      columns={columns}
      formConfig={formConfig}
      createLabel="Create Calendar"
    />
  )
}
