'use client';

import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Alert, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  UniversalSearchableDropdown,
  applyServerErrors,
  showToast,
  zodResolver,
} from '@/core';
import { overheadTrueUpApi } from './productionApi';
import { ABSORPTION_KINDS, labelOf } from './productionHelpers';
import TrueUpLinesTable from './TrueUpLinesTable';
import { Field, Section, readDropdownVal } from './ProductionFormParts';

export const trueUpSchema = z.object({
  period: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, 'Choose the period.'),
  remarks: z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v))),
});

/** Pick an open period, see what the true-up would hold, then create it as a draft. */
const TrueUpModal = ({
  show = false,
  onHide = () => {},
  company = '',
  companyId = '',
  onSaved,
  onSubmit,
  onSuccess,
  submitting = false,
  guideId,
}) => {
  const resolvedCompanyId = companyId || company || '';

  const form = useForm({
    resolver: zodResolver(trueUpSchema),
    defaultValues: { period: '', remarks: '' },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const period = useWatch({ control, name: 'period' }) || '';

  useEffect(() => {
    if (show) reset({ period: '', remarks: '' });
  }, [show, reset]);

  const { data: periodsRes } = useQuery({
    queryKey: ['prod-true-up-periods', resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId),
    queryFn: () => overheadTrueUpApi.periods(resolvedCompanyId),
  });

  const {
    data: previewRes,
    isLoading: loadingPreview,
    error: previewError,
  } = useQuery({
    queryKey: ['prod-true-up-preview', resolvedCompanyId, period],
    enabled: Boolean(show && resolvedCompanyId && period),
    queryFn: () => overheadTrueUpApi.preview(resolvedCompanyId, period),
  });

  useEffect(() => {
    if (previewError) {
      showToast(previewError?.message || 'Failed to compute the true-up', 'danger');
    }
  }, [previewError]);

  const periods = periodsRes?.data?.periods || [];
  const chosen = periods.find((p) => String(p.id) === String(period));
  const preview = period ? previewRes?.data || null : null;

  const handleValidSubmit = async (vals) => {
    const payload = {
      company: resolvedCompanyId,
      period: vals.period,
      remarks: vals.remarks || '',
    };
    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      const res = await overheadTrueUpApi.create(payload);
      showToast(res?.message || 'Created', 'success');
      onSaved?.(res?.data);
      onSuccess?.();
      onHide?.();
    } catch (err) {
      const mapped = applyServerErrors(err, form.setError);
      if (!mapped) showToast(err?.message || 'Create failed', 'danger');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="New Overhead True-up"
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Create Draft"
      submitting={submitting || isSubmitting}
      submitDisabled={!period || Boolean(chosen?.run_no)}
      guideId={guideId}
    >
      <Row className="g-3">
        <Section title="Period" icon="solar:calendar-broken" />
        <Field
          label="Fiscal Period"
          required
          md={6}
          error={errors.period?.message}
          hint={
            chosen?.run_no
              ? `Already trued-up in ${chosen.run_no}.`
              : chosen
                ? `${chosen.start_date} → ${chosen.end_date}`
                : 'Open periods only.'
          }
        >
          <Controller
            control={control}
            name="period"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={periods.map((p) => ({
                  value: String(p.id),
                  label: p.run_no ? `${p.name} (${p.run_no})` : p.name,
                }))}
                value={field.value || ''}
                onChange={(e) => field.onChange(readDropdownVal(e))}
                placeholder="Select period"
                showIcon={false}
              />
            )}
          />
        </Field>
        <Field label="Remarks" md={6}>
          <Controller
            control={control}
            name="remarks"
            render={({ field }) => (
              <Form.Control
                size="sm"
                value={field.value ?? ''}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
        <Section title="What the True-up Would Post" icon="solar:scale-broken" />
        <div className="col-12">
          {loadingPreview ? (
            <div className="text-muted fs-13">Computing…</div>
          ) : preview ? (
            <>
              {preview.not_configured?.length > 0 && (
                <Alert variant="warning" className="fs-12 py-2">
                  {preview.not_configured
                    .map((k) => labelOf(ABSORPTION_KINDS, k))
                    .join(', ')}{' '}
                  absorbed this period but has no spend accounts in Production
                  Configuration, so it is left out.
                </Alert>
              )}
              <TrueUpLinesTable lines={preview.lines} />
              <div className="text-muted fs-12 mt-2">
                A positive gap is under-absorbed (Dr overhead variance / Cr
                absorbed account); a negative one is over-absorbed. Vouchers
                still awaiting posting are counted and shown separately.
              </div>
            </>
          ) : (
            <div className="text-muted fs-13">
              Choose a period to see the figures.
            </div>
          )}
        </div>
      </Row>
    </CrudModal>
  );
};

export default TrueUpModal;
