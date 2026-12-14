'use client';

import { Col } from 'react-bootstrap';
import { RHFDatePicker } from '@/core';
import { quotationCrudApi } from '../../_shared/salesO2cApi';
import SalesDocumentComposerModal from '../../_shared/SalesDocumentComposerModal';

const QUOTATION_EXTRA_FIELDS = [{ key: 'valid_until' }];

const QuotationFormModal = ({
  show,
  onHide,
  companies,
  company,
  quotationId,
  record,
  onSaved,
  onSubmit,
  onSuccess,
  submitting,
  guideId,
}) => {
  const isEdit = Boolean(quotationId || record?.id);

  return (
    <SalesDocumentComposerModal
      show={show}
      onHide={onHide}
      companies={companies}
      company={company}
      api={quotationCrudApi}
      documentId={quotationId}
      record={record}
      onSaved={onSaved}
      onSubmit={onSubmit}
      onSuccess={onSuccess}
      submitting={submitting}
      guideId={guideId}
      title={isEdit ? 'Edit Quotation' : 'New Quotation'}
      submitLabel={isEdit ? 'Save Changes' : 'Create Quotation'}
      extraFields={QUOTATION_EXTRA_FIELDS}
      renderExtra={({ lookups }) => (
        <Col md={4}>
          <RHFDatePicker
            name="valid_until"
            label="Valid Until"
            helperText={
              lookups.default_valid_until
                ? `Blank = ${lookups.default_valid_until}`
                : undefined
            }
          />
        </Col>
      )}
    />
  );
};

export default QuotationFormModal;
