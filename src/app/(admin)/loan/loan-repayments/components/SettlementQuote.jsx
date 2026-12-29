'use client';

import React from 'react';
import { Alert, Spinner } from 'react-bootstrap';
import { formatCurrency, formatDateText } from '@/core';
import { SETTLEMENT_TYPE, amountOf } from '../utils/settlementFormat';

const Line = ({ label, value, strong = false }) => (
  <div
    className={`d-flex justify-content-between gap-3 py-1 ${
      strong ? 'border-top mt-1 pt-2 fw-bold' : ''
    }`.trim()}
  >
    <span className={strong ? '' : 'text-muted'}>{label}</span>
    <span className="font-monospace text-nowrap">{formatCurrency(value)}</span>
  </div>
);

const extraInterestLabel = (quote) =>
  quote.interest_method === 'SCHEDULED'
    ? 'Interest left on the schedule'
    : `Interest accrued to ${formatDateText(quote.date)}`;

/** Why this loan cannot be settled as asked, or null. */
export const quoteBlocker = (quote, { settlementType, settlementId = null } = {}) => {
  if (!quote) return null;
  if (quote.open_settlement_id && String(quote.open_settlement_id) !== String(settlementId)) {
    return `This loan already has an open settlement (#${quote.open_settlement_id}). Finish or cancel it first.`;
  }
  if (!quote.can_settle) return 'Only a loan that has been paid out and is still owed can be settled.';
  if (settlementType === SETTLEMENT_TYPE.FULL && amountOf(quote.undisbursed) > 0) {
    return `${formatCurrency(quote.undisbursed)} of this loan has not been paid out yet, so it cannot be settled in full. Make a part payment instead.`;
  }
  return null;
};

/** What the loan owes on the chosen day, line by line. */
export default function SettlementQuote({ quote, loading = false, error = null }) {
  if (error) {
    return (
      <Alert variant="danger" className="mb-0 fs-13">
        {error.message || 'Could not work out what is owed.'}
      </Alert>
    );
  }
  if (!quote) {
    return (
      <div className="border rounded p-3 text-muted fs-13">
        {loading ? (
          <>
            <Spinner size="sm" className="me-2" />
            Working out what is owed…
          </>
        ) : (
          'Choose a loan and a date to see what is owed.'
        )}
      </div>
    );
  }

  const full = quote.settlement_type === SETTLEMENT_TYPE.FULL;
  const due = full ? quote.payoff : quote.overdue_interest;

  return (
    <div
      className="border rounded p-3 bg-light-subtle fs-13"
      aria-live="polite"
      aria-busy={loading}
      style={{ opacity: loading ? 0.6 : 1 }}
    >
      <Line label="Loan balance" value={quote.principal_outstanding} />
      {quote.interest_enabled && amountOf(quote.overdue_interest) > 0 && (
        <Line label="Interest already due" value={quote.overdue_interest} />
      )}
      {quote.interest_enabled && full && amountOf(quote.extra_interest) > 0 && (
        <Line label={extraInterestLabel(quote)} value={quote.extra_interest} />
      )}
      {full ? (
        <Line label="To settle in full" value={due} strong />
      ) : (
        <Line label="To settle in full instead" value={quote.full_payoff} strong />
      )}
      {quote.interest_waived && (
        <div className="text-warning-emphasis mt-1">Interest is waived on this settlement.</div>
      )}
      {amountOf(quote.arrears) > 0 && (
        <div className="text-muted mt-1">
          Includes {formatCurrency(quote.arrears)} carried over from earlier payrolls. A payment
          clears this first.
        </div>
      )}
    </div>
  );
}
