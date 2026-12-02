import React, { useMemo } from 'react';
import { AppBadge, defineColumn, makeEmployeeColumn } from '@/core';
import { getDayBadgeVariant, formatWeekdayLabel } from '../config/form.config';

/**
 * Table Configuration Hook: Employee Specific Holiday
 * Strictly adheres to the Actions Inheritance Protocol: returns ONLY { columns }.
 */
export function useEmployeeSpecificHolidayTableConfig() {
  const columns = useMemo(
    () => [
      makeEmployeeColumn({
        label: 'Employee Name / ID',
        underlineOnHover: true,
        showMeta: false,
        width: 180,
        whiteSpace: 'normal',
      }),
      defineColumn({
        key: 'location',
        label: 'Location',
        width: 150,
        whiteSpace: 'normal',
        render: (_, record) => (
          <span className="text-muted fs-14">
            {record?.employee_details?.location || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'department',
        label: 'Department',
        width: 150,
        whiteSpace: 'normal',
        render: (_, record) => (
          <span className="text-muted fs-14">
            {record?.employee_details?.department || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'designation',
        label: 'Designation',
        width: 150,
        whiteSpace: 'normal',
        render: (_, record) => (
          <span className="text-muted fs-14">
            {record?.employee_details?.designation || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'holiday_days',
        label: 'Holiday Days',
        width: 250,
        whiteSpace: 'normal',
        render: (value) => (
          <div className="d-flex flex-wrap gap-1">
            {Array.isArray(value) && value.length > 0 ? (
              value.map((day) => (
                <AppBadge
                  key={day}
                  variant={getDayBadgeVariant(day)}
                  soft
                  dot
                  size="sm"
                >
                  {formatWeekdayLabel(day)}
                </AppBadge>
              ))
            ) : (
              <span className="text-muted fs-13">No Days</span>
            )}
          </div>
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useEmployeeSpecificHolidayTableConfig;
