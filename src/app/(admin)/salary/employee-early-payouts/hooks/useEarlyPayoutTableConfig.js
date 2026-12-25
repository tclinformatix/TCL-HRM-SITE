'use client';

import React, { useMemo } from 'react';
import {
  defineColumn,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makeTextMetaColumn,
} from '@/core';
import { EarlyPayoutStatusBadge } from '@/components/payroll/EarlyPayoutAutoClosedNotice';
import { EMPLOYEE_EARLY_PAYOUTS_CONFIG } from '../config/module.config';

export const buildEarlyPayoutColumns = ({
  basePath = EMPLOYEE_EARLY_PAYOUTS_CONFIG.basePath,
  getRowUrl,
} = {}) => [
  makeEmployeeColumn({
    key: 'employee_name',
    basePath,
    getHref: typeof getRowUrl === 'function' ? getRowUrl : undefined,
    underlineOnHover: true,
    showMeta: false,
  }),
  makeTextMetaColumn({
    key: 'payroll_run_name',
    label: 'Payroll Run / Pay Period',
    getPrimary: (row) => row?.payroll_run_name || (row?.payroll_run ? `Run #${row.payroll_run}` : '—'),
    getSecondary: (row) => row?.pay_period_name || '—',
  }),
  makeCurrencyColumn({
    key: 'amount',
    label: 'Payout Amount',
    tone: 'primary',
    weight: 'bold',
  }),
  defineColumn({
    key: 'reason',
    label: 'Reason',
    render: (val) => (
      <span
        className="text-muted fs-13 text-truncate d-inline-block"
        style={{ maxWidth: '220px' }}
        title={val}
      >
        {val || '—'}
      </span>
    ),
  }),
  defineColumn({
    key: 'status',
    label: 'Status',
    align: 'center',
    render: (val, row) => <EarlyPayoutStatusBadge record={row} value={val} />,
  }),
  makeDateColumn({
    key: 'created_at',
    label: 'Requested At',
  }),
];

export const useEarlyPayoutTableConfig = ({
  basePath = EMPLOYEE_EARLY_PAYOUTS_CONFIG.basePath,
  getRowUrl,
} = {}) => {
  const columns = useMemo(
    () => buildEarlyPayoutColumns({ basePath, getRowUrl }),
    [basePath, getRowUrl]
  );

  return {
    columns,
    actions: EMPLOYEE_EARLY_PAYOUTS_CONFIG.listActions,
  };
};

export default useEarlyPayoutTableConfig;
