import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import formatDateText from '@/utils/formatDateText';
import { formatNumber } from '@/utils/numberFormatter';

export const useBudgetVersionTableConfig = () => {
    const columns = useMemo(() => [
        {
            key: 'version_no',
            label: 'Version No.',
            render: (val) => (
                <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                    {val}
                </Badge>
            ),
        },
        {
            key: 'budget_header_title',
            label: 'Title',
            render: (val) => val ?? '—',
        },
        {
            key: 'total_planned_quantity',
            label: 'Total Planned Qty',
            align: 'end',
            render: (val) => (
                <span className="font-monospace">
                    {formatNumber(val, {
 minimumFractionDigits: 3,
maximumFractionDigits: 3 
})}
                </span>
            ),
        },
        {
            key: 'total_planned_cost',
            label: 'Total Planned Cost',
            align: 'end',
            render: (val) => (
                <span className="font-monospace text-primary fw-semibold">
                    {formatNumber(val, {
 minimumFractionDigits: 3,
maximumFractionDigits: 3 
})}
                </span>
            ),
        },
        {
            key: 'created_by',
            label: 'Created By',
            render: (val) => {
                if (!val?.employee_full_name) return '—';
                return (
                    <div>
                        {val.employee_full_name}
                        {val.employee_id && (
                            <span className="text-muted"> ({val.employee_id})</span>
                        )}
                        {val.company_name && (
                            <small className="d-block text-muted">{val.company_name}</small>
                        )}
                    </div>
                );
            },
        },
        {
            key: 'created_at',
            label: 'Created At',
            render: (val) => formatDateText(val),
        },
    ], []);

    return { columns };
};

