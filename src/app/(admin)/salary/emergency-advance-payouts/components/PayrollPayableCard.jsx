'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

const Row = ({ label, value, strong = false, muted = false }) => (
    <div className="d-flex justify-content-between align-items-baseline gap-2 py-1 fs-13">
        <span className={muted ? 'text-muted' : ''}>{label}</span>
        <span className={`font-monospace ${strong ? 'fw-bold text-body-emphasis' : ''}`}>{value}</span>
    </div>
);

/**
 * Beside the create form when the employee's payroll for the period is approved: the
 * salary is already computed, so the record will be paid from it. Shows what is left to
 * pay, which is also the most the record can ask for.
 */
const PayrollPayableCard = ({ payroll, periodName, amount, warnings = [] }) => {
    const outstanding = Number(payroll?.outstanding || 0);
    const request = Math.max(0, Number(amount || 0));
    const over = request > outstanding;

    return (
        <div className="rounded-3 border overflow-hidden">
            <div
                className="px-3 pt-3 pb-2"
                style={{ background: 'linear-gradient(135deg, var(--bs-success-bg-subtle), var(--bs-tertiary-bg) 70%)' }}
            >
                <span
                    className="text-muted text-uppercase fw-semibold"
                    style={{ fontSize: '0.65rem', letterSpacing: '0.06em' }}
                >
                    Payable from payroll
                </span>
                <div className={`fw-bold font-monospace lh-sm ${over ? 'text-danger' : 'text-success'}`} style={{ fontSize: '1.6rem' }}>
                    {formatCurrency(outstanding)}
                </div>
                <div className="fs-12 text-muted d-flex align-items-center gap-1 flex-wrap mt-1">
                    <IconifyIcon icon="solar:check-circle-broken" className="text-success" />
                    {payroll?.run?.run_name || 'Payroll'} is approved for <strong className="text-body">{periodName}</strong>
                </div>
            </div>
            <div className="px-3 pt-2 pb-3">
                <Row label="Net salary" value={formatCurrency(payroll?.net_salary)} />
                <Row label="Already paid" value={formatCurrency(payroll?.amount_paid)} muted />
                <Row label="Left to pay" value={formatCurrency(outstanding)} strong />
                <div className="d-flex gap-2 align-items-start mt-2 p-2 rounded-2 bg-light-subtle border fs-12 text-muted">
                    <IconifyIcon icon="solar:route-broken" className="fs-16 text-primary flex-shrink-0 mt-1" />
                    <span>
                        Nothing is paid now. Whoever resolves the record pays it through payroll disbursement — the
                        same voucher, bank advice and payslip as a normal salary payment.
                    </span>
                </div>
                {warnings.map((text) => (
                    <div key={text} className="d-flex gap-2 align-items-start mt-2 fs-12 text-warning-emphasis">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0 mt-1" />
                        <span>{text}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default PayrollPayableCard;
