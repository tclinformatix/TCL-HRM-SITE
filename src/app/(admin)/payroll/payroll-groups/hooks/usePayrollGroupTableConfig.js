import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';

export const usePayrollGroupTableConfig = ({ can = {}, onEdit, onHistory, onDelete } = {}) => {
    const columns = useMemo(() => [
        {
            key: 'name',
            label: 'Group',
            headerClassName: 'text-start',
            className: 'text-start',
            render: (_, row) => (
                <div>
                    <div className="fw-semibold text-dark fs-13">{row?.name || '—'}</div>
                    {row?.description && (
                        <div className="text-muted fs-12 text-truncate" style={{ maxWidth: '28rem' }}>
                            {row.description}
                        </div>
                    )}
                </div>
            ),
        },
        {
            key: 'member_count',
            label: 'Employees',
            align: 'end',
            headerClassName: 'text-end',
            className: 'text-end',
            render: (val) => <span className="font-monospace fs-13">{val ?? 0}</span>,
        },
        {
            key: 'is_active',
            label: 'Status',
            align: 'center',
            headerClassName: 'text-center',
            className: 'text-center',
            render: (val) => <StatusBadge value={val ? 'active' : 'inactive'} />,
        },
    ], []);

    const actions = useMemo(() => [
        {
            key: 'edit',
label: 'Edit Group',
icon: 'solar:pen-2-broken',
variant: 'soft-warning',
            isNavigation: false,
visible: Boolean(can?.update),
onClick: (row) => onEdit?.(row),
        },
        {
            key: 'history',
label: 'Record Audit History',
icon: 'solar:history-broken',
            variant: 'soft-secondary',
isNavigation: false,
visible: Boolean(can?.auditView),
            onClick: (row) => onHistory?.(row),
        },
        {
            key: 'delete',
label: 'Delete Group',
icon: 'solar:trash-bin-trash-broken',
            variant: 'soft-danger',
isNavigation: false,
visible: Boolean(can?.delete),
            onClick: (row) => onDelete?.(row),
        },
    ], [can, onEdit, onHistory, onDelete]);

    return { columns, actions };
};

export default usePayrollGroupTableConfig;
