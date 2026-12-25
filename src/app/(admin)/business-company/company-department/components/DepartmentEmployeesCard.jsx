'use client';

import React, { useMemo, useState } from 'react';
import { Card, CardBody, CardHeader, Form, Table } from 'react-bootstrap';
import Link from 'next/link';
import {
  AppButton,
  IconifyIcon,
  StatusBadge,
  formatDateText,
  guideAnchor,
} from '@/core';

const getInitials = (name) => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export default function DepartmentEmployeesCard({
  details,
  canAssign = false,
  selectedIds = [],
  onSelectionChange,
  onOpenAssign,
  onOpenBulkAssign,
  onRequestRemove,
}) {
  const [searchTerm, setSearchTerm] = useState('');

  const employees = useMemo(
    () => (Array.isArray(details?.employees) ? details.employees : []),
    [details?.employees]
  );
  const totalEmployees = details?.employee_count ?? employees.length;

  const filteredEmployees = useMemo(() => {
    if (!searchTerm.trim()) return employees;
    const term = searchTerm.trim().toLowerCase();
    return employees.filter((emp) => {
      const empId = String(emp.employee_id || '').toLowerCase();
      const name = String(emp.name || `${emp.first_name || ''} ${emp.last_name || ''}`).toLowerCase();
      const des = String(emp.designation?.title || '').toLowerCase();
      const loc = String(emp.working_location?.name || '').toLowerCase();
      return empId.includes(term) || name.includes(term) || des.includes(term) || loc.includes(term);
    });
  }, [employees, searchTerm]);

  const allVisibleSelected =
    filteredEmployees.length > 0 &&
    filteredEmployees.every((emp) => selectedIds.includes(emp.employee_id));

  const toggleSelectAll = () => {
    const visibleIds = filteredEmployees.map((emp) => emp.employee_id);
    onSelectionChange?.(
      allVisibleSelected
        ? selectedIds.filter((id) => !visibleIds.includes(id))
        : Array.from(new Set([...selectedIds, ...visibleIds]))
    );
  };

  const toggleSelect = (employeeId) => {
    onSelectionChange?.(
      selectedIds.includes(employeeId)
        ? selectedIds.filter((id) => id !== employeeId)
        : [...selectedIds, employeeId]
    );
  };

  const openBulkRemove = () => {
    onRequestRemove?.(employees.filter((emp) => selectedIds.includes(emp.employee_id)));
  };

  return (
    <Card className="h-auto details-card-animated border shadow-none mb-0 overflow-hidden">
      <CardHeader className="bg-body-tertiary py-3 px-3 border-bottom border-secondary-subtle d-flex align-items-center justify-content-between flex-wrap gap-2">
        <div className="d-flex align-items-center gap-2">
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-2 bg-primary-subtle text-primary"
            style={{ width: '30px', height: '30px' }}
          >
            <IconifyIcon icon="solar:users-group-two-rounded-bold-duotone" className="fs-16" />
          </span>
          <div className="d-flex align-items-center gap-2">
            <h6 className="mb-0 fw-semibold text-body-emphasis">Assigned Employees</h6>
            <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2 py-0.5 fs-11 fw-semibold">
              {totalEmployees}
            </span>
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          {(employees.length > 3 || Boolean(searchTerm)) && (
            <div className="position-relative" style={{ minWidth: '220px' }}>
              <IconifyIcon
                icon="solar:magnifer-broken"
                className="position-absolute top-50 translate-middle-y text-muted fs-14"
                style={{ left: '10px', pointerEvents: 'none' }}
              />
              <input
                type="text"
                className="form-control form-control-sm ps-4"
                placeholder="Search ID, name, role..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          )}

          {canAssign && (
            <>
              {selectedIds.length > 0 && (
                <AppButton
                  pill
                  size="sm"
                  variant="outline-danger"
                  icon="solar:user-minus-broken"
                  onClick={openBulkRemove}
                >
                  Remove ({selectedIds.length})
                </AppButton>
              )}
              <AppButton
                pill
                size="sm"
                variant="outline-primary"
                icon="solar:users-group-two-rounded-broken"
                onClick={onOpenBulkAssign}
                {...guideAnchor('company-department/detail.bulk-assign-button')}
              >
                Bulk Assign
              </AppButton>
              <AppButton
                pill
                size="sm"
                variant="primary"
                icon="solar:user-plus-broken"
                onClick={onOpenAssign}
                {...guideAnchor('company-department/detail.assign-button')}
              >
                Assign Employee
              </AppButton>
            </>
          )}
        </div>
      </CardHeader>

      <CardBody className="p-0">
        {filteredEmployees.length > 0 ? (
          <div className="table-responsive">
            <Table hover className="align-middle mb-0 fs-13">
              <thead
                className="bg-light-subtle text-uppercase fs-11 text-muted border-bottom"
                style={{ letterSpacing: '0.04em' }}
              >
                <tr>
                  {canAssign && (
                    <th scope="col" style={{ width: '44px' }} className="text-center ps-3 py-2.5">
                      <Form.Check
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAll}
                        aria-label="Select all visible employees"
                      />
                    </th>
                  )}
                  <th scope="col" className={`py-2.5 ${canAssign ? '' : 'ps-3'}`} style={{ width: '150px' }}>
                    Employee ID
                  </th>
                  <th scope="col" className="py-2.5">
                    Employee
                  </th>
                  <th scope="col" className="py-2.5">
                    Designation
                  </th>
                  <th scope="col" className="py-2.5">
                    Working Location
                  </th>
                  <th scope="col" className="py-2.5" style={{ width: '125px' }}>
                    Status
                  </th>
                  <th scope="col" className="py-2.5" style={{ width: '135px' }}>
                    Joining Date
                  </th>
                  {canAssign && (
                    <th scope="col" style={{ width: '84px' }} className="text-end pe-3 py-2.5">
                      Action
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp, index) => {
                  const fullName =
                    emp.name || [emp.first_name, emp.last_name].filter(Boolean).join(' ');
                  const isChecked = selectedIds.includes(emp.employee_id);
                  return (
                    <tr key={emp.employee_id || index} className={isChecked ? 'table-active' : ''}>
                      {canAssign && (
                        <td className="text-center ps-3 py-2.5">
                          <Form.Check
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelect(emp.employee_id)}
                            aria-label={`Select ${fullName || emp.employee_id}`}
                          />
                        </td>
                      )}
                      <td className={`py-2.5 ${canAssign ? '' : 'ps-3'}`}>
                        <Link
                          href={`/employees/${emp.employee_id}`}
                          className="font-monospace fw-semibold text-primary px-2 py-1 rounded-pill bg-primary-subtle border border-primary-subtle text-decoration-none d-inline-block fs-12"
                        >
                          {emp.employee_id}
                        </Link>
                      </td>
                      <td className="py-2.5">
                        <div className="d-flex align-items-center gap-2">
                          <span
                            className="rounded-circle bg-primary-subtle text-primary fw-semibold d-inline-flex align-items-center justify-content-center flex-shrink-0 fs-11"
                            style={{ width: '30px', height: '30px' }}
                          >
                            {getInitials(fullName)}
                          </span>
                          <Link
                            href={`/employees/${emp.employee_id}`}
                            className="fw-semibold text-body-emphasis text-decoration-none"
                          >
                            {fullName || <span className="text-muted opacity-50">—</span>}
                          </Link>
                        </div>
                      </td>
                      <td className="py-2.5">
                        {emp.designation?.title ? (
                          <span className="text-body-secondary fs-12 d-inline-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:case-minimalistic-broken" className="text-muted fs-14" />
                            {emp.designation.title}
                          </span>
                        ) : (
                          <span className="text-muted opacity-50">—</span>
                        )}
                      </td>
                      <td className="py-2.5">
                        {emp.working_location?.name ? (
                          <span className="text-body-secondary fs-12 d-inline-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:map-point-broken" className="text-muted fs-14" />
                            {emp.working_location.name}
                          </span>
                        ) : (
                          <span className="text-muted opacity-50">—</span>
                        )}
                      </td>
                      <td className="py-2.5">
                        {emp.status ? (
                          <StatusBadge value={emp.status} />
                        ) : (
                          <span className="text-muted opacity-50">—</span>
                        )}
                      </td>
                      <td className="font-monospace text-muted fs-12 py-2.5">
                        {emp.joining_date ? formatDateText(emp.joining_date) : <span className="opacity-50">—</span>}
                      </td>
                      {canAssign && (
                        <td className="text-end pe-3 py-2.5">
                          <AppButton
                            size="sm"
                            variant="soft-danger"
                            icon="solar:user-minus-broken"
                            title="Remove from department"
                            onClick={() => onRequestRemove?.([emp])}
                          />
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        ) : (
          <div className="text-center py-5 px-3">
            <div className="avatar-md mx-auto mb-3 text-muted d-flex align-items-center justify-content-center">
              <IconifyIcon
                icon="solar:users-group-two-rounded-broken"
                className="fs-48 text-muted opacity-50"
              />
            </div>
            <h6 className="text-body-emphasis fw-semibold mb-1">
              {searchTerm
                ? 'No matching employees found'
                : 'No employees assigned to this department yet.'}
            </h6>
            <p className="text-muted fs-13 mb-3">
              {searchTerm
                ? `No employees match "${searchTerm}". Try another search term.`
                : 'Assign employees to this department to track headcounts, designations, and hierarchy.'}
            </p>
            {!searchTerm && canAssign && (
              <div className="d-flex justify-content-center gap-2">
                <AppButton
                  pill
                  size="sm"
                  variant="primary"
                  icon="solar:user-plus-broken"
                  onClick={onOpenAssign}
                >
                  Assign Employee
                </AppButton>
                <AppButton
                  pill
                  size="sm"
                  variant="outline-primary"
                  icon="solar:users-group-two-rounded-broken"
                  onClick={onOpenBulkAssign}
                >
                  Bulk Assign
                </AppButton>
              </div>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
