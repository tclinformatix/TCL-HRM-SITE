import { Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from './StatusBadge';
import BackButton from '@/components/BackButton';

/**
 * Standard wrapper for an individual step's working area.
 * Provides the back-to-overview affordance, a titled header and a card body.
 */
const ConfigPanel = ({ step, state, onBack, children }) => (
    <>
        <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
            <div className="d-flex align-items-center gap-3">
                <BackButton onClick={onBack} text="Back to setup" variant="soft-secondary" />
                <div className="d-flex align-items-center gap-2">
                    <span
                        className="d-inline-flex align-items-center justify-content-center"
                        style={{
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            background: 'var(--bs-primary-bg-subtle)',
                            color: 'var(--bs-primary)',
                        }}
                    >
                        <IconifyIcon icon={step.icon} className="fs-4" />
                    </span>
                    <div>
                        <h5 className="mb-0 fw-semibold">{step.title}</h5>
                        <small className="text-muted">{step.description}</small>
                    </div>
                </div>
            </div>
            {state && <StatusBadge status={state.status} />}
        </div>

        <Card className="shadow-sm">
            <CardBody className="p-0">{children}</CardBody>
        </Card>
    </>
);

export default ConfigPanel;