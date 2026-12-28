'use client'

import React, { useCallback, useMemo, useState } from 'react'
import { Card, CardHeader, CardBody, CardFooter, Form } from 'react-bootstrap'
import { useDetailedAttendanceTableConfig } from '../hooks/useDetailedAttendanceTableConfig'
import {
  useEditableDetailedAttendanceColumns,
  computeRemainingLeaveBalances,
  isDraftDirty,
  validateDraft,
  NO_TIME_STATUSES,
} from '../hooks/useEditableDetailedAttendanceColumns'
import { manualAttendanceApi } from '../../manual-attendance/utils/manualAttendanceApi'
import {
  TableView,
  AppButton,
  showToast,
  todayDhaka,
} from '@/core'

const DetailedAttendanceTable = ({
  reportType,
  dailyAttendance = [],
  detailedAttendance = [],
  onNotesView,
  // Bulk edit (needs manual-attendance create/update). Off unless canEdit.
  canEdit = false,
  can = {},
  employeeId,
  companyId,
  leavePolicies = [],
  onSaved,
}) => {
  const records = reportType === 'weekly' ? dailyAttendance : detailedAttendance
  const title = reportType === 'weekly' ? 'Daily Attendance Details' : 'Detailed Attendance Details'

  const { columns: baseColumns } = useDetailedAttendanceTableConfig({ onNotesView })

  const [editMode, setEditMode] = useState(false)
  const [drafts, setDrafts] = useState({})
  const [sharedRemarks, setSharedRemarks] = useState('')
  const [rowErrors, setRowErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const today = todayDhaka()

  const lockReason = useCallback((record) => {
    if (record.is_locked) return 'Attendance is locked'
    if (record.has_record && !can.update) return 'You do not have permission to update attendance'
    if (!record.has_record && !can.create) return 'You do not have permission to create attendance'
    if (!record.has_record && record.date > today) return 'Attendance cannot be entered for a future date'
    return null
  }, [can.update, can.create, today])

  const canEditRow = useCallback((record) => !lockReason(record), [lockReason])

  const setDraft = useCallback((date, draft) => {
    setDrafts((prev) => ({ ...prev, [date]: draft }))
    setRowErrors((prev) => {
      if (!prev[date]) return prev
      const next = { ...prev }
      delete next[date]
      return next
    })
  }, [])

  const columns = useEditableDetailedAttendanceColumns({
    baseColumns,
    editMode,
    records,
    drafts,
    setDraft,
    canEditRow,
    lockReason,
    rowErrors,
    leavePolicies,
  })

  const { byKey: leaveBalanceByKey } = useMemo(
    () => computeRemainingLeaveBalances(records, drafts, leavePolicies),
    [records, drafts, leavePolicies]
  )

  const dirtyRecords = useMemo(
    () => (editMode ? records.filter((r) => canEditRow(r) && isDraftDirty(r, drafts[r.date])) : []),
    [editMode, records, drafts, canEditRow]
  )

  const resetEdit = () => {
    setEditMode(false)
    setDrafts({})
    setSharedRemarks('')
    setRowErrors({})
  }

  const handleSave = async () => {
    if (!dirtyRecords.length) return

    const errors = {}
    dirtyRecords.forEach((r) => {
      const draft = drafts[r.date]
      const err = validateDraft(draft, sharedRemarks)
      if (err) {
        errors[r.date] = err
        return
      }
      if (draft.status === 'on_leave' && draft.leave_id) {
        const balance = leaveBalanceByKey.get(String(draft.leave_id))
        if (balance && balance.remaining !== null && balance.remaining < 0) {
          errors[r.date] = `Insufficient ${balance.leave_type || 'leave'} balance`
        }
      }
    })
    if (Object.keys(errors).length) {
      setRowErrors(errors)
      showToast(`Fix ${Object.keys(errors).length} day(s) before saving`, 'warning')
      return
    }

    const toApiTime = (t) => (t ? (t.length === 5 ? `${t}:00` : t) : null)
    const rows = dirtyRecords.map((r) => {
      const d = drafts[r.date]
      const noTime = NO_TIME_STATUSES.includes(d.status)
      return {
        date: r.date,
        status: d.status,
        check_in_time: noTime ? null : toApiTime(d.check_in),
        check_out_time: noTime ? null : toApiTime(d.check_out),
        leave_id: d.status === 'on_leave' && d.leave_id ? Number(d.leave_id) : null,
        remarks: d.remarks?.trim() || '',
      }
    })

    try {
      setSaving(true)
      const result = await manualAttendanceApi.employeeBulkSave({
        employee_id: employeeId,
        company_id: Number(companyId),
        remarks: sharedRemarks.trim(),
        rows,
      })
      if (typeof window !== 'undefined' && window.__pendingInterceptorToasts) {
        window.__pendingInterceptorToasts.forEach((t) => t.cancel())
        window.__pendingInterceptorToasts = []
      }
      const { created = 0, updated = 0 } = result?.summary || {}
      showToast(`Attendance saved: ${updated} updated, ${created} created`, 'success')
      resetEdit()
      onSaved?.()
    } catch (error) {
      if (error.rowErrors?.length) {
        const map = {}
        error.rowErrors.forEach((e) => { if (e.date) map[e.date] = e.error })
        setRowErrors(map)
        showToast(`Nothing was saved — ${error.rowErrors.length} day(s) have errors`, 'danger')
      } else {
        showToast(error.message || 'Failed to save attendance', 'danger')
      }
    } finally {
      setSaving(false)
    }
  }

  const missingSharedRemarks = dirtyRecords.some((r) => !drafts[r.date]?.remarks?.trim()) && !sharedRemarks.trim()

  return (
    <Card className="shadow-sm border">
      <style>{`
        .attendance-row-dirty > td,
        .attendance-row-dirty > th {
          background-color: rgba(var(--bs-warning-rgb, 245, 158, 11), 0.14) !important;
        }
        .attendance-row-dirty > td:first-child {
          box-shadow: inset 3px 0 0 var(--bs-warning, #f59e0b);
        }
        .attendance-row-error > td,
        .attendance-row-error > th {
          background-color: rgba(var(--bs-danger-rgb, 239, 68, 68), 0.16) !important;
        }
        .attendance-row-error > td:first-child {
          box-shadow: inset 3px 0 0 var(--bs-danger, #ef4444);
        }
        .attendance-edit-footer-sticky {
          position: sticky;
          bottom: -14px;
          z-index: 10;
          box-shadow: 0 -6px 16px rgba(0, 0, 0, 0.16);
        }
        @media (min-width: 768px) {
          .attendance-edit-footer-sticky {
            bottom: -20px;
          }
        }
      `}</style>
      <CardHeader className="bg-body border-bottom py-3">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <h6 className="mb-0 fw-semibold text-body">{title}</h6>
        </div>
      </CardHeader>
      <CardBody className="p-0">
        <TableView
          data={records}
          columns={columns}
          showSerial={false}
          striped={!editMode}
          bordered={false}
          emptyText="No attendance details found for this period."
          rowClassName={(record) => {
            if (editMode && rowErrors[record.date]) return 'attendance-row-error'
            if (editMode && isDraftDirty(record, drafts[record.date])) return 'attendance-row-dirty'
            return record.is_non_working_day ? 'bg-body-tertiary text-muted opacity-75' : ''
          }}
        />
      </CardBody>
      {canEdit && (
        <CardFooter
          className={`bg-body border-top border-secondary-subtle py-2 px-3 ${editMode ? 'attendance-edit-footer-sticky rounded-bottom' : ''}`}
        >
          {editMode && (
            <Form.Group className="mb-2">
              <Form.Label className="fs-12 fw-semibold mb-1">
                Remarks <span className="text-danger">*</span>
                <span className="text-muted fw-normal ms-1">(applies to every changed day without its own row remark)</span>
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={1}
                size="sm"
                placeholder="Why is this attendance being changed?"
                value={sharedRemarks}
                isInvalid={missingSharedRemarks && dirtyRecords.length > 0}
                onChange={(e) => setSharedRemarks(e.target.value)}
                style={{ resize: 'vertical' }}
              />
            </Form.Group>
          )}
          <div className="d-flex align-items-center justify-content-end gap-2 flex-wrap">
            {!editMode && (
              <AppButton
                variant="outline-primary"
                icon="solar:pen-new-square-broken"
                type="button"
                onClick={() => setEditMode(true)}
                disabled={!records.length}
              >
                Edit Attendance
              </AppButton>
            )}
            {editMode && (
              <>
                <span className="text-muted fs-12">
                  {dirtyRecords.length} day{dirtyRecords.length === 1 ? '' : 's'} changed
                </span>
                <AppButton variant="outline-secondary" type="button" onClick={resetEdit} disabled={saving}>
                  Cancel
                </AppButton>
                <AppButton
                  variant="primary"
                  icon="solar:diskette-broken"
                  type="button"
                  onClick={handleSave}
                  loading={saving}
                  disabled={saving || !dirtyRecords.length || missingSharedRemarks}
                >
                  Save
                </AppButton>
              </>
            )}
          </div>
        </CardFooter>
      )}
    </Card>
  )
}

export default DetailedAttendanceTable
