'use client'

import React, { useMemo } from 'react'
import { Form, OverlayTrigger, Tooltip } from 'react-bootstrap'
import {
  DEFAULT_STATUS_OPTIONS as defaultStatusOptions,
  bumpCheckOutIfSameAsCheckIn,
} from '../../manual-attendance/config/form.config'
import { IconifyIcon, UniversalSearchableDropdown, defineColumn } from '@/core'

// Statuses that carry no check-in / check-out, same rule as the manual page.
export const NO_TIME_STATUSES = ['absent', 'holiday', 'on_leave']

/** What a report row looks like as an editable draft (raw codes, HH:mm). */
export const originalDraft = (record) => ({
  status: record.raw_status || '',
  check_in: record.clock_in_hm || '',
  check_out: record.clock_out_hm || '',
  leave_id: record.leave_id ? String(record.leave_id) : '',
  remarks: '',
})

export const isDraftDirty = (record, draft) => {
  if (!draft) return false
  const orig = originalDraft(record)
  return (
    draft.status !== orig.status ||
    draft.check_in !== orig.check_in ||
    draft.check_out !== orig.check_out ||
    draft.leave_id !== orig.leave_id ||
    !!draft.remarks?.trim()
  )
}

/** Client-side checks mirroring manual-attendance/page.jsx handleSaveInline. */
export const validateDraft = (draft, sharedRemarks) => {
  if (!draft.status) return 'Select a status'
  if (draft.status === 'on_leave' && !draft.leave_id) return 'Select a leave type'
  if (!NO_TIME_STATUSES.includes(draft.status) && (!draft.check_in || !draft.check_out)) {
    return 'Check-in and check-out are required'
  }
  if (!draft.remarks?.trim() && !sharedRemarks?.trim()) return 'Remarks are required'
  return null
}

/**
 * Computes live remaining leave balance per policy across the current report
 * rows and unsaved drafts. Policies without `available_leave_days` report
 * `remaining: null` so they are never falsely blocked.
 */
export const computeRemainingLeaveBalances = (records = [], drafts = {}, leavePolicies = []) => {
  const balances = (Array.isArray(leavePolicies) ? leavePolicies : []).map((p) => {
    const hasBalance = p.available_leave_days !== undefined && p.available_leave_days !== null && p.available_leave_days !== ''
    const available = hasBalance ? Number(p.available_leave_days) : null
    return {
      id: p.id,
      key: String(p.id),
      leave_type: p.leave_type || '',
      available,
      used: 0,
      released: 0,
      remaining: available,
    }
  })

  const byKey = new Map(balances.map((b) => [b.key, b]))

  ;(Array.isArray(records) ? records : []).forEach((record) => {
    const draft = drafts?.[record.date]
    if (!draft) return

    const origLeaveKey =
      record.raw_status === 'on_leave' && record.leave_id ? String(record.leave_id) : ''
    const draftLeaveKey =
      draft.status === 'on_leave' && draft.leave_id ? String(draft.leave_id) : ''

    if (origLeaveKey === draftLeaveKey) return

    if (origLeaveKey && byKey.has(origLeaveKey)) {
      byKey.get(origLeaveKey).released += 1
    }
    if (draftLeaveKey && byKey.has(draftLeaveKey)) {
      byKey.get(draftLeaveKey).used += 1
    }
  })

  balances.forEach((b) => {
    if (b.available !== null) {
      b.remaining = b.available + b.released - b.used
    }
  })

  return { balances, byKey }
}

const cellStop = (e) => e.stopPropagation()

/**
 * Wraps the read-only report columns: in edit mode the Check In, Check Out,
 * Status and Notes cells become inputs for rows the user may edit.
 */
