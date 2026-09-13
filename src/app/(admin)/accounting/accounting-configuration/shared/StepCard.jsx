import { Badge } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from './StatusBadge';

/**
 * A clean, highly-readable step row within a setup group card.
 */
const StepCard = ({ step, state, onOpen, isLast = false }) => {
    const status = state?.status || 'loading';
    const summary = state?.summary;
    const done = status === 'configured' || status === 'optional';
    const disabled = status === 'pending' || status === 'permission-denied';

    return (
        <div
            className={`d-flex align-items-center justify-content-between p-3 px-3 px-md-4 gap-3 flex-wrap flex-md-nowrap transition-all ${
                !isLast ? 'border-bottom border-light-subtle' : ''
            } ${!disabled ? 'cursor-pointer' : 'opacity-75'}`}
            style={{
                backgroundColor: 'transparent',
                transition: 'background-color 0.15s ease',
            }}
            onMouseEnter={(e) => {
                if (!disabled) e.currentTarget.style.backgroundColor = 'rgba(var(--bs-primary-rgb, 13, 110, 253), 0.04)';
            }}
            onMouseLeave={(e) => {
                if (!disabled) e.currentTarget.style.backgroundColor = 'transparent';
            }}
            onClick={!disabled ? () => onOpen(step) : undefined}
        >
            {/* Left: Step indicator + Step details */}
            <div className="d-flex align-items-start gap-3" style={{ minWidth: 0, flex: 1 }}>
                <div
                    className="flex-shrink-0 d-inline-flex align-items-center justify-content-center rounded-circle mt-0.5 border"
                    style={{
                        width: 32,
                        height: 32,
                        background: done
                            ? 'var(--bs-success-bg-subtle)'
                            : status === 'permission-denied'
                            ? 'var(--bs-danger-bg-subtle)'
                            : 'var(--bs-primary-bg-subtle)',
                        borderColor: done
                            ? 'rgba(var(--bs-success-rgb), 0.3)'
                            : status === 'permission-denied'
                            ? 'rgba(var(--bs-danger-rgb), 0.3)'
                            : 'rgba(var(--bs-primary-rgb), 0.3)',
                        color: done
                            ? 'var(--bs-success)'
                            : status === 'permission-denied'
                            ? 'var(--bs-danger)'
                            : 'var(--bs-primary)',
                        fontWeight: 600,
                        fontSize: '13px',
                    }}
                >
                    {done ? (
                        <IconifyIcon icon="solar:check-circle-bold" className="fs-16" />
                    ) : status === 'permission-denied' ? (
                        <IconifyIcon icon="solar:lock-keyhole-broken" className="fs-16" />
                    ) : (
                        step.number
                    )}
                </div>

                <div style={{ minWidth: 0, flex: 1 }}>
                    {/* Title + Badges */}
                    <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                        <IconifyIcon icon={step.icon} className="text-primary fs-16 flex-shrink-0" />
                        <span className="fw-semibold text-body fs-14">{step.title}</span>
                        <StatusBadge status={status} />
                        {step.optional && (
                            <Badge bg="secondary" className="badge-soft-secondary border border-secondary border-opacity-25 px-2 py-0.5 fs-11 fw-normal">
                                Optional
                            </Badge>
                        )}
                        {step.external && (
                            <Badge bg="info" className="badge-soft-info border border-info border-opacity-25 px-2 py-0.5 fs-11 fw-normal d-inline-flex align-items-center gap-1">
                                <IconifyIcon icon="solar:square-arrow-right-up-broken" /> Opens module
                            </Badge>
                        )}
                    </div>

                    {/* Step Description */}
                    <p className="text-muted fs-13 mb-1" style={{ lineHeight: '1.4' }}>
                        {step.description}
                    </p>

                    {/* Live Configured Summary Pill */}
                    {summary && summary !== step.description && (
                        <div className="mt-1.5">
                            <span className="d-inline-flex align-items-center gap-2 text-body-secondary fs-12 bg-light-subtle px-2 py-1 rounded border border-light-subtle" style={{ gap: '6px' }}>
                                <IconifyIcon icon="solar:info-circle-broken" className="fs-14 text-primary flex-shrink-0" style={{ opacity: 0.85 }} />
                                <span className="fw-medium text-body">{summary}</span>
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* Right: Action Button */}
            <div className="ms-md-auto flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                <AppButton
                    size="sm"
                    pill
                    variant={status === 'permission-denied' ? 'soft-danger' : done ? 'soft-secondary' : 'soft-primary'}
                    onClick={() => onOpen(step)}
                    disabled={disabled}
                    className="px-3"
                >
                    {status === 'permission-denied' ? 'Locked' : done ? 'Review' : 'Set Up'}
                    <IconifyIcon
                        icon={
                            status === 'permission-denied'
                                ? 'solar:lock-keyhole-broken'
                                : step.external
                                ? 'solar:square-arrow-right-up-broken'
                                : 'solar:arrow-right-broken'
                        }
                        className="ms-1"
                    />
                </AppButton>
            </div>
        </div>
    );
};

export default StepCard;