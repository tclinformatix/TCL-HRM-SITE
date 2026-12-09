'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  CrudModal,
  RHFSearchableDropdown,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { scopeApi } from '../../../_features/scope/utils/scopeApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const addChangeLineSchema = z.object({
  action: z.string().min(1, 'Action is required.').default('add'),
  name: z.string().optional().default(''),
  inclusion: z.string().optional().default('in_scope'),
  target_scope_item: optStr,
});

const EMPTY = {
  action: 'add',
  name: '',
  inclusion: 'in_scope',
  target_scope_item: '',
};

export default function AddLineModal({
  show,
  onHide,
  crId,
  inclusionOptions = [],
  lineActionOptions = [],
  scopeItemsList = [],
  onSuccess,
}) {
  const form = useForm({
    resolver: zodResolver(addChangeLineSchema),
    defaultValues: EMPTY,
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { isSubmitting },
  } = form;

  const action = useWatch({ control, name: 'action' }) || 'add';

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

  const targetOptions = useMemo(
    () =>
      scopeItemsList.map((item) => ({
        value: String(item.id),
        label: `${item.name} (${item.code || 'No Code'})`,
      })),
    [scopeItemsList]
  );

  const onValidSubmit = async (data) => {
    try {
      const body = { action: data.action };
      if (data.action === 'add') {
        body.proposed_payload = {
          name: (data.name || '').trim(),
          inclusion: data.inclusion,
        };
      } else {
        body.target_scope_item = data.target_scope_item || null;
        if (data.action === 'modify') {
          body.proposed_payload = { name: (data.name || '').trim() };
        }
      }
      await scopeApi.addCRLine(crId, body);
      showToast('Change line added.', 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, { fallback: 'Failed to add line.' });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Add Change Line"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Add Line"
      submitting={isSubmitting}
    >
      <div className="mb-3">
        <RHFSearchableDropdown
          name="action"
          label="Action"
          options={lineActionOptions}
          showIcon={false}
          hidePlaceholderOption
        />
      </div>
      {action !== 'remove' && (
        <div className="mb-3">
          <RHFTextInput
            name="name"
            label="Item Name"
            placeholder="e.g. Pedestrian walkway"
          />
        </div>
      )}
      {action === 'add' && (
        <div className="mb-3">
          <RHFSearchableDropdown
            name="inclusion"
            label="Inclusion"
            options={inclusionOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </div>
      )}
      {action !== 'add' && (
        <div className="mb-3">
          <RHFSearchableDropdown
            name="target_scope_item"
            label="Target Scope Item"
            options={targetOptions}
            placeholder="Select existing scope item..."
            showIcon={false}
          />
        </div>
      )}
    </CrudModal>
  );
}
