'use client';

import React, { useMemo } from 'react';
import {
  defineColumn,
  formatCurrency,
  makeDateColumn,
  makeTextMetaColumn,
} from '@/core';
import { EarlyPayoutStatusBadge } from '@/components/payroll/EarlyPayoutAutoClosedNotice';
import { MY_EARLY_PAYOUTS_CONFIG } from '../config/module.config';

export const buildMyEarlyPayoutColumns = ({
  basePath = MY_EARLY_PAYOUTS_CONFIG.basePath,
  getRowUrl,
} = {}) => [
  makeTextMetaColumn({
    key: 'pay_period_name',
    label: 'Pay Period',
    sortable: true,
    basePath,
    getHref: typeof getRowUrl === 'function' ? getRowUrl : undefined,
    underlineOnHover: true,
    getPrimary: (row) => row?.pay_period_name || '—',
  }),
  defineColumn({
    key: 'payroll_run_name',
    label: 'Payroll Run',
    sortable: true,
    render: (val, row) => val || (row?.payroll_run ? `Run #${row.payroll_run}` : '—'),
  }),
  defineColumn({
    key: 'amount',
    label: 'Payout Amount',
    align: 'end',
    sortable: true,
    render: (val) => (
      <span className="font-monospace fw-semibold text-body-emphasis">
        {formatCurrency(val)}
      </span>
    ),
  }),
  defineColumn({
    key: 'reason',
    label: 'Reason',
    render: (val) => (
      <span
        className="text-muted text-truncate d-inline-block"
        style={{ maxWidth: 220 }}
        title={val}
      >
        {val || '—'}
      </span>
    ),
  }),
  makeDateColumn({
    key: 'created_at',
    label: 'Requested Date',
    sortable: true,
  }),
  defineColumn({
    key: 'status',
    label: 'Status',
    sortable: true,
    render: (val, row) => <EarlyPayoutStatusBadge record={row} value={val || row?.status} />,
  }),
];

export const useMyEarlyPayoutTableConfig = ({
  basePath = MY_EARLY_PAYOUTS_CONFIG.basePath,
  getRowUrl,
} = {}) => {
  const columns = useMemo(
    () => buildMyEarlyPayoutColumns({ basePath, getRowUrl }),
    [basePath, getRowUrl]
  );

  return {
    columns,
    actions: MY_EARLY_PAYOUTS_CONFIG.listActions,
  };
};

export default useMyEarlyPayoutTableConfig;
