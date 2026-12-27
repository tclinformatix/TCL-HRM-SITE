'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardBody, CardHeader, CardTitle, Col, Row } from 'react-bootstrap';
import { FormProvider, useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import {
  AppButton,
  RHFDropdown,
  RHFDatePicker,
  RHFPercentInput,
  KpiTile,
  formatCurrency,
  formatDate,
  showToast,
  applyServerErrors,
  useModal,
  zodResolver,
} from '@/core';
import SettlementFormModal from '../../../loan-repayments/modals/SettlementFormModal';
import { loanSettlementApi } from '../../../loan-repayments/utils/loanRepaymentApi';
import { settlementHref } from '../../../loan-repayments/utils/settlementFormat';
import { settlementSchema } from '../../schemas/loanCalculatorSchema';
import { loanCalculatorApi } from '../../utils/loanCalculatorApi';
import {
  CalculatorActionRow,
  CalculatorEmptyState,
  todayIso,
} from '../../components/CalculatorShared';

const buildDefaults = () => ({
  loan_id: '',
  settlement_date: todayIso(),
  penalty_rate: 0,
});

export default function SettlementTab({ companyId = '', canCalculate = false, canSettle = false }) {
  const router = useRouter();
  const settleModal = useModal();
  const [result, setResult] = useState(null);
  // The loan the result on screen is for, whatever the form has moved on to since.
  const [settledLoan, setSettledLoan] = useState(null);
  const loanLabelRef = useRef('');
  const companyIdRef = useRef(companyId);
  const generationRef = useRef(0);
  const defaultValues = useMemo(() => buildDefaults(), []);

  const form = useForm({
    resolver: zodResolver(settlementSchema),
    defaultValues,
  });

  const { handleSubmit, reset, setError } = form;

  useEffect(() => {
    companyIdRef.current = companyId;
    generationRef.current += 1;
    reset(buildDefaults());
    setResult(null);
  }, [companyId, reset]);

  const mutation = useMutation({
    mutationFn: ({ values }) =>
      loanCalculatorApi.earlySettlement(values.loan_id, {
        settlement_date: values.settlement_date,
        penalty_rate: String(values.penalty_rate ?? 0),
      }),
    onMutate: () => {
      setResult(null);
    },
    onSuccess: (res, vars) => {
      if (
        vars.generation !== generationRef.current ||
        vars.requestCompanyId !== companyIdRef.current
      ) {
        return;
      }
      setResult(res);
      setSettledLoan({ id: vars.values.loan_id, label: vars.loanLabel });
    },
    onError: (err, vars) => {
      if (
        vars.generation !== generationRef.current ||
        vars.requestCompanyId !== companyIdRef.current
      ) {
        return;
      }
      setResult(null);
      const mapped = applyServerErrors(err, setError);
      if (!mapped) {
        showToast(err?.message || 'The settlement calculation could not be completed.', 'danger');
      }
    },
  });

  const handleValidSubmit = (values) => {
    const generation = ++generationRef.current;
    mutation.mutate({
      values,
      generation,
      requestCompanyId: companyId,
      loanLabel: loanLabelRef.current,
    });
  };

  const handleClear = () => {
    generationRef.current += 1;
    reset(buildDefaults());
    setResult(null);
  };

  return (
    <Row className="g-3">
      <Col lg={5}>
        <Card className="border shadow-none h-100">
          <CardHeader>
            <CardTitle as="h5" className="fs-15 mb-0">
              Early Settlement Calculator
            </CardTitle>
          </CardHeader>
          <CardBody>
            <FormProvider {...form}>
              <form onSubmit={handleSubmit(handleValidSubmit)} noValidate>
                <div className="mb-3">
                  <RHFDropdown
                    name="loan_id"
                    type="loan"
                    label="Loan"
                    utilsApi={loanCalculatorApi.getUtils}
                    companyId={companyId}
                    placeholder="Search a disbursed or active loan"
                    disabled={!companyId}
                    onValueChange={(_value, option) => {
                      loanLabelRef.current = option?.label || '';
                    }}
                    required
                  />
                </div>

                <div className="mb-3">
                  <RHFDatePicker
                    name="settlement_date"
                    label="Settlement Date"
                    required
                  />
                </div>

                <div className="mb-3">
                  <RHFPercentInput
                    name="penalty_rate"
                    label="Penalty Rate (%)"
                    min={0}
                    max={100}
                  />
                </div>

                <CalculatorActionRow
                  onClear={handleClear}
                  label="Calculate"
                  icon="solar:banknote-2-broken"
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
              Settlement Calculation
            </CardTitle>
          </CardHeader>
          <CardBody>
            {result ? (
              <>
                <Row className="g-2 mb-3">
                  <Col xs={6} md={4}>
                    <KpiTile
                      label="Remaining Principal"
                      value={formatCurrency(result.remaining_principal)}
                      variant="info"
                    />
                  </Col>
                  <Col xs={6} md={4}>
                    <KpiTile
                      label="Accrued Interest"
                      value={formatCurrency(result.accrued_interest)}
                      variant="warning"
                    />
                  </Col>
                  <Col xs={12} md={4}>
                    <KpiTile
                      label="Penalty"
                      value={formatCurrency(result.penalty_amount)}
                      variant="danger"
                    />
                  </Col>
                </Row>

                <KpiTile
                  label="Total Settlement Amount"
                  value={formatCurrency(result.total_settlement_amount)}
                  icon="solar:banknote-2-broken"
                  variant="primary"
                />

                <div className="text-muted fs-12 mt-2">
                  Settlement date {formatDate(result.settlement_date, '—')} ·{' '}
                  {result.days_since_last_payment} days since the last payment.
                </div>

                {canSettle && result.settlement_quote && (
                  <div className="border-top mt-3 pt-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <span className="fs-13">
                      Under your company&apos;s settings, settling on this date costs{' '}
                      <strong className="font-monospace">
                        {formatCurrency(result.settlement_quote.payoff)}
                      </strong>
                      .
                    </span>
                    <AppButton
                      variant="primary"
                      size="sm"
                      icon="solar:card-recive-broken"
                      onClick={settleModal.show}
                    >
                      Settle This Loan
                    </AppButton>
                  </div>
                )}
              </>
            ) : (
              <CalculatorEmptyState
                icon="solar:banknote-2-broken"
                title="No settlement calculation"
                message="Select a loan and press Calculate."
              />
            )}
          </CardBody>
        </Card>
      </Col>

      <SettlementFormModal
        show={settleModal.open}
        onHide={settleModal.hide}
        api={loanSettlementApi}
        companyId={companyId}
        loan={settledLoan}
        initialDate={result?.settlement_date || ''}
        onSaved={(saved) => router.push(settlementHref(saved.id, companyId))}
      />
    </Row>
  );
}
