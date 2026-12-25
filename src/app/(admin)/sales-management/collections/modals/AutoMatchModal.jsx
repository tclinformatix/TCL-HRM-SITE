'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Table } from 'react-bootstrap';
import { AppModal, showToast } from '@/core';
import { money, sumOf } from '@/components/sales/salesHelpers';
import { collectionsO2cApi } from '../../_shared/salesO2cApi';

/** Preview oldest-first matches via TanStack Query, then apply them. */
export default function AutoMatchModal({ show, onHide, customer, onDone }) {
  const [busy, setBusy] = useState(false);

  const { data: plan, isLoading } = useQuery({
    queryKey: ['sales-collections-automatch', customer],
    queryFn: async () => {
      const res = await collectionsO2cApi.autoMatch(customer, false);
      return res?.data?.plan || [];
    },
    enabled: Boolean(show && customer),
    staleTime: 0,
  });

  const apply = async () => {
    setBusy(true);
    try {
      const res = await collectionsO2cApi.autoMatch(customer, true);
      showToast(res?.message || 'Matched', 'success');
      onDone?.(res?.data);
    } catch (err) {
      showToast(err?.message || 'Could not match', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Auto-match (oldest first)"
      size="lg"
      onSubmit={apply}
      submitLabel="Apply Matches"
      submitting={busy}
      submitDisabled={!plan?.length}
      loading={isLoading}
    >
      {Array.isArray(plan) &&
        (plan.length === 0 ? (
          <Alert variant="info" className="fs-13 mb-0">
            Nothing to match: no free receipt money or credit note in the currency of an open item.
          </Alert>
        ) : (
          <Table bordered size="sm" className="fs-13 mb-0">
            <thead className="table-light">
              <tr>
                <th>Open Item</th>
                <th>Due</th>
                <th>Receipt / Credit Note</th>
                <th className="text-end">Amount</th>
              </tr>
            </thead>
            <tbody>
              {plan.map((p, i) => (
                <tr key={i}>
                  <td className="font-monospace">{p.item?.number}</td>
                  <td>{p.item?.due_date || '—'}</td>
                  <td className="font-monospace">{p.receipt}</td>
                  <td className="text-end font-monospace">{money(p.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="fw-semibold">
                <td colSpan={3} className="text-end">
                  Total
                </td>
                <td className="text-end font-monospace">
                  {money(sumOf(plan, 'amount'))}
                </td>
              </tr>
            </tfoot>
          </Table>
        ))}
    </AppModal>
  );
}
