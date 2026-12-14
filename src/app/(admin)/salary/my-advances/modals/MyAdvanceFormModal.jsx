'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFDropdown,
  RHFTextarea,
  applyServerErrors,
  subAnchor,
  todayDhaka,
  zodResolver,
} from '@/core';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';
import AdvanceFormLayout, { AdvanceLimitAside } from '@/components/payroll/advance/AdvanceFormLayout';
import AdvanceAmountField from '@/components/payroll/advance/AdvanceAmountField';
import useAdvanceHeadroom from '@/components/payroll/advance/useAdvanceHeadroom';
import { saveEarlyPayoutDraft } from '@/components/payroll/advance/earlyPayoutDraft';
import { myAdvanceApi } from '../utils/myAdvanceApi';
import { editMyAdvanceSchema, myAdvanceSchema } from '../schemas/myAdvanceSchema';

/**
 * Shared Create / Edit modal for employee self-service salary advance requests.
 * Enforces single-period repayment, live advance headroom caps, and direct
 * handoff to My Early Payouts when a period's payroll run is already approved.
 */
export default function MyAdvanceFormModal({
  mode = 'create',
  show,
  onHide,
  onSubmit,
  record = null,
  loadingRecord = false,
  companyId = '',
  submitting = false,
  formErrors = {},
  guideId,
}) {
  const isEdit = mode === 'edit';
  const { companyId: profileCompanyId } = useCurrentEmployee();
  const activeCompanyId = String(
    companyId || profileCompanyId || record?.company_id || record?.company || ''
  );
  const [selectedPeriodInfo, setSelectedPeriodInfo] = useState(null);

  const defaultValues = useMemo(
    () =>
      isEdit
        ? {
            advance_amount: record?.advance_amount ? String(record.advance_amount) : '',
            advance_date: record?.advance_date || '',
            recovery_start_period:
              record?.recovery_start_period || record?.recovery_period_id
                ? String(record.recovery_start_period || record.recovery_period_id)
                : '',
            recovery_installments: 1,
            reason: record?.reason || '',
            remarks: record?.remarks || '',
          }
        : {
            advance_amount: '',
            advance_date: todayDhaka(),
            recovery_start_period: '',
            recovery_installments: 1,
            reason: '',
            remarks: '',
          },
    [isEdit, record]
  );

  const form = useForm({
    resolver: zodResolver(isEdit ? editMyAdvanceSchema : myAdvanceSchema),
    defaultValues,
  });

  const { reset, setError, control } = form;

  const watchedAmount = useWatch({ control, name: 'advance_amount' });
  const watchedPeriod = useWatch({ control, name: 'recovery_start_period' });
  const watchedReason = useWatch({ control, name: 'reason' });
  const watchedRemarks = useWatch({ control, name: 'remarks' });

  const legacyInstallments = isEdit && Number(record?.recovery_installments || 1) > 1;

  const isHydrating = isEdit && (loadingRecord || !record);

  // Live headroom check against basic salary and projected net pay for the selected period
  const headroomState = useAdvanceHeadroom({
    fetcher: ({ period, exclude }) =>
      myAdvanceApi.getAdvanceHeadroom({
        recoveryStartPeriod: period,
        ...(exclude ? { excludeAdvance: exclude } : {}),
      }),
    params: {
      period: watchedPeriod,
      ...(isEdit ? { exclude: record?.id } : {}),
    },
    enabled: Boolean(show && !isHydrating && watchedPeriod),
  });

  const headroom = headroomState.data?.headroom;
  const maxRequestable = headroom ? Number(headroom.max_requestable) : null;
  const overCap = maxRequestable !== null && Number(watchedAmount || 0) > maxRequestable;
  const periodBlocked = Boolean(headroomState.data) && !headroom;

  useEffect(() => {
    if (!show) return;
    if (isEdit && !record) return;
    setSelectedPeriodInfo(null);
    reset(defaultValues);
  }, [show, isEdit, record, defaultValues, reset]);

  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  const approvedPayrollRunId =
    selectedPeriodInfo?.raw?.approved_payroll_run_id ||
    selectedPeriodInfo?.approved_payroll_run_id;

  const earlyPayoutRunId =
    approvedPayrollRunId || headroomState.data?.projection?.payroll_run?.id || '';

  const resolvedPeriodName =
    selectedPeriodInfo?.label ||
    selectedPeriodInfo?.period_name ||
    (isEdit ? record?.recovery_period_name || record?.recovery_start_period_name : '');

  const buildEarlyPayoutHref = () => {
    const params = new URLSearchParams();
    if (activeCompanyId) params.set('company', activeCompanyId);
    if (earlyPayoutRunId) params.set('early_payout_run', earlyPayoutRunId);
    if (watchedReason?.trim()) params.set('early_payout_reason', watchedReason.trim());
    if (watchedRemarks?.trim()) params.set('early_payout_remarks', watchedRemarks.trim());
    return `/salary/my-early-payouts?${params.toString()}`;
  };

  const handleEarlyPayoutClick = () => {
    saveEarlyPayoutDraft({
      payrollRunId: earlyPayoutRunId,
      reason: watchedReason,
      remarks: watchedRemarks,
    });
  };

  const onFormSubmit = (values) => {
    if (approvedPayrollRunId || periodBlocked || overCap) return;
    const payload = {
      advance_amount: parseFloat(values.advance_amount),
      advance_date: values.advance_date,
      // Repaid in full from one period's salary; backend accepts nothing else.
      recovery_installments: 1,
      recovery_start_period: String(values.recovery_start_period),
      reason: values.reason.trim(),
      remarks: values.remarks ? values.remarks.trim() : '',
    };

    if (typeof onSubmit === 'function') {
      onSubmit(payload, form);
    }
  };

  const handlePeriodResolved = useCallback((option) => {
    if (!option) return;
    setSelectedPeriodInfo((prev) => {
      if (
        prev &&
        String(prev.value) === String(option.value) &&
        prev.label === option.label &&
        prev.approved_payroll_run_id === option.approved_payroll_run_id &&
        prev.raw?.approved_payroll_run_id === option.raw?.approved_payroll_run_id
      ) {
        return prev;
      }
      return option;
    });
  }, []);

  const isSubmitDisabled =
    isHydrating ||
    submitting ||
    Boolean(approvedPayrollRunId) ||
    periodBlocked ||
    overCap ||
    headroomState.loading;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Salary Advance Request' : 'Request Salary Advance'}
      titleIcon="solar:wallet-money-broken"
      size="xl"
      form={form}
      onSubmit={onFormSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Request'}
      submitDisabled={isSubmitDisabled}
      guideId={guideId}
    >
      {isHydrating ? (
        <div className="text-center py-5 text-muted">
          <div className="spinner-border spinner-border-sm me-2" role="status" />
          Loading advance details…
        </div>
      ) : (
      <AdvanceFormLayout
        aside={
          <AdvanceLimitAside
            ready={Boolean(watchedPeriod)}
            prompt="Choose the pay period your advance is repaid from to see how much you can take."
            headroomState={headroomState}
            amount={watchedAmount}
            periodName={resolvedPeriodName}
            approvedPayrollRunId={approvedPayrollRunId}
            earlyPayoutHref={buildEarlyPayoutHref()}
            onEarlyPayoutClick={handleEarlyPayoutClick}
            subject="Your salary is"
          />
        }
      >
        <Row className="g-3">
          {legacyInstallments && (
            <Col md={12}>
              <div className="rounded-3 border p-2 px-3 fs-13 d-flex align-items-start gap-2 bg-info-subtle border-info-subtle">
                <IconifyIcon
                  icon="solar:info-circle-broken"
                  className="text-info fs-18 flex-shrink-0"
                />
                <span>
                  This draft was raised over {record.recovery_installments} instalments. Advances
                  are now repaid in full from one pay period&apos;s salary — saving switches it to
                  that.
                </span>
              </div>
            </Col>
          )}

          {/* Repaid From (Pay Period) */}
          <Col md={6} {...subAnchor(guideId, 'field.recovery_start_period')}>
            <RHFDropdown
              name="recovery_start_period"
              type="pay_period"
              utilsApi={myAdvanceApi.getUtils}
              companyId={activeCompanyId}
              requiresCompany={false}
              label="Repaid From (Pay Period)"
              placeholder="Select Pay Period..."
              required
              onValueChange={(_, option) => setSelectedPeriodInfo(option || null)}
              onOptionResolved={handlePeriodResolved}
            />
          </Col>

          {/* Advance Date */}
          <Col md={6} {...subAnchor(guideId, 'field.advance_date')}>
            <RHFDatePicker
              name="advance_date"
              label="Advance Date"
              placeholder="YYYY-MM-DD"
              max={todayDhaka()}
              required
            />
          </Col>

          {/* Advance Amount */}
          <Col md={12} {...subAnchor(guideId, 'field.advance_amount')}>
            <Controller
              name="advance_amount"
              control={control}
              render={({ field, fieldState }) => (
                <AdvanceAmountField
                  value={field.value}
                  onChange={field.onChange}
                  maxRequestable={maxRequestable}
                  bindingConstraint={headroom?.binding_constraint}
                  error={fieldState.error?.message}
                  serverError={formErrors.advance_amount}
                  disabled={Boolean(approvedPayrollRunId) || periodBlocked}
                />
              )}
            />
          </Col>

          {/* Reason */}
          <Col md={12} {...subAnchor(guideId, 'field.reason')}>
            <RHFTextarea
              name="reason"
              label="Reason"
              placeholder="Briefly explain why you are requesting this advance..."
              rows={2}
              required
            />
          </Col>

          {/* Remarks */}
          <Col md={12} {...subAnchor(guideId, 'field.remarks')}>
            <RHFTextarea
              name="remarks"
              label="Remarks (Optional)"
              placeholder="Any additional notes for your approver..."
              rows={2}
            />
          </Col>
        </Row>
      </AdvanceFormLayout>
      )}
    </CrudModal>
  );
}
