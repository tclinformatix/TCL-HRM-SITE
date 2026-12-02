'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Alert, Row, Col } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  IconifyIcon,
  zodResolver,
  subAnchor,
  showToast,
} from '@/core';
import { employeeSpecificHolidayApi } from '../utils/employeeSpecificHolidayApi';
import {
  WEEKDAY_CHOICES,
  bulkEmployeeSpecificHolidaySchema,
  buildBulkEmployeeSpecificHolidayPayload,
} from '../config/form.config';

const DEFAULT_VALUES = {
  company: '',
  location_id: '',
  department_id: '',
  designation_id: '',
  employees: [],
  holiday_days: [],
};

const getEmployeeName = (emp) => {
  if (!emp) return '';
  return [
    emp.employee_first_name,
    emp.employee_middle_name,
    emp.employee_last_name,
  ]
    .filter(Boolean)
    .join(' ');
};

/**
 * Bulk Update Employee Specific Holidays Modal (Mode B — Zod + RHF + CrudModal)
 * Autonomous company/location/department/designation filtering without prop drilling.
 */
export default function BulkUpdateEmployeeSpecificHolidayModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  guideId = 'holiday.employee.bulk',
}) {
  const form = useForm({
    resolver: zodResolver(bulkEmployeeSpecificHolidaySchema),
    defaultValues: DEFAULT_VALUES,
  });

  const { watch, setValue, reset } = form;

  const watchedCompany = watch('company');
  const watchedLocation = watch('location_id');
  const watchedDepartment = watch('department_id');
  const watchedDesignation = watch('designation_id');
  const selectedEmployees = watch('employees') || [];
  const selectedDays = watch('holiday_days') || [];

  const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [employeeFetchError, setEmployeeFetchError] = useState('');
  const [employeesPage, setEmployeesPage] = useState(1);
  const [hasMoreEmployees, setHasMoreEmployees] = useState(false);
  const [firstPageReady, setFirstPageReady] = useState(false);
  const [loadingMoreEmployees, setLoadingMoreEmployees] = useState(false);
  const querySessionRef = useRef(0);
  const wasOpenRef = useRef(false);

  // Reset modal state on open/close transitions only
  useEffect(() => {
    if (!show) {
      wasOpenRef.current = false;
      querySessionRef.current += 1;
      setFirstPageReady(false);
      setLoadingEmployees(false);
      setLoadingMoreEmployees(false);
      setEmployeeFetchError('');
      return;
    }

    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      querySessionRef.current += 1;
      reset(DEFAULT_VALUES);
      setEmployeeSearchTerm('');
      setEmployees([]);
      setEmployeesPage(1);
      setHasMoreEmployees(false);
      setFirstPageReady(false);
      setLoadingEmployees(false);
      setLoadingMoreEmployees(false);
      setEmployeeFetchError('');
    }
  }, [show, reset]);

  const deptDependencies = useMemo(
    () => (watchedLocation ? { locationId: watchedLocation } : undefined),
    [watchedLocation]
  );

  const desigDependencies = useMemo(() => {
    const deps = {};
    if (watchedLocation) deps.locationId = watchedLocation;
    if (watchedDepartment) deps.departmentId = watchedDepartment;
    return Object.keys(deps).length > 0 ? deps : undefined;
  }, [watchedLocation, watchedDepartment]);

  // Fetch filtered employees with debounce; invalidates any prior page-1 or pagination request
  useEffect(() => {
    const sessionId = ++querySessionRef.current;
    setFirstPageReady(false);
    setHasMoreEmployees(false);
    setEmployeesPage(1);
    setLoadingMoreEmployees(false);

    if (!show || !watchedCompany) {
      setEmployees([]);
      setLoadingEmployees(false);
      return;
    }

    setLoadingEmployees(true);
    setEmployeeFetchError('');
    const timer = setTimeout(async () => {
      try {
        const res = await employeeSpecificHolidayApi.getUtils({
          company_id: watchedCompany,
          location_id: watchedLocation,
          department_id: watchedDepartment,
          designation_id: watchedDesignation,
          employee: 'true',
          employee_search: employeeSearchTerm,
          employees_page: 1,
        });
        if (querySessionRef.current !== sessionId) return;
        setEmployees(res?.employees?.results || []);
        setEmployeesPage(1);
        setHasMoreEmployees(Boolean(res?.employees?.next));
        setFirstPageReady(true);
      } catch (e) {
        if (querySessionRef.current === sessionId) {
          setEmployees([]);
          setEmployeeFetchError(
            e?.response?.data?.detail || e?.message || 'Failed to load employees. Please try again.'
          );
        }
      } finally {
        if (querySessionRef.current === sessionId) {
          setLoadingEmployees(false);
        }
      }
    }, 350);

    return () => {
      querySessionRef.current += 1;
      clearTimeout(timer);
    };
  }, [
    show,
    watchedCompany,
    watchedLocation,
    watchedDepartment,
    watchedDesignation,
    employeeSearchTerm,
  ]);

  const loadMoreEmployees = useCallback(async () => {
    if (!firstPageReady || loadingMoreEmployees || !hasMoreEmployees || !watchedCompany) return;
    const sessionId = querySessionRef.current;
    setLoadingMoreEmployees(true);
    const nextPage = employeesPage + 1;
    try {
      const res = await employeeSpecificHolidayApi.getUtils({
        company_id: watchedCompany,
        location_id: watchedLocation,
        department_id: watchedDepartment,
        designation_id: watchedDesignation,
        employee: 'true',
        employee_search: employeeSearchTerm,
        employees_page: nextPage,
      });
      if (querySessionRef.current !== sessionId) return;
      const newResults = res?.employees?.results || [];
      setEmployees((prev) => [...prev, ...newResults]);
      setEmployeesPage(nextPage);
      setHasMoreEmployees(Boolean(res?.employees?.next));
    } catch (e) {
      if (querySessionRef.current === sessionId) {
        showToast(
          e?.response?.data?.detail || e?.message || 'Failed to load more employees.',
          'danger'
        );
      }
    } finally {
      if (querySessionRef.current === sessionId) {
        setLoadingMoreEmployees(false);
      }
    }
  }, [
    firstPageReady,
    loadingMoreEmployees,
    hasMoreEmployees,
    watchedCompany,
    watchedLocation,
    watchedDepartment,
    watchedDesignation,
    employeeSearchTerm,
    employeesPage,
  ]);

  const handleEmployeeToggle = useCallback(
    (employeeId) => {
      const idStr = String(employeeId);
      const next = selectedEmployees.includes(idStr)
        ? selectedEmployees.filter((id) => id !== idStr)
        : [...selectedEmployees, idStr];
      setValue('employees', next, { shouldValidate: true });
    },
    [selectedEmployees, setValue]
  );

  const handleSelectAllEmployees = useCallback(
    (ids, select) => {
      const strIds = ids.map(String);
      if (select) {
        const next = Array.from(new Set([...selectedEmployees, ...strIds]));
        setValue('employees', next, { shouldValidate: true });
      } else {
        const next = selectedEmployees.filter((id) => !strIds.includes(String(id)));
        setValue('employees', next, { shouldValidate: true });
      }
    },
    [selectedEmployees, setValue]
  );

  const handleBulkDayToggle = useCallback(
    (day) => {
      const next = selectedDays.includes(day)
        ? selectedDays.filter((d) => d !== day)
        : [...selectedDays, day];
      setValue('holiday_days', next, { shouldValidate: true });
    },
    [selectedDays, setValue]
  );

  const checkboxListItems = useMemo(
    () =>
      employees.map((emp) => {
        const name = getEmployeeName(emp);
        const dept = emp.employee_department__name || '';
        const desig = emp.employee_designation__title || '';
        return {
          id: String(emp.employee_id),
          name,
          subtitle: [dept, desig].filter(Boolean).join(' | '),
        };
      }),
    [employees]
  );

  const handleFormSubmit = (values) => {
    onSubmit?.(buildBulkEmployeeSpecificHolidayPayload(values), form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Bulk Update Employee Specific Holidays"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Apply Bulk Update"
      submitDisabled={selectedEmployees.length === 0 || selectedDays.length === 0}
      guideId={guideId}
    >
      <div className="d-flex flex-column gap-4">
        {/* Step 1: Filter Employees */}
        <div
          className="bg-light-subtle rounded-3 p-3 border border-light-subtle shadow-sm"
          {...subAnchor(guideId, 'field.filters')}
        >
          <div className="d-flex align-items-center mb-3 pb-2 border-bottom">
            <div
              className="d-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary rounded-circle fw-bold fs-14"
              style={{ width: '28px', height: '28px' }}
            >
              1
            </div>
            <h6 className="mb-0 fw-bold text-body fs-14 ms-2">Filter Employees</h6>
          </div>

          <Row className="g-3">
            <RHFCompanyField
              name="company"
              utilsApi={employeeSpecificHolidayApi.getUtils}
              col={6}
              required={false}
              autoHideIfSingle={false}
              autoSelectSingle={true}
              resetFieldsOnChange={['location_id', 'department_id', 'designation_id', 'employees']}
            />

            <Col md={6}>
              <RHFDropdown
                name="location_id"
                type="location"
                label="Location"
                placeholder="All Locations"
                utilsApi={employeeSpecificHolidayApi.getUtils}
                companyId={watchedCompany}
                disabled={!watchedCompany}
                resetFieldsOnChange={['department_id', 'designation_id']}
                isClearable
              />
            </Col>

            <Col md={6}>
              <RHFDropdown
                name="department_id"
                type="department"
                label="Department"
                placeholder="All Departments"
                utilsApi={employeeSpecificHolidayApi.getUtils}
                companyId={watchedCompany}
                dependencies={deptDependencies}
                disabled={!watchedCompany}
                resetFieldsOnChange={['designation_id']}
                isClearable
              />
            </Col>

            <Col md={6}>
              <RHFDropdown
                name="designation_id"
                type="designation_id"
                label="Designation"
                placeholder="All Designations"
                utilsApi={employeeSpecificHolidayApi.getUtils}
                companyId={watchedCompany}
                dependencies={desigDependencies}
                disabled={!watchedCompany}
                isClearable
              />
            </Col>
          </Row>
        </div>

        {/* Step 2: Select Employees */}
        <div
          className="bg-light-subtle rounded-3 p-3 border border-light-subtle shadow-sm"
          {...subAnchor(guideId, 'field.employees')}
        >
          <div className="d-flex align-items-center mb-3 pb-2 border-bottom">
            <div
              className="d-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary rounded-circle fw-bold fs-14"
              style={{ width: '28px', height: '28px' }}
            >
              2
            </div>
            <h6 className="mb-0 fw-bold text-body fs-14 ms-2">Select Employees</h6>
          </div>

          {employeeFetchError && (
            <Alert variant="danger" className="py-2 px-3 fs-13 mb-3">
              {employeeFetchError}
            </Alert>
          )}

          <SearchableCheckboxList
            items={checkboxListItems}
            selectedIds={selectedEmployees}
            onToggle={handleEmployeeToggle}
            onSelectAll={handleSelectAllEmployees}
            onSearchChange={setEmployeeSearchTerm}
            placeholder="Search employees in list..."
            maxHeight="250px"
            disabled={loadingEmployees}
            showIdBadge={true}
            emptyText={loadingEmployees ? 'Loading employees...' : 'No matching employees'}
            gridMinWidth="260px"
            hasMore={firstPageReady && hasMoreEmployees}
            onLoadMore={loadMoreEmployees}
            loadMoreLoading={loadingMoreEmployees}
            dropdown={true}
          />
        </div>

        {/* Step 3: Define Holiday Days */}
        <div
          className="bg-light-subtle rounded-3 p-3 border border-light-subtle shadow-sm"
          {...subAnchor(guideId, 'field.holiday_days')}
        >
          <div className="d-flex align-items-center mb-3 pb-2 border-bottom">
            <div
              className="d-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary rounded-circle fw-bold fs-14"
              style={{ width: '28px', height: '28px' }}
            >
              3
            </div>
            <h6 className="mb-0 fw-bold text-body fs-14 ms-2">Define Holiday Days</h6>
          </div>

          <Row className="g-2">
            {WEEKDAY_CHOICES.map((day) => {
              const isChecked = selectedDays.includes(day.value);
              return (
                <Col key={day.value} xs={6} sm={4} md={3}>
                  <div
                    role="button"
                    tabIndex={0}
                    aria-pressed={isChecked}
                    onClick={() => handleBulkDayToggle(day.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleBulkDayToggle(day.value);
                      }
                    }}
                    className={`d-flex align-items-center justify-content-between gap-2 rounded-3 border list-item-interactive h-100 ${isChecked
                      ? 'border-primary bg-primary bg-opacity-10 text-primary fw-semibold'
                      : 'border-secondary-subtle bg-body text-body'
                      }`}
                    style={{
                      cursor: 'pointer',
                      transition: 'all 0.2s ease-in-out',
                      padding: '10px 12px',
                    }}
                  >
                    <span className="fs-12 min-w-0 text-break">{day.label}</span>
                    {isChecked ? (
                      <IconifyIcon
                        icon="solar:check-circle-bold"
                        className="text-primary fs-16 animate-scale-in flex-shrink-0"
                      />
                    ) : (
                      <div
                        className="checkbox-outline-custom bg-light-subtle flex-shrink-0"
                        style={{
                          border: '2px solid var(--bs-border-color)',
                          width: '16px',
                          height: '16px',
                        }}
                      />
                    )}
                  </div>
                </Col>
              );
            })}
          </Row>
        </div>
      </div>
    </CrudModal>
  );
}
