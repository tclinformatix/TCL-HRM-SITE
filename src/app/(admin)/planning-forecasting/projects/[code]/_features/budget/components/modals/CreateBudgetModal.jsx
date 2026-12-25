'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  CrudModal,
  RHFSearchableDropdown,
  RHFTextarea,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { budgetApi } from '../../utils/budgetApi';

export const projectBudgetSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.'),
  budget_class: z.string().optional().default('mixed'),
  description: z.string().optional().default(''),
});

const EMPTY = { title: '', budget_class: 'mixed', description: '' };

export default function CreateBudgetModal({
  show,
  onHide,
  projectCode,
  budgetClassOptions = [],
  onSuccess,
}) {
  const form = useForm({
    resolver: zodResolver(projectBudgetSchema),
    defaultValues: EMPTY,
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  const initRef = useRef(false);
  useEffect(() => {
    if (!show) {
      initRef.current = false;
      return;
    }
    if (initRef.current) return;
    initRef.current = true;
    reset(EMPTY);
  }, [show, reset]);

  const onValidSubmit = async (data) => {
    try {
      const r = await budgetApi.create({
        project: projectCode,
        title: data.title.trim(),
        budget_class: data.budget_class,
        description: data.description,
      });
      showToast('Budget created (v1 draft).', 'success');
      onSuccess?.(r?.data || r);
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to create budget.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Budget"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Create"
      submitting={isSubmitting}
    >
      <div className="mb-3">
        <RHFTextInput name="title" label="Title" required autoFocus />
      </div>
      <div className="mb-3">
        <RHFSearchableDropdown
          name="budget_class"
          label="Budget Class"
          options={budgetClassOptions}
          showIcon={false}
          hidePlaceholderOption
        />
      </div>
      <RHFTextarea name="description" label="Description" rows={2} />
    </CrudModal>
  );
}
