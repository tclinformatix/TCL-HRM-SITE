'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Card, CardBody, CardHeader, CardTitle, Col, Row } from 'react-bootstrap';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import {
  RHFDropdown,
  RHFCurrencyInput,
  RHFNumberInput,
  AppBadge,
  AppButton,
  IconifyIcon,
  KpiTile,
  formatCurrency,
  showToast,
  applyServerErrors,
  zodResolver,
} from '@/core';
import { createEligibilitySchema } from '../../schemas/loanCalculatorSchema';
import { loanCalculatorApi } from '../../utils/loanCalculatorApi';
import {
  CalculatorActionRow,
  CalculatorEmptyState,
} from '../../components/CalculatorShared';

const DEFAULTS = {
  employee_id: '',
  loan_type_id: '',
  requested_amount: '',
  total_installments: '',
};

const formatLoanTypeLimit = (type) =>
  type?.max_loan_calculation_type === 'PERCENTAGE'
    ? `${Number(type.max_loan_percentage)}% of salary`
    : formatCurrency(type?.max_loan_amount);

const normalizeInputValue = (val) =>
  val === null || val === undefined ? '' : String(val).trim();

export default function EligibilityTab({
  companyId = '',
  canCalculate = false,
  canApply = false,
  onApply,
}) {
  const [selectedLoanType, setSelectedLoanType] = useState(null);
  // Holds both the response and the exact input snapshot that produced it.
  const [checkState, setCheckState] = useState(null);
  const [pendingGeneration, setPendingGeneration] = useState(null);
  const generationRef = useRef(0);

  const schema = useMemo(
    () => createEligibilitySchema(selectedLoanType),
    [selectedLoanType]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: DEFAULTS,
  });

  const { control, handleSubmit, reset, setError } = form;
  const watchedValues = useWatch({ control });

  // Reset selections and invalidate in-flight requests when company switches
  useEffect(() => {
    generationRef.current += 1;
    reset(DEFAULTS);
    setSelectedLoanType(null);
    setCheckState(null);
    setPendingGeneration(null);
  }, [companyId, reset]);

  const mutation = useMutation({
    mutationFn: ({ payload }) => loanCalculatorApi.checkEligibility(payload),
    onMutate: (vars) => {
      // Clear any previous result so a pending/failed later check never leaves it actionable
      setCheckState(null);
      setPendingGeneration(vars.generation);
    },
    onSuccess: (res, vars) => {
      if (vars.generation !== generationRef.current) return;
      setCheckState({ result: res, snapshot: vars.snapshot });
    },
    onError: (err, vars) => {
      if (vars.generation !== generationRef.current) return;
      setCheckState(null);
      const mapped = applyServerErrors(err, setError);
      if (!mapped) {
        showToast(err?.message || 'The eligibility check could not be completed.', 'danger');
      }
    },
    onSettled: (_data, _error, vars) => {
      setPendingGeneration((curr) => (curr === vars?.generation ? null : curr));
    },
  });

  const isCurrentPending =
    pendingGeneration !== null && pendingGeneration === generationRef.current;

  const handleValidSubmit = (values) => {
    const generation = ++generationRef.current;
    const snapshot = {
      company: companyId ? String(companyId) : '',
      employee_id: normalizeInputValue(values.employee_id),
      loan_type_id: normalizeInputValue(values.loan_type_id),
      requested_amount: normalizeInputValue(values.requested_amount),
      total_installments: normalizeInputValue(values.total_installments),
      interest_rate: selectedLoanType?.interest_rate ?? 0,
    };
    mutation.mutate({ payload: values, generation, snapshot });
  };

  const handleClear = () => {
    generationRef.current += 1;
    reset(DEFAULTS);
    setSelectedLoanType(null);
    setCheckState(null);
    setPendingGeneration(null);
  };

  const result = checkState?.result || null;
  const snapshot = checkState?.snapshot || null;

  const isSnapshotStale = Boolean(
    snapshot &&
      (normalizeInputValue(watchedValues?.employee_id) !== snapshot.employee_id ||
        normalizeInputValue(watchedValues?.loan_type_id) !== snapshot.loan_type_id ||
        normalizeInputValue(watchedValues?.requested_amount) !== snapshot.requested_amount ||
        normalizeInputValue(watchedValues?.total_installments) !== snapshot.total_installments)
  );

  const handleApplyClick = () => {
    if (!result || !snapshot || isSnapshotStale || isCurrentPending) return;
    onApply?.({
      company: snapshot.company,
      employee: snapshot.employee_id,
      loan_type: snapshot.loan_type_id,
      loan_amount: String(result.recommended_amount ?? snapshot.requested_amount),
      total_installments: String(
        result.details?.total_installments ?? snapshot.total_installments
      ),
      interest_rate: snapshot.interest_rate,
    });
  };

  const maxInstallments = selectedLoanType?.max_repayment_period_months;

  return (
    <Row className="g-3">
      <Col lg={5}>
        <Card className="border shadow-none h-100">
          <CardHeader>
            <CardTitle as="h5" className="fs-15 mb-0">
              Loan Eligibility Check
            </CardTitle>
          </CardHeader>
          <CardBody>
            <FormProvider {...form}>
              <form onSubmit={handleSubmit(handleValidSubmit)} noValidate>
                <div className="mb-3">
                  <RHFDropdown
                    name="employee_id"
                    type="employee"
                    label="Employee"
                    utilsApi={loanCalculatorApi.getUtils}
                    companyId={companyId}
                    placeholder="Search and select employee"
                    disabled={!companyId}
                    required
                  />
                </div>

                <div className="mb-3">
                  <RHFDropdown
                    name="loan_type_id"
                    type="loan_type"
                    label="Loan Type"
                    utilsApi={loanCalculatorApi.getUtils}
                    companyId={companyId}
                    placeholder="Select loan type"
                    disabled={!companyId}
                    onValueChange={(_, opt) => setSelectedLoanType(opt?.raw || null)}
                    required
                  />
                </div>

                {selectedLoanType && (
                  <div
                    className="border rounded p-2 mb-3 fs-12"
                    style={{ background: 'var(--bs-tertiary-bg)' }}
                  >
                    <Row className="g-2">
                      <Col xs={6} sm={4}>
                        <span className="text-muted d-block">Max Amount</span>
                        <strong>{formatLoanTypeLimit(selectedLoanType)}</strong>
                      </Col>
                      <Col xs={6} sm={4}>
                        <span className="text-muted d-block">Max Period</span>
                        <strong>{maxInstallments} months</strong>
                      </Col>
                      <Col xs={12} sm={4}>
                        <span className="text-muted d-block">Interest</span>
                        <strong>{selectedLoanType.interest_rate}%</strong>
                      </Col>
                    </Row>
                  </div>
                )}

                <div className="mb-3">
                  <RHFCurrencyInput
                    name="requested_amount"
                    label="Requested Amount"
                    min={0}
                    required
                  />
                </div>

                <div className="mb-3">
                  <RHFNumberInput
                    name="total_installments"
                    label="Total Installments"
                    min={1}
                    max={maxInstallments || 600}
                    step={1}
                    required
                  />
                </div>

                <CalculatorActionRow
                  onClear={handleClear}
                  label="Check Eligibility"
                  icon="solar:user-check-broken"
                  loading={isCurrentPending}
                  canCalculate={canCalculate}
                />
              </form>
            </FormProvider>
          </CardBody>
        </Card>
      </Col>

      <Col lg={7}>
        <Card className="border shadow-none h-100">
          <CardHeader>
            <CardTitle as="h5" className="fs-15 mb-0">
              Eligibility Result
            </CardTitle>
          </CardHeader>
          <CardBody>
            {result ? (
              <>
                <div className="text-center mb-3">
                  <IconifyIcon
                    icon={
                      result.eligible
                        ? 'solar:check-circle-bold'
                        : 'solar:close-circle-bold'
                    }
                    className={`fs-1 d-block mx-auto ${
                      result.eligible ? 'text-success' : 'text-danger'
                    }`}
                  />
                  <h5 className={`mt-2 ${result.eligible ? 'text-success' : 'text-danger'}`}>
                    {result.eligible ? 'Eligible for Loan' : 'Not Eligible'}
                  </h5>
                </div>

                <Row className="g-2 mb-3">
                  <Col xs={6} md={4}>
                    <KpiTile
                      label="Recommended Amount"
                      value={formatCurrency(result.recommended_amount)}
                      variant="primary"
                    />
                  </Col>
                  <Col xs={6} md={4}>
                    <KpiTile
                      label="Estimated Installment"
                      value={formatCurrency(result.estimated_installment)}
                      variant="info"
                    />
                  </Col>
                  <Col xs={12} md={4}>
                    <KpiTile
                      label="Monthly Obligations"
                      value={formatCurrency(result.total_monthly_obligations)}
                      variant="warning"
                    />
                  </Col>
                </Row>

                <div className="border rounded overflow-hidden mb-3">
                  <div className="px-3 py-2 border-bottom fw-bold fs-13">
                    Eligibility Checks
                  </div>
                  {(result.checks || []).map((check, index) => (
                    <div
                      key={index}
                      className="d-flex align-items-start justify-content-between gap-3 px-3 py-2 border-bottom"
                    >
                      <div>
                        <div className="fw-medium fs-13">{check.check}</div>
                        <small className="text-muted">{check.message}</small>
                      </div>
                      <AppBadge
                        variant={check.passed ? 'success' : 'danger'}
                        size="sm"
                        className="flex-shrink-0"
                      >
                        {check.passed ? 'Passed' : 'Failed'}
                      </AppBadge>
                    </div>
                  ))}
                </div>

                {result.eligible && canApply && (
                  <div className="d-flex flex-column align-items-start gap-2">
                    <AppButton
                      variant="primary"
                      icon="solar:file-check-broken"
                      disabled={isSnapshotStale || isCurrentPending}
                      onClick={handleApplyClick}
                    >
                      Apply for This Loan
                    </AppButton>
                    {isSnapshotStale && (
                      <small className="text-muted">
                        Inputs changed since the last check. Re-run Check Eligibility to apply.
                      </small>
                    )}
                  </div>
                )}

                {result.eligible && !canApply && (
                  <Alert variant="secondary" className="mb-0 fs-13">
                    This employee is eligible. You do not have permission to raise the application
                    yourself.
                  </Alert>
                )}
              </>
            ) : (
              <CalculatorEmptyState
                icon="solar:user-check-broken"
                title="No eligibility check"
                message="Select an employee and a loan type to check eligibility."
              />
            )}
          </CardBody>
        </Card>
      </Col>
    </Row>
  );
}
