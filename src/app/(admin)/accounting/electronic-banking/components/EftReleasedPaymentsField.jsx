'use client';

import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useWatch } from 'react-hook-form';
import { Alert, Form, Spinner, Table } from 'react-bootstrap';
import { formatAmount } from '@/core';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';
import { eftApi } from '../utils/eftApi';

/**
 * Released-payments multi-select table rendered inside CrudFormModal via `afterFields`.
 */
export default function EftReleasedPaymentsField({ form }) {
  const company = useWatch({ control: form.control, name: 'company' }) || '';
  const chosen = useWatch({ control: form.control, name: 'payments' }) || [];
  const paymentError = form.formState.errors?.payments?.message;

  const { data: payments = [], isFetching: loadingPayments } = useQuery({
    queryKey: ['eft-generate-released-payments', company],
    enabled: Boolean(company),
    staleTime: 15_000,
    queryFn: async () => unwrapUtilsList(await eftApi.lookups.payments(company, 'RELEASED')),
  });

  const togglePayment = (id) => {
    const key = String(id);
    const exists = chosen.includes(key);
    const next = exists ? chosen.filter((x) => x !== key) : [...chosen, key];
    form.setValue('payments', next, { shouldValidate: true });
  };

  const toggleAllPayments = (checked) => {
    form.setValue('payments', checked ? payments.map((p) => String(p.id)) : [], {
      shouldValidate: true,
    });
  };

  const selectedTotal = useMemo(
    () =>
      payments
        .filter((p) => chosen.includes(String(p.id)))
        .reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [payments, chosen]
  );

  return (
    <div className="border rounded p-2 mt-3">
      <div className="d-flex justify-content-between align-items-center mb-2 px-1">
        <span className="fw-semibold small">Released Payments</span>
        <span className="text-muted small">
          {chosen.length} selected · {formatAmount(selectedTotal)}
        </span>
      </div>

      {paymentError && (
        <Alert variant="danger" className="py-1 px-2 fs-12 mb-2">
          {paymentError}
        </Alert>
      )}

      {!company ? (
        <p className="text-muted text-center py-3 mb-0 small">
          Select a company first to load released payments.
        </p>
      ) : loadingPayments ? (
        <div className="text-center py-3">
          <Spinner animation="border" size="sm" />
        </div>
      ) : payments.length === 0 ? (
        <p className="text-muted text-center py-3 mb-0 small">
          No released payments available for this company.
        </p>
      ) : (
        <div style={{ maxHeight: 260, overflowY: 'auto' }}>
          <Table size="sm" hover className="align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: 36 }}>
                  <Form.Check
                    type="checkbox"
                    checked={payments.length > 0 && chosen.length === payments.length}
                    onChange={(e) => toggleAllPayments(e.target.checked)}
                  />
                </th>
                <th>Payment</th>
                <th>Payee</th>
                <th className="text-end">Amount</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => {
                const idStr = String(p.id);
                return (
                  <tr
                    key={idStr}
                    className="cursor-pointer"
                    onClick={() => togglePayment(idStr)}
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <Form.Check
                        type="checkbox"
                        checked={chosen.includes(idStr)}
                        onChange={() => togglePayment(idStr)}
                      />
                    </td>
                    <td className="font-monospace">{p.payment_no}</td>
                    <td>{p.payee_name || '—'}</td>
                    <td className="text-end font-monospace">{formatAmount(p.amount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </div>
      )}
    </div>
  );
}
