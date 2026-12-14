import { useMemo } from 'react'
import { Form } from 'react-bootstrap'
import { AppBadge, formatDateText } from '@/core'
import { WEEKDAYS, computeHours } from '../utils/calendarUtils'

export const useCalendarDetailsTableConfig = ({ setWd, canUpdate = true } = {}) => {
  const weeklyColumns = useMemo(
    () => [
      {
        key: 'weekday',
        label: 'Weekday',
        render: (v) => <span className="fw-medium text-dark">{WEEKDAYS[v]}</span>,
      },
      {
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
      },
      {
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
      },
      {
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
      },
      {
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
      },
      {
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
      },
    ],
    [setWd, canUpdate]
  )

  const holidayColumns = useMemo(
    () => [
      {
        key: 'date',
        label: 'Date',
        render: (v) => <span className="font-monospace text-dark">{formatDateText(v)}</span>,
      },
      {
        key: 'name',
        label: 'Name',
        render: (v) => <span className="text-dark">{v || '—'}</span>,
      },
      {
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
      },
    ],
    []
  )

  const shiftColumns = useMemo(
    () => [
      {
        key: 'shift_name',
        label: 'Shift',
        render: (v) => <span className="fw-medium text-dark">{v || '—'}</span>,
      },
      {
        key: 'start_time',
        label: 'Start',
        render: (v) => <span className="font-monospace text-dark">{v || '—'}</span>,
      },
      {
        key: 'end_time',
        label: 'End',
        render: (v) => <span className="font-monospace text-dark">{v || '—'}</span>,
      },
      {
        key: 'hours',
        label: 'Hours',
        render: (v) => <span className="font-monospace text-dark">{v ?? '—'}</span>,
      },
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
