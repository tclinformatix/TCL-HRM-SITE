'use client';

import React, { useMemo } from 'react';
import { StatusBadge, defineColumn, formatDateText } from '@/core';
import VoucherLink from '@/components/accounting/VoucherLink';
import PaymentStatusBadge from '@/components/payroll/PaymentStatusBadge';
import { formatCurrency } from '@/utils/numberFormatter';
import { methodLabel } from '@/utils/paymentSourceApi';

/**
 * Where the salary goes: bank, account number, branch. Blank when no account
 * is on file anywhere, so an empty cell reads as "nothing to send it to".
 */
export const BankAccountCell = ({ row }) => {
  if (!row.account_number && !row.bank_name) return null;
  return (
    <div style={{ maxWidth: 220, whiteSpace: 'normal' }}>
      <div className="fw-medium text-body">{row.bank_name}</div>
      {row.account_number && (
        <div className="font-monospace fs-12 text-muted">{row.account_number}</div>
      )}
      {row.branch_name && <div className="fs-11 text-muted">{row.branch_name}</div>}
    </div>
  );
};

/** Columns of the run workspace's record lists (To Pay, Paid). */
export const useRecordColumns = ({
  withOutstanding = true,
  withPaymentDate = false,
  withVoucher = false,
  companyId = null,
  emergency = null,
} = {}) =>
  useMemo(
    () => [
      defineColumn({
        key: 'employee_id',
        label: 'Employee',
        render: (value, row) => (
          <div style={{ maxWidth: 260, whiteSpace: 'normal' }}>
            <span className="font-monospace fw-semibold">{value}</span>
            <span className="ms-2">{row.employee_full_name}</span>
            <div className="text-muted fs-12">{row.designation || '—'}</div>
            {emergency?.[value]?.length > 0 && (
              <span
                className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle fw-medium mt-1"
                title="An emergency request is open for this salary. Paying it resolves the request."
              >
                Emergency request
              </span>
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'location_name',
        label: 'Location',
        render: (value) => <div style={{ maxWidth: 180, whiteSpace: 'normal' }}>{value}</div>,
      }),
      defineColumn({
        key: 'account_number',
        label: 'Bank Account',
        render: (_, row) => <BankAccountCell row={row} />,
      }),
      defineColumn({
        key: 'net_salary',
        label: 'Net',
        align: 'right',
        render: (value) => <span className="font-monospace">{formatCurrency(value)}</span>,
      }),
      defineColumn({
        key: 'amount_paid',
        label: 'Paid',
        align: 'right',
        render: (value) => (
          <span
            className={`font-monospace ${parseFloat(value) > 0 ? 'text-success' : 'text-muted'}`}
          >
            {formatCurrency(value)}
          </span>
        ),
      }),
      ...(withOutstanding
        ? [
            defineColumn({
              key: 'outstanding',
              label: 'Owed',
              align: 'right',
              render: (value) => (
                <span className="font-monospace fw-bold text-primary">
                  {formatCurrency(value)}
                </span>
              ),
            }),
          ]
        : []),
      defineColumn({
        key: 'preferred_method',
        label: 'Paid By',
        render: (value, row) => (
          <span className="text-muted fs-13">
            {methodLabel(row.last_payment_method || value) || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'payment_status',
        label: 'Status',
        render: (value, row) => <PaymentStatusBadge status={value} onHold={row.on_hold} />,
      }),
      ...(withPaymentDate
        ? [
            defineColumn({
              key: 'last_payment_date',
              label: 'Payment Date',
              render: (value) => (
                <span className="text-nowrap">{value ? formatDateText(value) : '—'}</span>
              ),
            }),
          ]
        : []),
      ...(withVoucher
        ? [
            defineColumn({
              key: 'vouchers',
              label: 'Voucher',
              render: (value) =>
                value?.length ? (
                  <div className="d-flex flex-column gap-1">
                    {value.map((voucher, i) => (
                      <VoucherLink
                        key={voucher.journal_entry_id || voucher.voucher_no || i}
                        voucher={voucher}
                        companyId={companyId}
                      />
                    ))}
                  </div>
                ) : (
                  <span className="text-muted">—</span>
                ),
            }),
          ]
        : []),
    ],
    [withOutstanding, withPaymentDate, withVoucher, companyId, emergency]
  );

/** Columns of the payment ledger. A reversed payment is struck through, not hidden. */
export const usePaymentColumns = (companyId) =>
  useMemo(
    () => [
      defineColumn({
        key: 'payment_date',
        label: 'Date',
        render: (value) => (
          <span className="text-nowrap">{value ? formatDateText(value) : '—'}</span>
        ),
      }),
      defineColumn({
        key: 'employee_id',
        label: 'Employee',
        render: (value, row) => (
          <div style={{ maxWidth: 260, whiteSpace: 'normal' }}>
            <span className="font-monospace fw-semibold">{value}</span>
            <span className="text-muted ms-2">{row.employee_full_name}</span>
            {row.paid_by?.name && <div className="fs-11 text-muted">by {row.paid_by.name}</div>}
          </div>
        ),
      }),
      defineColumn({
        key: 'amount',
        label: 'Amount',
        align: 'right',
        render: (value) => (
          <span className="font-monospace fw-semibold">{formatCurrency(value)}</span>
        ),
      }),
      defineColumn({
        key: 'payment_method',
        label: 'Method',
        render: (value) => methodLabel(value) || '—',
      }),
      defineColumn({
        key: 'bank_advice',
        label: 'Advice',
        render: (value) => (
          <span className="font-monospace fs-12">{value?.reference_no || '—'}</span>
        ),
      }),
      defineColumn({
        key: 'voucher',
        label: 'Voucher',
        render: (value) => <VoucherLink voucher={value} companyId={companyId} />,
      }),
      defineColumn({
        key: 'status',
        label: 'Part',
        align: 'center',
        render: (value, row) =>
          value === 'REVERSED' ? (
            <StatusBadge value="reversed" status_display="Reversed" variant="secondary" />
          ) : (
            <StatusBadge
              value={row.is_final ? 'final' : 'partial'}
              status_display={row.is_final ? 'Final' : 'Part'}
              variant={row.is_final ? 'success' : 'warning'}
            />
          ),
      }),
    ],
    [companyId]
  );
