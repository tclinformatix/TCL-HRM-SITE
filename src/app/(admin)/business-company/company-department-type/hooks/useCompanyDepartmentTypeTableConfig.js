import { useMemo } from 'react';
import formatDateText from '@/utils/formatDateText';

export const useCompanyDepartmentTypeTableConfig = ({
    can = {},
    onEdit,
    onHistory,
    onDelete,
} = {}) => {
    // 1. Column Definitions: { key, label, render, headerClassName, className, align }
    const columns = useMemo(
        () => [
            {
                key: 'department_type',
                label: 'Department Type',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => (
                    <span className="fw-semibold text-dark fs-13">
                        {value || row?.department_type || '—'}
                    </span>
                ),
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
                            style={{ maxWidth: 500 }}
                            title={desc}
                        >
                            {desc}
                        </span>
                    );
                },
            },
            {
                key: 'created_at',
                label: 'Created Date',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (value, row) => {
                    const dateVal = value || row?.created_at;
                    return (
                        <span className="font-monospace fs-12 text-muted">
                            {dateVal ? formatDateText(dateVal) : '—'}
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
        [can, onEdit, onHistory, onDelete]
    );

    return { columns, actions };
};

export default useCompanyDepartmentTypeTableConfig;
