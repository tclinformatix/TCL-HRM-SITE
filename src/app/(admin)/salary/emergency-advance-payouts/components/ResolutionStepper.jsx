'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDate from '@/utils/formatDate';

const STEP_ICON = {
    RECORDED: 'solar:document-add-broken',
    PAYROLL_APPROVED: 'solar:shield-check-broken',
    PAID: 'solar:wallet-money-broken',
    ADVANCE_CREATED: 'solar:hand-money-broken',
    ADVANCE_SUBMITTED: 'solar:plain-broken',
    ADVANCE_APPROVED: 'solar:shield-check-broken',
    ADVANCE_DISBURSED: 'solar:card-send-broken',
};

const TONE = { done: 'success', current: 'primary', failed: 'danger', todo: 'secondary' };

/**
 * The path the record is on, from the server's `resolution.steps`: Recorded → Payroll
 * approved → Paid, or Recorded → Advance raised → Submitted → Approved → Disbursed. In a
 * row on wider screens (the payroll run stepper's look); stacked as a vertical list on a
 * phone, where five steps side by side would not fit.
 */
const ResolutionStepper = ({ steps = [] }) => (
    <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center gap-2 gap-md-0 px-3 py-3 rounded-3 border"
        style={{ background: 'var(--bs-tertiary-bg)' }}>
        {steps.map((step, index) => {
            const tone = TONE[step.state] || 'secondary';
            const icon = step.state === 'done'
                ? 'solar:check-circle-bold'
                : step.state === 'failed' ? 'solar:close-circle-bold' : STEP_ICON[step.key] || 'solar:record-circle-broken';
            const filled = step.state === 'current' || step.state === 'failed';
            return (
                <div key={step.key} className="d-flex align-items-center flex-md-grow-1">
                    <div className="d-flex align-items-center gap-2">
                        <span
                            className={`d-inline-flex align-items-center justify-content-center rounded-circle border border-2 border-${tone} flex-shrink-0 ${filled ? `bg-${tone} text-white` : `text-${tone}`}`}
                            style={{ width: 34, height: 34 }}
                        >
                            <IconifyIcon icon={icon} className="fs-18" />
                        </span>
                        <div className="lh-sm">
                            <div className={`fw-semibold fs-13 ${step.state === 'todo' ? 'text-muted' : `text-${tone === 'success' ? 'body' : tone}`}`}>
                                {step.label}
                            </div>
                            <small className="text-muted fs-11">
                                {step.note || (step.at ? formatDate(step.at) : step.state === 'current' ? 'Next' : ' ')}
                                {step.by ? ` · ${step.by}` : ''}
                            </small>
                        </div>
                    </div>
                    {index < steps.length - 1 && (
                        <div className={`flex-grow-1 mx-2 d-none d-md-block border-top border-2 ${step.state === 'done' ? 'border-success' : 'border-secondary-subtle'}`} />
                    )}
                </div>
            );
        })}
    </div>
);

export default ResolutionStepper;
