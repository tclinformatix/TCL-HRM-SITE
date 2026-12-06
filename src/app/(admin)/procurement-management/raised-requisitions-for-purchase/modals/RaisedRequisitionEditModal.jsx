'use client';

import { useCallback, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFTextarea, zodResolver } from '@/core';
import { RAISED_REQUISITION_EDIT_SCHEMA } from '../config/form.config';

export function RaisedRequisitionEditModal({
  show = false,
  onHide,
  onSubmit,
  onSave,
  record = null,
  form: externalForm,
  submitting = false,
  guideId,
}) {
  const submitCallback = onSubmit || onSave;

  const internalForm = useForm({
    resolver: zodResolver(RAISED_REQUISITION_EDIT_SCHEMA),
    defaultValues: { remarks: '' },
  });

  const form = externalForm || internalForm;
  const { reset } = form;

  useEffect(() => {
    if (!show) return;
    reset({ remarks: record?.remarks || '' });
  }, [show, record, reset]);

  const handleFormSubmit = useCallback(
    async (values) => submitCallback?.({ remarks: values.remarks || '' }, form),
    [submitCallback, form]
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Remarks"
      icon="solar:pen-2-broken"
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      guideId={guideId}
    >
      <RHFTextarea
        name="remarks"
        label="Remarks"
        rows={3}
        placeholder="Enter remarks..."
        disabled={submitting}
      />
    </CrudModal>
  );
}

export default RaisedRequisitionEditModal;
