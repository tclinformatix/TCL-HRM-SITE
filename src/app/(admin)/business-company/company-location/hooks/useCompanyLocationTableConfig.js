import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import { getCountryName } from '../utils/companyLocationApi';

export const useCompanyLocationTableConfig = ({
    can = {},
    onView,
    onHistory,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'name',
                label: 'Location Name',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <div className="d-flex flex-column" style={{ minWidth: '220px', maxWidth: '340px' }}>
                        <span className="fw-semibold text-body fs-13 text-primary-hover text-wrap" style={{ wordBreak: 'break-word', lineHeight: '1.35' }}>
                            {value || row?.name || '—'}
                        </span>
                        {row?.address_line1 && (
                            <span className="text-muted fs-11 text-wrap mt-0.5" style={{ wordBreak: 'break-word', lineHeight: '1.3' }}>
                                {row.address_line1}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'location_code',
                label: 'Location Code',
                headerClassName: 'text-start',
                className: 'text-start',
                copyable: true,
                render: (value, row) => {
                    const code = value || row?.location_code;
                    return code ? (
                        <span
                            className="badge bg-secondary-subtle text-secondary border border-secondary-subtle font-monospace fs-11 px-2.5 py-1 rounded-pill text-wrap text-start"
                            style={{ minWidth: '160px', maxWidth: '220px', wordBreak: 'break-word', display: 'inline-block', lineHeight: '1.35' }}
                        >
                            {code}
                        </span>
                    ) : (
                        <span className="text-muted fs-12 font-monospace">—</span>
                    );
                },
            },
            {
                key: 'short_name',
                label: 'Short Name',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const shortName = value || row?.short_name;
                    return (
                        <span className="font-monospace fs-12 text-dark">
                            {shortName || '—'}
                        </span>
                    );
                },
            },
            {
                key: 'location_type',
                label: 'Location Type',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const typeLabel = row?.location_type_display || value || row?.location_type;
                    if (!typeLabel) return <span className="text-muted fs-12">—</span>;
                    return (
                        <Badge bg="info" className="badge-soft-info fs-11 fw-normal px-2 py-0.5">
                            {typeLabel}
                        </Badge>
                    );
                },
            },
            {
                key: 'city',
                label: 'City & Country',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const country = getCountryName(row?.country);
                    const city = row?.city;
                    if (!city && (!country || country === '—')) {
                        return <span className="text-muted fs-12">—</span>;
                    }
                    return (
                        <div className="d-flex flex-column" style={{ maxWidth: '180px' }}>
                            <span className="fs-12 fw-medium text-dark text-truncate" title={city || ''}>
                                {city || '—'}
                            </span>
                            {country && country !== '—' && (
                                <span className="text-muted fs-11 text-truncate" title={country}>
                                    {country}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'contact',
                label: 'Contact',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const phone = row?.phone;
                    const email = row?.email;
                    if (!phone && !email) {
                        return <span className="text-muted fs-12">—</span>;
                    }
                    return (
                        <div className="d-flex flex-column" style={{ maxWidth: '180px' }}>
                            {phone && <span className="fs-12 text-dark font-monospace">{phone}</span>}
                            {email && <span className="text-muted fs-11 text-truncate">{email}</span>}
                        </div>
                    );
                },
            },
            {
                key: 'is_active',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const active = value !== undefined ? Boolean(value) : Boolean(row?.is_active);
                    return active ? (
                        <span className="badge bg-success-subtle text-success border border-success-subtle fs-11 fw-medium px-2 py-0.5 rounded-pill d-inline-flex align-items-center gap-1">
                            <span className="rounded-circle bg-success" style={{ width: 6, height: 6 }} />
                            Active
                        </span>
                    ) : (
                        <span className="badge bg-danger-subtle text-danger border border-danger-subtle fs-11 fw-medium px-2 py-0.5 rounded-pill d-inline-flex align-items-center gap-1">
                            <span className="rounded-circle bg-danger" style={{ width: 6, height: 6 }} />
                            Inactive
                        </span>
                    );
                },
            },
        ],
        []
    );

    // Row action dropdown items (View Details & Audit History only; Edit/Delete belong on Details page)
    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'View Details',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                visible: can.view !== false,
                onClick: (row) => onView?.(row),
            },
            {
                key: 'history',
                label: 'Record Audit History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: can.auditView !== false || can.auditViewModel !== false,
                onClick: (row) => onHistory?.(row),
            },
        ],
        [can, onView, onHistory]
    );

    return { columns, actions };
};

export default useCompanyLocationTableConfig;