export const useEditableDetailedAttendanceColumns = ({
  baseColumns,
  editMode,
  records = [],
  drafts,
  setDraft,
  canEditRow,
  lockReason,
  rowErrors,
  leavePolicies = [],
}) => {
  const { balances: leaveBalances } = useMemo(
    () => computeRemainingLeaveBalances(records, drafts, leavePolicies),
    [records, drafts, leavePolicies]
  )

  return useMemo(() => {
    if (!editMode) return baseColumns

    const draftOf = (record) => drafts[record.date] || originalDraft(record)

    const handleStatusChange = (record, status) => {
      const current = draftOf(record)
      if (NO_TIME_STATUSES.includes(status)) {
        setDraft(record.date, {
          ...current,
          status,
          check_in: '',
          check_out: '',
          leave_id: status === 'on_leave' ? current.leave_id : '',
        })
        return
      }
      const orig = originalDraft(record)
      const checkIn = current.check_in || orig.check_in || '09:00'
      const checkOut = bumpCheckOutIfSameAsCheckIn(checkIn, current.check_out || orig.check_out || '18:00')
      setDraft(record.date, { ...current, status, check_in: checkIn, check_out: checkOut, leave_id: '' })
    }

    const renderTimeCell = (field, baseKey, val, record) => {
      const base = baseColumns.find((c) => c.key === baseKey)
      if (!canEditRow(record)) return base.render(val, record)
      const draft = draftOf(record)
      if (NO_TIME_STATUSES.includes(draft.status)) return <span className="text-muted">—</span>
      return (
        <div onClick={cellStop} style={{ maxWidth: '110px' }} className="mx-auto">
          <Form.Control
            type="time"
            size="sm"
            style={{ height: '30px', fontSize: '12px' }}
            value={draft[field]}
            isInvalid={!!draft.status && !draft[field]}
            onChange={(e) => setDraft(record.date, { ...draft, [field]: e.target.value })}
          />
        </div>
      )
    }

    return baseColumns.map((col) => {
      if (col.key === 'clock_in') return defineColumn(col, { render: (val, record) => renderTimeCell('check_in', 'clock_in', val, record) })
      if (col.key === 'clock_out') return defineColumn(col, { render: (val, record) => renderTimeCell('check_out', 'clock_out', val, record) })

      if (col.key === 'status') {
        return defineColumn(col, {
          minWidth: '190px',
          render: (val, record) => {
            if (!canEditRow(record)) {
              return (
                <div className="d-flex align-items-center gap-2">
                  {col.render(val, record)}
                  <OverlayTrigger
                    placement="top"
                    overlay={<Tooltip id={`lock-${record.date}`}>{lockReason(record)}</Tooltip>}
                  >
                    <span className="d-inline-flex text-muted"><IconifyIcon icon="solar:lock-keyhole-broken" className="fs-14" /></span>
                  </OverlayTrigger>
                </div>
              )
            }
            const draft = draftOf(record)
            const origLeaveKey =
              record.raw_status === 'on_leave' && record.leave_id ? String(record.leave_id) : ''
            const draftLeaveKey = draft.leave_id ? String(draft.leave_id) : ''

            const leaveOptions = leaveBalances
              .filter(
                (b) =>
                  b.remaining === null ||
                  b.remaining > 0 ||
                  b.key === draftLeaveKey ||
                  b.key === origLeaveKey
              )
              .map((b) => ({
                value: b.key,
                label: b.leave_type,
              }))

            // The day's current leave may no longer be "eligible" (balance used
            // up by this very day); keep it selectable so the row stays valid.
            if (record.leave_id && !leaveOptions.some((o) => o.value === String(record.leave_id))) {
              leaveOptions.unshift({ value: String(record.leave_id), label: record.leave_type_name || 'Current leave' })
            }
            const hasSelectableLeave = leaveOptions.length > 0
            return (
              <div onClick={cellStop} className="d-flex flex-column gap-1" style={{ minWidth: '170px' }}>
                <UniversalSearchableDropdown
                  options={defaultStatusOptions}
                  value={draft.status}
                  onChange={(e) => handleStatusChange(record, e.target.value)}
                  placeholder={record.has_record ? 'Select Status' : 'No record — set status'}
                  showIcon={false}
                  name={`status-${record.date}`}
                  compact={true}
                  renderInPortal={true}
                  style={{ height: '32px', minHeight: '32px', fontSize: '12px' }}
                />
                {draft.status === 'on_leave' && (
                  <UniversalSearchableDropdown
                    options={leaveOptions}
                    value={draft.leave_id}
                    onChange={(e) => setDraft(record.date, { ...draft, leave_id: String(e.target.value ?? '') })}
                    placeholder={hasSelectableLeave ? 'Select Leave' : 'No leave remaining'}
                    showIcon={false}
                    name={`leave-${record.date}`}
                    compact={true}
                    renderInPortal={true}
                    disabled={!hasSelectableLeave}
                    style={{ height: '32px', minHeight: '32px', fontSize: '12px' }}
                  />
                )}
              </div>
            )
          },
        })
      }

      if (col.key === 'notes') {
        return defineColumn(col, {
          minWidth: '200px',
          render: (val, record) => {
            const error = rowErrors[record.date]
            if (!canEditRow(record)) return col.render(val, record)
            const draft = draftOf(record)
            return (
              <div onClick={cellStop} className="d-flex flex-column gap-1">
                <Form.Control
                  size="sm"
                  type="text"
                  placeholder="Row remark (optional)"
                  style={{ height: '30px', fontSize: '12px' }}
                  value={draft.remarks}
                  onChange={(e) => setDraft(record.date, { ...draft, remarks: e.target.value })}
                />
                {error && <small className="text-danger">{error}</small>}
              </div>
            )
          },
        })
      }

      return col
    })
  }, [baseColumns, editMode, drafts, setDraft, canEditRow, lockReason, rowErrors, leaveBalances])
}
