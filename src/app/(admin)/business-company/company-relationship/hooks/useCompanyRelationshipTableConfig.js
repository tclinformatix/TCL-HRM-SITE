import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { getRelationshipTypeConfig } from '../utils/companyRelationshipApi';

export const useCompanyRelationshipTableConfig = ({
    can = {},
    onView,
    onEdit,
    onDelete,
    onHistory,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'from_company',
                label: 'From Company (Source)',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const name = row?.from_company_name || '—';
                    const shortName = row?.from_company_short_name;
                    return (
                        <div className="d-flex align-items-center gap-1.5" style={{ minWidth: '180px', maxWidth: '260px' }}>
                            <span className="fw-semibold text-body fs-13 text-primary-hover text-wrap" style={{ wordBreak: 'break-word', lineHeight: '1.35' }}>
                                {name}
                            </span>
                            {shortName && (
                                <Badge bg="light" className="text-dark border font-monospace fs-11 px-1.5 py-0.5">
                                    {shortName}
                                </Badge>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'relationship_type',
                label: 'Relationship Type',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const typeKey = value || row?.relationship_type;
                    const config = getRelationshipTypeConfig(typeKey);
                    const displayLabel = row?.relationship_type_display || config.label || typeKey;

                    return (
                        <Badge
                            bg={`${config.variant}-subtle`}
                            className={`text-${config.variant} border border-${config.variant}-subtle fs-11 fw-normal px-2.5 py-1`}
                        >
                            {displayLabel}
                        </Badge>
                    );
                },
            },
            {
                key: 'to_company',
                label: 'To Company (Target)',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const name = row?.to_company_name || '—';
                    const shortName = row?.to_company_short_name;
                    return (
                        <div className="d-flex align-items-center gap-1.5" style={{ minWidth: '180px', maxWidth: '260px' }}>
                            <span className="fw-semibold text-body fs-13 text-wrap" style={{ wordBreak: 'break-word', lineHeight: '1.35' }}>
                                {name}
                            </span>
                            {shortName && (
                                <Badge bg="light" className="text-dark border font-monospace fs-11 px-1.5 py-0.5">
                                    {shortName}
                                </Badge>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'ownership_percentage',
                label: 'Ownership %',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => {
                    const pct = value ?? row?.ownership_percentage;
                    if (pct === null || pct === undefined || pct === '') {
                        return <span className="text-muted fs-12 font-monospace">—</span>;
                    }
                    const num = Number(pct);
                    const isMajority = num > 50;

                    return (
                        <div className="d-inline-flex align-items-center gap-1 font-monospace">
                            <span className={`fs-12 fw-semibold ${isMajority ? 'text-primary' : 'text-dark'}`}>
                                {num.toFixed(2)}%
                            </span>
                            {isMajority && (
                                <Badge bg="primary-subtle" className="text-primary border border-primary-subtle fs-10 px-1 py-0.5">
                                    Majority
                                </Badge>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'dates',
                label: 'Effective Period',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const startDate = row?.start_date ? formatDateText(row.start_date) : null;
                    const endDate = row?.end_date ? formatDateText(row.end_date) : null;

                    if (!startDate && !endDate) {
                        return <span className="text-muted fs-12 font-monospace">Ongoing</span>;
                    }

                    return (
                        <div className="d-flex flex-column font-monospace fs-11" style={{ minWidth: '150px' }}>
                            <span className="text-dark">
                                {startDate ? `${startDate}` : '—'}
                                {' → '}
                                {endDate ? `${endDate}` : 'Ongoing'}
                            </span>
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
                            Expired
                        </span>
                    );
                },
            },
        ],
        []
    );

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
                key: 'edit',
                label: 'Edit Relationship',
                icon: 'solar:pen-new-square-broken',
                variant: 'soft-primary',
                visible: can.update !== false,
                onClick: (row) => onEdit?.(row),
            },
            {
                key: 'history',
                label: 'Record Audit History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                visible: can.auditView !== false || can.auditViewModel !== false,
                onClick: (row) => onHistory?.(row),
            },
            {
                key: 'delete',
                label: 'Delete',
                icon: 'solar:trash-bin-trash-broken',
                variant: 'soft-danger',
                visible: can.delete !== false,
                onClick: (row) => onDelete?.(row),
            },
        ],
        [can, onView, onEdit, onHistory, onDelete]
    );

    return { columns, actions };
};

export default useCompanyRelationshipTableConfig;
