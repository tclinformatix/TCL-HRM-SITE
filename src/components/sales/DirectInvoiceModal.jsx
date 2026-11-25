'use client'

import { Form } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import SalesDocumentModal, { Field } from './SalesDocumentModal'
import { salesInvoiceApi } from './salesApi'

/** A direct (walk-in / counter) invoice. Goods lines are delivered from the chosen warehouse on approval. */
const DirectInvoiceModal = ({ show, onHide, companyId, invoiceId, onSaved }) => (
  <SalesDocumentModal
    show={show} onHide={onHide} companyId={companyId} api={salesInvoiceApi} documentId={invoiceId} onSaved={onSaved}
    title={invoiceId ? 'Edit Invoice' : 'New Direct Invoice'} submitLabel={invoiceId ? 'Save Changes' : 'Create Invoice'}
    extraFields={[{ key: 'warehouse' }, { key: 'vat_challan_no' }]}
    renderExtra={({ form, set, lookups }) => (
      <>
        <Field label="Deliver Goods From" hint="Needed when the invoice has stock items; they leave stock when it is approved.">
          <UniversalSearchableDropdown showIcon={false} value={form.warehouse || ''} onChange={(e) => set('warehouse', e.target.value)}
            options={(lookups.warehouses || []).map((w) => ({ value: String(w.id), label: `${w.name} (${w.code})` }))} placeholder="Services only" />
        </Field>
        <Field label="Mushak-6.3 Serial" hint="Blank uses the invoice number.">
          <Form.Control size="sm" value={form.vat_challan_no || ''} onChange={(e) => set('vat_challan_no', e.target.value)} />
        </Field>
      </>
    )}
  />
)

export default DirectInvoiceModal
