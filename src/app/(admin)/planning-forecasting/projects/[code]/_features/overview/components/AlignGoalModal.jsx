'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  CrudModal,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { planningProfileApi } from '../utils/planningProfileApi';

const optNum = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()))
  .refine((v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0), 'Must be >= 0.');

export const alignGoalSchema = z.object({
  strategic_goal: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, 'Select a strategic goal.'),
  contribution_weight: optNum,
  notes: z.string().optional().default(''),
});

const EMPTY = { strategic_goal: '', contribution_weight: '', notes: '' };

const AlignGoalModal = ({ show, onHide, projectCode, goalOptions = [], onSaved = () => {} }) => {
  const form = useForm({
    resolver: zodResolver(alignGoalSchema),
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
      const saved = await planningProfileApi.alignGoal(projectCode, {
        strategic_goal: data.strategic_goal,
        contribution_weight: data.contribution_weight === '' ? null : Number(data.contribution_weight),
        notes: data.notes || '',
      });
      showToast('Goal aligned.', 'success');
      onSaved(saved?.data || saved);
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to align goal.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Align Strategic Goal"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Align Goal"
      submitting={isSubmitting}
    >
      <div className="mb-3">
        <RHFSearchableDropdown
          name="strategic_goal"
          label="Strategic Goal"
          options={goalOptions}
          placeholder="Select goal"
          required
          showIcon={false}
        />
      </div>
      <div className="mb-3">
        <RHFNumberInput
          name="contribution_weight"
          label="Contribution Weight"
          step="any"
          min={0}
          placeholder="e.g. 25"
          helpText="Relative contribution weight to the goal."
        />
      </div>
      <RHFTextarea name="notes" label="Notes" rows={2} placeholder="Optional notes" />
    </CrudModal>
  );
};

export default AlignGoalModal;
