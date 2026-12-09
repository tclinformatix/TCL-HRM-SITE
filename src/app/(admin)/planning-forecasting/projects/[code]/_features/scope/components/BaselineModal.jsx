'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { CrudModal, RHFTextInput, handleFormError, showToast, zodResolver } from '@/core';
import { scopeApi } from '../utils/scopeApi';

export const scopeBaselineSchema = z.object({
  title: z.string().trim().min(1, 'Baseline title is required.'),
});

/**
 * Unified Create / Edit Scope Baseline Modal (deduplicated across ScopeTab & baselines/[id]).
 */
export default function BaselineModal({
  show,
  onHide,
  projectCode,
  editRecord = null,
  record = null,
  onSuccess,
}) {
  const activeRecord = editRecord || record || null;
  const isEdit = Boolean(activeRecord?.id);

  const form = useForm({
    resolver: zodResolver(scopeBaselineSchema),
    defaultValues: { title: '' },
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
    const key = activeRecord?.id ? `edit:${activeRecord.id}` : 'create';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({ title: activeRecord?.title || '' });
  }, [show, activeRecord, reset]);

  const onValidSubmit = async (data) => {
    try {
      let res;
      if (isEdit) {
        res = await scopeApi.updateBaseline(activeRecord.id, { title: data.title.trim() });
        showToast('Baseline updated successfully.', 'success');
      } else {
        res = await scopeApi.createBaseline({ project: projectCode, title: data.title.trim() });
        showToast('Baseline created successfully.', 'success');
      }
      onSuccess?.(res?.data || res);
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallback: isEdit ? 'Failed to update baseline.' : 'Failed to create baseline.',
      });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Scope Baseline' : 'New Scope Baseline'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
      submitting={isSubmitting}
    >
      <RHFTextInput
        name="title"
        label="Baseline Title"
        required
        placeholder="e.g. Initial Tender Baseline"
        autoFocus
      />
    </CrudModal>
  );
}
