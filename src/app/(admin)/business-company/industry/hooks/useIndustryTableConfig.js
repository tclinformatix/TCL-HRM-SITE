import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const useIndustryTableConfig = ({
    can = {},
    industryTypeMap = {},
    onView,
    onEdit,
    onDelete,
    onHistory,
} = {}) => {
    // 1. Column Definitions: { key, label, render, headerClassName, className, align, underlineOnHover }
    const columns = useMemo(
        () => [
            {
                key: 'name',
                label: 'Industry Name',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <div className="d-flex align-items-center gap-2">
                        <div
                            className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center text-primary flex-shrink-0"
                            style={{ width: 28, height: 28 }}
                        >
                            <IconifyIcon icon="solar:buildings-2-broken" className="fs-16" />
                        </div>
                        <span className="fw-semibold text-dark fs-13">
                            {value || row?.name || '—'}
                        </span>
                    </div>
                ),
            },
            {
                key: 'industry_type',
                label: 'Type',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const typeKey = value ?? row?.industry_type;
                    const displayLabel = industryTypeMap[typeKey] || typeKey || '—';
                    return (
                        <Badge bg="info" className="badge-soft-info border border-info border-opacity-25 fs-12 fw-medium px-2 py-1">
                            {displayLabel}
                        </Badge>
                    );
                },
            },
            {
                key: 'description',
                label: 'Description',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const desc = value || row?.description;
                    if (!desc) return <span className="text-muted fs-12">—</span>;
                    return (
                        <span
                            className="text-muted fs-12 text-truncate d-inline-block"
                            style={{ maxWidth: 420 }}
                            title={desc}
                        >
                            {desc}
                        </span>
                    );
                },
            },
        ],
        [industryTypeMap]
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
                key: 'edit',
                label: 'Edit',
                icon: 'solar:pen-2-broken',
                variant: 'soft-warning',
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

export default useIndustryTableConfig;
