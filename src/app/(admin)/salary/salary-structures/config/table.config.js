'use client';

import React from 'react';
import Link from 'next/link';
import { StatusBadge, formatCurrency, formatDateText } from '@/core';

export const ASSIGNED_EMPLOYEES_SEARCH_KEYS = [
  'employee_code',
  'employee_id',
  'employee_full_name',
  'full_name',
  'employee_first_name',
  'employee_last_name',
  'company_name',
];

export const ASSIGNED_EMPLOYEES_SEARCH_PLACEHOLDER = 'Search by name or ID...';

export const ASSIGNED_EMPLOYEES_DEFAULT_PAGE_SIZE = 10;
export const ASSIGNED_EMPLOYEES_PAGE_SIZE_OPTIONS = [5, 10, 20, 50, 100];

/**
 * Pure generator for assigned employees table configuration.
 * Safe for use in both top-level components and render callbacks.
 *
 * @param {object} options
 * @param {object} [options.details] - Salary structure details record
 * @param {boolean} [options.isHourly=false] - Whether structure compensation is hourly
 * @param {Function} [options.onRemoveEmployee] - Callback when employee row is removed
 * @returns {object} { columns, searchKeys, searchPlaceholder, rowActions }
 */
export const buildAssignedEmployeesTableConfig = ({
  details = null,
  isHourly = false,
  onRemoveEmployee = null,
} = {}) => {
  const columns = [
    {
      key: 'employee_id',
      label: 'Employee ID',
      width: '140px',
      render: (_, emp) => {
        const empCode = emp.employee_code || emp.employee || emp.employee_id || emp.id;
        return (
          <Link
            href={`/employees/${empCode}`}
            className="font-monospace fw-semibold text-primary px-2 py-1 rounded bg-primary-subtle text-decoration-none d-inline-block fs-12"
          >
            {empCode}
          </Link>
        );
      },
    },
    {
      key: 'employee_name',
      label: 'Employee Name',
      render: (_, emp) => {
        const empName =
          emp.employee_full_name ||
          emp.full_name ||
          [emp.employee_first_name, emp.employee_last_name].filter(Boolean).join(' ') ||
          '—';
        return (
          <div>
            <span className="fw-semibold text-dark">{empName}</span>
            {emp.company_name && emp.company_name !== details?.company_name && (
              <div className="fs-11 text-muted">{emp.company_name}</div>
            )}
          </div>
        );
      },
    },
    {
      key: 'effective_from',
      label: 'Effective From',
      render: (val, emp) => {
        const date = val || emp.effective_from;
        return (
          <span className="font-monospace text-muted fs-12">
            {date ? formatDateText(date) : '—'}
          </span>
        );
      },
    },
    {
      key: 'effective_to',
      label: 'Effective To',
      render: (val, emp) => {
        const date = val || emp.effective_to;
        return (
          <span className="font-monospace text-muted fs-12">
            {date ? formatDateText(date) : 'Present'}
          </span>
        );
      },
    },
    {
      key: 'assigned_salary',
      label: 'Assigned Salary',
      render: (_, emp) => {
        const assignedSalary =
          emp.base_salary ||
          emp.custom_base_salary ||
          emp.hourly_rate ||
          emp.custom_hourly_rate ||
          (isHourly ? details?.hourly_rate : details?.base_salary);
        return (
          <span className="font-monospace fw-medium text-dark">
            {assignedSalary ? formatCurrency(assignedSalary) : 'Default Structure'}
          </span>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      width: '110px',
      render: (_, emp) => (
        <StatusBadge status={emp.is_active ? 'ACTIVE' : 'INACTIVE'} />
      ),
    },
  ];

  const rowActions = onRemoveEmployee
    ? [
        {
          key: 'remove',
          label: 'Remove from structure',
          icon: 'solar:user-minus-broken',
          variant: 'danger',
          onClick: onRemoveEmployee,
        },
      ]
    : [];

  return {
    columns,
    searchKeys: ASSIGNED_EMPLOYEES_SEARCH_KEYS,
    searchPlaceholder: ASSIGNED_EMPLOYEES_SEARCH_PLACEHOLDER,
    rowActions,
    pagination: true,
    defaultPageSize: ASSIGNED_EMPLOYEES_DEFAULT_PAGE_SIZE,
    pageSizeOptions: ASSIGNED_EMPLOYEES_PAGE_SIZE_OPTIONS,
  };
};

/**
 * Pure table config resolver alias (hook name retained for backward compatibility).
 */
export const useAssignedEmployeesTableConfig = (options = {}) => {
  return buildAssignedEmployeesTableConfig(options);
};

export const getAssignedEmployeesTableConfig = buildAssignedEmployeesTableConfig;

export default buildAssignedEmployeesTableConfig;

