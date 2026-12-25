import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { defineColumn, formatAmount } from '@/core';
import { COST_SOURCES } from '@/components/production/productionHelpers';

const qty = (value) =>
  Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 3 });

export const useBomCostTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'name',
        label: 'Component',
        render: (v, r) => (
          <span>
            <span className="fw-semibold">{v}</span>{' '}
            <span className="text-muted fs-11">{r.item_sku}</span>
            {r.sub_bom && (
              <span className="text-muted fs-11">
                {' '}
                · {r.sub_bom.code} v{r.sub_bom.version}
              </span>
            )}
          </span>
        ),
      }),
      defineColumn({
        key: 'quantity',
        label: 'Gross Qty',
        align: 'end',
        width: 130,
        render: (v, r) => (
          <span className="font-monospace">
            {qty(v)} {r.uom_symbol}
          </span>
        ),
      }),
      defineColumn({
        key: 'scrap_percent',
        label: 'Scrap',
        align: 'end',
        width: 80,
        render: (v) => (Number(v) ? `${Number(v)}%` : '—'),
      }),
      defineColumn({
        key: 'base_quantity',
        label: 'Base Qty',
        align: 'end',
        width: 130,
        render: (v, r) => (
          <span className="font-monospace">
            {qty(v)} {r.base_uom_symbol}
          </span>
        ),
      }),
      defineColumn({
        key: 'unit_cost',
        label: 'Unit Cost',
        align: 'end',
        width: 120,
        render: (v) => <span className="font-monospace">{formatAmount(v)}</span>,
      }),
      defineColumn({
        key: 'cost',
        label: 'Cost',
        align: 'end',
        width: 130,
        render: (v) => <span className="font-monospace fw-semibold">{formatAmount(v)}</span>,
      }),
      defineColumn({
        key: 'cost_source',
        label: 'Priced From',
        width: 140,
        render: (v, r) =>
          r.missing_bom && v !== 'bom' ? (
            <Badge bg="soft-danger" className="text-danger">
              No BOM · {COST_SOURCES[v]?.label}
            </Badge>
          ) : (
            <Badge
              bg={`soft-${COST_SOURCES[v]?.variant || 'secondary'}`}
              className={`text-${COST_SOURCES[v]?.variant || 'secondary'}`}
            >
              {COST_SOURCES[v]?.label || v}
            </Badge>
          ),
      }),
    ],
    []
  );

  return { columns };
};

export default useBomCostTableConfig;
