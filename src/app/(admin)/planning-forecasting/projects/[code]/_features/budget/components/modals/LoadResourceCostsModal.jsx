'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Form } from 'react-bootstrap';
import { CrudModal, RHFSearchableDropdown, zodResolver } from '@/core';
import useModuleUtils from '@/hooks/useModuleUtils';
import useOpt from '@/hooks/useOpt';
import { lineApi } from '../../utils/budgetApi';

export const loadResourceCostsSchema = z.object({
  schedule: z.string().optional().default(''),
});

export default function LoadResourceCostsModal({ show, onHide, projectCode, onConfirm, loading }) {
  const form = useForm({
    resolver: zodResolver(loadResourceCostsSchema),
    defaultValues: { schedule: '' },
    mode: 'onBlur',
  });

  const { reset } = form;

  const fetchUtils = useCallback(
    async (pCode) =>
      lineApi.utils({
        project: pCode || '',
      }),
    []
  );

  const { project_schedule = [] } = useModuleUtils(
    fetchUtils,
    {
      project_schedule: { default: [], deps: [projectCode] },
    },
    { skipMount: true }
  );

  const scheduleOptions = useOpt(project_schedule, 'id', 'title');

  const initRef = useRef(false);
  useEffect(() => {
    if (!show) {
      initRef.current = false;
      return;
    }
    if (initRef.current) return;
    initRef.current = true;
    reset({ schedule: '' });
  }, [show, reset]);

  const onValidSubmit = (data) => {
    onConfirm?.({ schedule: data.schedule || null });
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Load Resource Costs"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Load"
      submitting={Boolean(loading)}
    >
      <div className="mb-3">
        <RHFSearchableDropdown
          name="schedule"
          label="Project Schedule (Optional)"
          options={scheduleOptions}
          placeholder="Select Project Schedule (All)"
          showIcon={false}
        />
        <Form.Text className="text-muted fs-11 mt-1 d-block">
          Select a specific project schedule to load its resource costs, or leave empty to load all.
        </Form.Text>
      </div>
    </CrudModal>
  );
}
