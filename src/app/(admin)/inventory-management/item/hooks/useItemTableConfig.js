import { useMemo } from 'react';
import Link from 'next/link';
import { AppBadge, defineColumn, makeStatusColumn } from '@/core';

export const useItemTableConfig = ({
  company = '',
  selectionColumn = null,
  onCloneClick = null,
} = {}) => {
  const columns = useMemo(
    () => [
      ...(selectionColumn ? [selectionColumn] : []),
      defineColumn({
        key: 'sku',
        label: 'SKU',
        width: 120,
        copyable: true,
        render: (value) => (
          <div className="font-monospace fw-semibold text-secondary fs-13" style={{ minWidth: '100px' }}>
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'name',
        label: 'Item Name',
        underlineOnHover: true,
        width: 220,
        render: (value, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            <div className="fw-semibold text-dark">{value || '—'}</div>
            {record.brand && <span className="text-muted fs-12 me-2">Brand: {record.brand}</span>}
            {record.manufacturer && (
              <span className="text-muted fs-12">Mfg: {record.manufacturer}</span>
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'category_name',
        label: 'Category / Sub-category',
        width: 180,
        interactive: true,
        render: (_, record) => {
          const catName = record.category?.name || record.category_name || '—';
          const subCatId = record.sub_category || record.sub_category_id;
          const subCatName = record.sub_category_name || '—';
          return (
            <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
              <span className="fw-semibold text-dark d-block fs-13">{catName}</span>
              {subCatId ? (
                <Link
                  href={`/inventory-management/item-sub-category/${subCatId}?company=${encodeURIComponent(company)}&from=item`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-muted fs-12 text-decoration-none link-hover-underline"
                >
                  {subCatName}
                </Link>
              ) : (
                <span className="text-muted fs-12">{subCatName}</span>
              )}
            </div>
          );
        },
      }),
      defineColumn({
        key: 'base_uom_name',
        label: 'Base UoM',
        width: 120,
        render: (value, record) => (
          <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '100px' }}>
            {value || '—'} {record.base_uom_symbol ? `(${record.base_uom_symbol})` : ''}
          </div>
        ),
      }),
      defineColumn({
        key: 'flags',
        label: 'Type',
        width: 90,
        align: 'center',
        render: (_, record) => (
          <div className="d-flex flex-wrap gap-1 align-items-center justify-content-center">
            {record.is_stock_item && (
              <AppBadge variant="primary" size="sm" className="font-monospace">
                Stock
              </AppBadge>
            )}
            {record.is_service && (
              <AppBadge variant="info" size="sm" className="font-monospace">
                Service
              </AppBadge>
            )}
            {record.is_producible && (
              <AppBadge variant="success" size="sm" className="font-monospace">
                Producible
              </AppBadge>
            )}
            {record.is_tool && (
              <AppBadge variant="warning" size="sm" className="font-monospace">
                Tool
              </AppBadge>
            )}
            {!record.is_stock_item &&
              !record.is_service &&
              !record.is_producible &&
              !record.is_tool && <span className="text-muted fs-12">—</span>}
          </div>
        ),
      }),
      defineColumn({
        key: 'min_stock_level',
        label: 'Min / Reorder',
        align: 'right',
        width: 140,
        render: (_, record) => {
          const minVal = record.min_stock_level ?? 0;
          const reorderVal = record.reorder_qty ?? 0;
          return (
            <div className="text-end font-monospace fs-12">
              <span className="text-dark d-block">
                Min:{' '}
                {Number(minVal).toLocaleString('en-US', {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 3,
                })}
              </span>
              <span className="text-muted d-block small">
                Reorder:{' '}
                {Number(reorderVal).toLocaleString('en-US', {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 3,
                })}
              </span>
            </div>
          );
        },
      }),
      defineColumn({
        key: 'tracking',
        label: 'Batch / Serial',
        width: 120,
        render: (_, record) => {
          const badges = [];
          if (record.is_batch_tracked) {
            badges.push(
              <AppBadge key="batch" variant="info" size="sm" className="font-monospace">
                Batch
              </AppBadge>
            );
          }
          if (record.is_serial_tracked) {
            badges.push(
              <AppBadge key="serial" variant="primary" size="sm" className="font-monospace">
                Serial
              </AppBadge>
            );
          }
          return (
            <div className="d-flex flex-wrap gap-1 align-items-center">
              {badges.length > 0 ? badges : <span className="text-muted fs-12">—</span>}
            </div>
          );
        },
      }),
      makeStatusColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 100,
        displayKey: null,
        getValue: (row) => (row?.is_active ? 'Active' : 'Inactive'),
      }),
    ],
    [company, selectionColumn]
  );

  const actions = useMemo(
    () => [
      { key: 'view' },
      ...(typeof onCloneClick === 'function'
        ? [{ key: 'clone', onClick: (row) => onCloneClick(row) }]
        : []),
      { key: 'delete', visibleWhen: (record) => record?.is_active !== false },
      { key: 'history' },
    ],
    [onCloneClick]
  );

  return { columns, actions };
};

export default useItemTableConfig;
