'use client';

import React, { useEffect } from 'react';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { CrudModal, handleFormError, showToast, todayDhaka, zodResolver } from '@/core';
import { SingleSummary, amountError } from '@/components/accounting/DisburseModal';
import PaymentMethodFields from '@/components/accounting/PaymentMethodFields';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { LOAN_SETTLEMENT_CONFIG } from '../config/module.config';
import { useRefreshLoanRecords } from '../hooks/useRefreshLoanRecords';
import { receiptDefaults, receiptPayload, receiptSchema } from '../schemas/settlementSchema';
import { loanSettlementApi, settlementPaymentSources } from '../utils/loanRepaymentApi';
import { amountOf } from '../utils/settlementFormat';

const ACCOUNT_FIELDS = ['erp_bank_account_id', 'erp_cash_account_id', 'cheque_number'];

/**
 * Records money that has arrived. This is what lowers the loan and raises the voucher.
 *
 * Laid out like `DisburseModal`, from the same parts, so paying a loan out and taking a
 * payment in read as one form.
 */
export default function ReceivePaymentModal({ show, onHide, settlement, guideId }) {
  const refresh = useRefreshLoanRecords();
  const form = useForm({
    resolver: zodResolver(receiptSchema),
    defaultValues: receiptDefaults(settlement),
  });
  const { register, reset, watch, setError, setValue } = form;
  const { errors, dirtyFields, isSubmitted } = form.formState;
  const amountTyped = Boolean(dirtyFields.amount);

  useEffect(() => {
    if (show) reset(receiptDefaults(settlement));
    // Opening is what resets it, not a refetch behind the open form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, reset]);

  const values = watch();
  const date = values.receipt_date;

  // A full settlement owes what is owed on the day the money arrived.
  const { data: quote, isFetching: pricing } = useQuery({
    queryKey: [LOAN_SETTLEMENT_CONFIG.queryKey, 'receipt-quote', settlement?.id, date],
    queryFn: () => loanSettlementApi.quote({ settlement_id: settlement.id, date }),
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

  const receive = useMutation({
    mutationFn: (data) => loanSettlementApi.receive(settlement.id, receiptPayload(data, settlement)),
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

  const busy = receive.isPending;
  const change = (name, value) =>
    setValue(name, value ?? '', { shouldDirty: true, shouldValidate: isSubmitted });
  const changePayment = (next) => {
    change('payment_method', next.method);
    ACCOUNT_FIELDS.forEach((name) => change(name, next[name]));
  };

  const amountProblem = amountError(values.amount, most);
  const amountMessage = amountProblem || errors.amount?.message;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Record Payment Received"
      size="lg"
      form={form}
      onSubmit={(data) => receive.mutate(data)}
      submitting={busy}
      submitLabel="Record Payment"
      submitDisabled={pricing || Boolean(amountProblem)}
      guideId={guideId}
    >
      <SingleSummary
        subject={{
          employeeName: settlement?.employee_full_name,
          employeeId: settlement?.employee_id,
        }}
        outstanding={most}
        amountLabel="Still to receive"
      />

      <Row className="g-3 mb-3">
        <Col md={4}>
          <Form.Group controlId="receipt_amount">
            <Form.Label className="fs-13">Amount</Form.Label>
            <Form.Control
              type="number"
              step="0.01"
              disabled={busy}
              isInvalid={Boolean(amountMessage) && !pricing}
              placeholder={String(most)}
              {...register('amount')}
            />
            <Form.Control.Feedback type="invalid">{amountMessage}</Form.Control.Feedback>
            <Form.Text muted>Lower it if only part of the money has arrived.</Form.Text>
          </Form.Group>
        </Col>
        <Col md={4}>
          <Form.Group>
            <Form.Label className="fs-13">Date Received</Form.Label>
            <UniversalDatePicker
              name="receipt_date"
              value={date}
              max={todayDhaka()}
              disabled={busy}
              isInvalid={Boolean(errors.receipt_date)}
              onChange={(e) => change('receipt_date', e.target.value)}
            />
            {errors.receipt_date && (
              <div className="text-danger fs-12 mt-1">{errors.receipt_date.message}</div>
            )}
            <Form.Text muted>The date the voucher is posted under.</Form.Text>
          </Form.Group>
        </Col>
        <Col md={4}>
          <Form.Group controlId="receipt_reference">
            <Form.Label className="fs-13">Reference No.</Form.Label>
            <Form.Control
              maxLength={100}
              disabled={busy}
              placeholder="Transfer ID or slip number"
              {...register('reference_no')}
            />
          </Form.Group>
        </Col>
      </Row>

      <PaymentMethodFields
        incoming
        value={{
          method: values.payment_method,
          ...Object.fromEntries(ACCOUNT_FIELDS.map((name) => [name, values[name]])),
        }}
        onChange={changePayment}
        companyId={show ? settlement?.company_id : null}
        sources={settlementPaymentSources}
        errors={Object.fromEntries(ACCOUNT_FIELDS.map((name) => [name, errors[name]?.message]))}
        disabled={busy}
      />

      <Form.Group className="mt-3 mb-3" controlId="receipt_remarks">
        <Form.Label className="fs-13">Remarks</Form.Label>
        <Form.Control as="textarea" rows={2} disabled={busy} {...register('remarks')} />
      </Form.Group>

      <Alert variant="info" className="mb-0 fs-12 py-2">
        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
        Record this once the money has reached the company. The loan balance goes down straight
        away, and the voucher is created in <strong>Submitted</strong> status, which moves no
        ledger balance until Accounting posts it. If the ledger refuses, nothing is changed and
        the reason is shown.
      </Alert>
    </CrudModal>
  );
}
