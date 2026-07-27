import { useMemo } from 'react';
import { formatCurrency } from '@/utils/numberFormatter';

export const useBreakdownTableConfig = (isDeduction) => {
    const columns = useMemo(
        () => [
            {
                key: 'id',
                label: 'Employee ID',
                render: (val) => <span className="font-monospace fw-medium">{val}</span>
            },
            {
                key: 'name',
                label: 'Employee Name',
                underlineOnHover: true,
                render: (val) => <span className="fw-semibold text-dark-emphasis">{val}</span>
            },
            {
                key: 'amount',
                label: 'Amount',
                align: 'right',
                render: (val) => (
                    <span className="fw-semibold font-monospace text-dark-emphasis">
                        {isDeduction ? '-' : '+'}{formatCurrency(val)}
                    </span>
                )
            }
        ],
        [isDeduction]
    );

    return {
        columns
    };
};
