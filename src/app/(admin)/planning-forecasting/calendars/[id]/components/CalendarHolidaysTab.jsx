'use client'

import { useMemo } from 'react'
import {
  AppButton,
  CrudTabTable,
  HistoryViewModal,
  ModelHistoryButton,
  useModal,
} from '@/core'
import { calendarApi } from '../../utils/calendarApi'
import { CALENDAR_HOLIDAYS_TAB } from '../../config/module.config'
import { CALENDAR_HOLIDAY_FORM_CONFIG } from '../../config/form.config'
import { useCalendarDetailsTableConfig } from '../../hooks/useCalendarDetailsTableConfig'
import ImportHolidaysModal from './ImportHolidaysModal'

export default function CalendarHolidaysTab({ record, can = {}, reload }) {
  const calendarId = record?.id
  const holidays = useMemo(() => record?.holidays || [], [record?.holidays])
  const importModal = useModal()
  const modelHistoryModal = useModal()
  const { holidayColumns } = useCalendarDetailsTableConfig()

  const tabCan = useMemo(
    () => ({
      ...can,
      create: Boolean(can?.update || can?.create),
    }),
    [can]
  )

  const holidaysFingerprint = useMemo(
    () => holidays.map((h) => `${h.id}:${h.date}:${h.name}`).join('|'),
    [holidays]
  )

  const filterParams = useMemo(
    () => ({ _rev: holidaysFingerprint }),
    [holidaysFingerprint]
  )

  const tabApi = useMemo(
    () => ({
      get: async () => holidays,
      create: ({ calendar_id, company_id, ...payload }) =>
        calendarApi.createHoliday(calendarId, payload),
      delete: (holidayId) => calendarApi.deleteHoliday(calendarId, holidayId),
      getHistory: (holidayId) => calendarApi.holidayHistory(holidayId),
    }),
    [calendarId, holidays]
  )

  const canModelHistory = Boolean(can?.auditViewModel || can?.auditView)

  return (
    <>
      <CrudTabTable
        config={CALENDAR_HOLIDAYS_TAB}
        api={tabApi}
        parentRecord={record}
        columns={holidayColumns}
        can={tabCan}
        formConfig={CALENDAR_HOLIDAY_FORM_CONFIG}
        filterParams={filterParams}
        onMutationSuccess={reload}
        colProps={false}
        headerActions={
          <>
            {can?.update && (
              <AppButton
                variant="soft-info"
                size="sm"
                icon="solar:import-broken"
                onClick={importModal.show}
              >
                Import
              </AppButton>
            )}
            {canModelHistory && (
              <ModelHistoryButton size="sm" onClick={modelHistoryModal.show} />
            )}
          </>
        }
      />

      <ImportHolidaysModal
        show={importModal.open}
        onHide={importModal.hide}
        calendarId={calendarId}
        onSuccess={reload}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={calendarApi.holidayModelHistory}
        modelName="Holiday Model History"
      />
    </>
  )
}
