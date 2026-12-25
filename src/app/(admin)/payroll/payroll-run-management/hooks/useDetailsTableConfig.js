'use client';

import React, { useMemo } from 'react';
import { defineColumn } from '@/core';

const buildIdNameColumns = () => [
  defineColumn({
    key: 'employee_id',
    label: 'Employee ID',
    underlineOnHover: true,
    render: (val) => <span className="fw-medium font-monospace text-body">{val}</span>,
  }),
  defineColumn({
    key: 'name',
    label: 'Name',
    render: (val) => <span>{val || '—'}</span>,
  }),
];

export const useDetailsTableConfig = () => {
  const rebateColumns = useMemo(buildIdNameColumns, []);
  const loanColumns = useMemo(buildIdNameColumns, []);

  return {
    rebateColumns,
    loanColumns,
  };
};
