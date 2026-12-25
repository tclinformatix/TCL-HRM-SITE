'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  useCompanySolver,
  zodResolver,
} from '@/core';
import { overheadTrueUpApi } from '@/components/production/productionApi';
import { ABSORPTION_KINDS, labelOf } from '@/components/production/productionHelpers';
import { EMPTY_TRUE_UP, trueUpSchema } from '../config/form.config';
import TrueUpLinesCard from '../components/TrueUpLinesCard';

const SectionHeading = ({ title, icon }) => (
  <Col xs={12} className="mt-1">
    <div className="d-flex align-items-center gap-2 border-bottom pb-1 mb-1 text-primary fw-semibold fs-13">
      {icon && <IconifyIcon icon={icon} />}
      <span>{title}</span>
    </div>
  </Col>
);

/**
 * Pick an open fiscal period, inspect what the true-up would post, then create it as a draft.
 */
const TrueUpFormModal = ({
  show = false,
  onHide = () => {},
  companies = null,
  company = '',
  onSaved,
  onSubmit,
  onSuccess,
  submitting = false,
  guideId,
}) => {
  const fixedCompanyId = company ? String(company) : '';

  const form = useForm({
    resolver: zodResolver(trueUpSchema),
    defaultValues: {
      ...EMPTY_TRUE_UP,
      company: fixedCompanyId,
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const utilsApiFn = useMemo(
    () => () => overheadTrueUpApi.getUtils({ static: 'true' }),
    []
  );

  const { companyId: solvedCompanyId } = useCompanySolver({
    utilsApi: utilsApiFn,
    companies,
    companyId: fixedCompanyId || undefined,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: Boolean(show),
  });

  const watchedCompany = useWatch({ control, name: 'company' }) || '';
  const period = useWatch({ control, name: 'period' }) || '';
  const resolvedCompanyId = String(
    fixedCompanyId || watchedCompany || solvedCompanyId || ''
  );

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initializedKeyRef.current = null;
      return;
    }
    if (initializedKeyRef.current === 'create') return;
    initializedKeyRef.current = 'create';
    reset({
      ...EMPTY_TRUE_UP,
      company: fixedCompanyId || solvedCompanyId || '',
    });
  }, [show, fixedCompanyId, solvedCompanyId, reset]);

  const prevCompanyRef = useRef(resolvedCompanyId);
  useEffect(() => {
    if (!show) {
      prevCompanyRef.current = resolvedCompanyId;
      return;
    }
    if (
      prevCompanyRef.current &&
      resolvedCompanyId &&
      prevCompanyRef.current !== resolvedCompanyId
    ) {
      setValue('period', '');
    }
    prevCompanyRef.current = resolvedCompanyId;
  }, [show, resolvedCompanyId, setValue]);

  const { data: periodsRes, isLoading: loadingPeriods } = useQuery({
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
      showToast(
        previewError?.message || 'Failed to compute the true-up',
        'danger'
      );
    }
  }, [previewError]);

  const periods = useMemo(
    () => periodsRes?.data?.periods || [],
    [periodsRes?.data?.periods]
  );
  const chosen = periods.find((p) => String(p.id) === String(period));
  const preview = period ? previewRes?.data || null : null;

  const periodOptions = useMemo(
    () =>
      periods.map((p) => ({
        value: String(p.id),
        label: p.run_no ? `${p.name} (${p.run_no})` : p.name,
      })),
    [periods]
  );

  const handleValidSubmit = async (vals) => {
    const targetCompany = vals.company || resolvedCompanyId;
    if (!targetCompany) {
      form.setError('company', {
        type: 'manual',
        message: 'Company is required.',
      });
      return;
    }
    const payload = {
      company: targetCompany,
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
      handleFormError(err, form, 'Failed to create overhead true-up.');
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
      submitting={Boolean(submitting || isSubmitting)}
      submitDisabled={
        !resolvedCompanyId || !period || Boolean(chosen?.run_no)
      }
      guideId={guideId}
    >
      <Row className="g-3">
        <SectionHeading title="Period" icon="solar:calendar-broken" />
        {!fixedCompanyId && (
          <Col md={4}>
            <RHFCompanyField
              name="company"
              label="Company"
              required
              utilsApi={utilsApiFn}
              companies={companies}
              autoSelectSingle
            />
          </Col>
        )}
        <Col md={fixedCompanyId ? 6 : 4}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Fiscal Period <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            control={control}
            name="period"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={periodOptions}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder={
                  resolvedCompanyId ? 'Select period' : 'Select a company first'
                }
                disabled={!resolvedCompanyId || loadingPeriods}
                showIcon={false}
              />
            )}
          />
          {errors.period?.message ? (
            <div className="text-danger fs-11 mt-1">
              {errors.period.message}
            </div>
          ) : (
            <div className="text-muted fs-11 mt-1">
              {chosen?.run_no
                ? `Already trued-up in ${chosen.run_no}.`
                : chosen
                  ? `${chosen.start_date} → ${chosen.end_date}`
                  : 'Open periods only.'}
            </div>
          )}
        </Col>
        <Col md={fixedCompanyId ? 6 : 4}>
          <RHFTextInput name="remarks" label="Remarks" />
        </Col>

        <SectionHeading
          title="What the True-up Would Post"
          icon="solar:scale-broken"
        />
        <Col xs={12}>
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
              <TrueUpLinesCard
                lines={preview.lines}
                note="A positive gap is under-absorbed (Dr overhead variance / Cr absorbed account); a negative one is over-absorbed. Vouchers still awaiting posting are counted and shown separately."
              />
            </>
          ) : (
            <div className="text-muted fs-13">
              Choose a period to see the figures.
            </div>
          )}
        </Col>
      </Row>
    </CrudModal>
  );
};

export default TrueUpFormModal;
