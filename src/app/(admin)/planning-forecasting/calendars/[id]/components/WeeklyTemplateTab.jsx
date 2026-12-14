'use client'

import { useCallback, useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { AppButton, TableView, showToast } from '@/core'
import { calendarApi } from '../../utils/calendarApi'
import { buildDefaultWorkdays } from '../../utils/calendarUtils'
import { useCalendarDetailsTableConfig } from '../../hooks/useCalendarDetailsTableConfig'

export default function WeeklyTemplateTab({ record, can = {}, reload }) {
  const calendarId = record?.id
  const [workdays, setWorkdays] = useState(() => buildDefaultWorkdays(record))

  useEffect(() => {
    setWorkdays(buildDefaultWorkdays(record))
  }, [record])

  const setWd = useCallback((weekdayIdx, key, val) => {
    setWorkdays((rows) =>
      rows.map((row, idx) => (idx === weekdayIdx ? { ...row, [key]: val } : row))
    )
  }, [])

  const copyToWorking = useCallback(() => {
    setWorkdays((rows) => {
      const first = rows.find((w) => w.is_working)
      if (!first) return rows
      return rows.map((r) =>
        r.is_working
          ? {
              ...r,
              work_start: first.work_start,
              work_end: first.work_end,
              break_minutes: first.break_minutes,
            }
          : r
      )
    })
  }, [])

  const saveMutation = useMutation({
    mutationFn: (rows) =>
      calendarApi.setWorkdays(
        calendarId,
        rows.map((w) => ({
          weekday: w.weekday,
          is_working: Boolean(w.is_working),
          work_start: w.is_working ? w.work_start : null,
          work_end: w.is_working ? w.work_end : null,
          break_minutes: w.is_working ? Number(w.break_minutes) || 0 : 0,
        }))
      ),
    onSuccess: () => {
      showToast('Weekly template saved.', 'success')
      reload?.()
    },
    onError: (err) => {
      showToast(err?.message || 'Failed to save workdays.', 'danger')
    },
  })

  const { weeklyColumns } = useCalendarDetailsTableConfig({
    setWd,
    canUpdate: Boolean(can?.update),
  })

  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
        <span className="text-muted small">
          Set the working window per weekday. End-dates downstream are computed from this.
        </span>
        {can?.update && (
          <div className="d-flex gap-2">
            <AppButton
              variant="soft-secondary"
              size="sm"
              icon="solar:copy-broken"
              onClick={copyToWorking}
            >
              Copy to working days
            </AppButton>
            <AppButton
              variant="primary"
              size="sm"
              icon="solar:diskette-broken"
              loading={saveMutation.isPending}
              onClick={() => saveMutation.mutate(workdays)}
            >
              Save Template
            </AppButton>
          </div>
        )}
      </div>

      <TableView
        data={workdays}
        columns={weeklyColumns}
        can={can}
        showSerial={false}
        bordered
      />
    </>
  )
}
