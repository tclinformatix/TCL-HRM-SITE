'use client';

import { Form } from 'react-bootstrap';
import { quotationCrudApi } from '@/app/(admin)/sales-management/_shared/salesO2cApi';
import SalesDocumentModal, { Field } from './SalesDocumentModal';

const QuotationModal = ({
  show,
  onHide,
  companyId,
  quotationId,
  record,
  onSaved,
  onSubmit,
  submitting,
  guideId,
}) => {
  const isEdit = Boolean(quotationId || record?.id);
  return (
    <SalesDocumentModal
      show={show}
      onHide={onHide}
      companyId={companyId}
      api={quotationCrudApi}
      documentId={quotationId}
      record={record}
      onSaved={onSaved}
      onSubmit={onSubmit}
      submitting={submitting}
      guideId={guideId}
      title={isEdit ? 'Edit Quotation' : 'New Quotation'}
      submitLabel={isEdit ? 'Save Changes' : 'Create Quotation'}
      extraFields={[{ key: 'valid_until' }]}
      renderExtra={({ form, set, lookups }) => (
        <Field
          label="Valid Until"
          hint={
            lookups.default_valid_until
              ? `Blank = ${lookups.default_valid_until}`
              : undefined
          }
        >
          <Form.Control
            size="sm"
            type="date"
            value={form.valid_until || ''}
            onChange={(e) => set('valid_until', e.target.value)}
          />
        </Field>
      )}
    />
  );
};

export default QuotationModal;
