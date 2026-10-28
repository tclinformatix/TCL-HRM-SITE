'use client'

import { Form } from 'react-bootstrap'
import SalesDocumentModal, { Field } from './SalesDocumentModal'
import { quotationApi } from './salesApi'

const QuotationModal = ({ show, onHide, companyId, quotationId, onSaved }) => (
  <SalesDocumentModal
    show={show} onHide={onHide} companyId={companyId} api={quotationApi} documentId={quotationId} onSaved={onSaved}
    title={quotationId ? 'Edit Quotation' : 'New Quotation'} submitLabel={quotationId ? 'Save Changes' : 'Create Quotation'}
    extraFields={[{ key: 'valid_until' }]}
    renderExtra={({ form, set, lookups }) => (
      <Field label="Valid Until" hint={lookups.default_valid_until ? `Blank = ${lookups.default_valid_until}` : undefined}>
        <Form.Control size="sm" type="date" value={form.valid_until || ''} onChange={(e) => set('valid_until', e.target.value)} />
      </Field>
    )}
  />
)

export default QuotationModal
