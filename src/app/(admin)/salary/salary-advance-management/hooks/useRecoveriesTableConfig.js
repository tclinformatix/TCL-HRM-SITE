import { useMemo } from 'react';
import formatDate from '@/utils/formatDate';
import { formatCurrency } from '@/utils/numberFormatter';

export const useRecoveriesTableConfig = () => {
    const columns = useMemo(
        () => [
            {
                key: 'recovery_date',
                label: 'Recovery Date',
                render: (val) => formatDate(val, '—'),
            },
            {
                key: 'pay_period_name',
                label: 'Pay Period',
                render: (val) => (
                    <span className="fw-medium text-dark">{val || '—'}</span>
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

    return {
        columns,
        actions: [],
    };
};
