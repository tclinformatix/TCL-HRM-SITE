'use client';

import React, { useMemo, useRef, useEffect } from 'react';
import { Form } from 'react-bootstrap';
import { StatusBadge, IconifyIcon, UniversalSearchableDropdown } from '@/core';
import { safeHref } from '@/utils/safeNavigation';
import { manualAttendanceApi } from '../utils/manualAttendanceApi';
import {
  NO_TIME_STATUSES,
  DEFAULT_STATUS_OPTIONS,
  parseTimeHHmm,
  bumpCheckOutIfSameAsCheckIn,
} from '../config/form.config';

export { bumpCheckOutIfSameAsCheckIn };

/**
 * Table Column Configuration for Manual Attendance (Inline Editable Grid).
 * Adheres to the Actions Inheritance Protocol (returns `{ columns }` only).
 */
export function useManualAttendanceTableConfig({
  companyId,
  editingId = null,
  setEditingId = () => {},
  editingData = {},
  setEditingData = () => {},
  leaveTypes = [],
  statusOptions = [],
} = {}) {
  const optionsToUse =
    statusOptions && statusOptions.length > 0 ? statusOptions : DEFAULT_STATUS_OPTIONS;
  const workshiftCacheRef = useRef({});
  const editingIdRef = useRef(editingId);
  const lastEditingIdRef = useRef(editingId);
  const checkInDirtyRef = useRef(false);
  const checkOutDirtyRef = useRef(false);
  const workshiftRequestRef = useRef(0);
  editingIdRef.current = editingId;

  if (lastEditingIdRef.current !== editingId) {
    lastEditingIdRef.current = editingId;
    checkInDirtyRef.current = false;
    checkOutDirtyRef.current = false;
    workshiftRequestRef.current += 1;
  }

  useEffect(
    () => () => {
      workshiftRequestRef.current += 1;
    },
    []
  );

  const fetchEmployeeWorkshift = async (empId) => {
    if (!companyId || !empId) return null;
    const cacheKey = `${companyId}_${empId}`;
    if (workshiftCacheRef.current[cacheKey]) {
      return workshiftCacheRef.current[cacheKey];
    }

    try {
      const res = await manualAttendanceApi.getUtils({
        company_id: companyId,
        employee_id: empId,
        workshift: 'true',
      });
      const workshiftItem = res?.workshift?.results?.[0];
      if (workshiftItem) {
        const startTime = parseTimeHHmm(
          workshiftItem.workshift__start_time ||
            workshiftItem.start_time ||
            workshiftItem.workshift_start_time
        );
        const endTime = parseTimeHHmm(
          workshiftItem.workshift__end_time ||
            workshiftItem.end_time ||
            workshiftItem.workshift_end_time
        );
        const result = { startTime, endTime };
        workshiftCacheRef.current[cacheKey] = result;
        return result;
      }
    } catch (err) {
      console.error('Error fetching employee workshift:', err);
    }
    return null;
  };

  const columns = useMemo(
    () => [
      {
        key: 'employee',
        label: 'Employee',
        render: (_, record) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-body fs-13">{record.employee_name || 'Unknown'}</span>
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
            .join(' • ');
          return (
            <div
              className="d-flex flex-column"
              style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}
            >
              <span className="text-body fw-semibold fs-12 text-wrap">
                {record.designation && record.designation !== 'Not Assigned'
                  ? record.designation
                  : 'Not Assigned'}
              </span>
              {deptLoc && <span className="text-muted fs-11 text-wrap">{deptLoc}</span>}
            </div>
          );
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
                  onChange={async (e) => {
                    const status = e.target.value;
                    const isNoTimeRequired = NO_TIME_STATUSES.includes(status);
                    const wasOriginallyAbsent = record.status === 'absent';
                    const reqId = ++workshiftRequestRef.current;

                    if (isNoTimeRequired) {
                      checkInDirtyRef.current = false;
                      checkOutDirtyRef.current = false;
                      setEditingData((prev) => ({
                        ...prev,
                        status,
                        check_in_time: '',
                        check_out_time: '',
                        check_in_location: '',
                        check_out_location: '',
                        leave_id: status === 'on_leave' ? prev.leave_id : '',
                      }));
                      return;
                    }

                    const origIn = parseTimeHHmm(record.check_in_time);
                    const origOut = bumpCheckOutIfSameAsCheckIn(
                      origIn,
                      parseTimeHHmm(record.check_out_time)
                    );
                    const origInLoc = record.check_in_location || 'Manual Entry';
                    const origOutLoc = record.check_out_location || 'Manual Entry';

                    setEditingData((prev) => ({
                      ...prev,
                      status,
                      check_in_time: wasOriginallyAbsent
                        ? prev.check_in_time || '09:00'
                        : prev.check_in_time || origIn || '09:00',
                      check_out_time: wasOriginallyAbsent
                        ? prev.check_out_time || '18:00'
                        : prev.check_out_time || origOut || '18:00',
                      check_in_location: wasOriginallyAbsent
                        ? prev.check_in_location || 'Manual Entry'
                        : prev.check_in_location || origInLoc,
                      check_out_location: wasOriginallyAbsent
                        ? prev.check_out_location || 'Manual Entry'
                        : prev.check_out_location || origOutLoc,
                      leave_id: '',
                    }));

                    if (wasOriginallyAbsent && (!checkInDirtyRef.current || !checkOutDirtyRef.current)) {
                      const shift = await fetchEmployeeWorkshift(record.employee_id);
                      if (
                        editingIdRef.current !== record.id ||
                        workshiftRequestRef.current !== reqId
                      ) {
                        return;
                      }
                      if (shift?.startTime || shift?.endTime) {
                        setEditingData((prev) => {
                          if (NO_TIME_STATUSES.includes(prev.status)) return prev;
                          return {
                            ...prev,
                            check_in_time: checkInDirtyRef.current
                              ? prev.check_in_time
                              : shift.startTime || prev.check_in_time || '09:00',
                            check_out_time: checkOutDirtyRef.current
                              ? prev.check_out_time
                              : shift.endTime || prev.check_out_time || '18:00',
                          };
                        });
                      }
                    }
                  }}
                  placeholder="Select Status"
                  showIcon={false}
                  name="status"
                  compact={true}
                  renderInPortal={true}
                  style={{ height: '34px', minHeight: '34px', fontSize: '12px' }}
                />
              </div>
            );
          }

          return (
            <div className="d-flex flex-column align-items-start gap-1 w-100">
              {record.applied_for_leave && record.leave_link && (
                <a
                  href={safeHref(record.leave_link)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="badge badge-soft-info d-inline-flex align-items-center gap-1 text-decoration-none text-underline-hover px-2 py-1 mb-1 fw-semibold"
                  style={{ fontSize: '11px', cursor: 'pointer' }}
                >
                  <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                  <span>Applied for Leave</span>
                </a>
              )}
              {record.applied_for_regularization && record.regularization_link && (
                <a
                  href={safeHref(record.regularization_link)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="badge badge-soft-info d-inline-flex align-items-center gap-1 text-decoration-none text-underline-hover px-2 py-1 mb-1 fw-semibold"
                  style={{ fontSize: '11px', cursor: 'pointer' }}
                >
                  <IconifyIcon icon="solar:clipboard-text-broken" className="fs-12 text-info" />
                  <span>Applied for Regularization</span>
                </a>
              )}
              <div className="d-inline-flex align-items-center gap-1">
                <StatusBadge value={record.status} />
                {record.is_locked && (
                  <IconifyIcon
                    icon="solar:lock-keyhole-bold"
                    className="fs-14 text-muted"
                    title="Locked day"
                  />
                )}
              </div>
            </div>
          );
        },
      },
      {
        key: 'leave_type',
        label: 'Leave Info',
        render: (_, record) => {
          if (editingId === record.id) {
            if (editingData.status !== 'on_leave') return <span className="text-muted">—</span>;

            const employeeLeaveOptions =
              Array.isArray(record.employee_eligible_leave_policies) &&
              record.employee_eligible_leave_policies.length > 0
                ? record.employee_eligible_leave_policies.map((policy) => ({
                    value: policy.id,
                    label: policy.leave_type || '',
                  }))
                : leaveTypes;

            return (
              <div onClick={(e) => e.stopPropagation()} style={{ minWidth: '150px' }}>
                <UniversalSearchableDropdown
                  options={employeeLeaveOptions}
                  value={editingData.leave_id}
                  onChange={(e) =>
                    setEditingData((prev) => ({ ...prev, leave_id: e.target.value }))
                  }
                  placeholder="Select Leave"
                  showIcon={false}
                  name="leave_id"
                  compact={true}
                  renderInPortal={true}
                  style={{ height: '34px', minHeight: '34px', fontSize: '12px' }}
                />
              </div>
            );
          }

          if (record.status !== 'on_leave') return <span className="text-muted">—</span>;

          const badgeText = record.leave_type_name || 'On Leave';

          if (record.leave_link) {
            return (
              <a
                href={safeHref(record.leave_link)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-decoration-none text-underline-hover d-inline-flex"
              >
                <StatusBadge
                  value="on_leave"
                  status_display={record.applied_for_leave ? `${badgeText} ↗` : badgeText}
                />
              </a>
            );
          }
          return <StatusBadge value="on_leave" status_display={badgeText} />;
        },
      },
      {
        key: 'check_in_out',
        label: 'Check In / Out',
        render: (_, record) => {
          if (editingId === record.id) {
            if (NO_TIME_STATUSES.includes(editingData.status)) {
              return <span className="text-muted">—</span>;
            }
            return (
              <div
                onClick={(e) => e.stopPropagation()}
                className="d-flex flex-column gap-1"
                style={{ maxWidth: '100px' }}
              >
                <Form.Control
                  type="time"
                  size="sm"
                  style={{ height: '28px', fontSize: '11px' }}
                  value={editingData.check_in_time}
                  onChange={(e) => {
                    checkInDirtyRef.current = true;
                    setEditingData((prev) => ({ ...prev, check_in_time: e.target.value }));
                  }}
                  required
                />
                <Form.Control
                  type="time"
                  size="sm"
                  style={{ height: '28px', fontSize: '11px' }}
                  value={editingData.check_out_time}
                  onChange={(e) => {
                    checkOutDirtyRef.current = true;
                    setEditingData((prev) => ({ ...prev, check_out_time: e.target.value }));
                  }}
                  required
                />
              </div>
            );
          }

          if (NO_TIME_STATUSES.includes(record.status)) {
            return <span className="text-muted">—</span>;
          }

          return (
            <div className="d-flex flex-column font-monospace">
              <span className="text-body fs-12">{record.check_in_time || '--:--'}</span>
              <span className="text-muted fs-11">{record.check_out_time || '--:--'}</span>
            </div>
          );
        },
      },
      {
        key: 'location_in_out',
        label: 'Location In / Out',
        render: (_, record) => {
          if (editingId === record.id) {
            if (NO_TIME_STATUSES.includes(editingData.status)) {
              return <span className="text-muted">—</span>;
            }
            return (
              <div
                onClick={(e) => e.stopPropagation()}
                className="d-flex flex-column gap-1"
                style={{ maxWidth: '140px' }}
              >
                <Form.Control
                  type="text"
                  size="sm"
                  placeholder="In Location"
                  style={{ height: '28px', fontSize: '11px' }}
                  value={editingData.check_in_location}
                  onChange={(e) =>
                    setEditingData((prev) => ({ ...prev, check_in_location: e.target.value }))
                  }
                />
                <Form.Control
                  type="text"
                  size="sm"
                  placeholder="Out Location"
                  style={{ height: '28px', fontSize: '11px' }}
                  value={editingData.check_out_location}
                  onChange={(e) =>
                    setEditingData((prev) => ({ ...prev, check_out_location: e.target.value }))
                  }
                />
              </div>
            );
          }

          if (NO_TIME_STATUSES.includes(record.status)) {
            return <span className="text-muted">—</span>;
          }

          return (
            <div className="d-flex flex-column fs-11" style={{ maxWidth: 160 }}>
              <span className="text-body text-truncate" title={record.check_in_location || ''}>
                {record.check_in_location || '—'}
              </span>
              <span className="text-muted text-truncate" title={record.check_out_location || ''}>
                {record.check_out_location || '—'}
              </span>
            </div>
          );
        },
      },
      {
        key: 'hours_overtime',
        label: 'Hours / OT',
        render: (_, record) => {
          const currentStatus = editingId === record.id ? editingData.status : record.status;
          if (NO_TIME_STATUSES.includes(currentStatus)) {
            return <span className="text-muted">—</span>;
          }
          return (
            <div className="d-flex flex-column font-monospace">
              <span className="text-body fs-12 fw-semibold">
                {record.workhours ? `${Number(record.workhours).toFixed(1)}h` : '—'}
              </span>
              {record.overtime_hours > 0 && (
                <span className="text-warning fs-11 fw-medium">
                  +{Number(record.overtime_hours).toFixed(1)} OT
                </span>
              )}
            </div>
          );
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
            const hasRemarks = Boolean(editingData.manually_attendance_notes?.trim());
            return (
              <div onClick={(e) => e.stopPropagation()} style={{ minWidth: '220px' }}>
                <Form.Control
                  as="textarea"
                  rows={2}
                  size="sm"
                  placeholder="Remarks (Required) *"
                  style={{ fontSize: '11px', resize: 'vertical' }}
                  value={editingData.manually_attendance_notes}
                  onChange={(e) =>
                    setEditingData((prev) => ({
                      ...prev,
                      manually_attendance_notes: e.target.value,
                    }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      setEditingId(null);
                    }
                  }}
                  required
                  isInvalid={!hasRemarks}
                />
              </div>
            );
          }

          if (!val) return <span className="text-muted">—</span>;
          return (
            <span
              className="text-body fs-12 text-wrap d-inline-block"
              style={{ maxWidth: 240 }}
              title={val}
            >
              {val}
            </span>
          );
        },
      },
    ],
    [companyId, editingId, editingData, leaveTypes, optionsToUse, setEditingData, setEditingId]
  );

  return { columns };
}

export default useManualAttendanceTableConfig;
