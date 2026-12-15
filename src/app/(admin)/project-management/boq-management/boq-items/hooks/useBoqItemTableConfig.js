import { useMemo } from 'react';
import CopyButton from '@/components/ui/CopyButton';
import { defineColumn, formatCeil3Decimals } from '@/core';

const formatQuantity = (value) => formatCeil3Decimals(value);
const formatAmount = (value) => formatCeil3Decimals(value);

export function useBoqItemTableConfig({
  hideHeaderColumn = false,
  onHeaderClick,
} = {}) {
  const columns = useMemo(() => {
    const baseColumns = [
      defineColumn({
        key: 'code',
        label: 'Item Code',
        width: 180,
        copyable: true,
        render: (v) => (
          <span
            className="text-secondary text-wrap d-block fw-normal font-monospace fs-12"
            style={{ minWidth: 90 }}
          >
            {v || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'item_name',
        label: 'Item Name',
        underlineOnHover: true,
        width: 140,
        render: (val) =>
          val !== undefined && val !== null ? (
            <span className="text-wrap d-block fs-13" style={{ minWidth: 90 }}>
              {val}
            </span>
          ) : (
            '—'
          ),
      }),
    ];

    if (!hideHeaderColumn) {
      baseColumns.push(defineColumn({
        key: 'boq_header_title',
        label: 'BOQ Header',
        width: 140,
        underlineOnHover: true,
        render: (val, row) => {
          const headerCode = row.boq_header_code;
          const headerPk = row.boq_header_pk ?? row.boq_header;
          return (
            <div className="fs-13" style={{ minWidth: 90, whiteSpace: 'normal' }}>
              {headerCode && (
                <div
                  className="text-primary fw-semibold cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onHeaderClick?.(headerPk, row);
                  }}
                >
                  {headerCode}
                </div>
              )}
              <span className="text-muted d-block fs-12">{val || '—'}</span>
            </div>
          );
        },
      }));
    }

    baseColumns.push(
      defineColumn({
        key: 'work_breakdown_name',
        label: 'Work Breakdown',
        width: 160,
        render: (val, row) => (
          <div className="fs-13" style={{ minWidth: 100, whiteSpace: 'normal' }}>
            <span className="fw-medium">{val || '—'}</span>
            {row.work_breakdown_code && (
              <div className="d-flex align-items-center gap-1 mt-1">
                <span className="font-monospace fs-11 text-secondary">
                  {row.work_breakdown_code}
                </span>
                <CopyButton
                  text={String(row.work_breakdown_code)}
                  label="Work Breakdown Code"
                />
              </div>
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'work_type',
        label: 'Work Type',
        width: 110,
        render: (val) => (
          <div className="fs-13 text-wrap" style={{ maxWidth: 110 }} title={val}>
            {val ?? '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'description',
        label: 'Description',
        width: 160,
        render: (val) => (
          <div
            className="fs-13 text-wrap"
            style={{
              minWidth: 100,
              whiteSpace: 'normal',
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
            title={val}
          >
            {val ?? '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'reference_to_client_BOQ',
        label: 'Reference',
        width: 120,
        render: (val) => (
          <div
            className="fs-13 text-wrap"
            style={{
              minWidth: 90,
              whiteSpace: 'normal',
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
            title={val}
          >
            {val ?? '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'unit',
        label: 'Unit',
        width: 65,
        render: (val) => (
          <div className="fs-13 text-wrap" style={{ maxWidth: 65 }} title={val}>
            {val ?? '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'quantity',
        label: 'Quantity',
        width: 90,
        render: (val) => <span className="fs-13">{formatQuantity(val)}</span>,
      }),
      defineColumn({
        key: 'rate',
        label: 'Rate',
        width: 90,
        render: (val) => <span className="fs-13">{formatQuantity(val)}</span>,
      }),
      defineColumn({
        key: 'estimated_cost',
        label: 'Estimated Cost',
        width: 115,
        render: (_, row) => (
          <span className="fs-13 fw-semibold">
            {formatAmount((Number(row.quantity) || 0) * (Number(row.rate) || 0))}
          </span>
        ),
      })
    );

    return baseColumns;
  }, [hideHeaderColumn, onHeaderClick]);

  return { columns };
}

export default useBoqItemTableConfig;
