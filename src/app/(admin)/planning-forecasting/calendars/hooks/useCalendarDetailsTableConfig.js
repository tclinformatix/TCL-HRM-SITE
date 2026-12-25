import { useMemo } from 'react'
import { Form } from 'react-bootstrap'
import {
  AppBadge,
  defineColumn,
  makeDateColumn,
  makeTextColumn,
} from '@/core'
import { WEEKDAYS, computeHours } from '../utils/calendarUtils'

export const useCalendarDetailsTableConfig = ({ setWd, canUpdate = true } = {}) => {
  const weeklyColumns = useMemo(
    () => [
      defineColumn({
        key: 'weekday',
        label: 'Weekday',
        render: (v) => <span className="fw-medium text-dark">{WEEKDAYS[v]}</span>,
      }),
      defineColumn({
        key: 'is_working',
        label: 'Working',
        align: 'center',
        render: (v, record) => (
          <Form.Check
            type="switch"
            checked={Boolean(v)}
            disabled={!canUpdate}
            onChange={(e) => setWd?.(record.weekday, 'is_working', e.target.checked)}
          />
        ),
      }),
      defineColumn({
        key: 'work_start',
        label: 'Start',
        render: (v, record) => (
          <Form.Control
            size="sm"
            type="time"
            value={v || ''}
            disabled={!canUpdate || !record.is_working}
            onChange={(e) => setWd?.(record.weekday, 'work_start', e.target.value)}
            style={{ maxWidth: 130 }}
          />
        ),
      }),
      defineColumn({
        key: 'work_end',
        label: 'End',
        render: (v, record) => (
          <Form.Control
            size="sm"
            type="time"
            value={v || ''}
            disabled={!canUpdate || !record.is_working}
            onChange={(e) => setWd?.(record.weekday, 'work_end', e.target.value)}
            style={{ maxWidth: 130 }}
          />
        ),
      }),
      defineColumn({
        key: 'break_minutes',
        label: 'Break (min)',
        render: (v, record) => (
          <Form.Control
            size="sm"
            type="number"
            min="0"
            value={v ?? 0}
            disabled={!canUpdate || !record.is_working}
            onChange={(e) => setWd?.(record.weekday, 'break_minutes', e.target.value)}
            style={{ maxWidth: 110 }}
          />
        ),
      }),
      defineColumn({
        key: 'hours',
        label: 'Hours',
        align: 'end',
        render: (_, record) => (
          <span className="fw-semibold font-monospace">
            {record.is_working
              ? computeHours(record.work_start, record.work_end, record.break_minutes)
              : '—'}
          </span>
        ),
      }),
    ],
    [setWd, canUpdate]
  )

  const holidayColumns = useMemo(
    () => [
      makeDateColumn({
        key: 'date',
        label: 'Date',
        tone: 'emphasis',
      }),
      makeTextColumn({
        key: 'name',
        label: 'Name',
      }),
      defineColumn({
        key: 'flags',
        label: 'Flags',
        render: (_, record) => (
          <div className="d-flex flex-wrap gap-1">
            {record.recurring && (
              <AppBadge variant="info" size="sm">
                Annual
              </AppBadge>
            )}
            {record.is_working_override && (
              <AppBadge variant="warning" size="sm">
                Forced working
              </AppBadge>
            )}
            {!record.recurring && !record.is_working_override && (
              <span className="text-muted">—</span>
            )}
          </div>
        ),
      }),
    ],
    []
  )

  const shiftColumns = useMemo(
    () => [
      makeTextColumn({
        key: 'shift_name',
        label: 'Shift',
        weight: 'medium',
      }),
      defineColumn({
        key: 'start_time',
        label: 'Start',
        render: (v) => <span className="font-monospace text-dark">{v || '—'}</span>,
      }),
      defineColumn({
        key: 'end_time',
        label: 'End',
        render: (v) => <span className="font-monospace text-dark">{v || '—'}</span>,
      }),
      defineColumn({
        key: 'hours',
        label: 'Hours',
        render: (v) => <span className="font-monospace text-dark">{v ?? '—'}</span>,
      }),
    ],
    []
  )

  return {
    weeklyColumns,
    holidayColumns,
    shiftColumns,
  }
}

export default useCalendarDetailsTableConfig
