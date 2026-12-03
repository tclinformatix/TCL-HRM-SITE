'use client';

import React, { useMemo } from 'react';
import { defineColumn } from '@/core';

export const useVerificationTableConfig = ({ onExclude } = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'employee_full_name',
        label: 'Employee',
        render: (val, record) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-body fs-13">{val || '—'}</span>
            <span className="text-muted fs-11 font-monospace">{record.employee_id}</span>
          </div>
        ),
      }),
      defineColumn({
        key: 'designation',
        label: 'Role & Department',
        render: (val, record) => (
          <div className="d-flex flex-column">
            <span className="text-body fs-13">{val || '—'}</span>
            <span className="text-muted fs-11">{record.department || '—'}</span>
          </div>
        ),
      }),
      defineColumn({
        // The payroll location (salary, else working) — what the run selected them
        // by. Falls back for a server that predates the field.
        key: 'payroll_location',
        label: 'Payroll Location',
        render: (val, record) => (
          <span className="fs-13">{val || record.working_location || '—'}</span>
        ),
      }),
    ],
    []
  );

  const actions = useMemo(
    () => [
      {
        key: 'exclude',
        label: 'Exclude',
        icon: 'solar:close-circle-broken',
        variant: 'soft-danger',
        visible: true,
        visibleWhen: (record) => record.isManuallyIncluded,
        onClick: (record) => onExclude?.(record.employee_id),
      },
    ],
    [onExclude]
  );

  return {
    columns,
    actions,
  };
};
