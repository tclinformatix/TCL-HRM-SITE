import { Card, Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from './StatusBadge';

/**
 * A single step row in the setup overview.
 * Number turns into a check once the step is configured.
 */
const StepCard = ({ step, state, onOpen }) => {
    const status = state?.status || 'loading';
    const summary = state?.summary;
    const done = status === 'configured' || status === 'optional';
    const disabled = status === 'pending' || status === 'permission-denied';

    return (
        <>
            <style>{`
                .step-card-clickable {
                    cursor: pointer;

                    transition:
                        transform 0.25s ease,
                        border-color 0.25s ease,
                        box-shadow 0.25s ease,
                        background-color 0.25s ease;

                        transform: translateY(0) scale(1);
                }

                .step-card-clickable:hover {
                    border-color: var(--bs-primary, #0d6efd) !important;
                    background-color: var(--bs-light, #f8f9fa);

                    transform: translateY(-4px) scale(1.01);

                    box-shadow:
                        0 10px 25px rgba(0, 0, 0, 0.08),
                        0 4px 10px rgba(0, 0, 0, 0.05);
                }

                .step-card-clickable:active {
                    transform: translateY(-1px) scale(0.995);
                }
            `}</style>
            <Card 
                className={`mb-2 shadow-sm ${!disabled ? 'step-card-clickable' : ''}`}
                onClick={!disabled ? () => onOpen(step) : undefined}
            >
                <Card.Body className="d-flex align-items-center gap-3 py-3 flex-wrap flex-md-nowrap">
                    <div
                        className="flex-shrink-0 d-flex align-items-center justify-content-center"
                        style={{
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            fontWeight: 600,
                            background: done ? 'var(--bs-success-bg-subtle)' : 'var(--bs-primary-bg-subtle)',
                            color: done ? 'var(--bs-success)' : 'var(--bs-primary)',
                        }}
                    >
                        {done ? <IconifyIcon icon="solar:check-circle-bold" className="fs-4" /> : step.number}
                    </div>

                    <div className="flex-grow-1" style={{ minWidth: 0 }}>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                            <IconifyIcon icon={step.icon} className="text-muted" />
                            <span className="fw-semibold step-title-text">{step.title}</span>
                            {step.optional && <Badge bg="light" text="dark">Optional</Badge>}
                            {step.external && (
                                <Badge bg="light" text="dark" className="d-inline-flex align-items-center gap-1">
                                    <IconifyIcon icon="solar:square-arrow-right-up-broken" /> Opens module
                                </Badge>
                            )}
                        </div>
                        <small className="text-muted text-truncate d-block">{summary || step.description}</small>
                    </div>

                    <div className="flex-shrink-0 d-flex align-items-center gap-2 ms-auto">
                        <StatusBadge status={status} />
                        <AppButton
                            size="sm"
                            variant={status === 'permission-denied' ? 'soft-danger' : done ? 'soft-secondary' : 'soft-primary'}
                            onClick={(e) => {
                                e.stopPropagation();
                                onOpen(step);
                            }}
                            disabled={disabled}
                        >
                            {status === 'permission-denied' ? 'Locked' : done ? 'Review' : 'Set up'}
                            <IconifyIcon 
                                icon={status === 'permission-denied' ? 'solar:lock-keyhole-broken' : 'solar:arrow-right-broken'} 
                                className="ms-1" 
                            />
                        </AppButton>
                    </div>
                </Card.Body>
            </Card>
        </>
    );
};

export default StepCard;