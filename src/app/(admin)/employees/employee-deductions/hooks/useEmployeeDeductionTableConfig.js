import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';

export const useEmployeeDeductionTableConfig = ({
    can = {},
    onView,
    onHistory,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'employee',
                label: 'Employee',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (_, row) => (
                    <div className="d-flex flex-column">
                        <span className="fw-semibold text-dark fs-13">
                            {row?.employee_full_name || '—'}
                        </span>
                        <div className="d-flex align-items-center gap-1 text-muted fs-11">
                            <span className="font-monospace text-primary fw-medium">
                                {row?.employee_code || row?.employee || ''}
                            </span>
                        </div>
                    </div>
                ),
            },
            {
                key: 'deduction_name',
                label: 'Deduction Item',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (val, row) => (
                    <div className="d-flex flex-column">
                        <span className="fw-medium text-dark fs-13">
                            {val || row?.deduction_name || '—'}
                        </span>
                        {row?.deduction_code && (
                            <span className="text-muted fs-11 font-monospace">
                                {row.deduction_code}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: 'deduction_category',
                label: 'Category',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => {
                    const text = val || 'GENERAL';
                    const isStatutory = String(text).toUpperCase() === 'STATUTORY';
                    return (
                        <Badge
                            bg={isStatutory ? 'danger-subtle' : 'info-subtle'}
                            className={`border ${isStatutory ? 'text-danger border-danger-subtle' : 'text-info border-info-subtle'} px-2 py-1 fs-11`}
                        >
                            {text}
                        </Badge>
                    );
                },
            },
            {
                key: 'calculation_type',
                label: 'Calculation Type',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => {
                    const text = val || 'FIXED';
                    return (
                        <span className="badge bg-light text-secondary border px-2 py-1 fs-11 font-monospace">
                            {text}
                        </span>
                    );
                },
            },
            {
                key: 'amount',
                label: 'Amount',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (val) => (
                    <span className="fw-semibold text-danger font-monospace fs-13">
                        {formatCurrency(val)}
                    </span>
                ),
            },
            {
                key: 'max_deduction_amount',
                label: 'Max Limit',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (val) => (
                    <span className="text-muted font-monospace fs-12">
                        {val ? formatCurrency(val) : '—'}
                    </span>
                ),
            },
            {
                key: 'effective_period',
                label: 'Effective Period',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (_, row) => (
                    <div className="d-flex flex-column align-items-center">
                        <span className="text-dark fs-12 font-monospace fw-medium">
                            {row?.effective_from ? formatDateText(row.effective_from) : '—'}
                        </span>
                        <span className="text-muted fs-11">
                            to {row?.effective_to ? formatDateText(row.effective_to) : 'Present'}
                        </span>
                    </div>
                ),
            },
            {
                key: 'is_active',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <StatusBadge value={val ? 'ACTIVE' : 'INACTIVE'} />
                ),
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

export default useEmployeeDeductionTableConfig;
