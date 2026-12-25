'use client';

import React from 'react';
import {
  defineColumn,
  makeCodeColumn,
  makeCurrencyColumn,
  makeDateColumn,
  makeStatusColumn,
} from '@/core';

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
    makeCodeColumn({
      key: 'employee_id',
      label: 'Employee ID',
      width: '140px',
      asBadge: false,
      copyable: false,
      getValue: (emp) => emp.employee_code || emp.employee_id || emp.id,
      getHref: (emp) => `/employees/${emp.employee_code || emp.employee_id || emp.id}`,
    }),
    defineColumn({
      key: 'employee_name',
      label: 'Employee Name',
      render: (_, emp) => {
        const empName = emp.employee_full_name || emp.full_name;
        return (
          <div>
            <span className="fw-semibold text-body-emphasis">{empName}</span>
            {emp.company_name && emp.company_name !== details?.company_name && (
              <div className="fs-11 text-muted">{emp.company_name}</div>
            )}
          </div>
        );
      },
    }),
    makeDateColumn({
      key: 'effective_from',
      label: 'Effective From',
      getValue: (emp, val) => val || emp.effective_from,
    }),
    makeDateColumn({
      key: 'effective_to',
      label: 'Effective To',
      emptyText: 'Present',
      getValue: (emp, val) => val || emp.effective_to,
    }),
    makeCurrencyColumn({
      key: 'assigned_salary',
      label: 'Assigned Salary',
      align: 'start',
      weight: 'medium',
      nullDisplay: 'Default Structure',
      getValue: (emp) =>
        emp.base_salary ||
        emp.custom_base_salary ||
        emp.hourly_rate ||
        emp.custom_hourly_rate ||
        (isHourly ? details?.hourly_rate : details?.base_salary),
    }),
    makeStatusColumn({
      align: 'start',
      width: '110px',
      getValue: (emp) => (emp.is_active ? 'ACTIVE' : 'INACTIVE'),
    }),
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
 * Hook alias for assigned employees sub-table configuration.
 */
export const useAssignedEmployeesTableConfig = (options = {}) => {
  return buildAssignedEmployeesTableConfig(options);
};

export const getAssignedEmployeesTableConfig = buildAssignedEmployeesTableConfig;
