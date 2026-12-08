'use client'

import { useMemo } from 'react'
import {
  CrudTabTable,
  HistoryViewModal,
  ModelHistoryButton,
  useModal,
} from '@/core'
import { calendarApi } from '../../utils/calendarApi'
import { CALENDAR_SHIFTS_TAB } from '../../config/module.config'
import { CALENDAR_SHIFT_FORM_CONFIG } from '../../config/form.config'
import { useCalendarDetailsTableConfig } from '../../hooks/useCalendarDetailsTableConfig'

export default function CalendarShiftsTab({ record, can = {}, reload }) {
  const calendarId = record?.id
  const shifts = useMemo(() => record?.shifts || [], [record?.shifts])
  const modelHistoryModal = useModal()
  const { shiftColumns } = useCalendarDetailsTableConfig()

  const tabCan = useMemo(
    () => ({
      ...can,
      create: Boolean(can?.update || can?.create),
    }),
    [can]
  )

  const shiftsFingerprint = useMemo(
    () => shifts.map((s) => `${s.id}:${s.shift_name}:${s.start_time}:${s.end_time}`).join('|'),
    [shifts]
  )

  const filterParams = useMemo(
    () => ({ _rev: shiftsFingerprint }),
    [shiftsFingerprint]
  )

  const tabApi = useMemo(
    () => ({
      get: async () => shifts,
      create: ({ calendar_id, company_id, ...payload }) =>
        calendarApi.createShift(calendarId, payload),
      delete: (shiftId) => calendarApi.deleteShift(calendarId, shiftId),
      getHistory: (shiftId) => calendarApi.shiftHistory(shiftId),
    }),
    [calendarId, shifts]
  )

  const canModelHistory = Boolean(can?.auditViewModel || can?.auditView)

  return (
    <>
      <CrudTabTable
        config={CALENDAR_SHIFTS_TAB}
        api={tabApi}
        parentRecord={record}
        columns={shiftColumns}
        can={tabCan}
        formConfig={CALENDAR_SHIFT_FORM_CONFIG}
        filterParams={filterParams}
        onMutationSuccess={reload}
        colProps={false}
        headerActions={
          canModelHistory ? (
            <ModelHistoryButton size="sm" onClick={modelHistoryModal.show} />
          ) : null
        }
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={calendarApi.shiftModelHistory}
        modelName="Shift Model History"
      />
    </>
  )
}
