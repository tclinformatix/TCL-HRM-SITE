import { Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import EmptyState from './EmptyState';

/**
 * Temporary body for a step whose UI (or backend) is not wired yet.
 */
const ComingSoon = ({ title = 'Coming soon', note, backendPending = false }) => (
    <div className="p-4">
        {backendPending && (
            <Alert variant="warning" className="d-flex align-items-start gap-2">
                <IconifyIcon icon="solar:danger-triangle-broken" className="fs-5 mt-1" />
                <div>
                    <strong>Backend not available yet.</strong> This configuration area has no API
                    endpoint in the ERP backend. It will be enabled once the backend is implemented.
                </div>
            </Alert>
        )}
        <EmptyState
            icon="solar:hammer-broken"
            title={title}
            subtitle={note || 'This configuration screen is being built.'}
        />
    </div>
);

export default ComingSoon;