import React, { useMemo } from 'react';

/**
 * Pure column definition factory for Assigned Signatories Sub-Table on the Details Page.
 */
export function buildAssignedSignatoriesColumns() {
  return [
    {
      key: 'name',
      label: 'Employee Details',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => (
        <div>
          <div className="fw-semibold text-dark fs-13">
            {row?.name || value || 'Unnamed Employee'}
          </div>
          <div className="text-muted fs-11 font-monospace">
            ID: {row?.employee_id || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'designation',
      label: 'Designation',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => (
        <span className="text-secondary fs-13">
          {row?.designation || value || '—'}
        </span>
      ),
    },
    {
      key: 'department',
      label: 'Department',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => (
        <span className="text-secondary fs-13">
          {row?.department || value || '—'}
        </span>
      ),
    },
    {
      key: 'working_location',
      label: 'Working Location',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => (
        <span className="text-secondary fs-13">
          {row?.working_location || value || '—'}
        </span>
      ),
    },
  ];
}

/**
 * Table columns for Assigned Signatories Sub-Table on the Details Page.
 * Adheres strictly to the Actions Inheritance Protocol: returns { columns } only.
 */
export const useAssignedSignatoriesTableConfig = () => {
  const columns = useMemo(() => buildAssignedSignatoriesColumns(), []);
  return { columns };
};

export default useAssignedSignatoriesTableConfig;
