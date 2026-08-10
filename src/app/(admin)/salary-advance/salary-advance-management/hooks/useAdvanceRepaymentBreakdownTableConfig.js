import { useMemo } from 'react';
import { formatCurrency } from '@/utils/numberFormatter';
import StatusBadge from '@/components/ui/StatusBadge';

export const useAdvanceRepaymentBreakdownTableConfig = () => {
    const columns = useMemo(
        () => [
            {
                key: 'pay_period_name',
                label: 'Pay Period',
                render: (val, row) => (
                    <span className="fw-medium">
                        {val || '—'}
                        {row.is_estimated && (
                            <span className="text-muted fs-11 ms-1.5" style={{ fontStyle: 'italic' }}>
                                (Estimated)
                            </span>
                        )}
                    </span>
                ),
            },
            {
                key: 'due',
                label: 'Amount Due',
                align: 'end',
                render: (val) => (
                    <span className="fw-bold text-dark font-monospace">
                        {formatCurrency(val)}
                    </span>
                ),
            },
            {
                key: 'collected',
                label: 'Amount Collected',
                align: 'end',
                render: (val) => (
                    <span className="fw-bold text-success font-monospace">
                        {formatCurrency(val)}
                    </span>
                ),
            },
            {
                key: 'status',
                label: 'Status',
                render: (val) => (
                    <StatusBadge value={val === 'future' ? 'to_be_paid' : val} />
                ),
            },
        ],
        []
    );

    return {
        columns,
    };
};

export default useAdvanceRepaymentBreakdownTableConfig;
