'use client';

import React, { useEffect, useMemo } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFSearchableDropdown,
  RHFTextInput,
  RHFTextarea,
  formatCurrency,
  handleFormError,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import { PAYMENT_METHODS } from '@/utils/paymentSourceApi';
import { LOAN_SETTLEMENT_CONFIG } from '../config/module.config';
import { useRefreshLoanRecords } from '../hooks/useRefreshLoanRecords';
import { receiptDefaults, receiptPayload, receiptSchema } from '../schemas/settlementSchema';
import { loanSettlementApi, settlementPaymentSources } from '../utils/loanRepaymentApi';
import { amountOf } from '../utils/settlementFormat';

const useSource = (name, fetcher, companyId, enabled) =>
  useQuery({
    queryKey: [LOAN_SETTLEMENT_CONFIG.queryKey, 'erp', name, String(companyId)],
    queryFn: () => fetcher(companyId),
    enabled: Boolean(enabled && companyId),
    staleTime: 5 * 60 * 1000,
  });

/** Records money that has arrived. This is what lowers the loan and raises the voucher. */
export default function ReceivePaymentModal({ show, onHide, settlement, guideId }) {
  const refresh = useRefreshLoanRecords();
  const companyId = settlement?.company_id;
  const form = useForm({
    resolver: zodResolver(receiptSchema),
    defaultValues: receiptDefaults(settlement),
  });
  const { reset, watch, setError, setValue } = form;
  const amountTyped = Boolean(form.formState.dirtyFields.amount);

  useEffect(() => {
    if (show) reset(receiptDefaults(settlement));
    // Opening is what resets it, not a refetch behind the open form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, reset]);

  const [method, date, amount] = watch(['payment_method', 'receipt_date', 'amount']);
  const cash = method === 'CASH';

  // A full settlement owes what is owed on the day the money arrived.
  const { data: quote, isFetching: pricing } = useQuery({
    queryKey: [LOAN_SETTLEMENT_CONFIG.queryKey, 'receipt-quote', settlement?.id, date],
    queryFn: () =>
      loanSettlementApi.quote({ settlement_id: settlement.id, date }),
    enabled: Boolean(show && settlement && date && date <= todayDhaka()),
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
  const most = amountOf((quote || settlement?.quote)?.receivable);

  useEffect(() => {
    // Follow the day's figure until someone types their own.
    if (show && quote && !amountTyped) setValue('amount', most);
  }, [show, quote, most, amountTyped, setValue]);

  const banks = useSource('banks', settlementPaymentSources.bankAccounts, companyId, show && !cash);
  const cashAccounts = useSource(
    'cash',
    settlementPaymentSources.cashAccounts,
    companyId,
    show && cash
  );
  const costCenters = useSource(
    'cost-centers',
    settlementPaymentSources.costCenters,
    companyId,
    show
  );
  const account = cash ? cashAccounts : banks;
  const accountOptions = useMemo(() => account.data?.results || [], [account.data]);
  const costCenterOptions = useMemo(() => costCenters.data?.results || [], [costCenters.data]);

  const receive = useMutation({
    mutationFn: (values) => loanSettlementApi.receive(settlement.id, receiptPayload(values, settlement)),
    onSuccess: async (saved) => {
      showToast(
        saved.status === 'COMPLETED'
          ? 'Payment recorded and settlement completed. Its voucher is waiting for Finance to post.'
          : 'Payment recorded. Its voucher is waiting for Finance to post.',
        'success'
      );
      onHide();
      await refresh();
    },
    onError: (err) => handleFormError(err, setError, 'Failed to record the payment.'),
  });

  const over = amountOf(amount) > most;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Record Payment Received"
      size="lg"
      form={form}
      onSubmit={(values) => receive.mutate(values)}
      submitting={receive.isPending}
      submitLabel="Record Payment"
      submitDisabled={pricing || over}
      guideId={guideId}
    >
      <Row className="g-3">
        <Col xs={12}>
          <Alert variant="info" className="mb-0 fs-13">
            Record this once the money has reached the company. For a cheque, wait until it has
            cleared. The loan balance goes down straight away.
          </Alert>
        </Col>
        <Col md={6}>
          <RHFDatePicker name="receipt_date" label="Date Received" max={todayDhaka()} required />
        </Col>
        <Col md={6}>
          <RHFCurrencyInput
            name="amount"
            label="Amount Received"
            helperText={`Up to ${formatCurrency(most)} can be received on this date.`}
            required
          />
          {over && (
            <div className="text-danger fs-12 mt-1">
              Only {formatCurrency(most)} can be received on this date.
            </div>
          )}
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="payment_method"
            label="How It Arrived"
            options={PAYMENT_METHODS}
            isClearable={false}
            showIcon={false}
            required
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            key={cash ? 'cash' : 'bank'}
            name={cash ? 'erp_cash_account_id' : 'erp_bank_account_id'}
            label={cash ? 'Cash Account' : 'Received Into'}
            valueKey="id"
            labelKey="label"
            options={accountOptions}
            loading={account.isLoading}
            placeholder={cash ? 'Which cash account took it' : 'Which bank account it reached'}
            emptyPlaceholder={
              cash ? 'No cash account is set up' : 'No bank account is linked to a ledger account'
            }
            showIcon={false}
            required
          />
          {account.error && (
            <div className="text-danger fs-12 mt-1">
              {account.error.message || 'Could not load the accounts.'}
            </div>
          )}
        </Col>
        {method === 'CHEQUE' && (
          <Col md={6}>
            <RHFTextInput name="cheque_number" label="Cheque Number" maxLength={50} required />
          </Col>
        )}
        <Col md={6}>
          <RHFTextInput
            name="reference_no"
            label="Reference"
            maxLength={100}
            placeholder="Transfer ID, deposit slip or receipt number"
          />
        </Col>
        {costCenterOptions.length > 0 && (
          <Col md={6}>
            <RHFSearchableDropdown
              name="erp_cost_center_id"
              label="Cost Center"
              valueKey="id"
              labelKey="label"
              options={costCenterOptions}
              placeholder="Optional"
              isClearable
              showIcon={false}
            />
          </Col>
        )}
        <Col xs={12}>
          <RHFTextarea name="remarks" label="Remarks" rows={2} placeholder="Optional" />
        </Col>
      </Row>
    </CrudModal>
  );
}
