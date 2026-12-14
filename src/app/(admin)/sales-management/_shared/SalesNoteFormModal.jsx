'use client';

import { useMemo } from 'react';
import { Controller } from 'react-hook-form';
import { UniversalSearchableDropdown, readEventValue } from '@/core';
import {
  CREDIT_NOTE_REASONS,
  DEBIT_NOTE_REASONS,
} from '@/components/sales/salesHelpers';
import { creditNoteCrudApi, debitNoteCrudApi } from './salesO2cApi';
import SalesDocumentComposerModal, {
  ComposerField,
} from './SalesDocumentComposerModal';

const STANDALONE_CREDIT_REASONS = CREDIT_NOTE_REASONS.filter(
  (r) => r.value !== 'RETURN'
);

/**
 * Free-form credit or debit note composer (price adjustment, rebate, extra charge)
 * built on Arch D `SalesDocumentComposerModal`.
 * With `invoice`, the note is raised against that invoice and locks its customer.
 */
const SalesNoteFormModal = ({
  kind = 'credit',
  show,
  onHide,
  companies,
  company,
  noteId,
  record,
  invoice = null,
  onSaved,
  onSubmit,
  onSuccess,
  submitting,
  guideId,
}) => {
  const isCredit = kind === 'credit';
  const resolvedId = noteId || record?.id;
  const reasons = isCredit ? STANDALONE_CREDIT_REASONS : DEBIT_NOTE_REASONS;
  const invoiceId = invoice?.id ? String(invoice.id) : '';
  const invoiceCustomer = invoice?.customer ? String(invoice.customer) : '';

  const extraFields = useMemo(() => {
    const fields = [{ key: 'reason', initial: reasons[0].value }];
    if (invoiceId) {
      fields.push(
        { key: 'invoice', initial: invoiceId },
        { key: 'customer', initial: invoiceCustomer }
      );
    }
    return fields;
  }, [reasons, invoiceId, invoiceCustomer]);

  return (
    <SalesDocumentComposerModal
      show={show}
      onHide={onHide}
      companies={companies}
      company={company}
      api={isCredit ? creditNoteCrudApi : debitNoteCrudApi}
      documentId={resolvedId}
      record={record}
      onSaved={onSaved}
      onSubmit={onSubmit}
      onSuccess={onSuccess}
      submitting={submitting}
      guideId={guideId}
      title={`${resolvedId ? 'Edit' : 'New'} ${isCredit ? 'Credit' : 'Debit'} Note${invoice?.invoice_no ? ` — ${invoice.invoice_no}` : ''}`}
      submitLabel={
        resolvedId
          ? 'Save Changes'
          : `Create ${isCredit ? 'Credit' : 'Debit'} Note`
      }
      extraFields={extraFields}
      lockCustomer={Boolean(invoiceId)}
      renderExtra={({ control }) => (
        <ComposerField label="Reason" required>
          <Controller
            control={control}
            name="reason"
            render={({ field }) => (
              <UniversalSearchableDropdown
                showIcon={false}
                isClearable={false}
                value={field.value || ''}
                options={reasons}
                onChange={(e) => field.onChange(readEventValue(e))}
              />
            )}
          />
        </ComposerField>
      )}
    />
  );
};

export default SalesNoteFormModal;
