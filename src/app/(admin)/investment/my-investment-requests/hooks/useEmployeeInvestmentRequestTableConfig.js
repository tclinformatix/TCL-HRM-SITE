import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';

export const useEmployeeInvestmentRequestTableConfig = ({
    can = {},
    onView,
} = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'investment_type',
                label: 'Investment Type',
                underlineOnHover: true,
                headerClassName: 'text-start',
                className: 'text-start',
                render: (val, row) => (
                    <div className="d-flex flex-column">
                        <span className="fw-semibold text-dark fs-13">
                            {row?.investment_type_display || val || '—'}
                        </span>
                        <span className="text-muted fs-11 font-monospace">
                            Fiscal Year: {row?.fiscal_year || '—'}
                        </span>
                    </div>
                ),
            },
            {
                key: 'investment_amount',
                label: 'Investment Amount',
                align: 'end',
                headerClassName: 'text-end',
                className: 'text-end',
                render: (val) => (
                    <span className="fw-semibold text-dark fs-13 font-monospace">
                        {val ? formatCurrency(val) : '—'}
                    </span>
                ),
            },
            {
                key: 'investment_date',
                label: 'Investment Date',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <span className="text-muted fs-12 font-monospace">
                        {val ? formatDateText(val) : '—'}
                    </span>
                ),
            },
            {
                key: 'maturity_date',
                label: 'Maturity Date',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <span className="text-muted fs-12 font-monospace">
                        {val ? formatDateText(val) : '—'}
                    </span>
                ),
            },
            {
                key: 'declaration_date',
                label: 'Declaration Date',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val) => (
                    <span className="text-muted fs-12 font-monospace">
                        {val ? formatDateText(val) : '—'}
                    </span>
                ),
            },
            {
                key: 'declaration_status',
                label: 'Status',
                align: 'center',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (val, row) => {
                    const statusText = row?.declaration_status_display || row?.declaration_status || val || 'Draft';
                    return <StatusBadge value={statusText} />;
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
        ],
        [can, onView]
    );

    return { columns, actions };
};

export default useEmployeeInvestmentRequestTableConfig;
