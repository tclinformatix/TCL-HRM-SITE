'use client';

import { Form } from 'react-bootstrap';
import { UniversalSearchableDropdown } from '@/core';
import { salesInvoiceCrudApi } from '@/app/(admin)/sales-management/_shared/salesO2cApi';
import SalesDocumentModal, { Field } from './SalesDocumentModal';

const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

/** A direct (walk-in / counter) invoice. Goods lines are delivered from the chosen warehouse on approval. */
const DirectInvoiceModal = ({
  show,
  onHide,
  companyId,
  invoiceId,
  record,
  onSaved,
  onSubmit,
  submitting,
  guideId,
}) => {
  const resolvedId = invoiceId || record?.id;
  return (
    <SalesDocumentModal
      show={show}
      onHide={onHide}
      companyId={companyId}
      api={salesInvoiceCrudApi}
      documentId={resolvedId}
      record={record}
      onSaved={onSaved}
      onSubmit={onSubmit}
      submitting={submitting}
      guideId={guideId}
      title={resolvedId ? 'Edit Invoice' : 'New Direct Invoice'}
      submitLabel={resolvedId ? 'Save Changes' : 'Create Invoice'}
      extraFields={[{ key: 'warehouse' }, { key: 'vat_challan_no' }]}
      renderExtra={({ form, set, lookups }) => (
        <>
          <Field
            label="Deliver Goods From"
            hint="Needed when the invoice has stock items; they leave stock when it is approved."
          >
            <UniversalSearchableDropdown
              showIcon={false}
              value={form.warehouse || ''}
              onChange={(e) => set('warehouse', readVal(e))}
              options={(lookups.warehouses || []).map((w) => ({
                value: String(w.id),
                label: `${w.name} (${w.code})`,
              }))}
              placeholder="Services only"
            />
          </Field>
          <Field
            label="Mushak-6.3 Serial"
            hint="Blank uses the invoice number."
          >
            <Form.Control
              size="sm"
              value={form.vat_challan_no || ''}
              onChange={(e) => set('vat_challan_no', e.target.value)}
            />
          </Field>
        </>
      )}
    />
  );
};

export default DirectInvoiceModal;
