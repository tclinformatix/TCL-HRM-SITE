'use client';

import { useMemo } from 'react';
import { AppBadge, IconifyIcon } from '@/core';
import { formatNumber } from '@/utils/numberFormatter';

const formatAmount = (value) =>
  formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

export function useLineItemsTable() {
  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        label: 'Item Details',
        width: 220,
        render: (_, record) => {
          const hasCategory = record?.item_category || record?.item_sub_category;
          return (
            <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
              <span className="fw-semibold text-dark d-block fs-12">
                {record?.item_name || '—'}
              </span>
              {hasCategory && (
                <span className="text-muted d-block fs-10">
                  {record.item_category || '—'}
                  {record.item_sub_category ? (
                    <>
                      {' '}
                      <IconifyIcon icon="solar:alt-arrow-right-linear" className="fs-10" />{' '}
                      {record.item_sub_category}
                    </>
                  ) : null}
                </span>
              )}
              <small className="text-muted font-monospace fs-10">{record?.item_sku || ''}</small>
            </div>
          );
        },
      },
      {
        key: 'quantity',
        label: 'Base Qty',
        align: 'end',
        width: 125,
        render: (value, record) => (
          <span className="font-monospace fw-semibold text-dark pe-1">
            {formatAmount(value)}
            {record?.base_uom_symbol && (
              <AppBadge variant="soft-secondary" size="sm" className="ms-1">
                {record.base_uom_symbol}
              </AppBadge>
            )}
          </span>
        ),
      },
      {
        key: 'entered_quantity',
        label: 'Entered Qty',
        align: 'end',
        width: 115,
        render: (value) => (
          <span className="font-monospace fw-semibold text-dark pe-1">{formatAmount(value)}</span>
        ),
      },
      {
        key: 'entered_uom_symbol',
        label: 'Entered UoM',
        align: 'center',
        width: 100,
        render: (value) => (
          <AppBadge variant="soft-secondary" size="sm">
            {value || '—'}
          </AppBadge>
        ),
      },
      {
        key: 'bin_code',
        label: 'Bin',
        align: 'center',
        width: 120,
        render: (value) => (
          <span className="font-monospace text-dark fs-11 fw-medium">{value || '—'}</span>
        ),
      },
      {
        key: 'batch_number',
        label: 'Batch',
        align: 'center',
        width: 115,
        render: (value) =>
          value ? (
            <AppBadge variant="soft-dark" size="sm" className="font-monospace">
              {value}
            </AppBadge>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      {
        key: 'serial_numbers',
        label: 'Serials',
        align: 'start',
        width: 170,
        render: (value) => (
          <span className="text-wrap fs-11 text-secondary">
            {Array.isArray(value) && value.length > 0 ? value.join(', ') : '—'}
          </span>
        ),
      },
      {
        key: 'grn_no',
        label: 'Source Receipt',
        align: 'start',
        width: 190,
        render: (value, record) => {
          const basis = record?.source_link_basis;
          const sources = Array.isArray(record?.sources) ? record.sources : [];

          if (!value) {
            return (
              <span
                className="text-muted fs-12"
                title={
                  basis === 'UNTRACEABLE'
                    ? 'Weighted-average item without batch tracking; source receipt cannot be inferred.'
                    : 'Not yet determined; set when the issue is approved.'
                }
              >
                —
              </span>
            );
          }

          const badgeVariant =
            basis === 'EXPLICIT'
              ? 'soft-success'
              : basis === 'FIFO_LAYER'
                ? 'soft-info'
                : basis === 'BATCH'
                  ? 'soft-primary'
                  : 'soft-secondary';

          return (
            <div className="d-flex flex-column" style={{ minWidth: '180px' }}>
              <span className="font-monospace text-dark fw-medium">
                {value}
                {record?.grn_line_no ? ` · L${record.grn_line_no}` : ''}
              </span>
              <span className="d-flex align-items-center gap-1 mt-1">
                <AppBadge variant={badgeVariant} size="sm">
                  {record?.source_link_basis_display || basis}
                </AppBadge>
                {sources.length > 1 && (
                  <span
                    className="text-muted fs-10"
                    title={sources.map((s) => `${s.grn_no || '—'}: ${s.quantity}`).join('\n')}
                  >
                    +{sources.length - 1} more
                  </span>
                )}
              </span>
              {record?.po_no && (
                <small className="text-muted font-monospace fs-11">{record.po_no}</small>
              )}
            </div>
          );
        },
      },
      {
        key: 'unit_cost',
        label: 'Unit Cost',
        align: 'end',
        width: 110,
        render: (value, record) => {
          if (Number(value) > 0) {
            return (
              <span className="font-monospace text-dark fw-medium pe-2">{formatAmount(value)}</span>
            );
          }
          if (record?.indicative_unit_cost != null) {
            return (
              <span
                className="font-monospace text-muted fst-italic pe-2"
                title="Indicative — live moving-average cost; final cost is set when approved."
              >
                ~{formatAmount(record.indicative_unit_cost)}
              </span>
            );
          }
          return (
            <span className="font-monospace text-dark fw-medium pe-2">{formatAmount(value)}</span>
          );
        },
      },
      {
        key: 'total_cost',
        label: 'Total Cost',
        align: 'end',
        width: 120,
        render: (value, record) => {
          if (Number(value) > 0) {
            return (
              <span className="font-monospace fw-bold text-dark pe-2">{formatAmount(value)}</span>
            );
          }
          if (record?.indicative_total_cost != null) {
            return (
              <span
                className="font-monospace text-muted fst-italic pe-2"
                title="Indicative — based on live moving-average cost; finalised at approval."
              >
                ~{formatAmount(record.indicative_total_cost)}
              </span>
            );
          }
          return (
            <span className="font-monospace fw-bold text-dark pe-2">{formatAmount(value)}</span>
          );
        },
      },
      {
        key: 'remarks',
        label: 'Remarks',
        align: 'start',
        width: 170,
        render: (value) =>
          value ? (
            <span className="fs-12 text-wrap text-secondary">{value}</span>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
    ],
    []
  );

  return { columns };
}

export default useLineItemsTable;
