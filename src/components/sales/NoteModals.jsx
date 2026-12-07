'use client';

import { useEffect, useState } from 'react';
import { Alert, Form, Row, Table } from 'react-bootstrap';
import { AppModal, UniversalSearchableDropdown, showToast } from '@/core';
import {
  creditNoteCrudApi,
  debitNoteCrudApi,
} from '@/app/(admin)/sales-management/_shared/salesO2cApi';
import SalesDocumentModal, { Field } from './SalesDocumentModal';
import { CREDIT_NOTE_REASONS, DEBIT_NOTE_REASONS, money } from './salesHelpers';

const today = () => new Date().toISOString().slice(0, 10);
const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

/** Credit chosen lines of a posted invoice at the invoice's own prices. */
export const CreditFromInvoiceModal = ({
  show,
  onHide,
  invoiceId,
  onCreated,
}) => {
  const [data, setData] = useState(null);
  const [qty, setQty] = useState({});
  const [form, setForm] = useState({
    reason: 'PRICE_ADJUSTMENT',
    document_date: today(),
    notes: '',
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!show) return;
    setData(null);
    setQty({});
    setForm({ reason: 'PRICE_ADJUSTMENT', document_date: today(), notes: '' });
    creditNoteCrudApi
      .creditableLines(invoiceId)
      .then((r) => setData(r?.data || { lines: [] }))
      .catch((err) =>
        showToast(err.message || 'Failed to load the invoice lines', 'danger')
      );
  }, [show, invoiceId]);

  const lines = data?.lines || [];
  const chosen = lines.filter((l) => Number(qty[l.id]) > 0);
  const overLimit = chosen.some((l) => Number(qty[l.id]) > Number(l.quantity));

  const submit = async () => {
    setBusy(true);
    try {
      const res = await creditNoteCrudApi.fromInvoice({
        invoice: invoiceId,
        ...form,
        lines: chosen.map((l) => ({
          invoice_line: l.id,
          quantity: qty[l.id],
        })),
      });
      onCreated?.(res?.data);
    } catch (err) {
      showToast(err.message || 'Could not create the credit note', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Credit Note from Invoice"
      size="lg"
      onSubmit={submit}
      submitLabel="Create Credit Note"
      submitting={busy}
      loading={!data}
      submitDisabled={!chosen.length || overLimit}
    >
      <Row className="g-2 mb-3">
        <Field label="Reason" required>
          <UniversalSearchableDropdown
            showIcon={false}
            value={form.reason}
            options={CREDIT_NOTE_REASONS.filter((r) => r.value !== 'RETURN')}
            onChange={(e) => setForm((f) => ({ ...f, reason: readVal(e) }))}
          />
        </Field>
        <Field label="Date" required>
          <Form.Control
            size="sm"
            type="date"
            value={form.document_date}
            onChange={(e) =>
              setForm((f) => ({ ...f, document_date: e.target.value }))
            }
          />
        </Field>
        <Field label="Notes">
          <Form.Control
            size="sm"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          />
        </Field>
      </Row>
      {data && (
        <Alert variant="light" className="fs-12 py-2">
          Up to {money(data.room)} of this invoice can still be credited.
          Returned goods are credited from their sales return.
        </Alert>
      )}
      <Table bordered size="sm" className="fs-13 align-middle mb-0">
        <thead className="table-light">
          <tr>
            <th>Item</th>
            <th className="text-end">Billed</th>
            <th className="text-end">Price</th>
            <th className="text-end">Credited</th>
            <th style={{ width: 130 }}>Credit Qty</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.id}>
              <td>{l.item_name}</td>
              <td className="text-end font-monospace">
                {Number(l.quantity)} {l.uom_symbol}
              </td>
              <td className="text-end font-monospace">{money(l.unit_price)}</td>
              <td className="text-end font-monospace">{Number(l.credited)}</td>
              <td>
                <Form.Control
                  size="sm"
                  type="number"
                  min="0"
                  step="0.001"
                  value={qty[l.id] || ''}
                  isInvalid={Number(qty[l.id]) > Number(l.quantity)}
                  onChange={(e) =>
                    setQty((q) => ({ ...q, [l.id]: e.target.value }))
                  }
                />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </AppModal>
  );
};

/**
 * Free-form credit or debit note (price adjustment, rebate, extra charge). With `invoice` the note
 * is raised against that invoice and keeps its customer.
 */
export const NoteModal = ({
  kind,
  show,
  onHide,
  companyId,
  noteId,
  record,
  invoice,
  onSaved,
  onSubmit,
  submitting,
  guideId,
}) => {
  const credit = kind === 'credit';
  const resolvedId = noteId || record?.id;
  const reasons = credit
    ? CREDIT_NOTE_REASONS.filter((r) => r.value !== 'RETURN')
    : DEBIT_NOTE_REASONS;
  const extraFields = [{ key: 'reason', initial: reasons[0].value }];
  if (invoice) {
    extraFields.push(
      { key: 'invoice', initial: invoice.id },
      { key: 'customer', initial: invoice.customer }
    );
  }
  return (
    <SalesDocumentModal
      show={show}
      onHide={onHide}
      companyId={companyId}
      api={credit ? creditNoteCrudApi : debitNoteCrudApi}
      documentId={resolvedId}
      record={record}
      onSaved={onSaved}
      onSubmit={onSubmit}
      submitting={submitting}
      guideId={guideId}
      title={`${resolvedId ? 'Edit' : 'New'} ${credit ? 'Credit' : 'Debit'} Note${invoice ? ` — ${invoice.invoice_no}` : ''}`}
      submitLabel={
        resolvedId
          ? 'Save Changes'
          : `Create ${credit ? 'Credit' : 'Debit'} Note`
      }
      extraFields={extraFields}
      lockCustomer={Boolean(invoice)}
      renderExtra={({ form, set }) => (
        <Field label="Reason" required>
          <UniversalSearchableDropdown
            showIcon={false}
            value={form.reason || ''}
            options={reasons}
            onChange={(e) => set('reason', readVal(e))}
          />
        </Field>
      )}
    />
  );
};
