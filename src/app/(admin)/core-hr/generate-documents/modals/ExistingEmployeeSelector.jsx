'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { Alert, Badge, Col, Form, InputGroup, Row, Spinner } from 'react-bootstrap';
import { AppButton, IconifyIcon, UniversalSearchableDropdown } from '@/core';

const EMPTY_ARRAY = [];

export default function ExistingEmployeeSelector({
  employees = EMPTY_ARRAY,
  employeesLoading = false,
  employeesError = null,
  onRetryEmployees = null,
  companies = EMPTY_ARRAY,
  locations = EMPTY_ARRAY,
  departments = EMPTY_ARRAY,
  selectedEmployeeIds = EMPTY_ARRAY,
  onToggle,
  onSelectAll,
  onDeselectAll,
  disabled = false,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');

  const filteredLocations = useMemo(
    () => locations.filter((loc) => String(loc.company ?? '') === companyFilter),
    [locations, companyFilter]
  );

  const filteredDepartments = useMemo(
    () => departments.filter((dept) => String(dept.location ?? '') === locationFilter),
    [departments, locationFilter]
  );

  const filteredEmployees = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return employees.filter((employee) => {
      const matchesSearch =
        !q ||
        employee.employee_full_name?.toLowerCase().includes(q) ||
        employee.employee_id?.toLowerCase().includes(q);

      const matchesCompany =
        !companyFilter || String(employee.employee_company ?? '') === companyFilter;

      const matchesDepartment =
        !departmentFilter || String(employee.employee_department ?? '') === departmentFilter;

      const matchesLocation =
        !locationFilter || String(employee.employee_working_location ?? '') === locationFilter;

      return matchesSearch && matchesCompany && matchesDepartment && matchesLocation;
    });
  }, [employees, searchTerm, companyFilter, departmentFilter, locationFilter]);

  const companyOptions = useMemo(
    () => companies.map((company) => ({ value: String(company.id), label: company.name })),
    [companies]
  );

  const locationOptions = useMemo(
    () => filteredLocations.map((loc) => ({ value: String(loc.id), label: loc.name })),
    [filteredLocations]
  );

  const departmentOptions = useMemo(
    () => filteredDepartments.map((dept) => ({ value: String(dept.id), label: dept.name })),
    [filteredDepartments]
  );

  const selectedSet = useMemo(() => new Set(selectedEmployeeIds), [selectedEmployeeIds]);

  return (
    <div>
      <div className="mb-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
        <h6 className="mb-0">
          Select Employees
          <Badge bg="info" className="ms-2">
            {selectedEmployeeIds.length} selected
          </Badge>
        </h6>
        <div className="d-flex gap-2">
          <AppButton
            type="button"
            variant="outline-primary"
            size="sm"
            disabled={disabled || filteredEmployees.length === 0}
            onClick={() =>
              onSelectAll(
                Array.from(
                  new Set([
                    ...selectedEmployeeIds,
                    ...filteredEmployees.map((emp) => emp.employee_id),
                  ])
                )
              )
            }
          >
            Select All ({filteredEmployees.length})
          </AppButton>
          <AppButton
            type="button"
            variant="outline-secondary"
            size="sm"
            disabled={disabled || selectedEmployeeIds.length === 0}
            onClick={onDeselectAll}
          >
            Deselect All
          </AppButton>
        </div>
      </div>

      {/* Search */}
      <Row className="mb-3">
        <Col md={12}>
          <InputGroup size="sm">
            <InputGroup.Text>
              <IconifyIcon icon="solar:magnifer-broken" />
            </InputGroup.Text>
            <Form.Control
              type="text"
              placeholder="Search employees by name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              disabled={disabled}
            />
          </InputGroup>
        </Col>
      </Row>

      {/* Cascading Filters */}
      <Row className="g-2 mb-3">
        <Col md={4}>
          <UniversalSearchableDropdown
            size="sm"
            options={companyOptions}
            value={companyFilter}
            disabled={disabled}
            placeholder="All Companies"
            showIcon={false}
            isClearable
            onValueChange={(val) => {
              setCompanyFilter(val || '');
              setLocationFilter('');
              setDepartmentFilter('');
            }}
          />
        </Col>
        <Col md={4}>
          <UniversalSearchableDropdown
            size="sm"
            options={locationOptions}
            value={locationFilter}
            disabled={disabled || !companyFilter}
            placeholder="All Locations"
            showIcon={false}
            isClearable
            onValueChange={(val) => {
              setLocationFilter(val || '');
              setDepartmentFilter('');
            }}
          />
        </Col>
        <Col md={4}>
          <UniversalSearchableDropdown
            size="sm"
            options={departmentOptions}
            value={departmentFilter}
            disabled={disabled || !locationFilter || !companyFilter}
            placeholder="All Departments"
            showIcon={false}
            isClearable
            onValueChange={(val) => setDepartmentFilter(val || '')}
          />
        </Col>
      </Row>

      {/* Employee List */}
      {employeesError ? (
        <Alert
          variant="danger"
          className="d-flex align-items-center justify-content-between gap-2 mb-0 fs-13"
        >
          <span>
            <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
            {employeesError?.message || 'Failed to load employees.'}
          </span>
          {onRetryEmployees && (
            <AppButton
              type="button"
              variant="outline-danger"
              size="sm"
              onClick={onRetryEmployees}
            >
              Retry
            </AppButton>
          )}
        </Alert>
      ) : (
        <>
          <div className="border rounded" style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {employeesLoading ? (
              <div className="text-center py-4">
                <Spinner animation="border" size="sm" />
                <p className="mt-2 mb-0 text-muted">Loading employees...</p>
              </div>
            ) : filteredEmployees.length > 0 ? (
              filteredEmployees.map((employee) => {
                const isSelected = selectedSet.has(employee.employee_id);
                const checkboxId = `doc-gen-emp-${employee.employee_id}`;
                return (
                  <label
                    key={employee.employee_id}
                    htmlFor={checkboxId}
                    className={`d-flex align-items-center p-3 border-bottom mb-0 ${
                      disabled ? '' : 'cursor-pointer'
                    } ${isSelected ? 'bg-primary bg-opacity-10' : ''}`}
                    style={{ cursor: disabled ? 'default' : 'pointer' }}
                  >
                    <Form.Check
                      id={checkboxId}
                      type="checkbox"
                      checked={isSelected}
                      disabled={disabled}
                      onChange={() => onToggle(employee.employee_id)}
                      className="me-3"
                    />
                    {employee.employee_photo ? (
                      <Image
                        src={employee.employee_photo}
                        alt={employee.employee_full_name || 'Employee'}
                        className="avatar-sm rounded-circle me-3"
                        width={40}
                        height={40}
                      />
                    ) : (
                      <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0">
                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                      </div>
                    )}
                    <div className="flex-grow-1 min-w-0">
                      <div className="fw-medium text-truncate">{employee.employee_full_name}</div>
                      <small className="text-muted">
                        ID: {employee.employee_id} | {employee.employee_department_name || 'N/A'} |{' '}
                        {employee.employee_designation_name || 'N/A'}
                      </small>
                    </div>
                  </label>
                );
              })
            ) : (
              <div className="p-4 text-center text-muted">
                <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 mb-2" />
                <p className="mb-0">No employees found</p>
              </div>
            )}
          </div>
          <small className="text-muted mt-2 d-block">
            Showing {filteredEmployees.length} employees
          </small>
        </>
      )}
    </div>
  );
}
