import { Badge } from 'react-bootstrap';

/**
 * Unified status pill used across every accounting setup step.
 * Matches the global ERP StatusBadge component style: soft bg, outline border, and status dot.
 */
const STATUS_MAP = {
    configured: { bg: 'success', label: 'Configured' },
    incomplete: { bg: 'warning', label: 'Incomplete' },
    'not-started': { bg: 'secondary', label: 'Not started' },
    optional: { bg: 'info', label: 'Optional' },
    pending: { bg: 'warning', label: 'Pending' },
    error: { bg: 'danger', label: 'Error' },
    'permission-denied': { bg: 'danger', label: 'No Permission' },
    loading: { bg: 'secondary', label: 'Checking…' },
};

const StatusBadge = ({ status = 'loading', children, className = '', style }) => {
    const s = STATUS_MAP[status] || STATUS_MAP.loading;
    const bg = s.bg;
    const label = children || s.label;

    return (
        <Badge
            className={`badge-soft-${bg} border border-${bg} border-opacity-25 d-inline-flex align-items-center gap-1.5 rounded ${className}`}
            style={{
                fontSize: '11px',
                letterSpacing: '0.2px',
                textTransform: 'none',
                padding: '4px 8px',
                ...style
            }}
        >
            <span
                className={`bg-${bg} rounded-circle me-1`}
                style={{
                    width: '5px',
                    height: '5px',
                    display: 'inline-block',
                    opacity: 0.85,
                }}
            />
            <span>{label}</span>
        </Badge>
    );
};

export default StatusBadge;