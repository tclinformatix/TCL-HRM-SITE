'use client';

import { useEffect } from 'react';
import { Alert } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { CrudModal, RHFTextarea, zodResolver } from '@/core';

const RAISE_SELECTED_SCHEMA = z.object({
  remarks: z.string().optional().default(''),
});

const RaiseLineItemsForPoModal = ({
  show = false,
  onHide = () => {},
  onSave = () => {},
  requisition = null,
  selectedLineCount = 0,
  submitting = false,
  error = '',
}) => {
  const form = useForm({
    resolver: zodResolver(RAISE_SELECTED_SCHEMA),
    defaultValues: { remarks: '' },
  });

  useEffect(() => {
    if (show) {
      form.reset({ remarks: '' });
    }
  }, [show, form]);

  const handleFormSubmit = async (values) => {
    if (!requisition?.id) return;
    await onSave({ remarks: values.remarks || '' });
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title="Raise Selected Line Items for PO"
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Raise Selected for PO"
      submittingLabel="Raising…"
    >
      {error && (
        <Alert variant="danger" className="py-2 small">
          {error}
        </Alert>
      )}

      <p className="text-muted mb-3 fs-13">
        You are raising the selected line items of this requisition for a Purchase Order. This
        action will initiate the procurement workflow for the selected items.
      </p>

      <div className="bg-light p-3 rounded mb-3 border">
        <div className="d-flex justify-content-between mb-1 fs-13">
          <span className="text-muted">Requisition No:</span>
          <span className="fw-semibold text-dark font-monospace">
            {requisition?.requisition_no || '—'}
          </span>
        </div>
        <div className="d-flex justify-content-between mb-1 fs-13">
          <span className="text-muted">Project Name:</span>
          <span className="fw-medium text-dark text-end" style={{ maxWidth: '70%' }}>
            {requisition?.project_name || '—'}
          </span>
        </div>
        <div className="d-flex justify-content-between fs-13">
          <span className="text-muted">Selected Line Items:</span>
          <span className="fw-semibold text-primary">
            {selectedLineCount} item(s) selected
          </span>
        </div>
      </div>

      <RHFTextarea
        name="remarks"
        label="Remarks"
        rows={3}
        placeholder="Enter remarks…"
      />
    </CrudModal>
  );
};

export default RaiseLineItemsForPoModal;
