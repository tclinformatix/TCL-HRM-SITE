import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';

export const useSalaryGradeTableConfig = ({
    can = {},
    onView,
    onEdit,
    onClone,
    onHistory,
    onDelete,
} = {}) => {
    const columns = useMemo(
        () => [

            {
                key: 'grade_code',
                label: 'Grade Code',
                headerClassName: 'text-start',
                className: 'text-start',
                copyable: true,
                render: (val, row) => (
                    <span className="text-muted fs-12 font-monospace fw-medium">
                        {val || row?.grade_code || '—'}
                    </span>
                ),
            },
            {
                key: 'grade_name',
                label: 'Grade Name',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => (
                    <span className="fw-semibold text-dark fs-13">
                        {row?.grade_name || '—'}
                    </span>
                ),
            },
            {
                key: 'min_salary',
                label: 'Min Salary',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (val, row) => {
                    const amount = val ?? row?.min_salary;
                    return (
                        <span className="text-dark fs-13 font-monospace fw-medium">
                            {amount !== null && amount !== undefined && amount !== ''
                                ? formatCurrency(amount)
                                : '—'}
                        </span>
                    );
                },
            },
            {
                key: 'max_salary',
                label: 'Max Salary',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (val, row) => {
                    const amount = val ?? row?.max_salary;
                    return (
                        <span className="text-dark fs-13 font-monospace fw-medium">
                            {amount !== null && amount !== undefined && amount !== ''
                                ? formatCurrency(amount)
                                : '—'}
                        </span>
                    );
                },
            },
            {
                key: 'is_active',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val, row) => {
                    const isActive = val !== undefined ? val : row?.is_active;
                    return <StatusBadge value={isActive ? 'active' : 'inactive'} />;
                },
            },
            {
                key: 'created_at',
                label: 'Created At',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val, row) => {
                    const dateVal = val ?? row?.created_at;
                    return (
                        <span className="text-muted fs-12 font-monospace">
                            {dateVal ? formatDateText(dateVal) : '—'}
                        </span>
                    );
                },
            },
        ],
        []
    );

    // Row Actions: View Details (modal), Edit, Clone, Record Audit History, Delete
    const actions = useMemo(
        () => [
            {
                key: 'view',
                label: 'View Details',
                icon: 'solar:eye-broken',
                variant: 'soft-info',
                isNavigation: false,
                visible: can.view !== false,
                onClick: (row) => onView?.(row),
            },
            {
                key: 'edit',
                label: 'Edit Grade',
                icon: 'solar:pen-2-broken',
                variant: 'soft-warning',
                isNavigation: false,
                visible: can.update !== false,
                onClick: (row) => onEdit?.(row),
            },
            {
                key: 'clone',
                label: 'Clone Grade',
                icon: 'solar:copy-broken',
                variant: 'soft-primary',
                isNavigation: false,
                visible: can.create !== false,
                onClick: (row) => onClone?.(row),
            },
            {
                key: 'history',
                label: 'Record Audit History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                isNavigation: false,
                visible: can.auditView !== false || can.auditViewModel !== false,
                onClick: (row) => onHistory?.(row),
            },
            {
                key: 'delete',
                label: 'Delete Grade',
                icon: 'solar:trash-bin-trash-broken',
                variant: 'soft-danger',
                isNavigation: false,
                visible: can.delete !== false,
                onClick: (row) => onDelete?.(row),
            },
        ],
        [can, onView, onEdit, onClone, onHistory, onDelete]
    );

    return { columns, actions };
};

export default useSalaryGradeTableConfig;
