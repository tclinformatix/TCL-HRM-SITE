'use client'

import React, { useMemo } from 'react'
import { Form } from 'react-bootstrap'
import StatusBadge from '@/components/ui/StatusBadge'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const defaultStatusOptions = [
  { value: 'present', label: 'Present', variant: 'success' },
  { value: 'absent', label: 'Absent', variant: 'danger' },
  { value: 'late', label: 'Late', variant: 'warning' },
  { value: 'half_day', label: 'Half Day', variant: 'info' },
  { value: 'on_leave', label: 'On Leave', variant: 'secondary' },
  { value: 'exchanged_leave', label: 'Exchanged Leave', variant: 'dark' },
  { value: 'holiday', label: 'Holiday', variant: 'primary' },
]

export const useManualAttendanceTableConfig = ({
  onEdit,
  onCreate,
  can,
  editingId = null,
  setEditingId = () => { },
  editingData = {},
  setEditingData = () => { },
  leaveTypes = [],
  onSaveInline = () => { },
  submittingInline = false,
  onHistory,
  statusOptions = [],
}) => {
  const optionsToUse = statusOptions && statusOptions.length > 0 ? statusOptions : defaultStatusOptions
  const columns = useMemo(
    () => [
      {
        key: 'employee',
        label: 'Employee',
        render: (_, record) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-dark fs-13">{record.employee_name || 'Unknown'}</span>
            <span className="text-muted fs-11 font-monospace">{record.employee_id}</span>
          </div>
        ),
      },
      {
        key: 'designation_department',
        label: 'Designation & Department',
        width: '160px',
        whiteSpace: 'normal',
        render: (_, record) => {
          const deptLoc = [record.department, record.location]
            .filter((val) => val && val !== 'Not Assigned')
            .join(' • ')
          return (
            <div className="d-flex flex-column" style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>
              <span className="text-dark fw-semibold fs-12 text-wrap">
                {record.designation && record.designation !== 'Not Assigned' ? record.designation : 'Not Assigned'}
              </span>
              {deptLoc && (
                <span className="text-muted fs-11 text-wrap">
                  {deptLoc}
                </span>
              )}
            </div>
          )
        },
      },
      {
        key: 'status',
        label: 'Status',
        align: 'left',
        render: (_, record) => {
          if (editingId === record.id) {
            return (
              <div onClick={(e) => e.stopPropagation()} style={{ minWidth: '130px' }}>
                <UniversalSearchableDropdown
                  options={optionsToUse}
                  value={editingData.status}
                  onChange={(e) => {
                    const status = e.target.value
                    setEditingData((prev) => {
                      const updates = { status }
                      if (['absent', 'holiday', 'on_leave'].includes(status)) {
                        updates.check_in_time = ''
                        updates.check_out_time = ''
                        updates.check_in_location = ''
                        updates.check_out_location = ''
                      } else {
                        const origTimeRequired = !['absent', 'holiday', 'on_leave'].includes(record.status)
                        updates.check_in_time = prev.check_in_time || (origTimeRequired ? record.check_in_time : '09:00')
                        updates.check_out_time = prev.check_out_time || (origTimeRequired ? record.check_out_time : '18:00')
                        updates.check_in_location = prev.check_in_location || record.check_in_location || 'Manual Entry'
                        updates.check_out_location = prev.check_out_location || record.check_out_location || 'Manual Entry'
                      }
                      if (status !== 'on_leave') {
                        updates.leave_id = ''
                      }
                      return { ...prev, ...updates }
                    })
                  }}
                  placeholder="Select Status"
                  showIcon={false}
                  name="status"
                  compact={true}
                  renderInPortal={true}
                  style={{ height: '34px', minHeight: '34px', fontSize: '12px' }}
                />
              </div>
            )
          }
          return (
            <div className="d-flex flex-column align-items-start gap-1 w-100">
              {record.applied_for_leave && record.leave_link && (
                <a
                  href={record.leave_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="badge badge-soft-info d-inline-flex align-items-center gap-1 text-decoration-none text-underline-hover px-2 py-1 mb-1 fw-semibold"
                  style={{ fontSize: '11px', cursor: 'pointer' }}
                >
                  <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                  <span>Applied for Leave</span>
                </a>
              )}
              {record.applied_for_regularization && record.regularization_link && (
                <a
                  href={record.regularization_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="badge badge-soft-info d-inline-flex align-items-center gap-1 text-decoration-none text-underline-hover px-2 py-1 mb-1 fw-semibold"
                  style={{ fontSize: '11px', cursor: 'pointer' }}
                >
                  <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                  <span>Applied for Regularization</span>
                </a>
              )}
              <StatusBadge value={record.status} />
            </div>
          )
        },
      },
      {
        key: 'leave_type',
        label: 'Leave Info',
        render: (_, record) => {
          if (editingId === record.id) {
            if (editingData.status !== 'on_leave') return <span className="text-muted">—</span>

            const employeeLeaveOptions = Array.isArray(record.employee_eligible_leave_policies)
              ? record.employee_eligible_leave_policies.map((policy) => ({
                  value: policy.id,
                  label: policy.leave_type || '',
                }))
              : leaveTypes

            return (
              <div onClick={(e) => e.stopPropagation()} style={{ minWidth: '150px' }}>
                <UniversalSearchableDropdown
                  options={employeeLeaveOptions}
                  value={editingData.leave_id}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, leave_id: e.target.value }))}
                  placeholder="Select Leave"
                  showIcon={false}
                  name="leave_id"
                  compact={true}
                  renderInPortal={true}
                  style={{ height: '34px', minHeight: '34px', fontSize: '12px' }}
                />
              </div>
            )
          }
          if (record.status !== 'on_leave') return <span className="text-muted">—</span>

          const badgeText = record.leave_type_name || 'On Leave'

          if (record.leave_link) {
            return (
              <a
                href={record.leave_link}
                target="_blank"
                rel="noreferrer"
                className="text-decoration-none text-underline-hover d-inline-flex"
              >
                <StatusBadge
                  value="on_leave"
                  status_display={record.applied_for_leave ? `${badgeText} ↗` : badgeText}
                />
              </a>
            )
          }
          return <StatusBadge value="on_leave" status_display={badgeText} />
        },
      },
      {
        key: 'check_in_out',
        label: 'Check In / Out',
        render: (_, record) => {
          if (editingId === record.id) {
            if (['absent', 'holiday', 'on_leave'].includes(editingData.status)) {
              return <span className="text-muted">—</span>
            }
            return (
              <div onClick={(e) => e.stopPropagation()} className="d-flex flex-column gap-1" style={{ maxWidth: '100px' }}>
                <Form.Control
                  type="time"
                  size="sm"
                  style={{ height: '28px', fontSize: '11px' }}
                  value={editingData.check_in_time}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, check_in_time: e.target.value }))}
                  required
                />
                <Form.Control
                  type="time"
                  size="sm"
                  style={{ height: '28px', fontSize: '11px' }}
                  value={editingData.check_out_time}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, check_out_time: e.target.value }))}
                  required
                />
              </div>
            )
          }
          if (['absent', 'holiday', 'on_leave'].includes(record.status)) {
            return <span className="text-muted">—</span>
          }
          return (
            <div className="d-flex flex-column font-monospace">
              <span className="text-dark fs-12">{record.check_in_time || '--:--'}</span>
              <span className="text-muted fs-11">{record.check_out_time || '--:--'}</span>
            </div>
          )
        },
      },
      {
        key: 'location_in_out',
        label: 'Location In / Out',
        render: (_, record) => {
          if (editingId === record.id) {
            if (['absent', 'holiday', 'on_leave'].includes(editingData.status)) {
              return <span className="text-muted">—</span>
            }
            return (
              <div onClick={(e) => e.stopPropagation()} className="d-flex flex-column gap-1" style={{ maxWidth: '140px' }}>
                <Form.Control
                  type="text"
                  size="sm"
                  placeholder="In Location"
                  style={{ height: '28px', fontSize: '11px' }}
                  value={editingData.check_in_location}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, check_in_location: e.target.value }))}
                />
                <Form.Control
                  type="text"
                  size="sm"
                  placeholder="Out Location"
                  style={{ height: '28px', fontSize: '11px' }}
                  value={editingData.check_out_location}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, check_out_location: e.target.value }))}
                />
              </div>
            )
          }
          if (['absent', 'holiday', 'on_leave'].includes(record.status)) {
            return <span className="text-muted">—</span>
          }
          return (
            <div className="d-flex flex-column fs-11" style={{ maxWidth: 160 }}>
              <span className="text-dark text-truncate" title={record.check_in_location || ''}>
                {record.check_in_location || '—'}
              </span>
              <span className="text-muted text-truncate" title={record.check_out_location || ''}>
                {record.check_out_location || '—'}
              </span>
            </div>
          )
        },
      },
      {
        key: 'hours_overtime',
        label: 'Hours / OT',
        render: (_, record) => {
          const currentStatus = editingId === record.id ? editingData.status : record.status
          if (['absent', 'holiday', 'on_leave'].includes(currentStatus)) {
            return <span className="text-muted">—</span>
          }
          return (
            <div className="d-flex flex-column font-monospace">
              <span className="text-dark fs-12 fw-semibold">
                {record.workhours ? `${Number(record.workhours).toFixed(1)}h` : '—'}
              </span>
              {record.overtime_hours > 0 && (
                <span className="text-warning fs-11 fw-medium">+{Number(record.overtime_hours).toFixed(1)} OT</span>
              )}
            </div>
          )
        },
      },
      {
        key: 'manually_attendance_notes',
        width: '260px',
        whiteSpace: 'normal',
        label: (
          <span>
            Remarks <span className="text-danger">*</span>
          </span>
        ),
        render: (val, record) => {
          if (editingId === record.id) {
            const hasRemarks = !!editingData.manually_attendance_notes?.trim()
            return (
              <div onClick={(e) => e.stopPropagation()} style={{ minWidth: '220px' }}>
                <Form.Control
                  as="textarea"
                  rows={2}
                  size="sm"
                  placeholder="Remarks (Required) *"
                  style={{ fontSize: '11px', resize: 'vertical' }}
                  value={editingData.manually_attendance_notes}
                  onChange={(e) => setEditingData((prev) => ({ ...prev, manually_attendance_notes: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation()
                      setEditingId(null)
                    }
                  }}
                  required
                  isInvalid={!hasRemarks}
                />
              </div>
            )
          }
          if (!val) return <span className="text-muted">—</span>
          return (
            <span className="text-dark fs-12 text-wrap d-inline-block" style={{ maxWidth: 240 }} title={val}>
              {val}
            </span>
          )
        },
      },
    ],
    [editingId, editingData, leaveTypes, setEditingData]
  )

  const actions = useMemo(
    () => [
      {
        key: 'save',
        inline: true,
        title: 'Save Changes',
        label: 'Save',
        icon: 'solar:diskette-broken',
        variant: 'soft-success',
        visible: true,
        visibleWhen: (record) => record.id === editingId,
        loading: () => submittingInline,
        onClick: (record) => onSaveInline(record),
        disabled: (record) => {
          if (submittingInline) return true
          if (!editingData.manually_attendance_notes || !editingData.manually_attendance_notes.trim()) return true

          if (!record?.existing_record) {
            return false
          }

          const parseTime = (timeStr) => {
            if (!timeStr) return ''
            const parts = timeStr.split(':')
            if (parts.length >= 2) {
              return `${parts[0]}:${parts[1]}`
            }
            return timeStr
          }

          const hasStatusChanged = (editingData.status || '') !== (record.status || '')
          const hasCheckInTimeChanged = (editingData.check_in_time || '') !== parseTime(record.check_in_time)
          const hasCheckOutTimeChanged = (editingData.check_out_time || '') !== parseTime(record.check_out_time)
          const hasCheckInLocChanged = (editingData.check_in_location || '') !== (record.check_in_location || '')
          const hasCheckOutLocChanged = (editingData.check_out_location || '') !== (record.check_out_location || '')
          const hasNotesChanged = (editingData.manually_attendance_notes || '') !== (record.manually_attendance_notes || '')
          const hasLeaveIdChanged = (editingData.leave_id || '') !== (record.original_leave_id || record.leave_id || '')

          const isDirty =
            hasStatusChanged ||
            hasCheckInTimeChanged ||
            hasCheckOutTimeChanged ||
            hasCheckInLocChanged ||
            hasCheckOutLocChanged ||
            hasNotesChanged ||
            hasLeaveIdChanged

          return !isDirty
        },
      },
      {
        key: 'cancel',
        inline: true,
        title: 'Cancel',
        label: 'Cancel',
        icon: 'solar:close-circle-broken',
        variant: 'soft-secondary',
        visible: true,
        visibleWhen: (record) => record.id === editingId,
        onClick: () => setEditingId(null),
      },
      {
        key: 'edit',
        title: 'Edit Attendance',
        visibleWhen: (record) => record.id !== editingId && !record.is_locked,
        visible: (record) => record?.existing_record ? !!can?.update : !!can?.create,
        onClick: (record) => {
          const parseTime = (timeStr) => {
            if (!timeStr) return ''
            const parts = timeStr.split(':')
            if (parts.length >= 2) {
              return `${parts[0]}:${parts[1]}`
            }
            return timeStr
          }
          setEditingId(record.id)
          setEditingData({
            status: record.status || 'present',
            check_in_time: parseTime(record.check_in_time),
            check_out_time: parseTime(record.check_out_time),
            check_in_location: record.check_in_location || '',
            check_out_location: record.check_out_location || '',
            manually_attendance_notes: record.manually_attendance_notes || '',
            leave_id: record.original_leave_id || record.leave_id || '',
          })
        },
      },
      {
        key: 'history',
        title: 'History',
        onClick: onHistory,
        visible: (record) => record.existing_record && !!can?.auditView,
        visibleWhen: (record) => record.id !== editingId,
      },
    ],
    [editingId, onSaveInline, setEditingId, setEditingData, can, submittingInline, onHistory, editingData]
  )

  return { columns, actions }
}
