'use client';

import { useState } from 'react';
import { Collapse, Form, InputGroup } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

const Label = ({ children }) => (
    <div className="text-muted text-uppercase fw-semibold mb-1" style={{ fontSize: '0.68rem', letterSpacing: '0.06em' }}>
        {children}
    </div>
);

/**
 * The create modal's one question: how much is the employee due, and how much are we paying
 * them now. The two figures sit side by side and everything else is one quiet line under them;
 * the limit's working (meters, projected payslip, salary breakdown) folds away into Details.
 *
 * Going above the predicted maximum is allowed for an emergency, once confirmed here.
 */
const PayoutHero = ({
    route,
    figures,
    amount,
    onAmountChange,
    acknowledged,
    onAcknowledge,
    runName,
    recoveryPeriodName,
    excessRecoveryPeriodName,
    error,
    details,
    applied = null,
    disabled = false,
}) => {
    const [open, setOpen] = useState(false);
    const payNow = Number(amount || 0);
    const appliedAmount = applied ? Number(applied.advance_amount || 0) : null;
    const paidOut = applied ? Number(applied.disbursed_amount || 0) : 0;
    // The other choice to what the employee applied for: the predicted maximum, but never below
    // what their advance has already paid out (that cannot be taken back).
    const maxChoice = figures.due === null ? null : Math.max(figures.due, paidOut);
    const isApplied = applied && payNow === appliedAmount;
    const isPayroll = route === 'PAYROLL';
    const dueLabel = isPayroll ? 'Employee is due' : 'Can be advanced';
    const dueHint = isPayroll
        ? `Salary left to pay${runName ? ` · ${runName}` : ''}`
        : 'Predicted from basic salary and net pay';

    return (
        <div className="rounded-3 border overflow-hidden" data-testid="payout-hero">
            {applied && (
                <div className="px-3 py-2 border-bottom bg-primary-subtle" data-testid="payout-applied">
                    <div className="d-flex gap-2 align-items-start fs-13">
                        <IconifyIcon icon="solar:hand-money-broken" className="fs-18 text-primary flex-shrink-0 mt-1" />
                        <div className="flex-grow-1" style={{ minWidth: 0 }}>
                            <div>
                                <strong>The employee applied for {formatCurrency(appliedAmount)}</strong>{' '}
                                <span className="text-muted">
                                    (salary advance #{applied.id}, {String(applied.status_display || '').toLowerCase()}
                                    {paidOut > 0 ? `, ${formatCurrency(paidOut)} already paid out` : ''}).
                                </span>
                            </div>
                            <div className="text-muted fs-12">
                                Recording takes this advance over and approves it straight away, at the amount
                                below. It starts from their application: keep it, or pay the predicted maximum.
                            </div>
                            <div className="d-flex flex-wrap gap-2 mt-2">
                                <button
                                    type="button"
                                    className={`btn btn-sm ${isApplied ? 'btn-primary' : 'btn-outline-primary'}`}
                                    onClick={() => onAmountChange(String(appliedAmount))}
                                    disabled={disabled}
                                    aria-pressed={Boolean(isApplied)}
                                >
                                    Applied {formatCurrency(appliedAmount)}
                                </button>
                                {maxChoice !== null && maxChoice !== appliedAmount && (
                                    <button
                                        type="button"
                                        className={`btn btn-sm ${payNow === maxChoice ? 'btn-primary' : 'btn-outline-primary'}`}
                                        onClick={() => onAmountChange(String(maxChoice))}
                                        disabled={disabled}
                                        aria-pressed={payNow === maxChoice}
                                    >
                                        {maxChoice > (figures.due ?? 0) ? 'Already paid out' : 'Predicted max'} {formatCurrency(maxChoice)}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
            <div className="p-3" style={{ background: 'var(--bs-tertiary-bg)' }}>
                <div className="d-flex flex-column flex-sm-row gap-3">
                    <div className="flex-fill" style={{ minWidth: 0 }}>
                        <Label>{dueLabel}</Label>
                        <div className="fw-bold font-monospace lh-sm text-body-emphasis" style={{ fontSize: '1.5rem' }}
                            data-testid="payout-due">
                            {figures.due === null ? '—' : formatCurrency(figures.due)}
                        </div>
                        <div className="fs-12 text-muted mt-1">{dueHint}</div>
                    </div>
                    <div className="flex-fill" style={{ minWidth: 0 }}>
                        <Label>You pay now</Label>
                        <InputGroup>
                            <InputGroup.Text className="fw-semibold">৳</InputGroup.Text>
                            <Form.Control
                                type="number"
                                inputMode="decimal"
                                min="0"
                                step="0.01"
                                name="amount"
                                value={amount}
                                onChange={(e) => onAmountChange(e.target.value)}
                                isInvalid={Boolean(error)}
                                disabled={disabled}
                                className="fw-bold font-monospace"
                                style={{ fontSize: '1.35rem' }}
                                aria-label="Amount paid now"
                            />
                        </InputGroup>
                        {!applied && figures.due !== null && Number(amount || 0) !== figures.due && (
                            <button
                                type="button"
                                className="btn btn-link btn-sm p-0 mt-1 fs-12 text-decoration-none"
                                onClick={() => onAmountChange(String(figures.due))}
                                disabled={disabled}
                            >
                                Use {formatCurrency(figures.due)}
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="px-3 py-2 fs-12 border-top">
                {figures.isOver ? (
                    <div className="text-warning-emphasis" data-testid="payout-over">
                        <div className="d-flex gap-2 align-items-start">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0 mt-1" />
                            <span>
                                <strong>{formatCurrency(figures.over)}</strong> above the predicted maximum.{' '}
                                {isPayroll
                                    ? `The salary (${formatCurrency(figures.due)}) is paid in full and the rest goes out as an advance recovered from ${excessRecoveryPeriodName || 'the next pay period'}.`
                                    : `Payroll recovers it from ${recoveryPeriodName || 'the next salary'}; what does not fit carries forward.`}
                            </span>
                        </div>
                        <Form.Check
                            type="checkbox"
                            id="acknowledge-over-cap"
                            className="mt-1 ms-4"
                            label={isApplied ? 'I agree to pay what the employee applied for' : 'I confirm this amount'}
                            checked={Boolean(acknowledged)}
                            onChange={(e) => onAcknowledge(e.target.checked)}
                            disabled={disabled}
                        />
                    </div>
                ) : (
                    <div className="d-flex flex-wrap justify-content-between gap-2 text-muted">
                        <span data-testid="payout-left">
                            {figures.leftAfter === null
                                ? 'No predicted limit for this period.'
                                : <>Left after this: <span className="font-monospace text-body">{formatCurrency(figures.leftAfter)}</span></>}
                        </span>
                        {!isPayroll && recoveryPeriodName && (
                            <span>Recovered from <strong className="text-body">{recoveryPeriodName}</strong></span>
                        )}
                    </div>
                )}
                {error && <div className="text-danger mt-1">{error}</div>}
            </div>

            {details && (
                <>
                    <button
                        type="button"
                        className="btn btn-link btn-sm w-100 text-start px-3 py-2 border-top rounded-0 text-decoration-none fs-12 d-flex align-items-center gap-1"
                        onClick={() => setOpen((v) => !v)}
                        aria-expanded={open}
                    >
                        <IconifyIcon icon={open ? 'solar:alt-arrow-up-linear' : 'solar:alt-arrow-down-linear'} />
                        {open ? 'Hide how this was worked out' : 'How this was worked out'}
                    </button>
                    <Collapse in={open}>
                        <div><div className="px-3 pb-3">{details}</div></div>
                    </Collapse>
                </>
            )}
        </div>
    );
};

export default PayoutHero;
