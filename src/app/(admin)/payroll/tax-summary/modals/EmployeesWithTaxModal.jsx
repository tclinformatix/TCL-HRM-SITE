'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Row, Col, InputGroup, Form } from 'react-bootstrap';
import { AppButton, AppModal, IconifyIcon } from '@/core';

export default function EmployeesWithTaxModal({
  show,
  onHide,
  employeesWithTax = [],
  formatCurrency,
  selectedPayrollRunId,
  onViewDetails,
}) {
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!show) setSearchTerm('');
  }, [show]);

  const filteredEmployees = useMemo(() => {
    if (!searchTerm) return employeesWithTax;
    const term = searchTerm.toLowerCase();
    return employeesWithTax.filter(
      (emp) =>
        (emp.employee_id && String(emp.employee_id).toLowerCase().includes(term)) ||
        (emp.employee_name && String(emp.employee_name).toLowerCase().includes(term))
    );
  }, [employeesWithTax, searchTerm]);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center">
          <IconifyIcon
            icon="solar:users-group-two-rounded-broken"
            className="me-2 text-primary"
          />
          <span>Employees with Tax Deductions</span>
        </div>
      }
      size="xl"
      showFooter={true}
      showSubmit={false}
      cancelLabel="Close"
    >
      {employeesWithTax.length > 0 ? (
        <div>
          <Row className="mb-3 align-items-center">
            <Col md={6}>
              <InputGroup size="sm">
                <InputGroup.Text>
                  <IconifyIcon icon="solar:magnifer-broken" />
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Search by Employee ID or Name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={6} className="text-end">
              <small className="text-muted fw-medium">
                Showing {filteredEmployees.length} of {employeesWithTax.length} employees with tax
                deductions
              </small>
            </Col>
          </Row>

          <div className="table-responsive bg-body rounded border">
            <table className="table table-sm align-middle text-nowrap table-hover mb-0">
              <thead className="table-light">
                <tr>
                  <th>Employee ID</th>
                  <th>Employee Name</th>
                  <th className="text-end">Net Salary</th>
                  <th className="text-end">Tax Deducted</th>
                  <th className="text-center" style={{ width: '100px' }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp) => (
                  <tr key={emp.employee_id}>
                    <td className="fw-semibold text-primary font-monospace">{emp.employee_id}</td>
                    <td className="fw-medium text-body">{emp.employee_name}</td>
                    <td className="text-end font-monospace">৳{formatCurrency(emp.net_salary)}</td>
                    <td className="text-end fw-semibold text-warning font-monospace">
                      ৳{formatCurrency(emp.total_tax_deducted)}
                    </td>
                    <td className="text-center">
                      <AppButton
                        variant="outline-primary"
                        size="sm"
                        title="View Tax Details"
                        onClick={() => {
                          onHide();
                          onViewDetails(selectedPayrollRunId, emp.employee_id);
                        }}
                      >
                        <IconifyIcon icon="solar:eye-broken" />
                      </AppButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredEmployees.length === 0 && searchTerm && (
            <div className="text-center py-4">
              <IconifyIcon icon="solar:magnifer-broken" className="fs-48 text-muted mb-3" />
              <h5 className="text-muted">No employees found</h5>
              <p className="text-muted">Try adjusting your search query</p>
              <AppButton variant="outline-secondary" size="sm" onClick={() => setSearchTerm('')}>
                Clear Search
              </AppButton>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-5">
          <IconifyIcon
            icon="solar:users-group-two-rounded-broken"
            className="fs-48 text-muted mb-3"
          />
          <h5 className="text-muted">No employees with tax deductions found</h5>
        </div>
      )}
    </AppModal>
  );
}
