'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import {
  AppButton,
  CrudModal,
  RHFSearchableDropdown,
  RHFDatePicker,
  RHFCurrencyInput,
  RHFTextarea,
  IconifyIcon,
  formatCurrency,
  showToast,
  applyServerErrors,
  zodResolver,
} from '@/core';
import {
  createLoanRepaymentSchema,
  buildLoanRepaymentPayload,
} from '../schemas/loanRepaymentSchema';
import { loanRepaymentApi } from '../utils/loanRepaymentApi';

const EMPTY_DEFAULTS = {
  loan: '',
  pay_period: '',
  repayment_date: '',
  principal_amount: '',
  amount_paid: '',
  interest_amount: 0,
  remarks: '',
};

/**
 * Modal for recording a full-balance Loan Repayment (immediately closes the loan).
 * Built with @/core CrudModal, RHF inputs, Zod validation, and TanStack Query useMutation.
 */
export default function CreateLoanRepaymentModal({
  show,
  onHide,
  loans = [],
  loansLoading = false,
  loansError = null,
  onRetryLoans,
  payPeriods = [],
  payPeriodsLoading = false,
  payPeriodsError = null,
  onRetryPayPeriods,
  onSuccess,
  guideId,
}) {
  const schema = useMemo(() => createLoanRepaymentSchema(loans), [loans]);

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_DEFAULTS,
  });

  const { reset, setValue, setError, control } = form;
  const watchedLoanId = useWatch({ control, name: 'loan' });
  const watchedAmountPaid = useWatch({ control, name: 'amount_paid' });

  // Tracks explicit re-confirmation if a selected loan's remaining balance updates while the modal is open
  const [balanceUpdateNotice, setBalanceUpdateNotice] = useState(null);
  const [balanceConfirmed, setBalanceConfirmed] = useState(true);
  const [loanRemovedNotice, setLoanRemovedNotice] = useState(false);

  useEffect(() => {
    if (show) {
      reset(EMPTY_DEFAULTS);
      setBalanceUpdateNotice(null);
      setBalanceConfirmed(true);
      setLoanRemovedNotice(false);
    }
  }, [show, reset]);

  const loanOptions = useMemo(
    () =>
      (loans || []).map((loan) => {
        const displayName =
          loan.employee_name ||
          loan.employee_details?.employee_full_name ||
          loan.employee_id ||
          loan.employee_details?.employee_id ||
          `Loan #${loan.id}`;
        return {
          value: String(loan.id),
          label: `${displayName} — ${loan.loan_type_name || 'Loan'} (${formatCurrency(
            loan.remaining_balance
          )} remaining)`,
        };
      }),
    [loans]
  );

  const payPeriodOptions = useMemo(
    () =>
      (payPeriods || []).map((period) => ({
        value: String(period.id),
        label: period.period_name || `${period.start_date} to ${period.end_date}`,
      })),
    [payPeriods]
  );

  const selectedLoan = useMemo(
    () =>
      watchedLoanId
        ? loans.find((l) => String(l.id) === String(watchedLoanId)) || null
        : null,
    [loans, watchedLoanId]
  );

  // Keep read-only payment fields synchronized if the loan list refreshes while open
  useEffect(() => {
    if (!show || !watchedLoanId || loansLoading) return;

    if (!selectedLoan) {
      setValue('loan', '');
      setValue('principal_amount', '');
      setValue('amount_paid', '');
      setBalanceUpdateNotice(null);
      setBalanceConfirmed(true);
      setLoanRemovedNotice(true);
      return;
    }

    const latestBalance = selectedLoan.remaining_balance;
    const prevNum = Number(watchedAmountPaid);
    const nextNum = Number(latestBalance);

    if (
      watchedAmountPaid !== '' &&
      watchedAmountPaid !== null &&
      watchedAmountPaid !== undefined &&
      !Number.isNaN(prevNum) &&
      !Number.isNaN(nextNum) &&
      Math.abs(prevNum - nextNum) > 0.009
    ) {
      // Backend enforces principal_amount + interest_amount === amount_paid.
      setValue('principal_amount', latestBalance ?? '', { shouldValidate: true });
      setValue('amount_paid', latestBalance ?? '', { shouldValidate: true });
      setBalanceUpdateNotice({ previous: prevNum, updated: nextNum });
      setBalanceConfirmed(false);
    }
  }, [show, watchedLoanId, selectedLoan, watchedAmountPaid, loansLoading, setValue]);

  const handleLoanChange = (loanId) => {
    setLoanRemovedNotice(false);
    setBalanceUpdateNotice(null);
    setBalanceConfirmed(true);

    const match = loans.find((l) => String(l.id) === String(loanId));
    if (match) {
      // Backend enforces principal_amount + interest_amount (0) === amount_paid.
      setValue('principal_amount', match.remaining_balance ?? '', { shouldValidate: true });
      setValue('amount_paid', match.remaining_balance ?? '', { shouldValidate: true });
      setValue('interest_amount', 0);
    } else {
      setValue('principal_amount', '');
      setValue('amount_paid', '');
    }
  };

  const createMutation = useMutation({
    mutationFn: (payload) => loanRepaymentApi.create(payload),
    onSuccess: (res, variables) => {
      showToast(
        res?.detail ||
          res?.message ||
          'Loan repayment recorded successfully! This loan is now fully paid.',
        'success'
      );
      onHide?.();
      onSuccess?.(variables?.loan);
    },
    onError: (err) => {
      const mapped = applyServerErrors(err, setError);
      if (!mapped) {
        showToast(err?.message || 'Failed to record loan repayment.', 'danger');
      }
    },
  });

  const handleValidSubmit = (values) => {
    if (!balanceConfirmed) return;
    createMutation.mutate(buildLoanRepaymentPayload(values));
  };

  const loanHelperText = loansError
    ? undefined
    : loansLoading
      ? 'Loading eligible loans...'
      : loans.length === 0
        ? 'No loans with remaining balance found. All loans may already be fully paid.'
        : undefined;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Record Full Loan Repayment"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={createMutation.isPending}
      submitLabel="Record Final Payment & Close Loan"
      guideId={guideId}
      submitDisabled={
        !watchedLoanId ||
        !selectedLoan ||
        !balanceConfirmed ||
        Boolean(loansError) ||
        Boolean(payPeriodsError) ||
        createMutation.isPending
      }
    >
      {/* Warning Notice */}
      <Alert variant="warning" className="d-flex align-items-start mb-3 fs-13">
        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2 mt-1 fs-18 flex-shrink-0" />
        <div>
          <h6 className="mb-1 fs-13 fw-bold">Important: Full Payment Only</h6>
          <p className="mb-1">
            You are about to record a <strong>full loan repayment</strong>. This will:
          </p>
          <ul className="mb-0 ps-3">
            <li>Pay the entire remaining balance of the selected loan</li>
            <li>Immediately close the loan account</li>
            <li>Cannot be edited or deleted once saved</li>
          </ul>
        </div>
      </Alert>

      <Row className="g-3">
        <Col md={12}>
          {loansError && (
            <Alert
              variant="danger"
              className="d-flex flex-wrap align-items-center justify-content-between gap-2 py-2 mb-2 fs-13"
            >
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0" />
                <span>{loansError?.message || 'Failed to load eligible loans.'}</span>
              </div>
              {onRetryLoans && (
                <AppButton
                  variant="outline-danger"
                  size="sm"
                  icon="solar:restart-broken"
                  onClick={() => onRetryLoans()}
                >
                  Retry
                </AppButton>
              )}
            </Alert>
          )}

          {loanRemovedNotice && (
            <Alert variant="warning" className="py-2 mb-2 fs-13">
              The previously selected loan is no longer available for full repayment. Please select
              another loan.
            </Alert>
          )}

          <RHFSearchableDropdown
            name="loan"
            label="Select Loan to Pay Off"
            options={loanOptions}
            placeholder={
              loansLoading ? 'Loading eligible loans...' : 'Select a loan with remaining balance'
            }
            disabled={loansLoading || Boolean(loansError)}
            onChange={handleLoanChange}
            required
            helperText={loanHelperText}
          />
        </Col>

        {selectedLoan && (
          <Col md={12}>
            <Alert variant="success" className="d-flex align-items-center mb-0 py-2 fs-13">
              <IconifyIcon icon="solar:check-circle-broken" className="me-2 fs-18 flex-shrink-0" />
              <div className="d-flex flex-wrap gap-3">
                <strong>Selected Loan Details:</strong>
                <span>Original Amount: {formatCurrency(selectedLoan.loan_amount)}</span>
                <span>Already Paid: {formatCurrency(selectedLoan.total_paid)}</span>
                <span className="text-success fw-bold">
                  Will Pay: {formatCurrency(selectedLoan.remaining_balance)}
                </span>
              </div>
            </Alert>
          </Col>
        )}

        {balanceUpdateNotice && (
          <Col md={12}>
            <Alert variant="warning" className="mb-0 py-2 fs-13">
              <div className="fw-semibold mb-1">
                Remaining balance updated from {formatCurrency(balanceUpdateNotice.previous)} to{' '}
                {formatCurrency(balanceUpdateNotice.updated)}.
              </div>
              <Form.Check
                type="checkbox"
                id="confirm-updated-balance"
                checked={balanceConfirmed}
                onChange={(e) => setBalanceConfirmed(e.target.checked)}
                label={`I confirm the updated final payment amount of ${formatCurrency(
                  balanceUpdateNotice.updated
                )}.`}
              />
            </Alert>
          </Col>
        )}

        <Col md={6}>
          {payPeriodsError && (
            <Alert
              variant="danger"
              className="d-flex flex-wrap align-items-center justify-content-between gap-2 py-2 mb-2 fs-12"
            >
              <span>{payPeriodsError?.message || 'Failed to load pay periods.'}</span>
              {onRetryPayPeriods && (
                <AppButton
                  variant="outline-danger"
                  size="sm"
                  icon="solar:restart-broken"
                  onClick={() => onRetryPayPeriods()}
                >
                  Retry
                </AppButton>
              )}
            </Alert>
          )}
          <RHFSearchableDropdown
            name="pay_period"
            label="Pay Period"
            options={payPeriodOptions}
            placeholder={payPeriodsLoading ? 'Loading pay periods...' : 'Select Pay Period'}
            disabled={payPeriodsLoading || Boolean(payPeriodsError)}
            required
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            name="repayment_date"
            label="Repayment Date"
            required
          />
        </Col>

        <Col md={6}>
          <RHFCurrencyInput
            name="principal_amount"
            label="Principal Settlement Amount"
            placeholder="Select a loan first"
            readOnly
            disabled
            helperText="Principal portion of this final payment (matches remaining balance)."
            required
          />
        </Col>

        <Col md={6}>
          <RHFCurrencyInput
            name="amount_paid"
            label="Amount to Pay (Final Payment)"
            placeholder="Select a loan first"
            readOnly
            disabled
            helperText="This will pay off the remaining balance and close the loan."
            required
          />
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks"
            rows={3}
            placeholder="Enter any additional notes (optional)"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
