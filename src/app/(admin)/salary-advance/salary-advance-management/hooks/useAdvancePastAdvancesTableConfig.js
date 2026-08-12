import { useMemo } from 'react';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';
import StatusBadge from '@/components/ui/StatusBadge';

export const useAdvancePastAdvancesTableConfig = ({ onView } = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'advance_date',
                label: 'Advance Date',
                underlineOnHover: true,
                render: (val) => (
                    <span className="text-primary fw-medium cursor-pointer">
                        {formatDate(val, '—')}
                    </span>
                ),
            },
            {
                key: 'advance_amount',
                label: 'Advance Amount',
                align: 'end',
                render: (val) => (
                    <span className="fw-bold text-dark font-monospace">
                        {formatCurrency(val)}
                    </span>
                ),
            },
            {
                key: 'recovered_amount',
                label: 'Recovered Amount',
                align: 'end',
                render: (val) => (
                    <span className="fw-bold text-success font-monospace">
                        {formatCurrency(val)}
                    </span>
                ),
            },
            {
                key: 'remaining_balance',
                label: 'Remaining Balance',
                align: 'end',
                render: (val) => (
                    <span className="fw-bold text-danger font-monospace">
                        {formatCurrency(val)}
                    </span>
                ),
            },
            {
                key: 'status',
                label: 'Status',
                render: (val, row) => (
                    <StatusBadge value={val} status_display={row.status_display} />
                ),
            },
        ],
        []
    );

    const actions = useMemo(
        () => [
            {
                key: 'view',
                onClick: onView,
            },
        ],
        [onView]
    );

    return {
        columns,
        actions,
    };
};

export default useAdvancePastAdvancesTableConfig;
