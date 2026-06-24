import { useMemo } from 'react';
import { formatNumber } from '@/utils/numberFormatter';

const formatUom = (name, symbol) => {
    if (!name && !symbol) return '—';
    return symbol ? `${name} (${symbol})` : name;
};

export const useBudgetItemTableConfig = () => {
    const columns = useMemo(() => [
        {
            key: 'sku',
            label: 'SKU',
            width: 150,
            whiteSpace: 'normal',
            render: (val, row) => {
                const bi = row.boq_item ?? {};
                return bi.sku ? (
                    <span className="text-secondary fw-normal fs-14 font-monospace">
                        {bi.sku}
                    </span>
                ) : '—';
            },
        },
        {
            key: 'name',
            label: 'Name',
            width: 120,
            whiteSpace: 'normal',
            render: (val, row) => {
                const bi = row.boq_item ?? {};
                return (
                    <div style={{ wordBreak: 'break-word', minWidth: 100 }}>
                        {bi.name ?? '—'}
                    </div>
                );
            },
        },
        {
            key: 'sub_category',
            label: 'Sub-category',
            width: 150,
            whiteSpace: 'normal',
            render: (val, row) => {
                const bi = row.boq_item ?? {};
                return (
                    <div style={{ minWidth: 120, maxWidth: 180 }}>
                        {bi.sub_category_name ?? '—'}
                    </div>
                );
            },
        },
        {
            key: 'planned_quantity',
            label: 'Quantity',
            align: 'end',
            render: (val) => (
                <span className="font-monospace">
                    {formatNumber(val, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                </span>
            ),
        },
        {
            key: 'base_uom',
            label: 'Base Unit',
            render: (val, row) => {
                const bi = row.boq_item ?? {};
                return formatUom(bi.base_uom_name, bi.base_uom_symbol);
            },
        },
        {
            key: 'purchase_uom',
            label: 'Purchase Unit',
            render: (val, row) => {
                const bi = row.boq_item ?? {};
                return formatUom(bi.purchase_uom_name, bi.purchase_uom_symbol);
            },
        },
        {
            key: 'sale_uom',
            label: 'Sale Unit',
            render: (val, row) => {
                const bi = row.boq_item ?? {};
                return formatUom(bi.sale_uom_name, bi.sale_uom_symbol);
            },
        },
        {
            key: 'planned_rate',
            label: 'Unit Price',
            align: 'end',
            render: (val) => (
                <span className="font-monospace">
                    {formatNumber(val, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                </span>
            ),
        },
        {
            key: 'planned_cost',
            label: 'Total',
            align: 'end',
            render: (val) => (
                <span className="font-monospace">
                    {formatNumber(val, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                </span>
            ),
        },
        {
            key: 'consumption',
            label: 'Consumption',
            align: 'end',
            render: (val) => (
                <span className="font-monospace">
                    {formatNumber(val, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}
                </span>
            ),
        },
    ], []);

    return { columns };
};
