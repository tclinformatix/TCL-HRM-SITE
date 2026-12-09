'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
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
import { projectBudgetSchema } from './CreateBudgetModal';

export default function EditBudgetModal({
  show,
  onHide,
  budget,
  budgetClassOptions = [],
  onSuccess,
}) {
  const form = useForm({
    resolver: zodResolver(projectBudgetSchema),
    defaultValues: { title: '', budget_class: 'mixed', description: '' },
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show || !budget) {
      initKeyRef.current = null;
      return;
    }
    const key = `edit:${budget.id}`;
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({
      title: budget.title || '',
      budget_class: budget.budget_class || 'mixed',
      description: budget.description || '',
    });
  }, [show, budget, reset]);

  const onValidSubmit = async (data) => {
    try {
      await budgetApi.update(budget.id, {
        title: data.title.trim(),
        budget_class: data.budget_class,
        description: data.description,
      });
      showToast('Budget updated successfully.', 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to update budget.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Budget Details"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Save Changes"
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
