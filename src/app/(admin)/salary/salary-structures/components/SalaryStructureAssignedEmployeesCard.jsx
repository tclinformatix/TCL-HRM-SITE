'use client';

import React from 'react';
import PropTypes from 'prop-types';
import { Badge, Card, CardBody, Col, Spinner, Table } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import TableSearch from '@/components/table/TableSearch';
import PaginationBar from '@/components/table/PaginationBar';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

/**
 * SalaryStructureAssignedEmployeesCard
 *
 * Dedicated component for displaying, filtering, and managing the assigned employees
 * table within a Salary Structure details view.
 */
const SalaryStructureAssignedEmployeesCard = ({
  employees = [],
  columns = [],
  loading = false,
  pagination = { count: 0, total_pages: 1, current_page: 1, page_size: 20 },
  page = 1,
  pageSize = 20,
  search = '',
  status = '',
  selectedRowIds = [],
  can = {},
  canCreate: propCanCreate,
  canUpdate: propCanUpdate,
  onSearchChange,
  onStatusChange,
  onPageChange,
  onPageSizeChange,
  onClearFilters,
  onAssignEmployees,
  onRemoveSelected,
  onRemoveAll,
  colProps = { xl: 12 },
}) => {
  const canCreate = propCanCreate !== undefined ? propCanCreate : Boolean(can?.create);
  const canUpdate = propCanUpdate !== undefined ? propCanUpdate : Boolean(can?.update);

  const handleClear = () => {
    if (onClearFilters) {
      onClearFilters();
    } else {
      onSearchChange?.('');
      onStatusChange?.('');
      onPageChange?.(1);
    }
  };

  const cardElement = (
    <Card className="border shadow-none mb-3">
      <div className="card-header bg-transparent py-2 border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon
            icon="solar:users-group-two-rounded-broken"
            className="fs-18 text-primary"
          />
          <h5 className="fs-14 fw-semibold mb-0 text-dark">Assigned Employees</h5>
          <Badge
            bg="primary"
            className="bg-opacity-10 text-primary border border-primary border-opacity-25 fs-11"
          >
            {pagination.count ?? employees.length}
          </Badge>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          {onSearchChange && (
            <TableSearch
              value={search}
              onChange={onSearchChange}
              placeholder="Search name or ID..."
              width={210}
            />
          )}
          {onStatusChange && (
            <div style={{ width: '130px' }}>
              <UniversalSearchableDropdown
                size="sm"
                compact={true}
                style={{ height: '34px', minHeight: '34px' }}
                options={[
                  { value: '', label: 'All Status' },
                  { value: 'true', label: 'Active' },
                  { value: 'false', label: 'Inactive' },
                ]}
                value={status}
                onChange={(e) => onStatusChange(e.target.value)}
                placeholder="All Status"
                showIcon={false}
                searchable={false}
                isClearable={false}
              />
            </div>
          )}
          {canCreate && onAssignEmployees && (
            <AppButton
              size="sm"
              variant="primary"
              pill
              icon="solar:user-plus-broken"
              onClick={onAssignEmployees}
            >
              Assign Employees
            </AppButton>
          )}
          {selectedRowIds.length > 0 && canUpdate && onRemoveSelected && (
            <AppButton
              size="sm"
              variant="danger"
              pill
              icon="solar:user-minus-broken"
              onClick={onRemoveSelected}
            >
              Remove Selected ({selectedRowIds.length})
            </AppButton>
          )}
          {employees.length > 0 && canUpdate && onRemoveAll && (
            <AppButton
              size="sm"
              variant="outline-danger"
              pill
              icon="solar:user-minus-broken"
              onClick={onRemoveAll}
            >
              Remove All
            </AppButton>
          )}
        </div>
      </div>

      <CardBody className="p-0">
        {loading ? (
          <div className="text-center py-4 text-muted fs-12">
            <Spinner size="sm" animation="border" className="me-2 text-primary" />
            Loading assigned employees...
          </div>
        ) : employees.length > 0 ? (
          <div className="table-responsive">
            <Table hover className="align-middle mb-0 fs-13">
              <thead className="table-light text-uppercase fs-11 text-muted">
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      scope="col"
                      style={col.width ? { width: col.width } : undefined}
                      className={col.align === 'end' ? 'text-end' : undefined}
                    >
                      {col.headerRender ? col.headerRender() : col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {employees.map((emp, index) => {
                  const empCode =
                    emp.employee_code || emp.employee || emp.employee_id || emp.id;
                  return (
                    <tr key={emp.id || empCode || index}>
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={col.align === 'end' ? 'text-end' : undefined}
                        >
                          {col.render
                            ? col.render(emp[col.key], emp)
                            : (emp[col.key] ?? '—')}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        ) : (
          <div className="text-center py-5 px-3">
            <IconifyIcon
              icon="solar:users-group-two-rounded-broken"
              className="fs-48 text-muted opacity-50 mb-2 d-block mx-auto"
            />
            {search || status !== '' ? (
              <>
                <h6 className="text-dark fw-semibold mb-1">
                  No matching employees found
                </h6>
                <p className="text-muted fs-12 mb-3">
                  Try adjusting your search query or status filter.
                </p>
                <AppButton
                  size="sm"
                  variant="outline-secondary"
                  pill
                  icon="solar:restart-broken"
                  onClick={handleClear}
                >
                  Clear Filters
                </AppButton>
              </>
            ) : (
              <>
                <h6 className="text-dark fw-semibold mb-1">
                  No employees assigned to this structure
                </h6>
                <p className="text-muted fs-12 mb-3">
                  Assign employees to this salary structure to configure their compensation.
                </p>
                {canCreate && onAssignEmployees && (
                  <AppButton
                    size="sm"
                    variant="primary"
                    pill
                    icon="solar:user-plus-broken"
                    onClick={onAssignEmployees}
                  >
                    Assign Employees
                  </AppButton>
                )}
              </>
            )}
          </div>
        )}
      </CardBody>

      {pagination?.count > 0 && (
        <div className="card-footer py-2 bg-transparent border-top d-flex align-items-center justify-content-between flex-wrap gap-2">
          <span className="text-muted fs-12">
            Showing{' '}
            {employees.length > 0
              ? (pagination.current_page - 1) * pageSize + 1
              : 0}{' '}
            to {Math.min(pagination.current_page * pageSize, pagination.count)} of{' '}
            {pagination.count} employee{pagination.count !== 1 ? 's' : ''}
          </span>
          {onPageChange && (
            <PaginationBar
              info={{
                currentPage: pagination.current_page || page,
                totalPage: pagination.total_pages || 1,
                previousPage: pagination.previous,
                nextPage: pagination.next,
              }}
              pageSize={pageSize}
              onPage={onPageChange}
              onPageSizeChange={onPageSizeChange}
            />
          )}
        </div>
      )}
    </Card>
  );

  if (colProps) {
    return <Col {...colProps}>{cardElement}</Col>;
  }

  return cardElement;
};

SalaryStructureAssignedEmployeesCard.propTypes = {
  employees: PropTypes.array,
  columns: PropTypes.array,
  loading: PropTypes.bool,
  pagination: PropTypes.shape({
    count: PropTypes.number,
    total_pages: PropTypes.number,
    current_page: PropTypes.number,
    page_size: PropTypes.number,
    next: PropTypes.string,
    previous: PropTypes.string,
  }),
  page: PropTypes.number,
  pageSize: PropTypes.number,
  search: PropTypes.string,
  status: PropTypes.string,
  selectedRowIds: PropTypes.array,
  can: PropTypes.object,
  canCreate: PropTypes.bool,
  canUpdate: PropTypes.bool,
  onSearchChange: PropTypes.func,
  onStatusChange: PropTypes.func,
  onPageChange: PropTypes.func,
  onPageSizeChange: PropTypes.func,
  onClearFilters: PropTypes.func,
  onAssignEmployees: PropTypes.func,
  onRemoveSelected: PropTypes.func,
  onRemoveAll: PropTypes.func,
  colProps: PropTypes.oneOfType([PropTypes.object, PropTypes.bool]),
};

export default SalaryStructureAssignedEmployeesCard;
