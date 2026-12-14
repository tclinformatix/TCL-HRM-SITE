'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef, useId } from 'react';
import { Row, Col, Card, Alert } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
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
import { loanSchema } from '../config/form.config';
import { loanApi } from '../utils/loanApi';

const formatPolicyLimit = (info) =>
  info?.max_loan_calculation_type === 'PERCENTAGE'
    ? `${Number(info.max_loan_percentage || 0)}% of salary`
    : formatCurrency(info?.max_loan_amount);

export default function CreateLoanModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  formErrors = {},
  initialValues = null,
  guideId,
}) {
  const fieldIdPrefix = useId();
  const loanAmountCeilingErrorId = `${fieldIdPrefix}-loan-amount-ceiling-error`;
  const installmentsCeilingErrorId = `${fieldIdPrefix}-installments-ceiling-error`;
  const [selectedCompany, setSelectedCompany] = useState('');
  const [selectedLoanTypeInfo, setSelectedLoanTypeInfo] = useState(null);

  const defaultValues = useMemo(
    () => ({
      company: '',
      employee: '',
      loan_type: '',
      loan_amount: '',
      loan_date: todayDhaka(),
      total_installments: '',
      interest_rate: 0,
      reason: '',
      remarks: '',
      repayment_start_date: '',
      ...(initialValues || {}),
    }),
    [initialValues]
  );

  const form = useForm({
    resolver: zodResolver(loanSchema),
    defaultValues,
  });

  const {
    setValue,
    reset,
    setError,
    clearErrors,
    control,
    formState: { errors },
  } = form;

  const watchedCompany = useWatch({ control, name: 'company' });
  const watchedEmployee = useWatch({ control, name: 'employee' });
  const watchedLoanType = useWatch({ control, name: 'loan_type' });
  const watchedLoanAmount = useWatch({ control, name: 'loan_amount' });
  const watchedInstallments = useWatch({ control, name: 'total_installments' });
  const watchedInterestRate = useWatch({ control, name: 'interest_rate' });

  const activeCompany = watchedCompany || selectedCompany;

  // Reset form on open
  useEffect(() => {
    if (show) {
      setSelectedLoanTypeInfo(null);
      reset({
        company: '',
        employee: '',
        loan_type: '',
        loan_amount: '',
        loan_date: todayDhaka(),
        total_installments: '',
        interest_rate: 0,
        remarks: '',
        repayment_start_date: '',
        ...(initialValues || {}),
      });
    }
  }, [show, reset, initialValues]);

  // Apply server errors from prop
  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  const recoveryRequestIdRef = useRef(0);

  // Fetch suggestive recovery date when employee and loan type are chosen
  const fetchSuggestiveRecovery = useCallback(async (typeId, empId, requestId) => {
    if (!typeId || !empId) return;
    try {
      const res = await loanApi.getSuggestiveRecovery(typeId, empId);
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
  }, [setValue]);

  useEffect(() => {
    const requestId = ++recoveryRequestIdRef.current;
    if (show && watchedLoanType && watchedEmployee) {
      fetchSuggestiveRecovery(watchedLoanType, watchedEmployee, requestId);
    }
    return () => {
      recoveryRequestIdRef.current += 1;
    };
  }, [show, watchedLoanType, watchedEmployee, fetchSuggestiveRecovery]);

  // Handle loan type selection and meta info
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

  // Ceiling validations based on loan type limits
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
      ...(values.company ? { company: Number(values.company) } : {}),
      employee: values.employee,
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

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Loan Request"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Create Loan"
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Company Selector */}
        <RHFCompanyField
          name="company"
          utilsApi={loanApi.getUtils}
          required
          onValueChange={(comp) => {
            setSelectedCompany(comp);
            setValue('employee', '');
            setValue('loan_type', '');
            setSelectedLoanTypeInfo(null);
          }}
        />

        {/* Employee Dropdown */}
        <Col md={12}>
          <RHFDropdown
            name="employee"
            label="Employee"
            type="employee"
            utilsApi={loanApi.getUtils}
            companyId={activeCompany}
            placeholder="Search & Select Employee..."
            required
            disabled={!activeCompany}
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
            disabled={!activeCompany}
            onValueChange={handleLoanTypeChange}
            onOptionResolved={handleLoanTypeResolved}
          />
        </Col>

        {/* Loan Type Details Preview Card */}
        {selectedLoanTypeInfo && (
          <Col md={12}>
            <Card className="border bg-body-tertiary shadow-none mb-0">
              <Card.Body className="p-3">
                <h6 className="fw-semibold text-primary mb-2">Loan Type Policy Limits</h6>
                <Row className="g-2 fs-13">
                  <Col xs={6} md={4}>
                    <span className="text-muted">Max Amount:</span>{' '}
                    <strong className="text-body-emphasis">
                      {formatPolicyLimit(selectedLoanTypeInfo)}
                    </strong>
                  </Col>
                  <Col xs={6} md={4}>
                    <span className="text-muted">Default Interest:</span>{' '}
                    <strong className="text-body-emphasis">
                      {selectedLoanTypeInfo.interest_rate !== undefined ? `${selectedLoanTypeInfo.interest_rate}%` : '0%'}
                    </strong>
                  </Col>
                  <Col xs={12} md={4}>
                    <span className="text-muted">Max Repayment:</span>{' '}
                    <strong className="text-body-emphasis">
                      {selectedLoanTypeInfo.max_repayment_period_months} months
                    </strong>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>
        )}

        {/* Loan Amount Input */}
        <Col md={6}>
          <RHFCurrencyInput
            name="loan_amount"
            label="Loan Amount"
            placeholder="Enter requested amount..."
            required
            currency="৳"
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

        {/* Loan Date Picker */}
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
          />
          {ceilingErrors.total_installments && (
            <div id={installmentsCeilingErrorId} role="alert" className="text-danger fs-12 mt-1">
              {ceilingErrors.total_installments}
            </div>
          )}
        </Col>

        {/* Interest Rate */}
        <Col md={6}>
          <RHFPercentInput
            name="interest_rate"
            label="Interest Rate (%)"
            min={0}
            max={100}
            step={0.1}
          />
        </Col>

        {/* Estimated Monthly Installment Display */}
        {estimatedInstallment && (
          <Col md={12}>
            <Alert variant="info" className="py-2 px-3 mb-0 fs-13">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                <span>Estimated Monthly Installment (Principal + Interest):</span>
                <span className="fw-bold font-monospace fs-14">
                  {formatCurrency(estimatedInstallment)} / month
                </span>
              </div>
            </Alert>
          </Col>
        )}

        {/* Repayment Start Date */}
        <Col md={12}>
          <RHFDatePicker
            name="repayment_start_date"
            label="Repayment Start Date"
            required
          />
        </Col>

        {/* Reason */}
        <Col md={12}>
          <RHFTextarea
            name="reason"
            label="Reason"
            placeholder="Why is this loan being requested?"
            rows={3}
            required
          />
        </Col>

        {/* Remarks / Justification */}
        <Col md={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks / Justification"
            placeholder="Add notes..."
            rows={3}
            maxLength={500}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
