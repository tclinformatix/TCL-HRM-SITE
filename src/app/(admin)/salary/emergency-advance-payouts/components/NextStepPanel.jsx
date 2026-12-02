'use client';

import Link from 'next/link';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import { NEXT_ACTION_META } from '../utils/emergencyMeta';

const SOURCE_TEXT = {
    RECORD: 'Paid from payroll on this record',
    PAYROLL_EXTERNAL: 'Salary paid through Payroll Disbursement',
    EARLY_PAYOUT_REQUEST: 'Salary paid through an early payout request',
    ADVANCE: 'Salary advance disbursed',
};

/**
 * The one thing to do next, from the server's `resolution.next_action`, with the button
 * that does it. A user without the permissions sees the same guidance and no button —
 * they know who has to act and on what.
 */
const NextStepPanel = ({ details, resolution, can, busy, onPayFromPayroll, onStartAdvance, onSubmitAdvance, onDisburseAdvance }) => {
    const action = resolution?.next_action || {};
    const meta = NEXT_ACTION_META[action.key] || NEXT_ACTION_META.NONE;
    const advance = resolution?.advance;
    const payroll = resolution?.payroll;

    if (details?.status === 'RESOLVED') {
        const payment = details.payroll_payment;
        return (
            <div className="rounded-3 border border-success-subtle p-3 bg-success-subtle">
                <div className="d-flex gap-3 align-items-start">
                    <span className="d-inline-flex align-items-center justify-content-center rounded-circle bg-success text-white flex-shrink-0"
                        style={{ width: 44, height: 44 }}>
                        <IconifyIcon icon="solar:check-circle-bold" className="fs-24" />
                    </span>
                    <div className="min-w-0">
                        <div className="fw-semibold fs-16 text-body-emphasis">Resolved</div>
                        <div className="fs-13">{SOURCE_TEXT[details.resolution_source] || details.resolution_source_display}</div>
                        <div className="fs-12 text-muted mt-1">
                            {formatDate(details.resolved_at, '—')}
                            {details.resolved_by_info?.employee_full_name ? ` · ${details.resolved_by_info.employee_full_name}` : ''}
                        </div>
                        <div className="d-flex flex-wrap gap-2 mt-2">
                            {payment && (
                                <Link href={`/payroll/payroll-disbursement/${payment.payroll_run_id}`}
                                    className="badge bg-body text-body border fw-medium d-inline-flex align-items-center gap-1 text-decoration-none text-wrap text-start">
                                    <IconifyIcon icon="solar:wallet-money-broken" />
                                    {formatCurrency(payment.amount)} · {payment.payroll_run_name}
                                    {payment.payment_method ? ` · ${payment.payment_method}` : ''}
                                </Link>
                            )}
                            {(details.early_payout_requests || []).map((request) => (
                                <Link key={request.id} href={`/salary/employee-early-payouts/${request.id}`}
                                    title={request.closed_by_this_record
                                        ? 'Closed by the payment made from this record'
                                        : 'Its payment resolved this record'}
                                    className="badge bg-body text-body border fw-medium d-inline-flex align-items-center gap-1 text-decoration-none text-wrap text-start">
                                    <IconifyIcon icon="solar:clock-circle-broken" />
                                    Early payout #{request.id} · {formatCurrency(request.amount)} · {request.status_display}
                                </Link>
                            ))}
                            {advance && (
                                <Link href={`/salary/salary-advance-management/${advance.id}`}
                                    className="badge bg-body text-body border fw-medium d-inline-flex align-items-center gap-1 text-decoration-none text-wrap text-start">
                                    <IconifyIcon icon="solar:hand-money-broken" />
                                    Advance #{advance.id} · {formatCurrency(advance.advance_amount)} · {advance.status_display}
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    let button = null;
    if (action.key === 'PAY_FROM_PAYROLL' && can.payFromPayroll) {
        button = (
            <AppButton variant="success" icon="solar:card-send-broken" onClick={onPayFromPayroll} loading={busy}>
                Pay {formatCurrency(resolution.pay_amount)} from payroll
            </AppButton>
        );
    } else if (action.key === 'START_ADVANCE' && can.startAdvance) {
        button = (
            <AppButton variant="primary" icon="solar:hand-money-broken" onClick={onStartAdvance} loading={busy}>
                Raise salary advance
            </AppButton>
        );
    } else if (action.key === 'SUBMIT_ADVANCE' && can.submitAdvance) {
        button = (
            <AppButton variant="primary" icon="solar:plain-broken" onClick={onSubmitAdvance} loading={busy}>
                Submit for approval
            </AppButton>
        );
    } else if (action.key === 'DISBURSE_ADVANCE' && can.disburseAdvance) {
        button = (
            <AppButton variant="success" icon="solar:card-send-broken" onClick={onDisburseAdvance} loading={busy}>
                Disburse {formatCurrency(advance?.outstanding_to_disburse ?? advance?.advance_amount)}
            </AppButton>
        );
    } else if (action.key === 'CONVERT_ADVANCE' && advance?.id) {
        // Paid from the advance's own page, through the payroll disbursement window.
        button = (
            <Link href={`/salary/salary-advance-management/${advance.id}?company_id=${details?.company_id || ''}`}
                className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:wallet-money-broken" className="fs-16" />
                Convert on the advance
            </Link>
        );
    }
    const needsPermission = !button && ['PAY_FROM_PAYROLL', 'START_ADVANCE', 'SUBMIT_ADVANCE', 'DISBURSE_ADVANCE'].includes(action.key);

    return (
        <div className={`rounded-3 border p-3 border-${meta.variant}-subtle`}
            style={{ background: `linear-gradient(135deg, var(--bs-${meta.variant}-bg-subtle), var(--bs-tertiary-bg) 75%)` }}>
            <div className="d-flex flex-column flex-md-row gap-3 align-items-md-center justify-content-between">
                <div className="d-flex gap-3 align-items-start min-w-0">
                    <span className={`d-inline-flex align-items-center justify-content-center rounded-circle bg-${meta.variant} text-white flex-shrink-0`}
                        style={{ width: 44, height: 44 }}>
                        <IconifyIcon icon={meta.icon} className="fs-22" />
                    </span>
                    <div className="min-w-0">
                        <div className="text-uppercase text-muted fw-semibold" style={{ fontSize: '0.65rem', letterSpacing: '0.06em' }}>
                            Next step
                        </div>
                        <div className="fw-semibold fs-16 text-body-emphasis">{action.label}</div>
                        <div className="fs-13 text-muted">{resolution?.blocked_reason || action.hint}</div>
                        {payroll && (
                            <div className="d-flex flex-wrap gap-2 mt-2 fs-12">
                                <span className="badge bg-body text-body border fw-medium text-wrap text-start">
                                    {payroll.run?.run_name || 'No payroll run'} · {payroll.status_display}
                                </span>
                                {payroll.outstanding != null && (
                                    <span className="badge bg-body text-body border fw-medium font-monospace text-wrap">
                                        Left to pay {formatCurrency(payroll.outstanding)}
                                    </span>
                                )}
                                {advance && (
                                    <Link href={`/salary/salary-advance-management/${advance.id}`}
                                        className="badge bg-body text-body border fw-medium text-decoration-none text-wrap text-start">
                                        Advance #{advance.id} · {advance.status_display}
                                    </Link>
                                )}
                            </div>
                        )}
                        {needsPermission && (
                            <div className="fs-12 text-warning-emphasis mt-2 d-flex gap-1 align-items-center">
                                <IconifyIcon icon="solar:lock-keyhole-broken" />
                                You can see this step but not take it — someone with the resolve permission has to.
                            </div>
                        )}
                    </div>
                </div>
                {button && <div className="flex-shrink-0 d-grid d-md-block">{button}</div>}
            </div>
        </div>
    );
};

export default NextStepPanel;
