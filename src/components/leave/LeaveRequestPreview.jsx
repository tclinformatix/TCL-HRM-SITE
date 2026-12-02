import React from 'react';
import { Alert, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import LeaveBalanceBreakdown from './LeaveBalanceBreakdown';

const dayWord = (value) => (Math.abs(Number(value)) === 1 ? 'day' : 'days');

/**
 * Renders the per-year verdict for a specific date range, from
 * `.../leave-request-preview/`.
 *
 * Leave balances are held per year and are never pooled, so a request crossing a
 * year boundary is charged to -- and must be covered by -- each year separately.
 * The server returns one ledger per year using the same evaluator that validates
 * the create/update call, so this cannot disagree with what submitting will do.
 */
const LeaveRequestPreview = ({
    preview,
    loading = false,
    loadingText = 'Checking leave balance for these dates...',
    subjectLabel = 'You',
    showMeter = true,
}) => {
    if (loading) {
        return (
            <div className="d-flex align-items-center gap-2 py-2 text-muted fs-12">
                <span className="spinner-border spinner-border-sm" role="status" />
                <span>{loadingText}</span>
            </div>
        );
    }

    if (!preview || !Array.isArray(preview.years) || preview.years.length === 0) {
        return null;
    }

    const { years, spans_multiple_years: spansYears, leave_days: leaveDays } = preview;
    const subjectIsYou = subjectLabel === 'You';

    return (
        <div className="d-flex flex-column gap-3">
            {/* The rule that makes a cross-year request behave unlike any other */}
            {years.map((row) => (
                <div key={row.year}>
                    {spansYears && (
                        <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="fw-semibold text-body fs-13 d-flex align-items-center gap-2">
                                <IconifyIcon
                                    icon={row.fits ? 'solar:check-circle-bold' : 'solar:close-circle-bold'}
                                    className={`fs-16 ${row.fits ? 'text-success' : 'text-danger'}`}
                                />
                                {row.year}
                            </span>
                            <Badge
                                bg={row.fits ? 'secondary' : 'danger'}
                                className={
                                    row.fits
                                        ? 'bg-body-tertiary text-body border fs-11 fw-medium'
                                        : 'bg-danger-subtle text-danger border fs-11 fw-medium'
                                }
                            >
                                {row.days_in_year} of {leaveDays} {dayWord(leaveDays)} charged here
                            </Badge>
                        </div>
                    )}
                    <LeaveBalanceBreakdown
                        breakdown={row}
                        requestedDays={row.days_in_year}
                        showMeter={showMeter}
                    />
                </div>
            ))}

            {/* The server's own verdict, so the reason shown is the reason enforced */}
            {!preview.can_submit && preview.blocking_reason && (
                <Alert variant="danger" className="py-2 px-3 mb-0 fs-12 border-0 bg-danger-subtle text-danger d-flex align-items-start gap-2">
                    <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0 mt-1" />
                    <span>{preview.blocking_reason}</span>
                </Alert>
            )}
        </div>
    );
};

export default LeaveRequestPreview;
