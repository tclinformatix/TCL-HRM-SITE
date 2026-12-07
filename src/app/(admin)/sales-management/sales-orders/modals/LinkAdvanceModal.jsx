'use client';

import { useEffect, useState } from 'react';
import { Alert, Form } from 'react-bootstrap';
import { AppModal, UniversalSearchableDropdown, showToast } from '@/core';
import { money } from '@/components/sales/salesHelpers';
import { salesOrderCrudApi } from '../../_shared/salesO2cApi';

const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

/** Set an advance receipt (or part of one) aside for a sales order. */
export default function LinkAdvanceModal({ show, onHide, orderId, onDone }) {
  const [receipts, setReceipts] = useState([]);
  const [receipt, setReceipt] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!show || !orderId) return;
    setReceipt('');
    setAmount('');
    salesOrderCrudApi
      .getSubResource(orderId, 'advance-receipts')
      .then((r) => setReceipts(r?.data || []))
      .catch(() => setReceipts([]));
  }, [show, orderId]);

  const picked = receipts.find((r) => String(r.id) === String(receipt));

  const submit = async () => {
    if (!receipt) return showToast('Choose a receipt.', 'warning');
    setBusy(true);
    try {
      await salesOrderCrudApi.postAction(orderId, 'link-advance', {
        receipt,
        amount: amount || null,
      });
      showToast('Advance linked', 'success');
      onDone();
    } catch (err) {
      showToast(err?.message || 'Could not link the advance', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Link Advance Receipt"
      onSubmit={submit}
      submitLabel="Link Advance"
      submitting={busy}
    >
      {receipts.length === 0 && (
        <Alert variant="info" className="fs-13">
          No approved advance receipts from this customer have money free to
          link.
        </Alert>
      )}
      <Form.Group className="mb-2">
        <Form.Label className="fs-12 fw-semibold">Advance Receipt</Form.Label>
        <UniversalSearchableDropdown
          showIcon={false}
          value={receipt}
          onChange={(e) => setReceipt(readVal(e))}
          options={receipts
            .filter((r) => Number(r.available) > 0)
            .map((r) => ({
              value: String(r.id),
              label: `${r.receipt_no} · ${r.receipt_date} · free ${money(r.available)}`,
            }))}
        />
      </Form.Group>
      <Form.Group>
        <Form.Label className="fs-12 fw-semibold">Amount</Form.Label>
        <Form.Control
          type="number"
          min="0"
          step="0.01"
          value={amount}
          placeholder={
            picked ? `All that is free (${money(picked.available)})` : ''
          }
          onChange={(e) => setAmount(e.target.value)}
        />
      </Form.Group>
    </AppModal>
  );
}
