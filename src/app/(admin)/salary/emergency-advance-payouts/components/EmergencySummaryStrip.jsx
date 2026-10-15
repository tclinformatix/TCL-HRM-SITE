'use client';

import { Col, Row } from 'react-bootstrap';
import KpiTile from '@/components/ui/KpiTile';

const TILES = [
    {
        key: 'unresolved',
        label: 'Unresolved',
        icon: 'solar:danger-circle-broken',
        variant: 'warning',
        filter: { status: 'UNRESOLVED', next_action: '' },
        sub: 'waiting on someone',
    },
    {
        key: 'payable_now',
        label: 'Payable Now',
        icon: 'solar:card-send-broken',
        variant: 'success',
        filter: { status: '', next_action: 'PAY_FROM_PAYROLL' },
        sub: 'from approved payroll',
    },
    {
        key: 'needs_advance',
        label: 'Need Advance',
        icon: 'solar:hand-money-broken',
        variant: 'primary',
        filter: { status: '', next_action: 'START_ADVANCE' },
        sub: 'payroll not approved',
    },
    {
        key: 'in_progress',
        label: 'In Progress',
        icon: 'solar:hourglass-broken',
        variant: 'info',
        filter: { status: 'IN_PROGRESS', next_action: '' },
        sub: 'advance on its way',
    },
    {
        key: 'resolved',
        label: 'Resolved',
        icon: 'solar:check-circle-broken',
        variant: 'secondary',
        filter: { status: 'RESOLVED', next_action: '' },
        sub: 'money is out',
    },
];

/**
 * Counts across the current filters; each tile filters the list to itself (and clicking
 * the active one clears it). Five across on a desktop, two-and-a-bit on a phone.
 */
const EmergencySummaryStrip = ({ summary, activeStatus, activeNextAction, onFilter }) => (
    <Row className="g-2 mb-3">
        {TILES.map((tile) => {
            const active = (tile.filter.status && tile.filter.status === activeStatus)
                || (tile.filter.next_action && tile.filter.next_action === activeNextAction);
            return (
                <Col key={tile.key} xs={6} md={4} xl>
                    <KpiTile
                        label={tile.label}
                        value={summary ? String(summary[tile.key] ?? 0) : '—'}
                        icon={tile.icon}
                        variant={tile.variant}
                        sub={tile.sub}
                        className={active ? 'border-2 border-primary' : ''}
                        title={active ? 'Showing these — click to clear' : `Show ${tile.label.toLowerCase()}`}
                        onClick={() => onFilter(active ? { status: '', next_action: '' } : tile.filter)}
                    />
                </Col>
            );
        })}
    </Row>
);

export default EmergencySummaryStrip;
