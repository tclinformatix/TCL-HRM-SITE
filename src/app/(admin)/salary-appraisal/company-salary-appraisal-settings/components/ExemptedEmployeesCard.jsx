'use client';

import React, { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Badge, Card, CardBody, Col, Form, Table } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { useExemptEmployeesTableConfig } from '../hooks/useExemptEmployeesTableConfig';

/**
 * ExemptedEmployeesCard
 *
 * Dedicated sub-table component for viewing, searching, and managing
 * exempted employees within a Company Salary Appraisal Setting details page.
 */
export default function ExemptedEmployeesCard({
  employees = [],
  totalCount,
  can = {},
  canUpdate: propCanUpdate,
  onAddEmployees,
  onRemoveSingle,
  onRemoveBulk,
  colProps = { xl: 12 },
}) {
  const canUpdate = propCanUpdate !== undefined ? propCanUpdate : Boolean(can?.update);

  const [exemptSearch, setExemptSearch] = useState('');
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);

  // Filter exempt employees list by search term
  const filteredExemptEmployees = useMemo(() => {
    const list = employees || [];
    if (!exemptSearch.trim()) return list;
    const q = exemptSearch.toLowerCase();
    return list.filter(
      (item) =>
        item.employee_id?.toLowerCase().includes(q) ||
        item.employee_full_name?.toLowerCase().includes(q)
    );
  }, [employees, exemptSearch]);

  const handleToggleSelectRow = (empId) => {
    const idStr = String(empId);
    setSelectedEmployeeIds((prev) =>
      prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]
    );
  };

  const handleToggleSelectAll = () => {
    if (
      filteredExemptEmployees.length > 0 &&
      selectedEmployeeIds.length === filteredExemptEmployees.length
    ) {
      setSelectedEmployeeIds([]);
    } else {
      setSelectedEmployeeIds(
        filteredExemptEmployees.map((e) => String(e.employee_id)).filter(Boolean)
      );
    }
  };

  const allRowsSelected =
    filteredExemptEmployees.length > 0 &&
    selectedEmployeeIds.length === filteredExemptEmployees.length;

  const { columns: exemptTableColumns } = useExemptEmployeesTableConfig({
    selectedEmployeeIds,
    onToggleSelectRow: handleToggleSelectRow,
    onToggleSelectAll: handleToggleSelectAll,
    allRowsSelected,
    canUpdate,
    onRemove: onRemoveSingle,
  });

  const displayCount = totalCount !== undefined ? totalCount : employees.length;

  const handleBulkRemoveClick = () => {
    if (onRemoveBulk && selectedEmployeeIds.length > 0) {
      onRemoveBulk(selectedEmployeeIds, () => setSelectedEmployeeIds([]));
    }
  };

  const cardElement = (
    <Card className="border shadow-none mb-3">
      <div className="card-header bg-transparent py-2 border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-18 text-primary" />
          <h5 className="fs-14 fw-semibold mb-0 text-dark">Exempted Employees</h5>
          <Badge bg="primary" className="bg-opacity-10 text-primary border border-primary border-opacity-25 fs-11">
            {displayCount} {displayCount === 1 ? 'record' : 'records'}
          </Badge>
        </div>

        {canUpdate && (
          <div className="d-flex align-items-center gap-2">
            {selectedEmployeeIds.length > 0 && (
              <AppButton
                size="sm"
                variant="soft-danger"
                icon="solar:trash-bin-trash-broken"
                onClick={handleBulkRemoveClick}
              >
                Remove Selected ({selectedEmployeeIds.length})
              </AppButton>
            )}
            {onAddEmployees && (
              <AppButton
                size="sm"
                variant="primary"
                icon="solar:user-plus-broken"
                onClick={onAddEmployees}
              >
                Add Exempt Employees
              </AppButton>
            )}
          </div>
        )}
      </div>

      <CardBody className="p-3">
        {employees && employees.length > 0 ? (
          <div>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <p className="text-muted fs-12 mb-0">
                The following employees are exempted from automatic appraisal runs under this policy:
              </p>
              <div style={{ maxWidth: '280px' }} className="w-100">
                <Form.Control
                  type="search"
                  size="sm"
                  placeholder="Filter exempt employees..."
                  value={exemptSearch}
                  onChange={(e) => setExemptSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="table-responsive border rounded">
              <Table hover className="table-sm align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    {exemptTableColumns.map((col) => (
                      <th
                        key={col.key}
                        style={col.style}
                        className={col.headerClassName || ''}
                      >
                        {col.headerRender
                          ? col.headerRender()
                          : col.header
                          ? col.header()
                          : col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredExemptEmployees.length > 0 ? (
                    filteredExemptEmployees.map((emp, idx) => (
                      <tr key={emp.employee_id || idx}>
                        {exemptTableColumns.map((col) => (
                          <td key={col.key} className={col.className || ''}>
                            {col.render
                              ? col.render(emp[col.key], emp, idx)
                              : emp[col.key] || '—'}
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={exemptTableColumns.length}
                        className="text-center py-4 text-muted fs-13"
                      >
                        No exempt employees match &ldquo;{exemptSearch}&rdquo;
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 text-muted">
            <IconifyIcon
              icon="solar:users-group-two-rounded-broken"
              className="fs-32 mb-2 d-block mx-auto text-secondary opacity-50"
            />
            <p className="mb-2 fs-13">No employees are currently exempted under this policy.</p>
            {canUpdate && onAddEmployees && (
              <AppButton
                size="sm"
                variant="outline-primary"
                icon="solar:user-plus-broken"
                onClick={onAddEmployees}
              >
                Add Exempt Employees
              </AppButton>
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );

  return colProps ? <Col {...colProps}>{cardElement}</Col> : cardElement;
}

ExemptedEmployeesCard.propTypes = {
  employees: PropTypes.array,
  totalCount: PropTypes.number,
  can: PropTypes.object,
  canUpdate: PropTypes.bool,
  onAddEmployees: PropTypes.func,
  onRemoveSingle: PropTypes.func,
  onRemoveBulk: PropTypes.func,
  colProps: PropTypes.object,
};
