import { useMemo } from 'react';
import { formatCurrency } from '@/utils/numberFormatter';

export const useBreakdownTableConfig = (isDeduction, componentTotal = 0) => {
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
                render: (val) => {
                    const pct = componentTotal > 0 ? ((parseFloat(val) / componentTotal) * 100) : 0;
                    return (
                        <div className="d-flex align-items-center justify-content-end gap-3 w-100">
                            {/* Inline mini progress bar representing share of the employee */}
                            <div className="d-none d-sm-flex align-items-center gap-2" style={{ width: '80px' }}>
                                <div className="progress w-100" style={{ height: '4px', backgroundColor: '#e2e8f0', borderRadius: '2px' }}>
                                    <div 
                                        className="progress-bar"
                                        style={{ 
                                            width: `${pct}%`,
                                            backgroundColor: isDeduction ? '#f43f5e' : '#10b981',
                                            borderRadius: '2px'
                                        }}
                                    />
                                </div>
                                <span className="text-muted fs-9 font-monospace" style={{ minWidth: '22px' }}>
                                    {pct.toFixed(0)}%
                                </span>
                            </div>
                            <span className="fw-semibold font-monospace text-dark-emphasis">
                                {isDeduction ? '-' : '+'}{formatCurrency(val)}
                            </span>
                        </div>
                    );
                }
            }
        ],
        [isDeduction, componentTotal]
    );

    return {
        columns
    };
};
