'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  formatMoney,
  handleFormError,
  showToast,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { ipcApi } from '../../../../utils/constructionApi';

const optionalAmount = z.union([z.string(), z.number(), z.null(), z.undefined()]).optional().default('');

export const createIpcSchema = z.object({
  contract: z
    .union([z.string(), z.number()])
    .refine((v) => String(v ?? '').trim() !== '', 'Select an active contract'),
  measurements: z
    .array(z.union([z.string(), z.number()]))
    .min(1, 'Pick at least one verified measurement'),
  period_from: z.string().optional().default(''),
  period_to: z.string().optional().default(''),
  escalation_amount: optionalAmount,
  vat_amount: optionalAmount,
  tax_amount: optionalAmount,
});

const EMPTY = {
  contract: '',
  measurements: [],
  period_from: '',
  period_to: '',
  escalation_amount: '',
  vat_amount: '',
  tax_amount: '',
};

const n = (v) => Number(v) || 0;

const CreateIpcModal = ({ show, onHide, onSaved }) => {
  const { companyId } = useWorkspaceScope();
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(createIpcSchema),
    defaultValues: EMPTY,
  });

  const { reset, watch, setValue } = form;
  const contract = watch('contract') || '';
  const watchedMeasurements = watch('measurements');
  const picked = useMemo(
    () => (Array.isArray(watchedMeasurements) ? watchedMeasurements.map(String) : []),
    [watchedMeasurements]
  );

  const { options, fetchers, handleClearFilters } = useDependencyDropdowns(
    ipcApi.getUtils,
    {
      company: {
        value: companyId,
        queryParamKey: 'company_id',
      },
      contract: {
        dependsOn: 'company',
        apiKey: 'contract',
        queryParamKey: 'contract_id',
        value: contract,
        valueKey: 'id',
        labelKey: (c) => `${c.contract_no} — ${c.title}`,
      },
      measurement: {
        dependsOn: 'contract',
        apiKey: 'measurement',
        valueKey: 'id',
        labelKey: 'measurement_no',
      },
    },
    { syncUrl: false }
  );

  useEffect(() => {
    if (show) {
      reset(EMPTY);
      handleClearFilters();
    }
  }, [show, reset, handleClearFilters]);

  const gross = useMemo(() => {
    const list = options.measurement || [];
    return list
      .filter((m) => picked.includes(String(m.id || m.value)))
      .reduce((s, m) => s + n(m.measured_value || m.measured_qty || 0), 0);
  }, [options.measurement, picked]);

  const handleValidatedSubmit = async (values) => {
    setSubmitting(true);
    try {
      const created = await ipcApi.create({
        contract: values.contract,
        measurements: values.measurements,
        period_from: values.period_from || null,
        period_to: values.period_to || null,
        escalation_amount: values.escalation_amount ? Number(values.escalation_amount) : 0,
        vat_amount: values.vat_amount ? Number(values.vat_amount) : 0,
        tax_amount: values.tax_amount ? Number(values.tax_amount) : 0,
      });
      showToast('IPC created.', 'success');
      onSaved?.((created?.data || created)?.id);
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallbackMessage: 'Failed to create IPC.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel="Create IPC"
      title="New IPC (from verified measurements)"
    >
      <Row className="g-3 mb-2">
        <Col md={6}>
          <RHFSearchableDropdown
            name="contract"
            label="Contract (active)"
            options={options.contract || []}
            fetchOptions={fetchers.contract}
            placeholder="Select contract"
            showIcon={false}
            valueKey="value"
            labelKey="label"
            onChange={() => setValue('measurements', [], { shouldValidate: false })}
            required
          />
        </Col>
        <Col md={3}>
          <RHFDatePicker name="period_from" label="Period From" />
        </Col>
        <Col md={3}>
          <RHFDatePicker name="period_to" label="Period To" />
        </Col>
      </Row>

      {contract && (
        <>
          <div className="mb-3">
            <RHFSearchableDropdown
              name="measurements"
              label="Verified Measurements"
              options={options.measurement || []}
              fetchOptions={fetchers.measurement}
              placeholder="Select verified measurements"
              isMulti
              showIcon={false}
              valueKey="value"
              labelKey="label"
              required
            />
          </div>
          <Row className="g-3 mt-1">
            <Col md={3}>
              <RHFNumberInput
                name="escalation_amount"
                label="Escalation"
                step="0.001"
                placeholder="0.000"
              />
            </Col>
            <Col md={3}>
              <RHFNumberInput name="vat_amount" label="VAT" step="0.001" placeholder="0.000" />
            </Col>
            <Col md={3}>
              <RHFNumberInput
                name="tax_amount"
                label="Withholding Tax"
                step="0.001"
                placeholder="0.000"
              />
            </Col>
            <Col md={3} className="d-flex align-items-end">
              <div>
                <div className="text-muted small">Selected gross</div>
                <div className="fw-bold">{formatMoney(gross)}</div>
              </div>
            </Col>
          </Row>
        </>
      )}
    </CrudModal>
  );
};

export default CreateIpcModal;
