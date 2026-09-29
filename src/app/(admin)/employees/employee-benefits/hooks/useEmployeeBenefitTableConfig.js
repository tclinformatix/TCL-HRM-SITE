import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';

export const useEmployeeBenefitTableConfig = ({
    can = {},
    onView,
    onHistory,
    onDelete,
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
                key: 'allowance_name',
                label: 'Benefit / Allowance',
                headerClassName: 'text-start',
                className: 'text-start',
                render: (val, row) => (
                    <div className="d-flex flex-column">
                        <span className="fw-medium text-dark fs-13">
                            {val || row?.allowance_name || '—'}
                        </span>
                        {row?.allowance_code && (
                            <span className="text-muted fs-11 font-monospace">
                                {row.allowance_code}
                            </span>
                        )}
                    </div>
                ),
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
                    <span className="fw-semibold text-dark font-monospace fs-13">
                        {formatCurrency(val)}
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
                key: 'is_taxable',
                label: 'Taxable',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) =>
                    val ? (
                        <Badge bg="warning-subtle" className="text-warning border border-warning-subtle px-2 py-1 fs-11">
                            Taxable
                        </Badge>
                    ) : (
                        <Badge bg="success-subtle" className="text-success border border-success-subtle px-2 py-1 fs-11">
                            Exempt
                        </Badge>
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
            ...(onDelete
                ? [
                      {
                          key: 'delete',
                          label: 'Delete',
                          icon: 'solar:trash-bin-trash-broken',
                          variant: 'soft-danger',
                          visible: can.delete !== false,
                          onClick: (row) => onDelete?.(row),
                      },
                  ]
                : []),
        ],
        [can, onView, onHistory, onDelete]
    );

    return { columns, actions };
};

export default useEmployeeBenefitTableConfig;
