import { useMemo } from 'react';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

export const useLoanRecoveriesTableConfig = ({ onView } = {}) => {
    const columns = useMemo(
        () => [
            {
                key: 'recovery_date',
                label: 'Recovery Date',
                underlineOnHover: true,
                render: (val) => (
                    <span className="text-primary fw-medium cursor-pointer">
                        {formatDate(val, '—')}
                    </span>
                ),
            },
            {
                key: 'pay_period_name',
                label: 'Pay Period',
                render: (val) => (
                    <span className="fw-medium">{val || '—'}</span>
                ),
            },
            {
                key: 'amount_recovered',
                label: 'Amount Recovered',
                align: 'end',
                render: (val) => (
                    <span className="fw-bold text-success font-monospace">
                        {formatCurrency(val)}
                    </span>
                ),
            },
            {
                key: 'remarks',
                label: 'Remarks',
                render: (val) => val || '—',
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

export default useLoanRecoveriesTableConfig;
