'use client';

import React, { useEffect } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFDropdown,
  RHFRadioGroup,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextarea,
  formatCurrency,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { PAYMENT_METHODS } from '@/utils/paymentSourceApi';
import SettlementQuote, { quoteBlocker } from '../components/SettlementQuote';
import { LOAN_SETTLEMENT_CONFIG, MY_LOAN_SETTLEMENT_CONFIG } from '../config/module.config';
import { useRefreshLoanRecords } from '../hooks/useRefreshLoanRecords';
import { settlementDefaults, settlementPayload, settlementSchema } from '../schemas/settlementSchema';
import { loanRepaymentApi } from '../utils/loanRepaymentApi';
import {
  RESCHEDULE_OPTIONS,
  SETTLEMENT_TYPE,
  SETTLEMENT_TYPE_OPTIONS,
  amountOf,
} from '../utils/settlementFormat';

/**
 * Raises a settlement, or edits a draft one, with a live quote.
 *
 * @param {object} props.api - `loanSettlementApi` or `myLoanSettlementApi`
 * @param {{id, label}} [props.loan] - the loan, when the page already knows it
 * @param {object} [props.settlement] - the draft being edited
 * @param {(saved: object) => void} [props.onSaved]
 */
export default function SettlementFormModal({
  show,
  onHide,
  api,
  companyId = '',
  loan = null,
  settlement = null,
  initialDate = '',
  onSaved,
  guideId,
}) {
  const { own } = api;
  const isEdit = Boolean(settlement);
  const fixedLoan = isEdit || Boolean(loan);
  const refresh = useRefreshLoanRecords();
  const queryKey = (own ? MY_LOAN_SETTLEMENT_CONFIG : LOAN_SETTLEMENT_CONFIG).queryKey;

  const form = useForm({
    resolver: zodResolver(settlementSchema),
    defaultValues: settlementDefaults(),
  });
  const { reset, watch, setError } = form;

  useEffect(() => {
    if (!show) return;
    const defaults = settlementDefaults({ settlement, loanId: loan?.id });
    reset(initialDate && !settlement ? { ...defaults, settlement_date: initialDate } : defaults);
    // Opening is what resets it: a refetch behind the open form must not wipe what was typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, reset]);

  const [loanId, date, settlementType, waive, amount] = watch([
    'loan',
    'settlement_date',
    'settlement_type',
    'waive_interest',
    'amount',
  ]);
  const full = settlementType === SETTLEMENT_TYPE.FULL;

  const {
    data: loaded,
    isFetching,
    error,
  } = useQuery({
    queryKey: [queryKey, 'quote', String(loanId), date, settlementType, Boolean(full && waive)],
    queryFn: () =>
      api.quote({
        loan_id: loanId,
        date,
        settlement_type: settlementType,
        ...(full && waive ? { waive_interest: 'true' } : {}),
      }),
    enabled: Boolean(show && loanId && date),
    placeholderData: keepPreviousData,
    // Money owed moves with payroll and receipts, so never quote from cache.
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
  // Another loan's figures must not stand in while this one's load.
  const quote = String(loaded?.loan_id) === String(loanId) ? loaded : null;

  const blocker = quoteBlocker(quote, { settlementType, settlementId: settlement?.id });
  const tooMuch = !full && quote && amountOf(amount) >= amountOf(quote.full_payoff);
  const canWaive =
    !own && full && quote?.interest_enabled && (waive || amountOf(quote.interest_due) > 0);

  const save = useMutation({
    mutationFn: (values) => {
      const payload = settlementPayload(values, { own, isEdit });
      return isEdit ? api.update(settlement.id, payload) : api.create(payload);
    },
    onSuccess: async (saved) => {
      showToast(
        isEdit ? 'Loan settlement updated.' : 'Settlement saved as a draft. Submit it for approval.',
        'success'
      );
      onHide();
      await refresh();
      onSaved?.(saved);
    },
    onError: (err) => handleFormError(err, setError, 'Failed to save the loan settlement.'),
  });

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Loan Settlement' : 'Settle a Loan'}
      size="lg"
      form={form}
      onSubmit={(values) => save.mutate(values)}
      submitting={save.isPending}
      submitLabel={isEdit ? 'Save Changes' : 'Save Draft'}
      submitDisabled={!quote || isFetching || Boolean(blocker) || Boolean(tooMuch)}
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={7}>
          <Row className="g-3">
            <Col xs={12}>
              {fixedLoan ? (
                <div>
                  <div className="form-label fs-13 fw-semibold">Loan</div>
                  <div className="border rounded px-3 py-2 bg-light-subtle">
                    {loan?.label ||
                      `${settlement?.employee_full_name || ''} · ${settlement?.loan_type_name || ''}`}
                  </div>
                </div>
              ) : (
                <RHFDropdown
                  name="loan"
                  type="loan"
                  label="Loan"
                  utilsApi={loanRepaymentApi.getUtils}
                  companyId={companyId}
                  placeholder="Search by employee, ID or loan type"
                  required
                />
              )}
            </Col>
            <Col xs={12}>
              <RHFRadioGroup
                name="settlement_type"
                label="What will be paid?"
                options={SETTLEMENT_TYPE_OPTIONS}
                required
              />
            </Col>
            <Col sm={6}>
              <RHFDatePicker name="settlement_date" label="Expected Payment Date" required />
            </Col>
            <Col sm={6}>
              {full ? (
                <div>
                  <div className="form-label fs-13 fw-semibold">Amount</div>
                  <div className="border rounded px-3 py-2 bg-light-subtle font-monospace fw-bold">
                    {quote ? formatCurrency(quote.payoff) : '—'}
                  </div>
                </div>
              ) : (
                <RHFCurrencyInput name="amount" label="Amount" min={0} required />
              )}
            </Col>
            {tooMuch && (
              <Col xs={12}>
                <Alert variant="warning" className="mb-0 fs-13">
                  {formatCurrency(amount)} would pay the whole loan. Choose “Settle in full” instead.
                </Alert>
              </Col>
            )}
            {!full && (
              <Col xs={12}>
                <RHFRadioGroup
                  name="reschedule_option"
                  label="After this payment"
                  options={RESCHEDULE_OPTIONS}
                />
              </Col>
            )}
          </Row>
        </Col>

        <Col md={5}>
          <div className="form-label fs-13 fw-semibold">What is owed</div>
          <SettlementQuote quote={quote} loading={isFetching} error={quote ? null : error} />
          {blocker && (
            <Alert variant="warning" className="mt-2 mb-0 fs-13">
              {blocker}
            </Alert>
          )}
          <p className="text-muted fs-12 mt-2 mb-0">
            The exact amount is worked out again on the day the money is received. Payroll keeps
            deducting the installment until then.
          </p>
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            name="preferred_payment_method"
            label="How will it be paid?"
            options={PAYMENT_METHODS}
            placeholder="Not decided"
            isClearable
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFTextarea name="reason" label="Reason" rows={2} placeholder="Optional" />
        </Col>

        {canWaive && (
          <Col xs={12}>
            <RHFSwitch
              name="waive_interest"
              label="Waive the interest"
              description="Only the loan balance will be collected. The approver sees your reason."
            />
            {waive && (
              <RHFTextarea name="waiver_reason" label="Reason for the waiver" rows={2} required />
            )}
          </Col>
        )}
        {!own && (
          <Col xs={12}>
            <RHFTextarea
              name="remarks"
              label="Remarks"
              rows={2}
              placeholder="Optional internal note"
            />
          </Col>
        )}
      </Row>
    </CrudModal>
  );
}
