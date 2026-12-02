import React, { useMemo } from 'react';
import { defineColumn, makeEmployeeColumn } from '@/core';

/**
 * Pure column definition factory for Assigned Signatories Sub-Table on the Details Page.
 */
export function buildAssignedSignatoriesColumns() {
  return [
    makeEmployeeColumn({
      key: 'name',
      label: 'Employee Details',
      showMeta: false,
      getEmployee: (row, value) => ({
        employee_full_name: row?.name || value || 'Unnamed Employee',
        employee_id: row?.employee_id,
      }),
    }),
    defineColumn({
      key: 'designation',
      label: 'Designation',
      render: (value, row) => (
        <span className="text-secondary fs-13">
          {row?.designation || value || '—'}
        </span>
      ),
    }),
    defineColumn({
      key: 'department',
      label: 'Department',
      render: (value, row) => (
        <span className="text-secondary fs-13">
          {row?.department || value || '—'}
        </span>
      ),
    }),
    defineColumn({
      key: 'working_location',
      label: 'Working Location',
      render: (value, row) => (
        <span className="text-secondary fs-13">
          {row?.working_location || value || '—'}
        </span>
      ),
    }),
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
