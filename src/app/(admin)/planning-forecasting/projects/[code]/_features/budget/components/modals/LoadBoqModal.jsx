'use client';

import { useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  CrudModal,
  RHFSearchableDropdown,
  UniversalSearchableDropdown,
  readEventValue,
  zodResolver,
} from '@/core';
import useModuleUtils from '@/hooks/useModuleUtils';
import useOpt from '@/hooks/useOpt';
import { lineApi } from '../../utils/budgetApi';

export const loadBoqSchema = z.object({
  boq_budgeting_header_id: z.string().optional().default(''),
  boq_version: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine((v) => v.length > 0, 'Please select a BOQ budget version.'),
});

const EMPTY = { boq_budgeting_header_id: '', boq_version: '' };

export default function LoadBoqModal({ show, onHide, projectCode, onConfirm, loading }) {
  const form = useForm({
    resolver: zodResolver(loadBoqSchema),
    defaultValues: EMPTY,
    mode: 'onBlur',
  });

  const { control, reset, setValue } = form;
  const headerId = useWatch({ control, name: 'boq_budgeting_header_id' }) || '';
  const boqVersionVal = useWatch({ control, name: 'boq_version' }) || '';

  const { boq_budgeting_header = [], boq_budgeting_versions = [] } = useModuleUtils(
    lineApi.utils,
    {
      boq_budgeting_header: { default: [], deps: [projectCode] },
      boq_budgeting_versions: { default: [], deps: [projectCode, undefined, headerId] },
    },
    { skipMount: true }
  );

  const headerOptions = useOpt(boq_budgeting_header, 'id', 'title');
  const versionOptions = useOpt(
    boq_budgeting_versions,
    'id',
    (item) => `v${item.version_no} (${item.version_status})`
  );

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

  const onValidSubmit = (data) => {
    onConfirm?.({ boq_version: data.boq_version });
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Load BOQ Budget"
      form={form}
      onSubmit={onValidSubmit}
      submitLabel="Load"
      submitting={Boolean(loading)}
      submitDisabled={!boqVersionVal}
    >
      <div className="mb-3">
        <Controller
          name="boq_budgeting_header_id"
          control={control}
          render={({ field }) => (
            <UniversalSearchableDropdown
              options={headerOptions}
              value={field.value || ''}
              label="BOQ Budget Header"
              onChange={(e) => {
                field.onChange(readEventValue(e));
                setValue('boq_version', '');
              }}
              placeholder="Select BOQ Budget Header"
              showIcon={false}
            />
          )}
        />
      </div>

      <div className="mb-3">
        <RHFSearchableDropdown
          name="boq_version"
          label="BOQ Version"
          options={versionOptions}
          placeholder="Select BOQ Version"
          showIcon={false}
          disabled={!headerId}
          required
        />
      </div>
    </CrudModal>
  );
}
