'use client';

import { Spinner } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import NextActionChip from './NextActionChip';
import { NEXT_ACTION_SHORTCUTS, STATUS_VARIANT } from '../utils/emergencyMeta';

/**
 * The list on a phone: one tappable card per record — who, how much, where it stands and
 * what is next — instead of a seven-column table scrolled sideways. Same rows, same
 * paging and search as the table above it.
 */
const EmergencyRecordCards = ({ data = [], loading = false, onOpen, onNextStep = null }) => {
    if (loading && !data.length) {
        return (
            <div className="d-flex justify-content-center py-4 text-muted gap-2">
                <Spinner size="sm" /> Loading…
            </div>
        );
    }
    if (!data.length) {
        return (
            <div className="text-center text-muted py-4 fs-13">
                <IconifyIcon icon="solar:inbox-line-broken" className="fs-32 d-block mx-auto mb-2 opacity-50" />
                No emergency requests match these filters.
            </div>
        );
    }
    return (
        <div className="d-flex flex-column gap-2">
            {data.map((row) => (
                <div
                    key={row.id}
                    className="border rounded-3 p-3 bg-body w-100 shadow-sm"
                    style={{ borderLeft: `3px solid var(--bs-${STATUS_VARIANT[row.status] || 'secondary'})` }}
                >
                    <button
                        type="button"
                        onClick={() => onOpen?.(row)}
                        className="text-start bg-transparent border-0 p-0 w-100"
                    >
                        <div className="d-flex justify-content-between align-items-start gap-2">
                            <div className="min-w-0">
                                <div className="fw-semibold text-body-emphasis text-truncate">{row.employee_name}</div>
                                <div className="fs-12 text-muted font-monospace">{row.employee_id} · #{row.id}</div>
                            </div>
                            <span className="fw-bold text-primary font-monospace text-nowrap">{formatCurrency(row.amount)}</span>
                        </div>
                        <div className="d-flex flex-wrap align-items-center gap-2 mt-2 fs-12">
                            <StatusBadge value={row.status} status_display={row.status_display} variant={STATUS_VARIANT[row.status]} />
                            <span className="text-muted">{row.pay_period_name}</span>
                            <span className="text-muted">· {formatDate(row.created_at, '—')}</span>
                        </div>
                    </button>
                    {row.next_action?.key !== 'NONE' && (
                        <div className="mt-2">
                            <NextActionChip
                                action={row.next_action}
                                onClick={NEXT_ACTION_SHORTCUTS[row.next_action?.key] && onNextStep
                                    ? () => onNextStep(row, row.next_action.key)
                                    : null}
                            />
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};

export default EmergencyRecordCards;
