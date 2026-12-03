'use client';

import React, { useMemo } from 'react';
import {
  IconifyIcon,
  StatusBadge,
  defineColumn,
  formatDate,
  makeCurrencyColumn,
  makeDateColumn,
  makeEmployeeColumn,
  makeTextMetaColumn,
} from '@/core';
import NextActionChip from '../components/NextActionChip';
import { EMERGENCY_ADVANCE_PAYOUT_CONFIG } from '../config/module.config';
import {
  NEXT_ACTION_SHORTCUTS,
  ROUTE_META,
  STATUS_VARIANT,
  runStatusLabel,
} from '../utils/emergencyMeta';

export const buildEmergencyAdvancePayoutColumns = ({
  basePath = EMERGENCY_ADVANCE_PAYOUT_CONFIG.basePath,
  getRowUrl,
  onNextStep,
} = {}) => [
  makeEmployeeColumn({
    key: 'employee_name',
    basePath,
    getHref: typeof getRowUrl === 'function' ? getRowUrl : undefined,
    underlineOnHover: true,
    showId: false,
    showMeta: false,
    subText: (row) => `${row?.employee_id || ''} · #${row?.id || ''}`,
  }),
  makeTextMetaColumn({
    key: 'pay_period_name',
    label: 'Pay Period',
    getPrimary: (row) => row?.pay_period_name || '—',
    getSecondary: (row) => runStatusLabel(row?.payroll?.status),
  }),
  makeCurrencyColumn({
    key: 'amount',
    label: 'Amount',
    tone: 'primary',
    weight: 'bold',
  }),
  defineColumn({
    key: 'status',
    label: 'Status',
    align: 'center',
    render: (val, row) => (
      <StatusBadge
        value={val}
        status_display={row?.status_display}
        variant={STATUS_VARIANT[val]}
      />
    ),
  }),
  defineColumn({
    key: 'resolution_route',
    label: 'Resolved Through',
    render: (val, row) => {
      const meta = ROUTE_META[val];
      if (!meta) return <span className="text-muted">—</span>;
      return (
        <div>
          <span className="d-inline-flex align-items-center gap-1">
            <IconifyIcon icon={meta.icon} className={`text-${meta.variant}`} />
            {meta.label}
          </span>
          {row?.salary_advance_id && (
            <div>
              <small className="text-muted">Advance #{row.salary_advance_id}</small>
            </div>
          )}
        </div>
      );
    },
  }),
  defineColumn({
    key: 'next_action',
    label: 'Next Step',
    render: (val, row) => {
      const actionKey = val?.key || val;
      return (
        <NextActionChip
          action={val}
          onClick={
            NEXT_ACTION_SHORTCUTS[actionKey] && typeof onNextStep === 'function'
              ? () => onNextStep(row, actionKey)
              : null
          }
        />
      );
    },
  }),
  defineColumn({
    key: 'disbursement_date',
    label: 'Disbursement Date',
    // Blank until money has gone out (payroll payment or advance disbursement).
    render: (val) => formatDate(val, ''),
  }),
  makeDateColumn({
    key: 'created_at',
    label: 'Recorded',
  }),
];

export const useEmergencyAdvancePayoutTableConfig = ({
  basePath = EMERGENCY_ADVANCE_PAYOUT_CONFIG.basePath,
  getRowUrl,
  onNextStep,
} = {}) => {
  const columns = useMemo(
    () => buildEmergencyAdvancePayoutColumns({ basePath, getRowUrl, onNextStep }),
    [basePath, getRowUrl, onNextStep]
  );

  return {
    columns,
    actions: EMERGENCY_ADVANCE_PAYOUT_CONFIG.listActions,
  };
};

export default useEmergencyAdvancePayoutTableConfig;
