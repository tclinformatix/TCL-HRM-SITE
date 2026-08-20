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
                    border: 1px solid var(--bs-border-color, #e3e6ec) !important;
                    transition:
                        transform 0.2s ease,
                        border-color 0.2s ease,
                        box-shadow 0.2s ease,
                        background-color 0.2s ease;
                }

                .step-card-clickable:hover {
                    border-color: rgba(13, 110, 253, 0.3) !important;
                    background-color: var(--bs-light, #f8f9fa) !important;
                    transform: translateY(-2px);
                    box-shadow: 0 6px 15px rgba(0, 0, 0, 0.04);
                }

                .step-card-clickable:active {
                    transform: translateY(-0.5px);
                }
            `}</style>
            <Card 
                className={`mb-2 shadow-sm ${!disabled ? 'step-card-clickable' : ''}`}
                onClick={!disabled ? () => onOpen(step) : undefined}
            >
                <Card.Body className="d-flex align-items-center gap-3 p-2 px-md-4 py-md-2 flex-wrap flex-md-nowrap">
                    <div
                        className="flex-shrink-0 d-flex align-items-center justify-content-center"
                        style={{
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            fontWeight: 600,
                            background: done ? 'var(--bs-success-bg-subtle)' : 'var(--bs-primary-bg-subtle)',
                            color: done ? 'var(--bs-success)' : 'var(--bs-primary)',
                            fontSize: '13px'
                        }}
                    >
                        {done ? <IconifyIcon icon="solar:check-circle-bold" className="fs-5" /> : step.number}
                    </div>

                    <div className="flex-grow-1" style={{ minWidth: 0 }}>
                        <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                            <IconifyIcon icon={step.icon} className="text-muted" />
                            <span className="fw-semibold step-title-text">{step.title}</span>
                            <StatusBadge status={status} />
                            {step.optional && <Badge bg="light" text="dark">Optional</Badge>}
                            {step.external && (
                                <Badge bg="light" text="dark" className="d-inline-flex align-items-center gap-1">
                                    <IconifyIcon icon="solar:square-arrow-right-up-broken" /> Opens module
                                </Badge>
                            )}
                        </div>
                        <small className="text-muted d-block">{summary || step.description}</small>
                    </div>

                    <div className="d-flex align-items-center gap-2 ms-md-auto justify-content-end mt-2 mt-md-0">
                        <AppButton
                            size="sm"
                            variant={status === 'permission-denied' ? 'soft-danger' : done ? 'outline-primary' : 'soft-primary'}
                            onClick={(e) => {
                                e.stopPropagation();
                                onOpen(step);
                            }}
                            disabled={disabled}
                            style={{ height: '32px' }}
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