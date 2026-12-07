'use client';

import { useEffect, useState } from 'react';
import { Alert, Form, Table } from 'react-bootstrap';
import { AppModal, showToast } from '@/core';
import {
  revenueO2cApi,
  salesInvoiceCrudApi,
} from '@/app/(admin)/sales-management/_shared/salesO2cApi';
import { money } from './salesHelpers';

/**
 * Service periods on a draft invoice's lines. A line with both dates is billed now and earned month
 * by month: approval credits Deferred revenue and month-end runs release it.
 */
export const ServicePeriodsModal = ({ show, onHide, invoice, onSaved }) => {
  const [rows, setRows] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!show) return;
    setRows(
      Object.fromEntries(
        (invoice?.lines || []).map((l) => [
          l.id,
          { start: l.service_start || '', end: l.service_end || '' },
        ])
      )
    );
  }, [show, invoice]);

  const set = (id, key, value) =>
    setRows((r) => ({ ...r, [id]: { ...r[id], [key]: value } }));
  const invalid = Object.values(rows).some(
    (r) => Boolean(r.start) !== Boolean(r.end) || (r.start && r.end < r.start)
  );

  const submit = async () => {
    setBusy(true);
    try {
      await salesInvoiceCrudApi.servicePeriods(
        invoice.id,
        Object.entries(rows).map(([id, r]) => ({
          id,
          service_start: r.start || null,
          service_end: r.end || null,
        }))
      );
      showToast('Service periods saved', 'success');
      onSaved();
    } catch (err) {
      showToast(err.message || 'Could not save the service periods', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Service Periods"
      size="lg"
      onSubmit={submit}
      submitLabel="Save"
      submitting={busy}
      submitDisabled={invalid}
    >
      <Alert variant="light" className="fs-12 py-2">
        Give a line both dates when it is paid for now but earned over time (an
        AMC, rental, subscription). Leave both blank to book the revenue on
        approval.
      </Alert>
      <Table bordered size="sm" className="fs-13 align-middle mb-0">
        <thead className="table-light">
          <tr>
            <th>Item</th>
            <th className="text-end">Net</th>
            <th style={{ width: 170 }}>Service From</th>
            <th style={{ width: 170 }}>Service To</th>
          </tr>
        </thead>
        <tbody>
          {(invoice?.lines || []).map((l) => {
            const r = rows[l.id] || {};
            return (
              <tr key={l.id}>
                <td>{l.item_name}</td>
                <td className="text-end font-monospace">
                  {money(l.net_amount)}
                </td>
                <td>
                  <Form.Control
                    size="sm"
                    type="date"
                    value={r.start || ''}
                    onChange={(e) => set(l.id, 'start', e.target.value)}
                  />
                </td>
                <td>
                  <Form.Control
                    size="sm"
                    type="date"
                    value={r.end || ''}
                    min={r.start || undefined}
                    isInvalid={
                      Boolean(r.start) !== Boolean(r.end) ||
                      (r.start && r.end && r.end < r.start)
                    }
                    onChange={(e) => set(l.id, 'end', e.target.value)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </AppModal>
  );
};

/** Revenue less the cost of the goods each line billed (the delivery line's actual cost, pro rata). */
export const InvoiceMargin = ({ invoiceId }) => {
  const [data, setData] = useState(null);
  useEffect(() => {
    if (!invoiceId) return;
    revenueO2cApi
      .getInvoiceMargin(invoiceId)
      .then((r) => setData(r?.data || null))
      .catch((err) => showToast(err.message, 'danger'));
  }, [invoiceId]);
  if (!data) return <div className="text-muted fs-13">Loading…</div>;
  const pct = (v) => (v === null || v === undefined ? '—' : `${v}%`);
  return (
    <Table bordered size="sm" className="fs-13 mb-0">
      <thead className="table-light">
        <tr>
          <th>#</th>
          <th>Item</th>
          <th className="text-end">Revenue</th>
          <th className="text-end">Cost</th>
          <th className="text-end">Margin</th>
          <th className="text-end">%</th>
        </tr>
      </thead>
      <tbody>
        {data.lines.map((l) => (
          <tr key={l.id}>
            <td>{l.line_no}</td>
            <td>{l.item_name}</td>
            <td className="text-end font-monospace">{money(l.revenue)}</td>
            <td className="text-end font-monospace">
              {l.cost_basis === 'none' ? (
                <span className="text-muted">no goods cost</span>
              ) : (
                money(l.cost)
              )}
            </td>
            <td className="text-end font-monospace">{money(l.margin)}</td>
            <td className="text-end">{pct(l.margin_percent)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot className="table-light fw-semibold">
        <tr>
          <td colSpan={2}>Invoice</td>
          <td className="text-end font-monospace">{money(data.revenue)}</td>
          <td className="text-end font-monospace">{money(data.cost)}</td>
          <td className="text-end font-monospace">{money(data.margin)}</td>
          <td className="text-end">{pct(data.margin_percent)}</td>
        </tr>
      </tfoot>
    </Table>
  );
};
