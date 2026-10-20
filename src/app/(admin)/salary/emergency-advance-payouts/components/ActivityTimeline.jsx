'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDate from '@/utils/formatDate';
import formatTime from '@/utils/formatTime';

const EVENT_META = {
    CREATED: { icon: 'solar:document-add-broken', variant: 'primary' },
    EDITED: { icon: 'solar:pen-broken', variant: 'secondary' },
    PAYROLL_PAID: { icon: 'solar:wallet-money-broken', variant: 'success' },
    PAYROLL_REVERSED: { icon: 'solar:undo-left-broken', variant: 'danger' },
    ADVANCE_CREATED: { icon: 'solar:hand-money-broken', variant: 'primary' },
    ADVANCE_SUBMITTED: { icon: 'solar:plain-broken', variant: 'info' },
    ADVANCE_APPROVED: { icon: 'solar:shield-check-broken', variant: 'success' },
    ADVANCE_REJECTED: { icon: 'solar:close-circle-broken', variant: 'danger' },
    ADVANCE_DISBURSED: { icon: 'solar:card-send-broken', variant: 'success' },
    ADVANCE_VOIDED: { icon: 'solar:undo-left-broken', variant: 'warning' },
    ADVANCE_RECOVERED: { icon: 'solar:check-read-broken', variant: 'success' },
    ADVANCE_UPDATED: { icon: 'solar:refresh-broken', variant: 'secondary' },
    ADVANCE_REMOVED: { icon: 'solar:trash-bin-minimalistic-broken', variant: 'danger' },
    RESOLVED: { icon: 'solar:check-circle-bold', variant: 'success' },
    AUTO_RESOLVED: { icon: 'solar:magic-stick-3-broken', variant: 'success' },
    REOPENED: { icon: 'solar:restart-broken', variant: 'warning' },
    MIGRATED: { icon: 'solar:archive-broken', variant: 'secondary' },
};

/** How the record got where it is, newest first — each step written by the flow that took it. */
const ActivityTimeline = ({ events = [] }) => {
    if (!events.length) return <div className="text-muted fs-13">Nothing has happened yet.</div>;
    return (
        <ul className="list-unstyled mb-0 position-relative">
            {events.map((event, index) => {
                const meta = EVENT_META[event.event] || { icon: 'solar:record-circle-broken', variant: 'secondary' };
                return (
                    <li key={event.id} className="d-flex gap-3 position-relative pb-3">
                        {index < events.length - 1 && (
                            <span className="position-absolute border-start border-2 border-secondary-subtle"
                                style={{ left: 15, top: 32, bottom: 0 }} />
                        )}
                        <span
                            className={`d-inline-flex align-items-center justify-content-center rounded-circle bg-${meta.variant}-subtle text-${meta.variant} flex-shrink-0`}
                            style={{ width: 32, height: 32 }}
                        >
                            <IconifyIcon icon={meta.icon} className="fs-16" />
                        </span>
                        <div className="min-w-0 flex-grow-1">
                            <div className="d-flex flex-wrap justify-content-between gap-1">
                                <span className="fw-semibold fs-13 text-body-emphasis">{event.event_display}</span>
                                <small className="text-muted">{formatDate(event.created_at, '—')} · {formatTime(event.created_at)}</small>
                            </div>
                            <div className="fs-13 text-muted">{event.message}</div>
                            {event.actor && <small className="text-muted">by {event.actor}</small>}
                        </div>
                    </li>
                );
            })}
        </ul>
    );
};

export default ActivityTimeline;
