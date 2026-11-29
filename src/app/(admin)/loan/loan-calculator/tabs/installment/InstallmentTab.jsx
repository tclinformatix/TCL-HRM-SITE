'use client';

import React, { useState } from 'react';
import { Card, CardBody, CardHeader, CardTitle, Col, Row } from 'react-bootstrap';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import {
  RHFCurrencyInput,
  RHFPercentInput,
  RHFNumberInput,
  KpiTile,
  formatCurrency,
  showToast,
  applyServerErrors,
  zodResolver,
} from '@/core';
import { installmentSchema } from '../../schemas/loanCalculatorSchema';
import { loanCalculatorApi } from '../../utils/loanCalculatorApi';
import {
  CalculatorActionRow,
  CalculatorEmptyState,
  CalculatorMethodField,
} from '../../components/CalculatorShared';

const DEFAULTS = {
  loan_amount: '',
  interest_rate: '',
  total_installments: '',
  calculation_method: 'simple',
};

export default function InstallmentTab({ canCalculate = false }) {
  const [result, setResult] = useState(null);

  const form = useForm({
    resolver: zodResolver(installmentSchema),
    defaultValues: DEFAULTS,
  });

  const { control, handleSubmit, reset, setError } = form;
  const method = useWatch({ control, name: 'calculation_method' });

  const mutation = useMutation({
    mutationFn: (payload) => loanCalculatorApi.calculateInstallment(payload),
    onMutate: () => {
      setResult(null);
    },
    onSuccess: (res) => setResult(res),
    onError: (err) => {
      setResult(null);
      const mapped = applyServerErrors(err, setError);
      if (!mapped) {
        showToast(err?.message || 'The calculation could not be completed.', 'danger');
      }
    },
  });

  const handleClear = () => {
    reset(DEFAULTS);
    setResult(null);
  };

  return (
    <Row className="g-3">
      <Col lg={5}>
        <Card className="border shadow-none h-100">
          <CardHeader>
            <CardTitle as="h5" className="fs-15 mb-0">
              Loan Installment Calculator
            </CardTitle>
          </CardHeader>
          <CardBody>
            <FormProvider {...form}>
              <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate>
                <div className="mb-3">
                  <RHFCurrencyInput
                    name="loan_amount"
                    label="Loan Amount"
                    placeholder="e.g. 100000"
                    min={0}
                    required
                  />
                </div>
                <div className="mb-3">
                  <RHFPercentInput
                    name="interest_rate"
                    label="Annual Interest Rate (%)"
                    placeholder="e.g. 12"
                    min={0}
                    max={100}
                    required
                  />
                </div>
                <div className="mb-3">
                  <RHFNumberInput
                    name="total_installments"
                    label="Total Installments"
                    placeholder="e.g. 24"
                    min={1}
                    max={600}
                    step={1}
                    required
                  />
                </div>
                <CalculatorMethodField value={method} />
                <CalculatorActionRow
                  onClear={handleClear}
                  label="Calculate"
                  icon="solar:calculator-broken"
                  loading={mutation.isPending}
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
              Calculation Result
            </CardTitle>
          </CardHeader>
          <CardBody>
            {result ? (
              <>
                <Row className="g-3 mb-3">
                  <Col md={6}>
                    <KpiTile
                      label="Monthly Installment"
                      value={formatCurrency(result.installment_amount)}
                      icon="solar:calendar-mark-broken"
                      variant="primary"
                    />
                  </Col>
                  <Col md={6}>
                    <KpiTile
                      label="Total Payable"
                      value={formatCurrency(result.total_payable)}
                      icon="solar:banknote-2-broken"
                      variant="success"
                    />
                  </Col>
                  <Col md={6}>
                    <KpiTile
                      label="Total Interest"
                      value={formatCurrency(result.total_interest)}
                      icon="solar:chart-2-broken"
                      variant="warning"
                    />
                  </Col>
                  <Col md={6}>
                    <KpiTile
                      label="Effective Rate"
                      value={`${Number(result.effective_rate ?? 0).toFixed(2)}%`}
                      icon="solar:pie-chart-2-broken"
                      variant="info"
                    />
                  </Col>
                </Row>

                <div
                  className="border rounded p-3 fs-13"
                  style={{ background: 'var(--bs-tertiary-bg)' }}
                >
                  <div className="d-flex justify-content-between py-1">
                    <span className="text-muted">Loan Amount</span>
                    <span className="font-monospace fw-semibold">
                      {formatCurrency(result.loan_amount)}
                    </span>
                  </div>
                  <div className="d-flex justify-content-between py-1">
                    <span className="text-muted">Annual Rate</span>
                    <span className="font-monospace fw-semibold">
                      {Number(result.interest_rate ?? 0).toFixed(2)}%
                    </span>
                  </div>
                  <div className="d-flex justify-content-between py-1">
                    <span className="text-muted">Installments</span>
                    <span className="font-monospace fw-semibold">
                      {result.total_installments}
                    </span>
                  </div>
                  <div className="d-flex justify-content-between py-1">
                    <span className="text-muted">Method</span>
                    <span className="text-capitalize fw-semibold">
                      {result.calculation_method}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <CalculatorEmptyState
                icon="solar:calculator-broken"
                title="No calculation yet"
                message="Enter the loan details and press Calculate."
              />
            )}
          </CardBody>
        </Card>
      </Col>
    </Row>
  );
}
