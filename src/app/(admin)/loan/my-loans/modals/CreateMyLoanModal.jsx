'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef, useId } from 'react';
import { Row, Col, Card } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFNumberInput,
  RHFPercentInput,
  RHFTextarea,
  formatCurrency,
  todayDhaka,
  applyServerErrors,
  zodResolver,
} from '@/core';
import { myLoanSchema } from '../schemas/myLoanSchema';
import { myLoanApi } from '../utils/myLoanApi';

const formatPolicyLimit = (info) =>
  info?.max_loan_calculation_type === 'PERCENTAGE'
    ? `${Number(info.max_loan_percentage || 0)}% of salary`
    : formatCurrency(info?.max_loan_amount);

export default function CreateMyLoanModal({
  show,
  onHide,
  onSubmit,
  companyId,
  submitting = false,
  formErrors = {},
  guideId,
}) {
  const fieldIdPrefix = useId();
  const loanAmountCeilingErrorId = `${fieldIdPrefix}-loan-amount-ceiling-error`;
  const installmentsCeilingErrorId = `${fieldIdPrefix}-installments-ceiling-error`;
  const [selectedLoanTypeInfo, setSelectedLoanTypeInfo] = useState(null);

  const buildDefaultValues = useCallback(
    () => ({
      loan_type: '',
      loan_amount: '',
      loan_date: todayDhaka(),
      total_installments: '',
      interest_rate: 0,
      remarks: '',
      reason: '',
      repayment_start_date: '',
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(myLoanSchema),
    defaultValues: buildDefaultValues(),
  });

  const {
    setValue,
    reset,
    setError,
    control,
    formState: { errors },
  } = form;

  const watchedLoanType = useWatch({ control, name: 'loan_type' });
  const watchedLoanAmount = useWatch({ control, name: 'loan_amount' });
  const watchedLoanDate = useWatch({ control, name: 'loan_date' });
  const watchedInstallments = useWatch({ control, name: 'total_installments' });
  const watchedInterestRate = useWatch({ control, name: 'interest_rate' });

  const recoveryRequestIdRef = useRef(0);

  useEffect(() => {
    if (show) {
      setSelectedLoanTypeInfo(null);
      reset(buildDefaultValues());
    }
  }, [show, reset, buildDefaultValues]);

  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  // Fetch suggestive recovery date when loan type changes
  const fetchSuggestiveRecovery = useCallback(
    async (typeId, requestId) => {
      if (!typeId) return;
      try {
        const res = await myLoanApi.getSuggestiveRecovery(typeId);
        if (requestId !== recoveryRequestIdRef.current) return;
        const targetDate =
          res?.suggestive_recovery_start_date ||
          res?.repayment_start_date ||
          res?.suggested_repayment_start_date ||
          res?.date ||
          res?.suggested_date;
        if (targetDate) {
          setValue('repayment_start_date', targetDate.split('T')[0], {
            shouldValidate: true,
          });
        }
      } catch {
        // Suggestive recovery date is advisory; leave field editable on failure
      }
    },
    [setValue]
  );

  useEffect(() => {
    const requestId = ++recoveryRequestIdRef.current;
    if (show && watchedLoanType) {
      fetchSuggestiveRecovery(watchedLoanType, requestId);
    }
    return () => {
      recoveryRequestIdRef.current += 1;
    };
  }, [show, watchedLoanType, fetchSuggestiveRecovery]);

  const handleLoanTypeChange = (val, opt) => {
    setValue('loan_type', val, { shouldValidate: true });
    const raw = opt?.raw || null;
    setSelectedLoanTypeInfo(raw);

    const rate = raw?.interest_rate !== undefined ? Number(raw.interest_rate) : 0;
    setValue('interest_rate', rate, { shouldValidate: true });
  };

  const handleLoanTypeResolved = useCallback((opt) => {
    if (opt?.raw) {
      setSelectedLoanTypeInfo((prev) => (prev?.id === opt.raw.id ? prev : opt.raw));
    }
  }, []);

  const ceilingErrors = useMemo(() => {
    const errs = {};
    if (selectedLoanTypeInfo) {
      if (
        watchedLoanAmount &&
        selectedLoanTypeInfo.max_loan_calculation_type !== 'PERCENTAGE'
      ) {
        const amt = parseFloat(watchedLoanAmount);
        const maxAmt = parseFloat(selectedLoanTypeInfo.max_loan_amount);
        if (!isNaN(amt) && !isNaN(maxAmt) && amt > maxAmt) {
          errs.loan_amount = `Loan amount cannot exceed the maximum allowed: ${formatCurrency(maxAmt)}`;
        }
      }
      if (watchedInstallments) {
        const inst = parseInt(watchedInstallments, 10);
        const maxMonths = parseInt(selectedLoanTypeInfo.max_repayment_period_months, 10);
        if (!isNaN(inst) && !isNaN(maxMonths) && inst > maxMonths) {
          errs.total_installments = `Total installments cannot exceed maximum allowed: ${maxMonths} months`;
        }
      }
    }
    return errs;
  }, [selectedLoanTypeInfo, watchedLoanAmount, watchedInstallments]);

  const estimatedInstallment = useMemo(() => {
    const amt = parseFloat(watchedLoanAmount);
    const inst = parseInt(watchedInstallments, 10);
    const rate = parseFloat(watchedInterestRate) || 0;
    if (!isNaN(amt) && !isNaN(inst) && inst > 0 && amt > 0) {
      const totalAmt = amt * (1 + rate / 100);
      return (totalAmt / inst).toFixed(2);
    }
    return null;
  }, [watchedLoanAmount, watchedInstallments, watchedInterestRate]);

  const handleSubmit = (values) => {
    if (ceilingErrors.loan_amount) {
      setError('loan_amount', { message: ceilingErrors.loan_amount });
      return;
    }
    if (ceilingErrors.total_installments) {
      setError('total_installments', { message: ceilingErrors.total_installments });
      return;
    }

    const reasonText = String(values.remarks || values.reason || '').trim();
    const payload = {
      loan_type: Number(values.loan_type),
      loan_amount: String(values.loan_amount),
      loan_date: values.loan_date,
      total_installments: Number(values.total_installments),
      interest_rate: Number(values.interest_rate || 0),
      reason: reasonText,
      remarks: values.remarks || '',
      repayment_start_date: values.repayment_start_date || null,
    };

    onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Apply for a Loan"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Submit Loan Application"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Loan Type Dropdown */}
        <Col md={12}>
          <RHFDropdown
            name="loan_type"
            label="Loan Type"
            type="loan_type"
            utilsApi={myLoanApi.getUtils}
            companyId={companyId}
            placeholder="Select Loan Type..."
            required
            onValueChange={handleLoanTypeChange}
            onOptionResolved={handleLoanTypeResolved}
          />
        </Col>

        {/* Loan Type Parameter Reference Card */}
        {selectedLoanTypeInfo && (
          <Col md={12}>
            <Card className="border border-info bg-body-tertiary shadow-none mb-1">
              <Card.Body className="py-2 px-3">
                <h6 className="text-info fw-bold mb-1 fs-12 text-uppercase">
                  Loan Policy Parameters:
                </h6>
                <Row className="g-2 text-body fs-12">
                  <Col xs={6} md={3}>
                    <strong className="text-body-emphasis">Max Loan Amount:</strong>
                    <br />
                    {formatPolicyLimit(selectedLoanTypeInfo)}
                  </Col>
                  <Col xs={6} md={3}>
                    <strong className="text-body-emphasis">Max Period:</strong>
                    <br />
                    {selectedLoanTypeInfo.max_repayment_period_months} months
                  </Col>
                  <Col xs={6} md={3}>
                    <strong className="text-body-emphasis">Interest Rate:</strong>
                    <br />
                    {selectedLoanTypeInfo.interest_rate}%
                  </Col>
                  <Col xs={6} md={3}>
                    <strong className="text-body-emphasis">Repayment:</strong>
                    <br />
                    {selectedLoanTypeInfo.repayment_type || 'Monthly'}
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>
        )}

        {/* Loan Amount */}
        <Col md={6}>
          <RHFCurrencyInput
            name="loan_amount"
            label="Loan Amount"
            currency="৳"
            placeholder="0.00"
            required
            isInvalid={Boolean(errors.loan_amount || ceilingErrors.loan_amount)}
            aria-invalid={Boolean(errors.loan_amount || ceilingErrors.loan_amount) || undefined}
            aria-describedby={ceilingErrors.loan_amount ? loanAmountCeilingErrorId : undefined}
          />
          {ceilingErrors.loan_amount && (
            <div id={loanAmountCeilingErrorId} role="alert" className="text-danger fs-12 mt-1">
              {ceilingErrors.loan_amount}
            </div>
          )}
        </Col>

        {/* Loan Date */}
        <Col md={6}>
          <RHFDatePicker
            name="loan_date"
            label="Application Date"
            required
          />
        </Col>

        {/* Total Installments */}
        <Col md={6}>
          <RHFNumberInput
            name="total_installments"
            label="Total Installments (Months)"
            placeholder="e.g. 12"
            min={1}
            max={360}
            required
            isInvalid={Boolean(errors.total_installments || ceilingErrors.total_installments)}
            aria-invalid={
              Boolean(errors.total_installments || ceilingErrors.total_installments) || undefined
            }
            aria-describedby={
              ceilingErrors.total_installments ? installmentsCeilingErrorId : undefined
            }
            helperText={
              !ceilingErrors.total_installments && estimatedInstallment
                ? `Estimated Monthly Deduction: ${formatCurrency(estimatedInstallment)} / month`
                : undefined
            }
          />
          {ceilingErrors.total_installments && (
            <div id={installmentsCeilingErrorId} role="alert" className="text-danger fs-12 mt-1">
              {ceilingErrors.total_installments}
            </div>
          )}
        </Col>

        {/* Repayment Start Date */}
        <Col md={6}>
          <RHFDatePicker
            name="repayment_start_date"
            label="Repayment Start Date"
            minDate={watchedLoanDate || undefined}
            required
          />
        </Col>

        {/* Interest Rate (Pre-configured) */}
        <Col md={6}>
          <RHFPercentInput
            name="interest_rate"
            label="Interest Rate"
            disabled
            helperText="Pre-configured by selected loan policy"
          />
        </Col>

        {/* Reason / Remarks */}
        <Col md={12}>
          <RHFTextarea
            name="remarks"
            label="Reason for Application / Remarks"
            rows={3}
            placeholder="Please specify why you are applying for this loan..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
