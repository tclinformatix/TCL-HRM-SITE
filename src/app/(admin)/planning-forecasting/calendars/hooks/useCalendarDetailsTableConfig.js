import { useMemo } from 'react'
import { Badge, Form } from 'react-bootstrap'
import formatDate from '@/utils/formatDate'
import { WEEKDAYS, computeHours } from '../utils/calendarUtils'

export const useCalendarDetailsTableConfig = ({
  setWd,
  deleteHoliday,
  deleteShift,
  can,
  onHolidayHistory,
  onShiftHistory,
}) => {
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
            checked={v}
            onChange={(e) => setWd(record.weekday, 'is_working', e.target.checked)}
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
            disabled={!record.is_working}
            onChange={(e) => setWd(record.weekday, 'work_start', e.target.value)}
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
            disabled={!record.is_working}
            onChange={(e) => setWd(record.weekday, 'work_end', e.target.value)}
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
            value={v}
            disabled={!record.is_working}
            onChange={(e) => setWd(record.weekday, 'break_minutes', e.target.value)}
            style={{ maxWidth: 110 }}
          />
        ),
      },
      {
        key: 'hours',
        label: 'Hours',
        align: 'end',
        render: (_, record) => (
          <span className="fw-semibold">
            {record.is_working ? computeHours(record.work_start, record.work_end, record.break_minutes) : '—'}
          </span>
        ),
      },
    ],
    [setWd]
  )

  const holidayColumns = useMemo(
    () => [
      {
        key: 'date',
        label: 'Date',
        render: (v) => <span className="font-monospace text-dark">{formatDate(v)}</span>,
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
          <>
            {record.recurring && (
              <Badge bg="info" className="me-1">
                Annual
              </Badge>
            )}
            {record.is_working_override && <Badge bg="warning">Forced working</Badge>}
          </>
        ),
      },
    ],
    []
  )

  const holidayActions = useMemo(
    () => [
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.delete,
        onClick: deleteHoliday,
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => can.auditView,
        onClick: onHolidayHistory,
      },
    ],
    [can.delete, can.auditView, deleteHoliday, onHolidayHistory]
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
        render: (v) => <span className="text-dark">{v ?? '—'}</span>,
      },
    ],
    []
  )

  const shiftActions = useMemo(
    () => [
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: () => can.delete,
        onClick: deleteShift,
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: () => can.auditView,
        onClick: onShiftHistory,
      },
    ],
    [can.delete, can.auditView, deleteShift, onShiftHistory]
  )

  return {
    weeklyColumns,
    holidayColumns,
    holidayActions,
    shiftColumns,
    shiftActions,
  }
}

export default useCalendarDetailsTableConfig
