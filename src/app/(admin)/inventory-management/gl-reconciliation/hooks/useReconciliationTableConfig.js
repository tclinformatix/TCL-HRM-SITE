'use client';

import { useMemo } from 'react';
import {
  defineColumn,
  makeBadgeColumn,
  makeBooleanColumn,
} from '@/core';
import { fmtMoney, isMaterial, STATUS_VARIANT } from '../components/reconHelpers';

export const useReconciliationTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'reconciliation_no',
        label: 'Reconciliation No',
        underlineOnHover: true,
        width: 180,
        copyable: true,
        render: (value) => (
          <div
            className="text-wrap text-secondary font-monospace"
            style={{ whiteSpace: 'normal', minWidth: '170px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'period_name',
        label: 'Period',
        width: 160,
        render: (value, row) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
            <div className="text-dark">{value || '—'}</div>
            <small className="text-muted font-monospace">
              as at {row?.as_of_date ? new Date(row.as_of_date).toLocaleDateString('en-GB') : '—'}
            </small>
          </div>
        ),
      }),
      makeBadgeColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
        width: 140,
        variantMap: STATUS_VARIANT,
        variant: 'secondary',
        displayKey: 'status_display',
      }),
      defineColumn({
        key: 'gross_variance',
        label: 'Gross Variance',
        align: 'end',
        width: 150,
        render: (value) => (
          <div className="text-end font-monospace text-secondary" style={{ minWidth: '130px' }}>
            {fmtMoney(value)}
          </div>
        ),
      }),
      defineColumn({
        key: 'residual_variance',
        label: 'Unexplained',
        align: 'end',
        width: 150,
        render: (value) => (
          <div
            className={`text-end font-monospace fw-bold ${isMaterial(value) ? 'text-danger' : 'text-success'}`}
            style={{ minWidth: '130px' }}
          >
            {fmtMoney(value)}
          </div>
        ),
      }),
      defineColumn({
        key: 'subledger_drift',
        label: 'Subledger Drift',
        align: 'end',
        width: 150,
        render: (value) => (
          <div
            className={`text-end font-monospace ${isMaterial(value) ? 'text-danger fw-bold' : 'text-muted'}`}
            style={{ minWidth: '130px' }}
          >
            {fmtMoney(value)}
          </div>
        ),
      }),
      makeBooleanColumn({
        key: 'is_reconciled',
        label: 'Tie-out',
        align: 'center',
        width: 110,
        trueLabel: 'Clean',
        falseLabel: 'Open',
        trueVariant: 'soft-success',
        falseVariant: 'soft-danger',
        pill: false,
      }),
    ],
    []
  );

  return { columns };
};

export default useReconciliationTableConfig;
