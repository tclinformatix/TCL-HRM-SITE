'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  CrudModal,
  RHFSearchableDropdown,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import useOpt from '@/hooks/useOpt';
import { ncrApi } from '../../qualityApi';

export const ncrDispositionSchema = z.object({
  disposition: z.string().trim().min(1, 'Disposition is required.'),
});

const DispositionModal = ({ show, onHide, ncr, utilsData, utilsLoading, onSuccess }) => {
  const dispositionOptions = useOpt(utilsData?.disposition_choice);

  const form = useForm({
    resolver: zodResolver(ncrDispositionSchema),
    defaultValues: { disposition: 'rework' },
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      return;
    }
    const firstChoice = utilsData?.disposition_choice
      ? Object.keys(utilsData.disposition_choice)[0]
      : 'rework';
    const key = `${ncr?.id || 'new'}:${firstChoice}`;
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({ disposition: firstChoice });
  }, [show, ncr?.id, utilsData, reset]);

  const onValidSubmit = async (data) => {
    try {
      await ncrApi.submitDisposition(ncr.id, { disposition: data.disposition });
      showToast('Disposition submitted.', 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to submit disposition.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Submit Disposition · ${ncr?.ncr_ref || ''}`}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Submit"
      submitting={isSubmitting}
      submitDisabled={utilsLoading}
    >
      {utilsLoading ? (
        <div className="text-center py-5 text-muted">
          <span className="spinner-border spinner-border-sm me-2" />
          Loading options…
        </div>
      ) : (
        <RHFSearchableDropdown
          name="disposition"
          label="Disposition"
          options={dispositionOptions}
          showIcon={false}
          hidePlaceholderOption
        />
      )}
    </CrudModal>
  );
};

export default DispositionModal;
