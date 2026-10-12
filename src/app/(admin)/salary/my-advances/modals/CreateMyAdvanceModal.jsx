'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Card } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { zodResolver } from '@/utils/zodResolver';

import CrudModal from '@/components/crud/CrudModal';
import {
  RHFDropdown,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextarea,
} from '@/components/form/rhf';
import EarlyPayoutEligibleNotice from '@/components/payroll/EarlyPayoutEligibleNotice';
import { myAdvanceApi } from '../utils/myAdvanceApi';
import { myAdvanceSchema } from '../schemas/myAdvanceSchema';
import { formatCurrency } from '@/utils/numberFormatter';
import { applyServerErrors } from '@/utils/applyServerErrors';

export default function CreateMyAdvanceModal({
  show,
  onHide,
  onSubmit,
  companyId = '',
  submitting = false,
  formErrors = {},
}) {
  const defaultValues = useMemo(
    () => ({
      advance_amount: '',
      advance_date: new Date().toISOString().split('T')[0],
      recovery_start_period: '',
      recovery_installments: 1,
      reason: '',
      remarks: '',
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(myAdvanceSchema),
    defaultValues,
  });

  const {
    reset,
    setError,
    control,
    handleSubmit,
    formState: { errors },
  } = form;

  const watchedAmount = useWatch({ control, name: 'advance_amount' });
  const watchedInstallments = useWatch({ control, name: 'recovery_installments' });
  const watchedPeriod = useWatch({ control, name: 'recovery_start_period' });

  // Reset form upon opening
  useEffect(() => {
    if (show) {
      reset(defaultValues);
    }
  }, [show, reset, defaultValues]);

  // Apply server errors from backend
  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  // Fetch pay periods utils
  const { data: utilsData, isLoading: loadingUtils } = useQuery({
    queryKey: ['my-advances', 'utils', companyId],
    queryFn: () => myAdvanceApi.getUtils({ companyId }),
    enabled: show,
  });

  const payperiods = utilsData?.payperiods || utilsData?.results?.payperiods || [];

  const periodOptions = useMemo(
    () =>
      payperiods.map((p) => ({
        value: String(p.id),
        label: p.period_name || `${p.month} ${p.year}`,
        approved_payroll_run_id: p.approved_payroll_run_id,
        ...p,
      })),
    [payperiods]
  );

  const selectedPeriod = useMemo(
    () => periodOptions.find((p) => String(p.value) === String(watchedPeriod)),
    [periodOptions, watchedPeriod]
  );

  // Locking rule: A period whose payroll is already approved cannot raise an advance
  const isApprovedPayrollPeriod = Boolean(selectedPeriod?.approved_payroll_run_id);

  // Installment calculation preview
  const estimatedInstallment = useMemo(() => {
    const amt = parseFloat(watchedAmount) || 0;
    const inst = parseInt(watchedInstallments, 10) || 1;
    if (amt > 0 && inst > 0) {
      return amt / inst;
    }
    return 0;
  }, [watchedAmount, watchedInstallments]);

  const handleFormSubmit = handleSubmit((data) => {
    if (isApprovedPayrollPeriod) return;
    const payload = {
      advance_amount: parseFloat(data.advance_amount),
      advance_date: data.advance_date,
      recovery_start_period: data.recovery_start_period,
      recovery_installments: parseInt(data.recovery_installments, 10),
      reason: data.reason,
      remarks: data.remarks || '',
    };
    if (companyId) {
      payload.company = companyId;
    }
    onSubmit(payload);
  });

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Apply for Salary Advance"
      onSubmit={handleFormSubmit}
      isSubmitting={submitting}
      submitText="Submit Application"
      submitDisabled={isApprovedPayrollPeriod || loadingUtils}
      size="lg"
    >
      {isApprovedPayrollPeriod && selectedPeriod && (
        <div className="mb-3">
          <EarlyPayoutEligibleNotice
            period={selectedPeriod}
            payrollRunId={selectedPeriod.approved_payroll_run_id}
          />
        </div>
      )}

      <Row className="g-3">
        <Col md={6}>
          <RHFCurrencyInput
            name="advance_amount"
            label="Advance Amount"
            control={control}
            errors={errors}
            required
            placeholder="0.00"
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            name="advance_date"
            label="Advance Date"
            control={control}
            errors={errors}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDropdown
            name="recovery_start_period"
            label="Recovery Start Period"
            control={control}
            errors={errors}
            options={periodOptions}
            loading={loadingUtils}
            required
            placeholder="Select recovery pay period"
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            name="recovery_installments"
            label="Recovery Installments"
            control={control}
            errors={errors}
            min={1}
            required
            placeholder="1"
          />
        </Col>

        {estimatedInstallment > 0 && (
          <Col md={12}>
            <Card className="bg-light border-0 py-2 px-3 mb-0">
              <div className="d-flex justify-content-between align-items-center">
                <span className="text-muted fs-13">Estimated Monthly Deduction:</span>
                <span className="fw-bold text-primary font-monospace">
                  {formatCurrency(estimatedInstallment)} / installment
                </span>
              </div>
            </Card>
          </Col>
        )}

        <Col md={12}>
          <RHFTextarea
            name="reason"
            label="Reason"
            control={control}
            errors={errors}
            rows={3}
            required
            placeholder="State your reason for requesting this salary advance..."
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks (Optional)"
            control={control}
            errors={errors}
            rows={2}
            placeholder="Any additional notes..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
