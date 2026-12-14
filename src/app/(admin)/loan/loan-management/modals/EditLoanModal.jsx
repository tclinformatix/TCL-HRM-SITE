'use client';

import React, { useState, useEffect, useMemo, useCallback, useId } from 'react';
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
  applyServerErrors,
  zodResolver,
} from '@/core';
import { editLoanSchema } from '../config/form.config';
import { loanApi } from '../utils/loanApi';

const formatPolicyLimit = (info) =>
  info?.max_loan_calculation_type === 'PERCENTAGE'
    ? `${Number(info.max_loan_percentage || 0)}% of salary`
    : formatCurrency(info?.max_loan_amount);

export default function EditLoanModal({
  show,
  onHide,
  onSubmit,
  companies = [],
  companyId,
  preselectedCompany = '',
  submitting = false,
  formErrors = {},
  record = null,
  guideId,
}) {
  const activeCompany =
    record?.company_id || record?.company || companyId || preselectedCompany || '';

  const fieldIdPrefix = useId();
  const loanAmountCeilingErrorId = `${fieldIdPrefix}-loan-amount-ceiling-error`;
  const installmentsCeilingErrorId = `${fieldIdPrefix}-installments-ceiling-error`;
  const [selectedLoanTypeInfo, setSelectedLoanTypeInfo] = useState(null);

  const defaultValues = useMemo(
    () => ({
      employee: record?.employee ? String(record.employee) : '',
      loan_type: record?.loan_type ? String(record.loan_type) : '',
      loan_amount: record?.loan_amount || '',
      loan_date: record?.loan_date || '',
      total_installments: record?.total_installments || '',
      interest_rate: record?.interest_rate ?? 0,
      reason: record?.reason || '',
      remarks: record?.remarks || '',
      repayment_start_date: record?.repayment_start_date || '',
    }),
    [record]
  );

  const form = useForm({
    resolver: zodResolver(editLoanSchema),
    defaultValues,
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
  const watchedInstallments = useWatch({ control, name: 'total_installments' });
  const watchedInterestRate = useWatch({ control, name: 'interest_rate' });

  // Sync form when record arrives or modal opens
  useEffect(() => {
    if (show && record) {
      reset({
        employee: record.employee ? String(record.employee) : '',
        loan_type: record.loan_type ? String(record.loan_type) : '',
        loan_amount: record.loan_amount || '',
        loan_date: record.loan_date || '',
        total_installments: record.total_installments || '',
        interest_rate: record.interest_rate ?? 0,
        reason: record.reason || '',
        remarks: record.remarks || '',
        repayment_start_date: record.repayment_start_date || '',
      });
      setSelectedLoanTypeInfo(null);
    }
  }, [show, record, reset]);

  // Apply server errors
  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  // Handle loan type change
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

  // Ceiling errors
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

  // Estimate monthly installment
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

    const payload = {
      loan_type: Number(values.loan_type),
      loan_amount: String(values.loan_amount),
      loan_date: values.loan_date,
      total_installments: Number(values.total_installments),
      interest_rate: Number(values.interest_rate || 0),
      reason: String(values.reason || '').trim(),
      remarks: values.remarks || '',
      repayment_start_date: values.repayment_start_date || null,
    };

    onSubmit(payload, form);
  };

  const employeeName =
    record?.employee_details?.employee_full_name || record?.employee_name || '—';
  const employeeIdStr =
    record?.employee_details?.employee_id || record?.employee || '—';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Loan Request"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Update Loan"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Fixed Employee Display */}
        <Col md={12}>
          <label className="form-label fs-13 fw-semibold">Employee</label>
          <input
            type="text"
            value={`${employeeName} (${employeeIdStr})`}
            disabled
            className="form-control bg-body-tertiary fw-medium"
          />
        </Col>

        {/* Loan Type Dropdown */}
        <Col md={12}>
          <RHFDropdown
            name="loan_type"
            label="Loan Type"
            type="loan_type"
            utilsApi={loanApi.getUtils}
            companyId={activeCompany}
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
                  Loan Type Reference Parameters:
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
                    <strong className="text-body-emphasis">Repayment Type:</strong>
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
            label="Loan Date"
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
                ? `Estimated Installment: ${formatCurrency(estimatedInstallment)} / month`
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
            required
          />
        </Col>

        {/* Interest Rate */}
        <Col md={6}>
          <RHFPercentInput
            name="interest_rate"
            label="Interest Rate"
            disabled
            helperText="Pre-configured by selected loan type"
          />
        </Col>

        {/* Reason */}
        <Col md={12}>
          <RHFTextarea
            name="reason"
            label="Reason"
            rows={3}
            placeholder="Why is this loan being requested?"
            required
          />
        </Col>

        {/* Remarks */}
        <Col md={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks / Purpose"
            rows={3}
            placeholder="Add notes or specify the purpose..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
