'use client';

import React, { useMemo } from 'react';
import { defineColumn, formatAmount } from '@/core';

export const useTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'bank_account',
        label: 'Bank Account',
        underlineOnHover: true,
        render: (_value, row) => (
          <span className="fw-semibold">
            {row.bank_name || row.account_name || '—'}
            {row.account_number ? ` (${row.account_number})` : ''}
          </span>
        ),
      }),
      defineColumn({
        key: 'gl_balance',
        label: 'GL Balance',
        align: 'end',
        render: (_value, row) => (
          <span className="font-monospace">{formatAmount(row.gl_balance)}</span>
        ),
      }),
      defineColumn({
        key: 'restricted',
        label: 'Restricted',
        align: 'end',
        render: (_value, row) => (
          <span className="font-monospace">{formatAmount(row.restricted)}</span>
        ),
      }),
      defineColumn({
        key: 'outstanding_cheques',
        label: 'Outstanding Cheques',
        align: 'end',
        render: (_value, row) => (
          <span className="font-monospace">{formatAmount(row.outstanding_cheques)}</span>
        ),
      }),
      defineColumn({
        key: 'available',
        label: 'Available',
        align: 'end',
        render: (_value, row) => (
          <span className="fw-semibold text-success font-monospace">
            {formatAmount(row.available)}
          </span>
        ),
      }),
    ],
    []
  );

  return { columns };
};

export default useTableConfig;
