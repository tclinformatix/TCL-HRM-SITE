import React, { useMemo } from 'react';
import { Badge, ProgressBar } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const toNumber = (value, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
};

const dayLabel = (value) => (Math.abs(value) === 1 ? 'Day' : 'Days');

const Metric = ({ label, value, tone = 'dark', icon, emphasis = false, hint }) => (
    <div
        className={`p-2 rounded text-center h-100 border d-flex flex-column justify-content-center ${emphasis
            ? `bg-${tone}-subtle border-${tone}-subtle`
            : 'bg-white'
            }`}
        style={{ minWidth: '96px' }}
    >
        <div className={`fs-11 text-uppercase fw-semibold d-flex align-items-center justify-content-center gap-1 ${emphasis ? `text-${tone}` : 'text-muted'}`}>
            {icon && <IconifyIcon icon={icon} className="fs-13" />}
            {label}
        </div>
        <div className={`fs-15 fw-bold mt-0.5 text-${tone}`}>
            {value} <span className={`fs-11 fw-normal ${emphasis ? '' : 'text-muted'}`}>{dayLabel(value)}</span>
        </div>
        {hint && <div className="fs-10 text-muted mt-0.5">{hint}</div>}
    </div>
);

// Operator between two figures, so the strip reads as the sum it actually is.
const Operator = ({ symbol }) => (
    <div className="d-flex align-items-center justify-content-center fs-18 fw-bold text-muted px-1" aria-hidden="true">
        {symbol}
    </div>
);

/**
 * Renders the leave policy breakdown returned by
 * `.../leave-policy-breakdown/`, which now reports the full ledger:
 * entitlement + carry forward - used = current balance, and
 * current balance - pending = usable.
 *
 * `extraUsableDays` is for edit flows: the days of the request being edited are
 * still counted as pending server-side, so they are added back to what the user
 * may actually book.
 */
const LeaveBalanceBreakdown = ({
    breakdown,
    loading = false,
    loadingText = 'Fetching leave balance breakdown...',
    extraUsableDays = 0,
    requestedDays = 0,
    showMeter = true,
}) => {
    const ledger = useMemo(() => {
        if (!breakdown) return null;

        const entitlement = toNumber(breakdown.annual_leave_entitlement);
        const carryForward = toNumber(breakdown.carry_forward_balance);
        const used = toNumber(breakdown.total_used_days);
        const pending = toNumber(breakdown.pending_leave_days);
        // Trust the server figure; fall back to the identity it reconciles to.
        const balance = toNumber(breakdown.current_leave_balance, entitlement + carryForward - used);
        const usable = Math.max(0, toNumber(breakdown.usable_leave_days, balance - pending) + toNumber(extraUsableDays));

        // Quota is what the bar is measured against; keep it consistent with the
        // parts so a carried-over or manually adjusted balance never overflows.
        const quota = Math.max(entitlement + carryForward, used + balance, 1);

        return {
            entitlement,
            carryForward,
            used,
            pending,
            balance,
            usable,
            quota,
            // Earned-leave policies accrue their balance on a schedule rather than
            // from the entitlement, so the sum below does not hold for them. Only
            // claim the arithmetic when the server figures actually reconcile.
            reconciles: entitlement + carryForward - used === balance,
            // In edit flows the request's own days are added back, and a pending
            // total above the balance is clamped at zero -- in both cases
            // "balance - pending" no longer literally equals the usable figure.
            usableReconciles: balance - pending === usable,
            year: breakdown.year,
            usedPct: (used / quota) * 100,
            pendingPct: (Math.min(pending, balance) / quota) * 100,
            usablePct: (Math.max(0, balance - pending) / quota) * 100,
        };
    }, [breakdown, extraUsableDays]);

    if (loading) {
        return (
            <div className="d-flex align-items-center gap-2 py-2 text-muted fs-12">
                <span className="spinner-border spinner-border-sm" role="status" />
                <span>{loadingText}</span>
            </div>
        );
    }

    if (!ledger) return null;

    const requested = toNumber(requestedDays);
    const remainingAfter = ledger.usable - requested;

    return (
        <div className="d-flex flex-column gap-2">
            {/* Ledger headline: quota, and how much of it is still bookable */}
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-baseline gap-2">
                    <span className="fs-22 fw-bold text-dark lh-1">{ledger.usable}</span>
                    <span className="text-muted fs-12">
                        of {ledger.quota} {dayLabel(ledger.quota).toLowerCase()} bookable
                    </span>
                </div>
                {/* Carry-over gets its own figure in the strip below, so the header
                    only needs to say which balance year these numbers belong to. */}
                {ledger.year && (
                    <Badge bg="light" text="dark" className="border fs-11 fw-medium">
                        Balance year {ledger.year}
                    </Badge>
                )}
            </div>

            {/* The figures spelled out as the sum they are, so it is obvious that
                this year's entitlement and last year's carry-over are two separate
                pots that add up to the quota. */}
            <div className="d-flex flex-wrap align-items-stretch gap-1">
                <div className="flex-grow-1" style={{ flexBasis: '96px' }}>
                    <Metric
                        label="Entitlement"
                        value={ledger.entitlement}
                    />
                </div>

                <Operator symbol="+" />
                <div className="flex-grow-1" style={{ flexBasis: '96px' }}>
                    <Metric
                        label="Carried Over"
                        value={ledger.carryForward}
                        tone="info"
                    />
                </div>

                <Operator symbol={ledger.reconciles ? '−' : '·'} />
                <div className="flex-grow-1" style={{ flexBasis: '96px' }}>
                    <Metric label="Taken" 
                        value={ledger.used} 
                        tone="warning"
                    />
                </div>

                <Operator symbol={ledger.reconciles ? '=' : '·'} />
                <div className="flex-grow-1" style={{ flexBasis: '96px' }}>
                    <Metric label="Balance" value={ledger.balance} tone="primary"/>
                </div>

                <Operator symbol={ledger.usableReconciles ? '−' : '·'} />
                <div className="flex-grow-1" style={{ flexBasis: '96px' }}>
                    <Metric label="Pending" value={ledger.pending} tone="info"/>
                </div>

                <Operator symbol={ledger.usableReconciles ? '=' : '·'} />
                <div className="flex-grow-1" style={{ flexBasis: '96px' }}>
                    <Metric
                        label="Usable Now"
                        value={ledger.usable}
                        tone={ledger.usable > 0 ? 'success' : 'danger'}
                        emphasis
                    />
                </div>
            </div>
        </div>
    );
};

export default LeaveBalanceBreakdown;
