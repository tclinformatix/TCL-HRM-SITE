import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { getCountryName } from '../utils/companyApi';

export const useCompanyTableConfig = ({
    can = {},
    onView,
    onDelete,
    onHistory,
} = {}) => {
    // 1. Column Definitions: { key, label, render, headerClassName, className, align, underlineOnHover }
    const columns = useMemo(
        () => [
            {
                key: 'name',
                label: 'Company Name',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const companyName = value || row?.name || '—';
                    const shortName = row?.short_name;
                    const isParent = row?.is_parent_company;

                    return (
                        <div className="d-flex align-items-center gap-1.5 flex-wrap">
                            <span className="fw-semibold text-dark fs-13">
                                {companyName}
                            </span>
                            {shortName && (
                                <Badge bg="light" className="text-secondary border font-monospace fs-10 fw-normal">
                                    {shortName}
                                </Badge>
                            )}
                            {isParent && (
                                <Badge bg="primary" className="badge-soft-primary fs-10 fw-normal">
                                    Parent
                                </Badge>
                            )}
                        </div>
                    );
                },
            },
            {
                key: 'company_type',
                label: 'Company Type',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <span className="text-secondary fs-13">
                        {row?.company_type_display || value || '—'}
                    </span>
                ),
            },
            {
                key: 'company_group_name',
                label: 'Company Group',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <span className="text-secondary fs-13">
                        {value || row?.company_group_name || '—'}
                    </span>
                ),
            },
            {
                key: 'location',
                label: 'Location',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => {
                    const city = row?.city;
                    const countryName = getCountryName(row?.country);
                    if (!city && (!row?.country || countryName === '—')) {
                        return <span className="text-muted fs-12">—</span>;
                    }
                    const text = [city, countryName !== '—' ? countryName : null].filter(Boolean).join(', ');
                    return <span className="text-secondary fs-13">{text}</span>;
                },
            },
            {
                key: 'status',
                label: 'Status',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (value, row) => (
                    <StatusBadge
                        value={value || row?.status}
                        status_display={row?.status_display}
                    />
                ),
            },
            {
                key: 'created_at',
                label: 'Created At',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const date = value || row?.created_at;
                    return (
                        <span className="text-muted fs-12 font-monospace">
                            {date ? formatDateText(date) : '—'}
                        </span>
                    );
                },
            },
        ],
        []
    );

    // 2. Action Items: { key, label, icon, variant, visible, onClick }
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

export default useCompanyTableConfig;
