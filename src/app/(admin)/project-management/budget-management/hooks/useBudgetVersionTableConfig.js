import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { defineColumn, formatNumber, makeDateColumn, makeTextColumn } from '@/core';

export const useBudgetVersionTableConfig = () => {
    const columns = useMemo(() => [
        defineColumn({
            key: 'version_no',
            label: 'Version No.',
            render: (val) => (
                <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                    {val}
                </Badge>
            ),
        }),
        makeTextColumn({
            key: 'budget_header_title',
            label: 'Title',
        }),
        defineColumn({
            key: 'total_planned_quantity',
            label: 'Total Planned Qty',
            align: 'end',
            render: (val) => (
                <span className="font-monospace">
                    {formatNumber(val, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                </span>
            ),
        }),
        defineColumn({
            key: 'total_planned_cost',
            label: 'Total Planned Cost',
            align: 'end',
            render: (val) => (
                <span className="font-monospace text-primary fw-semibold">
                    {formatNumber(val, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                </span>
            ),
        }),
        defineColumn({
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
        }),
        makeDateColumn({
            key: 'created_at',
            label: 'Created At',
        }),
    ], []);

    return { columns };
};

