'use client';

import { Alert } from 'react-bootstrap';
import { IconifyIcon } from '@/core';

export default function ProcurementSubledgerBanner({ record }) {
  if (!record) return null;

  if (record.employee_purchase_account_subledger_ready === true) {
    return (
      <Alert variant="success" className="py-2 px-3 fs-12 mb-3">
        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
        EMPLOYEE sub-ledger policy active on Employee Purchase Account
        {record.employee_purchase_account_subledger_strictness
          ? ` (${String(record.employee_purchase_account_subledger_strictness).toLowerCase()})`
          : ''}{' '}
        — employee-settled purchases can post.
      </Alert>
    );
  }

  if (record.employee_purchase_account_subledger_ready === false) {
    return (
      <Alert variant="danger" className="py-2 px-3 fs-12 mb-3">
        <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
        The selected Employee Purchase Account has no active EMPLOYEE sub-ledger policy, so
        employee-settled receipts cannot be approved. Add one under{' '}
        <strong>Accounting Configuration &rsaquo; Sub-ledger Policies</strong> (allow Employee,
        strictness Required).
      </Alert>
    );
  }

  return null;
}
