'use client';

import React, { useMemo, useState } from 'react';
import { Card, CardBody, CardHeader, CardTitle, Col, Row } from 'react-bootstrap';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import {
  RHFCurrencyInput,
  RHFPercentInput,
  RHFNumberInput,
  RHFDatePicker,
  KpiTile,
  CrudSubTable,
  formatCurrency,
  showToast,
  applyServerErrors,
  zodResolver,
} from '@/core';
import { scheduleSchema } from '../../schemas/loanCalculatorSchema';
import { loanCalculatorApi } from '../../utils/loanCalculatorApi';
import { useScheduleTableConfig } from '../../hooks/useScheduleTableConfig';
import {
  CalculatorActionRow,
  CalculatorEmptyState,
  CalculatorMethodField,
  todayIso,
} from '../../components/CalculatorShared';

const buildDefaults = () => ({
  loan_amount: '',
  interest_rate: '',
  total_installments: '',
  start_date: todayIso(),
  calculation_method: 'simple',
});

export default function ScheduleTab({ canCalculate = false }) {
  const [result, setResult] = useState(null);
  const { columns } = useScheduleTableConfig();

  const defaultValues = useMemo(() => buildDefaults(), []);

  const form = useForm({
    resolver: zodResolver(scheduleSchema),
    defaultValues,
  });

  const { control, handleSubmit, reset, setError } = form;
  const method = useWatch({ control, name: 'calculation_method' });

  const mutation = useMutation({
    mutationFn: (payload) => loanCalculatorApi.generateSchedule(payload),
    onMutate: () => {
      setResult(null);
    },
    onSuccess: (res) => setResult(res),
    onError: (err) => {
      setResult(null);
      const mapped = applyServerErrors(err, setError);
      if (!mapped) {
        showToast(err?.message || 'The schedule could not be generated.', 'danger');
      }
    },
  });

  const handleClear = () => {
    reset(buildDefaults());
    setResult(null);
  };

  return (
    <Row className="g-3">
      <Col lg={4}>
        <Card className="border shadow-none h-100">
          <CardHeader>
            <CardTitle as="h5" className="fs-15 mb-0">
              Generate Amortization Schedule
            </CardTitle>
          </CardHeader>
          <CardBody>
            <FormProvider {...form}>
              <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate>
                <div className="mb-3">
                  <RHFCurrencyInput
                    name="loan_amount"
                    label="Loan Amount"
                    min={0}
                    required
                  />
                </div>
                <div className="mb-3">
                  <RHFPercentInput
                    name="interest_rate"
                    label="Annual Interest Rate (%)"
                    min={0}
                    max={100}
                    required
                  />
                </div>
                <div className="mb-3">
                  <RHFNumberInput
                    name="total_installments"
                    label="Total Installments"
                    min={1}
                    max={600}
                    step={1}
                    required
                  />
                </div>
                <div className="mb-3">
                  <RHFDatePicker
                    name="start_date"
                    label="Start Date"
                    required
                  />
                </div>
                <CalculatorMethodField value={method} />
                <CalculatorActionRow
                  onClear={handleClear}
                  label="Generate"
                  icon="solar:calendar-broken"
                  loading={mutation.isPending}
                  canCalculate={canCalculate}
                />
              </form>
            </FormProvider>
          </CardBody>
        </Card>
      </Col>

      <Col lg={8}>
        <Card className="border shadow-none h-100">
          <CardHeader>
            <CardTitle as="h5" className="fs-15 mb-0">
              Amortization Schedule
            </CardTitle>
          </CardHeader>
          <CardBody>
            {result ? (
              <>
                <Row className="g-2 mb-3">
                  <Col xs={6} xl={3}>
                    <KpiTile
                      label="Total Payable"
                      value={formatCurrency(result.summary?.total_payable)}
                      variant="primary"
                    />
                  </Col>
                  <Col xs={6} xl={3}>
                    <KpiTile
                      label="Total Interest"
                      value={formatCurrency(result.summary?.total_interest)}
                      variant="warning"
                    />
                  </Col>
                  <Col xs={6} xl={3}>
                    <KpiTile
                      label="Monthly Installment"
                      value={formatCurrency(result.summary?.monthly_installment)}
                      variant="success"
                    />
                  </Col>
                  <Col xs={6} xl={3}>
                    <KpiTile
                      label="Installments"
                      value={result.schedule?.length ?? 0}
                      variant="info"
                    />
                  </Col>
                </Row>

                <CrudSubTable
                  tableKey="calc_schedule"
                  title="Installment Breakdown"
                  titleIcon="solar:calendar-broken"
                  data={result.schedule || []}
                  columns={columns}
                  rowKey="installment_number"
                  showIndex={false}
                  pagination
                  defaultPageSize={12}
                  pageSizeOptions={[12, 24, 50, 100]}
                  colProps={false}
                  className="border shadow-none mb-0"
                  emptyText="No installments returned."
                />
              </>
            ) : (
              <CalculatorEmptyState
                icon="solar:calendar-broken"
                title="No schedule generated"
                message="Enter the loan details and press Generate."
              />
            )}
          </CardBody>
        </Card>
      </Col>
    </Row>
  );
}
