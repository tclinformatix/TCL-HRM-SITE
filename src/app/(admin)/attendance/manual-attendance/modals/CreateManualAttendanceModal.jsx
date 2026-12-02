'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Alert, Row, Col } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFTimePicker,
  RHFTextInput,
  RHFTextarea,
  zodResolver,
  parseDropdownOptions,
  guideAnchor,
  showToast,
} from '@/core';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { todayDhaka } from '@/utils/dhakaDate';
import { manualAttendanceApi } from '../utils/manualAttendanceApi';
import {
  NO_TIME_STATUSES,
  DEFAULT_STATUS_OPTIONS,
  parseTimeHHmm,
  bulkManualAttendanceSchema,
  buildBulkManualAttendancePayload,
} from '../config/form.config';

/**
 * CreateManualAttendanceModal (Bulk Update Attendance)
 * Built with @/core CrudModal + RHF suite and autonomous RHFCompanyField.
 * Reads optional initial context (company_id, date, location_id, department_id) from URL searchParams.
 */
export default function CreateManualAttendanceModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId = 'manual-attendance.bulk',
}) {
  const searchParams = useSearchParams();
  const todayStr = todayDhaka();

  const form = useForm({
    resolver: zodResolver(bulkManualAttendanceSchema),
    defaultValues: {
      company: '',
      start_date: todayStr,
      end_date: todayStr,
      location: '',
      department: '',
      employee_ids: [],
      status: 'present',
      leave_id: '',
      check_in_time: '09:00',
      check_out_time: '18:00',
      check_in_location: 'Manual Entry',
      check_out_location: 'Manual Entry',
      manually_attendance_notes: '',
    },
  });

  const { reset, setValue, getValues, clearErrors, control } = form;
  const watchedCompany = useWatch({ control, name: 'company' });
  const watchedStartDate = useWatch({ control, name: 'start_date' });
  const watchedEndDate = useWatch({ control, name: 'end_date' });
  const watchedLocation = useWatch({ control, name: 'location' });
  const watchedDepartment = useWatch({ control, name: 'department' });
  const watchedStatus = useWatch({ control, name: 'status' });
  const watchedLeaveId = useWatch({ control, name: 'leave_id' });
  const watchedCheckIn = useWatch({ control, name: 'check_in_time' });
  const watchedCheckOut = useWatch({ control, name: 'check_out_time' });
  const watchedEmployeeIds = useWatch({ control, name: 'employee_ids' }) || [];

  // Employee checklist pagination state
  const [employeeList, setEmployeeList] = useState([]);
  const [employeeSearchQuery, setEmployeeSearchQuery] = useState('');
  const [employeesPage, setEmployeesPage] = useState(1);
  const [hasMoreEmployees, setHasMoreEmployees] = useState(false);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [isResettingEmployees, setIsResettingEmployees] = useState(false);
  const [pendingWorkshiftReq, setPendingWorkshiftReq] = useState(null);
  const [employeeFetchError, setEmployeeFetchError] = useState('');
  const allEmployeesRef = useRef(new Map());
  const wasOpenRef = useRef(false);
  const modalSessionRef = useRef(0);
  const querySessionRef = useRef(0);
  const workshiftRequestRef = useRef(0);
  const checkInDirtyRef = useRef(false);
  const checkOutDirtyRef = useRef(false);
  const checkInFromLookupRef = useRef(false);
  const checkOutFromLookupRef = useRef(false);
  const searchTimerRef = useRef(null);

  const deptDependencies = useMemo(
    () => (watchedLocation ? { locationId: watchedLocation } : undefined),
    [watchedLocation]
  );

  // Cached static status options
  const { data: staticUtils } = useQuery({
    queryKey: ['utils', 'manual-attendance', 'static'],
    queryFn: () => manualAttendanceApi.getUtils({ static: 'true' }),
    enabled: Boolean(show),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const statusOptions = useMemo(() => {
    const parsed = parseDropdownOptions(staticUtils, {
      responseKey: 'status',
      valueKey: 'id',
      labelKey: 'name',
    });
    return parsed.length > 0 ? parsed : DEFAULT_STATUS_OPTIONS;
  }, [staticUtils]);

  // Reset form state on open transitions only, seeding from active URL filters
  useEffect(() => {
    if (!show) {
      wasOpenRef.current = false;
      modalSessionRef.current += 1;
      querySessionRef.current += 1;
      workshiftRequestRef.current += 1;
      checkInDirtyRef.current = false;
      checkOutDirtyRef.current = false;
      checkInFromLookupRef.current = false;
      checkOutFromLookupRef.current = false;
      allEmployeesRef.current.clear();
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      setPendingWorkshiftReq(null);
      setIsResettingEmployees(false);
      setEmployeeList([]);
      setHasMoreEmployees(false);
      setEmployeeFetchError('');
      return;
    }

    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      modalSessionRef.current += 1;
      workshiftRequestRef.current += 1;
      checkInDirtyRef.current = false;
      checkOutDirtyRef.current = false;
      checkInFromLookupRef.current = false;
      checkOutFromLookupRef.current = false;
      allEmployeesRef.current.clear();
      setPendingWorkshiftReq(null);
      const urlCompany = searchParams?.get('company_id') || searchParams?.get('company') || '';
      const urlDate = searchParams?.get('date') || todayDhaka();
      const urlLocation = searchParams?.get('location_id') || '';
      const urlDepartment = searchParams?.get('department_id') || '';

      reset({
        company: urlCompany,
        start_date: urlDate,
        end_date: urlDate,
        location: urlLocation,
        department: urlDepartment,
        employee_ids: [],
        status: 'present',
        leave_id: '',
        check_in_time: '09:00',
        check_out_time: '18:00',
        check_in_location: 'Manual Entry',
        check_out_location: 'Manual Entry',
        manually_attendance_notes: '',
      });
      setEmployeeSearchQuery('');
      setEmployeeFetchError('');
    }
  }, [show, searchParams, reset]);

  useEffect(
    () => () => {
      modalSessionRef.current += 1;
      querySessionRef.current += 1;
      workshiftRequestRef.current += 1;
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    },
    []
  );

  const loadEmployeesList = useCallback(
    async (resetList = false, searchStr = '', currentPageNum = 1) => {
      if (!watchedCompany) {
        querySessionRef.current += 1;
        setEmployeeList([]);
        setHasMoreEmployees(false);
        setLoadingEmployees(false);
        setIsResettingEmployees(false);
        setEmployeeFetchError('');
        return;
      }

      const sessionId = resetList ? ++querySessionRef.current : querySessionRef.current;
      setLoadingEmployees(true);
      if (resetList) {
        setIsResettingEmployees(true);
        setEmployeeList([]);
        setHasMoreEmployees(false);
        setEmployeeFetchError('');
      }
      try {
        const params = {
          company_id: watchedCompany,
          employee: 'true',
          employee_search: searchStr,
          employees_page: currentPageNum,
        };
        if (watchedLocation) params.location_id = watchedLocation;
        if (watchedDepartment) params.department_id = watchedDepartment;
        if (watchedStartDate) params.date = watchedStartDate;

        const res = await manualAttendanceApi.getUtils(params);
        if (querySessionRef.current !== sessionId) return;

        const rawResults = res?.employees?.results || [];
        const formatted = rawResults.map((emp) => ({
          employee_id: emp.employee_id,
          full_name: [
            emp.employee_first_name,
            emp.employee_middle_name,
            emp.employee_last_name,
          ]
            .filter(Boolean)
            .join(' '),
          department: emp.employee_department__name || '',
          designation: emp.employee_designation__title || '',
        }));

        if (resetList) {
          setEmployeeList(formatted);
          setEmployeesPage(2);
        } else {
          setEmployeeList((prev) => {
            const existingIds = new Set(prev.map((e) => e.employee_id));
            const filteredNew = formatted.filter((e) => !existingIds.has(e.employee_id));
            return [...prev, ...filteredNew];
          });
          setEmployeesPage(currentPageNum + 1);
        }
        setHasMoreEmployees(Boolean(res?.employees?.next));
      } catch (err) {
        if (querySessionRef.current !== sessionId) return;
        const msg =
          err?.response?.data?.detail || err?.message || 'Failed to load employees. Please try again.';
        if (resetList) {
          setEmployeeList([]);
          setEmployeeFetchError(msg);
        } else {
          showToast(msg, 'danger');
        }
      } finally {
        if (querySessionRef.current === sessionId) {
          setLoadingEmployees(false);
          if (resetList) setIsResettingEmployees(false);
        }
      }
    },
    [watchedCompany, watchedLocation, watchedDepartment, watchedStartDate]
  );

  // Reload employee checklist whenever modal visibility or scope filters change
  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (show && watchedCompany) {
      setEmployeeSearchQuery('');
      loadEmployeesList(true, '', 1);
    } else {
      querySessionRef.current += 1;
      setEmployeeList([]);
      setHasMoreEmployees(false);
      setLoadingEmployees(false);
      setIsResettingEmployees(false);
      setEmployeeFetchError('');
    }
  }, [show, watchedCompany, watchedLocation, watchedDepartment, watchedStartDate, loadEmployeesList]);

  // Cache metadata for selected items across search queries
  useEffect(() => {
    if (Array.isArray(employeeList)) {
      employeeList.forEach((emp) => {
        const id = String(emp.employee_id);
        if (id) {
          allEmployeesRef.current.set(id, {
            id,
            name: emp.full_name,
            badgeText: emp.employee_id,
            subtitle: [emp.designation, emp.department].filter(Boolean).join(' • '),
          });
        }
      });
    }
  }, [employeeList]);

  const formattedEmployees = useMemo(() => {
    const list = [];
    if (Array.isArray(employeeList)) {
      employeeList.forEach((emp) => {
        list.push({
          id: String(emp.employee_id),
          name: emp.full_name,
          badgeText: emp.employee_id,
          subtitle: [emp.designation, emp.department].filter(Boolean).join(' • '),
        });
      });
    }

    const listIds = new Set(list.map((item) => item.id));
    watchedEmployeeIds.forEach((empId) => {
      const stringId = String(empId);
      if (stringId && !listIds.has(stringId)) {
        const cached = allEmployeesRef.current.get(stringId);
        list.push(cached || { id: stringId, name: stringId, subtitle: '' });
      }
    });

    return list;
  }, [employeeList, watchedEmployeeIds]);

  const invalidateWorkshiftLookup = useCallback(() => {
    workshiftRequestRef.current += 1;
    setPendingWorkshiftReq(null);
  }, []);

  const fetchEmployeeWorkshift = useCallback(
    async (empId, companyId, capturedWorkshiftReq) => {
      const capturedModalSession = modalSessionRef.current;
      setPendingWorkshiftReq(capturedWorkshiftReq);
      try {
        const res = await manualAttendanceApi.getUtils({
          company_id: companyId,
          employee_id: empId,
          workshift: 'true',
        });
        if (
          !wasOpenRef.current ||
          modalSessionRef.current !== capturedModalSession ||
          workshiftRequestRef.current !== capturedWorkshiftReq
        ) {
          return;
        }
        const currentCompany = String(getValues('company') || '');
        const currentIds = (getValues('employee_ids') || []).map(String);
        if (
          currentCompany !== companyId ||
          currentIds.length !== 1 ||
          currentIds[0] !== empId ||
          NO_TIME_STATUSES.includes(getValues('status'))
        ) {
          return;
        }
        const item = res?.workshift?.results?.[0];
        if (item) {
          const sTime = parseTimeHHmm(
            item.workshift__start_time || item.start_time || item.workshift_start_time
          );
          const eTime = parseTimeHHmm(
            item.workshift__end_time || item.end_time || item.workshift_end_time
          );
          if (sTime && !checkInDirtyRef.current) {
            setValue('check_in_time', sTime);
            checkInFromLookupRef.current = true;
          }
          if (eTime && !checkOutDirtyRef.current) {
            setValue('check_out_time', eTime);
            checkOutFromLookupRef.current = true;
          }
        }
      } catch {
        // Ignore transient shift lookup failure so manual time entry remains responsive
      } finally {
        setPendingWorkshiftReq((curr) => (curr === capturedWorkshiftReq ? null : curr));
      }
    },
    [getValues, setValue]
  );

  // Clears lookup-populated punches when selection changes while preserving manual edits,
  // and recomputes shift punches if the new selection is a single employee on a timed status.
  const reconcileLookupPunchesForSelection = useCallback(
    (nextSelectedIds) => {
      const hadLookupPunch = checkInFromLookupRef.current || checkOutFromLookupRef.current;
      invalidateWorkshiftLookup();

      if (checkInFromLookupRef.current && !checkInDirtyRef.current) {
        setValue('check_in_time', '');
        checkInFromLookupRef.current = false;
      }
      if (checkOutFromLookupRef.current && !checkOutDirtyRef.current) {
        setValue('check_out_time', '');
        checkOutFromLookupRef.current = false;
      }

      const activeCompany = String(getValues('company') || '');
      const activeStatus = getValues('status');
      if (
        hadLookupPunch &&
        activeCompany &&
        nextSelectedIds.length === 1 &&
        !NO_TIME_STATUSES.includes(activeStatus) &&
        (!checkInDirtyRef.current || !checkOutDirtyRef.current)
      ) {
        const reqId = ++workshiftRequestRef.current;
        fetchEmployeeWorkshift(nextSelectedIds[0], activeCompany, reqId);
      }
    },
    [invalidateWorkshiftLookup, getValues, setValue, fetchEmployeeWorkshift]
  );

  const toggleEmployee = (empId) => {
    const strId = String(empId);
    const current = (getValues('employee_ids') || []).map(String);
    const next = current.includes(strId)
      ? current.filter((item) => item !== strId)
      : [...current, strId];
    setValue('employee_ids', next, { shouldValidate: true });
    reconcileLookupPunchesForSelection(next);
  };

  const handleSelectAll = (targetIds, select) => {
    const stringIds = targetIds.map(String);
    const current = (getValues('employee_ids') || []).map(String);
    const next = select
      ? Array.from(new Set([...current, ...stringIds]))
      : current.filter((id) => !stringIds.includes(id));
    setValue('employee_ids', next, { shouldValidate: true });
    reconcileLookupPunchesForSelection(next);
  };

  const handleEmployeeSearch = (query) => {
    setEmployeeSearchQuery(query);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      loadEmployeesList(true, query, 1);
    }, 300);
  };

  const handleLoadMoreEmployees = () => {
    loadEmployeesList(false, employeeSearchQuery, employeesPage);
  };

  const handleCompanyChange = (nextCompany) => {
    const nextCompanyStr = String(nextCompany || '');
    if (nextCompanyStr === String(watchedCompany || '')) return;
    querySessionRef.current += 1;
    invalidateWorkshiftLookup();
    allEmployeesRef.current.clear();
    setEmployeeList([]);
    setHasMoreEmployees(false);
    setEmployeeFetchError('');
    setIsResettingEmployees(Boolean(nextCompanyStr));
    if (checkInFromLookupRef.current && !checkInDirtyRef.current) {
      setValue('check_in_time', '');
      checkInFromLookupRef.current = false;
    }
    if (checkOutFromLookupRef.current && !checkOutDirtyRef.current) {
      setValue('check_out_time', '');
      checkOutFromLookupRef.current = false;
    }
    setValue('location', '');
    setValue('department', '');
    setValue('employee_ids', []);
    setValue('leave_id', '');
  };

  const handleLocationChange = () => {
    setValue('department', '');
  };

  const prevStatusRef = useRef('present');
  useEffect(() => {
    prevStatusRef.current = watchedStatus || 'present';
  }, [watchedStatus]);

  const handleStatusChange = async (status) => {
    const wasAbsent = prevStatusRef.current === 'absent';
    const isNoTime = NO_TIME_STATUSES.includes(status);
    invalidateWorkshiftLookup();
    const capturedWorkshiftReq = ++workshiftRequestRef.current;
    clearErrors(['check_in_time', 'check_out_time', 'leave_id']);

    if (isNoTime) {
      checkInDirtyRef.current = false;
      checkOutDirtyRef.current = false;
      checkInFromLookupRef.current = false;
      checkOutFromLookupRef.current = false;
      setValue('check_in_time', '');
      setValue('check_out_time', '');
      setValue('check_in_location', '');
      setValue('check_out_location', '');
      if (status !== 'on_leave') {
        setValue('leave_id', '');
      }
      return;
    }

    setValue('check_in_time', getValues('check_in_time') || '09:00');
    setValue('check_out_time', getValues('check_out_time') || '18:00');
    setValue('check_in_location', getValues('check_in_location') || 'Manual Entry');
    setValue('check_out_location', getValues('check_out_location') || 'Manual Entry');
    setValue('leave_id', '');

    const selectedIds = (getValues('employee_ids') || []).map(String);
    const singleEmpId = selectedIds.length === 1 ? selectedIds[0] : null;
    const capturedCompany = String(getValues('company') || '');
    if (
      singleEmpId &&
      capturedCompany &&
      wasAbsent &&
      (!checkInDirtyRef.current || !checkOutDirtyRef.current)
    ) {
      await fetchEmployeeWorkshift(singleEmpId, capturedCompany, capturedWorkshiftReq);
    }
  };

  const handleFormSubmit = (values) => {
    onSubmit?.(buildBulkManualAttendancePayload(values), form);
  };

  const isWorkshiftLookupPending =
    pendingWorkshiftReq !== null && pendingWorkshiftReq === workshiftRequestRef.current;
  const isTimeFieldsRequired = !NO_TIME_STATUSES.includes(watchedStatus);
  const submitDisabled =
    isResettingEmployees ||
    isWorkshiftLookupPending ||
    !watchedCompany ||
    !watchedStartDate ||
    !watchedEndDate ||
    watchedEmployeeIds.length === 0 ||
    (watchedStatus === 'on_leave' && !watchedLeaveId) ||
    (isTimeFieldsRequired && (!watchedCheckIn || !watchedCheckOut));

  return (
    <CrudModal
      guideId={guideId}
      show={show}
      onHide={onHide}
      title="Bulk Update Attendance"
      size="xl"
      fullscreen="md-down"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Bulk Update"
      submitDisabled={submitDisabled}
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          col={6}
          utilsApi={manualAttendanceApi.getUtils}
          onValueChange={handleCompanyChange}
          required
        />

        <Col xs={12} sm={6} md={3} {...guideAnchor('manual-attendance.bulk.field.start_date')}>
          <RHFDatePicker
            name="start_date"
            label="Start Date"
            max={todayStr}
            required
          />
        </Col>

        <Col xs={12} sm={6} md={3} {...guideAnchor('manual-attendance.bulk.field.end_date')}>
          <RHFDatePicker
            name="end_date"
            label="End Date"
            min={watchedStartDate || undefined}
            max={todayStr}
            required
          />
        </Col>

        <Col md={6} {...guideAnchor('manual-attendance.bulk.field.location')}>
          <RHFDropdown
            name="location"
            type="location"
            label="Location"
            placeholder="All Locations"
            companyId={watchedCompany}
            utilsApi={manualAttendanceApi.getUtils}
            onValueChange={handleLocationChange}
            disabled={!watchedCompany}
          />
        </Col>

        <Col md={6} {...guideAnchor('manual-attendance.bulk.field.department')}>
          <RHFDropdown
            name="department"
            type="department"
            label="Department"
            placeholder="All Departments"
            companyId={watchedCompany}
            dependencies={deptDependencies}
            utilsApi={manualAttendanceApi.getUtils}
            disabled={!watchedCompany}
          />
        </Col>

        <Col md={6} {...guideAnchor('manual-attendance.bulk.field.employees')}>
          {employeeFetchError && (
            <Alert variant="danger" className="py-2 px-3 fs-12 mb-2">
              {employeeFetchError}
            </Alert>
          )}
          <SearchableCheckboxList
            label="Select Employees"
            required
            items={formattedEmployees}
            selectedIds={watchedEmployeeIds.map(String)}
            onToggle={toggleEmployee}
            onSelectAll={handleSelectAll}
            onSearchChange={handleEmployeeSearch}
            placeholder="Search by name or ID…"
            disabled={submitting || !watchedCompany || isResettingEmployees}
            maxHeight="240px"
            hasMore={hasMoreEmployees}
            onLoadMore={handleLoadMoreEmployees}
            loadMoreLoading={loadingEmployees}
            gridMinWidth="220px"
            className="mb-0"
          />
        </Col>

        <Col md={6} {...guideAnchor('manual-attendance.bulk.field.status')}>
          <RHFDropdown
            name="status"
            type="status"
            label="Status"
            placeholder="Select Status"
            options={statusOptions}
            onValueChange={handleStatusChange}
            isClearable={false}
            required
          />
        </Col>

        {watchedStatus === 'on_leave' && (
          <Col md={12} {...guideAnchor('manual-attendance.bulk.field.leave_type')}>
            <RHFDropdown
              name="leave_id"
              type="leave_policy"
              label="Leave Type"
              placeholder="Select Leave Type"
              companyId={watchedCompany}
              utilsApi={manualAttendanceApi.getUtils}
              isClearable={false}
              required
            />
          </Col>
        )}

        {isTimeFieldsRequired && (
          <>
            <Col md={6} {...guideAnchor('manual-attendance.bulk.field.check_in_time')}>
              <RHFTimePicker
                name="check_in_time"
                label="Check In Time"
                className="mb-0"
                onChange={() => {
                  checkInDirtyRef.current = true;
                  checkInFromLookupRef.current = false;
                }}
                required
              />
            </Col>

            <Col md={6} {...guideAnchor('manual-attendance.bulk.field.check_out_time')}>
              <RHFTimePicker
                name="check_out_time"
                label="Check Out Time"
                className="mb-0"
                onChange={() => {
                  checkOutDirtyRef.current = true;
                  checkOutFromLookupRef.current = false;
                }}
                required
              />
            </Col>

            <Col md={6} {...guideAnchor('manual-attendance.bulk.field.check_in_location')}>
              <RHFTextInput
                name="check_in_location"
                label="Check In Location"
                placeholder="e.g. Manual Entry"
              />
            </Col>

            <Col md={6} {...guideAnchor('manual-attendance.bulk.field.check_out_location')}>
              <RHFTextInput
                name="check_out_location"
                label="Check Out Location"
                placeholder="e.g. Manual Entry"
              />
            </Col>
          </>
        )}

        <Col md={12} {...guideAnchor('manual-attendance.bulk.field.remarks')}>
          <RHFTextarea
            name="manually_attendance_notes"
            label="Remarks"
            rows={3}
            placeholder="Enter remarks..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
