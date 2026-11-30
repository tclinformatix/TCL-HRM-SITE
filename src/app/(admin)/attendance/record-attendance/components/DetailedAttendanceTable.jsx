'use client'

import React, { useCallback, useMemo, useState } from 'react'
import { Card, CardHeader, CardBody, CardFooter, Form } from 'react-bootstrap'
import TableView from '@/components/table/TableView'
import AppButton from '@/components/ui/AppButton'
import { showToast } from '@/utils/toast'
import { todayDhaka } from '@/utils/dhakaDate'
import { useDetailedAttendanceTableConfig } from '../hooks/useDetailedAttendanceTableConfig'
import {
  useEditableDetailedAttendanceColumns,
  isDraftDirty,
  validateDraft,
  NO_TIME_STATUSES,
} from '../hooks/useEditableDetailedAttendanceColumns'
import { manualAttendanceApi } from '../../manual-attendance/utils/manualAttendanceApi'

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
    drafts,
    setDraft,
    canEditRow,
    lockReason,
    rowErrors,
    leavePolicies,
  })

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
      const err = validateDraft(drafts[r.date], sharedRemarks)
      if (err) errors[r.date] = err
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
    <Card className="shadow-sm border border-light">
      <CardHeader className="bg-white border-bottom border-light py-3">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <h6 className="mb-0 fw-semibold text-dark">{title}</h6>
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
            if (editMode && rowErrors[record.date]) return 'table-danger'
            if (editMode && isDraftDirty(record, drafts[record.date])) return 'table-warning'
            return record.is_non_working_day ? 'bg-light text-muted opacity-75' : ''
          }}
        />
      </CardBody>
      {canEdit && (
        <CardFooter className="bg-white border-top border-light py-3">
          {editMode && (
            <Form.Group className="mb-3">
              <Form.Label className="fs-12 fw-semibold mb-1">
                Remarks <span className="text-danger">*</span>
                <span className="text-muted fw-normal ms-1">(applies to every changed day without its own row remark)</span>
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                size="sm"
                placeholder="Why is this attendance being changed?"
                value={sharedRemarks}
                isInvalid={missingSharedRemarks && dirtyRecords.length > 0}
                onChange={(e) => setSharedRemarks(e.target.value)}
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
