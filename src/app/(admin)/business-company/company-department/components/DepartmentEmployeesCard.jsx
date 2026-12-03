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

  const employees = Array.isArray(details?.employees) ? details.employees : [];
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
    <Card className="h-auto details-card-animated border shadow-none mb-0">
      <CardHeader className="bg-body-tertiary py-2.5 px-3 border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:users-group-two-rounded-bold-duotone" className="text-primary fs-18" />
          <h6 className="mb-0 fw-bold text-body-emphasis">Assigned Employees ({totalEmployees})</h6>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          {employees.length > 5 && (
            <div style={{ minWidth: '200px' }}>
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Search employees..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          )}
          {canAssign && (
            <>
              {selectedIds.length > 0 && (
                <AppButton
                  size="sm"
                  variant="outline-danger"
                  icon="solar:user-minus-broken"
                  onClick={openBulkRemove}
                >
                  Remove Selected ({selectedIds.length})
                </AppButton>
              )}
              <AppButton
                size="sm"
                variant="outline-primary"
                icon="solar:users-group-two-rounded-broken"
                onClick={onOpenBulkAssign}
                {...guideAnchor('company-department/detail.bulk-assign-button')}
              >
                Bulk Assign
              </AppButton>
              <AppButton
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
              <thead className="bg-body-tertiary text-uppercase fs-11 text-muted">
                <tr>
                  {canAssign && (
                    <th scope="col" style={{ width: '40px' }} className="text-center">
                      <Form.Check
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAll}
                        aria-label="Select all visible employees"
                      />
                    </th>
                  )}
                  <th scope="col" style={{ width: '160px' }}>
                    Employee ID
                  </th>
                  <th scope="col">Employee Name</th>
                  <th scope="col">Designation</th>
                  <th scope="col">Working Location</th>
                  <th scope="col" style={{ width: '130px' }}>
                    Status
                  </th>
                  <th scope="col" style={{ width: '150px' }}>
                    Joining Date
                  </th>
                  {canAssign && (
                    <th scope="col" style={{ width: '80px' }} className="text-end">
                      Action
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp, index) => {
                  const fullName =
                    emp.name || [emp.first_name, emp.last_name].filter(Boolean).join(' ') || '—';
                  const isChecked = selectedIds.includes(emp.employee_id);
                  return (
                    <tr key={emp.employee_id || index}>
                      {canAssign && (
                        <td className="text-center">
                          <Form.Check
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelect(emp.employee_id)}
                            aria-label={`Select ${fullName}`}
                          />
                        </td>
                      )}
                      <td>
                        <Link
                          href={`/employees/${emp.employee_id}`}
                          className="font-monospace fw-semibold text-primary px-2 py-1 rounded bg-primary-subtle text-decoration-none d-inline-block fs-12"
                        >
                          {emp.employee_id}
                        </Link>
                      </td>
                      <td>
                        <span className="fw-bold text-body-emphasis">{fullName}</span>
                      </td>
                      <td>
                        <span className="text-muted fs-12">
                          {emp.designation?.title || '—'}
                        </span>
                      </td>
                      <td>
                        <span className="text-muted fs-12">
                          {emp.working_location?.name || '—'}
                        </span>
                      </td>
                      <td>
                        <StatusBadge value={emp.status || 'Active'} />
                      </td>
                      <td className="font-monospace text-muted fs-12">
                        {emp.joining_date ? formatDateText(emp.joining_date) : '—'}
                      </td>
                      {canAssign && (
                        <td className="text-end">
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
                  size="sm"
                  variant="primary"
                  icon="solar:user-plus-broken"
                  onClick={onOpenAssign}
                >
                  Assign Employee
                </AppButton>
                <AppButton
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
