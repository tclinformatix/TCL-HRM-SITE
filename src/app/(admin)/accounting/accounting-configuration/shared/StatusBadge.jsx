import { Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * Unified status pill used across every accounting setup step.
 * Keeps colour/iconography consistent with the rest of the site.
 */
const STATUS_MAP = {
    configured: {
 bg: 'success',
icon: 'solar:check-circle-bold',
label: 'Configured' 
},
    incomplete: {
 bg: 'warning',
icon: 'solar:danger-triangle-bold',
label: 'Incomplete',
text: 'dark' 
},
    'not-started': {
 bg: 'secondary',
icon: 'solar:minus-circle-broken',
label: 'Not started' 
},
    optional: {
 bg: 'info',
icon: 'solar:info-circle-broken',
label: 'Optional' 
},
    pending: {
 bg: 'light',
icon: 'solar:clock-circle-broken',
label: 'Backend pending',
text: 'dark' 
},
    error: {
 bg: 'danger',
icon: 'solar:close-circle-bold',
label: 'Error' 
},
    'permission-denied': {
 bg: 'danger',
icon: 'solar:lock-keyhole-bold',
label: 'No Permission' 
},
    loading: {
 bg: 'light',
icon: 'solar:refresh-broken',
label: 'Checking…',
text: 'dark' 
},
};

const StatusBadge = ({ status = 'loading', children, className = '' }) => {
    const s = STATUS_MAP[status] || STATUS_MAP.loading;
    return (
        <Badge
            bg={s.bg}
            className={`d-inline-flex align-items-center gap-1 fw-medium ${s.text ? `text-${s.text}` : ''} ${className}`}
        >
            <IconifyIcon icon={s.icon} />
            {children || s.label}
        </Badge>
    );
};

export default StatusBadge;