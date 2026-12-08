'use client';

import { Controller } from 'react-hook-form';
import { Col } from 'react-bootstrap';
import {
  RHFTextInput,
  UniversalSearchableDropdown,
  readEventValue,
} from '@/core';
import { salesInvoiceCrudApi } from '../../_shared/salesO2cApi';
import SalesDocumentComposerModal, {
  ComposerField,
} from '../../_shared/SalesDocumentComposerModal';

const DIRECT_INVOICE_EXTRA_FIELDS = [
  { key: 'warehouse' },
  { key: 'vat_challan_no' },
];

/**
 * Direct (walk-in / counter) invoice composer built on Arch D `SalesDocumentComposerModal`.
 * Goods lines are delivered from the chosen warehouse on approval.
 */
const DirectInvoiceFormModal = ({
  show,
  onHide,
  companies,
  company,
  invoiceId,
  record,
  onSaved,
  onSubmit,
  onSuccess,
  submitting,
  guideId,
}) => {
  const resolvedId = invoiceId || record?.id;

  return (
    <SalesDocumentComposerModal
      show={show}
      onHide={onHide}
      companies={companies}
      company={company}
      api={salesInvoiceCrudApi}
      documentId={resolvedId}
      record={record}
      onSaved={onSaved}
      onSubmit={onSubmit}
      onSuccess={onSuccess}
      submitting={submitting}
      guideId={guideId}
      title={resolvedId ? 'Edit Invoice' : 'New Direct Invoice'}
      submitLabel={resolvedId ? 'Save Changes' : 'Create Invoice'}
      extraFields={DIRECT_INVOICE_EXTRA_FIELDS}
      renderExtra={({ control, lookups }) => (
        <>
          <ComposerField
            label="Deliver Goods From"
            hint="Needed when the invoice has stock items; they leave stock when it is approved."
          >
            <Controller
              control={control}
              name="warehouse"
              render={({ field }) => (
                <UniversalSearchableDropdown
                  showIcon={false}
                  value={field.value ? String(field.value) : ''}
                  onChange={(e) => field.onChange(readEventValue(e))}
                  options={(lookups.warehouses || []).map((w) => ({
                    value: String(w.id),
                    label: `${w.name} (${w.code})`,
                  }))}
                  placeholder="Services only"
                />
              )}
            />
          </ComposerField>
          <Col md={4}>
            <RHFTextInput
              name="vat_challan_no"
              label="Mushak-6.3 Serial"
              helperText="Blank uses the invoice number."
            />
          </Col>
        </>
      )}
    />
  );
};

export default DirectInvoiceFormModal;
