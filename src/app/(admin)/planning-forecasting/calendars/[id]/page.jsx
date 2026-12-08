'use client'

import { useMemo } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { CrudDetailsPage, CrudTabs } from '@/core'
import { calendarApi } from '../utils/calendarApi'
import { CALENDAR_CONFIG } from '../config/module.config'
import { CALENDAR_DETAIL_CONFIG } from '../config/detail.config'
import { buildCalendarFormConfig } from '../config/form.config'
import WorkingDaysProbeCard from './components/WorkingDaysProbeCard'
import WeeklyTemplateTab from './components/WeeklyTemplateTab'
import CalendarHolidaysTab from './components/CalendarHolidaysTab'
import CalendarShiftsTab from './components/CalendarShiftsTab'

const CALENDAR_TABS = [
  {
    key: 'weekly',
    label: 'Weekly Template',
    icon: 'solar:calendar-mark-broken',
    badge: (rec) =>
      rec?.workdays?.filter((w) => w.is_working)?.length ?? rec?.workday_count ?? 0,
    component: WeeklyTemplateTab,
  },
  {
    key: 'holidays',
    label: 'Holidays',
    icon: 'solar:confetti-broken',
    badge: (rec) => rec?.holidays?.length ?? rec?.holiday_count ?? 0,
    component: CalendarHolidaysTab,
  },
  {
    key: 'shifts',
    label: 'Shifts',
    icon: 'solar:clock-circle-broken',
    badge: (rec) => rec?.shifts?.length ?? 0,
    component: CalendarShiftsTab,
  },
]

export default function CalendarDetailPage() {
  const { id } = useParams()
  const searchParams = useSearchParams()
  const urlCompany = searchParams.get('company_id') || ''

  const detailConfig = useMemo(
    () => ({
      ...CALENDAR_DETAIL_CONFIG,
      fallbackUrl: urlCompany
        ? `/planning-forecasting/calendars?company_id=${encodeURIComponent(urlCompany)}`
        : '/planning-forecasting/calendars',
    }),
    [urlCompany]
  )

  const formConfig = useMemo(
    () => buildCalendarFormConfig({ defaultCompanyId: urlCompany }),
    [urlCompany]
  )

  return (
    <CrudDetailsPage
      config={CALENDAR_CONFIG}
      detailConfig={detailConfig}
      api={calendarApi}
      recordId={id}
      formConfig={formConfig}
      afterSections={({ record, can, reload }) => {
        if (!record) return null
        return (
          <div className="mt-3">
            <WorkingDaysProbeCard calendarId={id} />
            <CrudTabs
              tabs={CALENDAR_TABS}
              tabKey="tab"
              defaultTab="weekly"
              can={can}
              record={record}
              reload={reload}
            />
          </div>
        )
      }}
    />
  )
}
