'use client';

import { useMemo } from 'react';
import { defineColumn, StatusBadge, IconifyIcon } from '@/core';

/**
 * Column definitions for the Reporting Lines list table.
 */
export const useHierarchyTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'employee',
        label: 'Employee',
        underlineOnHover: true,
        minWidth: 190,
        render: (val, row) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-body-emphasis fs-13">
              {row?.employee_full_name || '—'}
            </span>
            <small className="text-muted font-monospace fs-12">{val || '—'}</small>
          </div>
        ),
      }),
      defineColumn({
        key: 'employee_designation',
        label: 'Designation',
        minWidth: 140,
        render: (val) => val || <span className="text-muted">—</span>,
      }),
      defineColumn({
        key: 'manager',
        label: 'Reports To',
        minWidth: 190,
        render: (val, row) =>
          val ? (
            <div className="d-flex flex-column">
              <span className="fw-medium text-body-emphasis fs-13">
                {row?.manager_full_name || '—'}
              </span>
              <small className="text-muted font-monospace fs-12">
                {row?.manager_designation || val}
              </small>
            </div>
          ) : (
            <span className="text-muted fst-italic fs-12">Top level (no manager)</span>
          ),
      }),
      defineColumn({
        key: 'hierarchy_level',
        label: 'Level',
        align: 'center',
        minWidth: 80,
        render: (val) => (
          <span className="badge bg-body-tertiary text-body border font-monospace">
            L{val}
          </span>
        ),
      }),
      defineColumn({
        key: 'is_primary',
        label: 'Line Type',
        align: 'center',
        minWidth: 110,
        render: (val) => (
          <span
            className={`badge ${
              val ? 'bg-primary-subtle text-primary' : 'bg-body-tertiary text-secondary border'
            } d-inline-flex align-items-center gap-1`}
          >
            {val && <IconifyIcon icon="solar:star-bold" className="fs-11" />}
            {val ? 'Primary' : 'Secondary'}
          </span>
        ),
      }),
      defineColumn({
        key: 'department_name',
        label: 'Department',
        minWidth: 140,
        render: (val) => val || <span className="text-muted">—</span>,
      }),
      defineColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        minWidth: 95,
        render: (val) => <StatusBadge value={val ? 'Active' : 'Inactive'} />,
      }),
    ],
    []
  );

  return { columns };
};

export default useHierarchyTableConfig;
