import { AppBadge, StatusBadge } from '@/core';

const formatAccount = (acc) => {
  if (!acc) return '—';
  if (typeof acc === 'object') {
    const code = acc.code || acc.account_code || '';
    const name = acc.name || acc.account_name || '';
    if (code && name) return `${name} (${code})`;
    return name || code || '—';
  }
  return String(acc);
};

const formatUomDetail = (detail) => {
  if (!detail?.name) return '—';
  return detail.symbol ? `${detail.name} (${detail.symbol})` : detail.name;
};

export const ITEM_DETAIL_CONFIG = {
  title: (record) => record?.name || `Item #${record?.id ?? ''}`,
  subtitle: (record) =>
    [record?.sku ? `SKU: ${record.sku}` : null, record?.company_name]
      .filter(Boolean)
      .join(' · '),
  fallbackUrl: '/inventory-management/item',
  guideId: 'item/detail',
  sections: (record) => [
    {
      title: 'Core Item Specifications',
      icon: 'solar:box-broken',
      fields: [
        { label: 'Item Name', value: record?.name || '—' },
        { label: 'SKU', value: record?.sku || '—', mono: true },
        {
          label: 'Category Path',
          value:
            record?.category?.name && record?.sub_category_detail?.name
              ? `${record.category.name} › ${record.sub_category_detail.name}`
              : record?.category?.name || record?.sub_category_detail?.name || '—',
        },
        { label: 'Base UoM', value: formatUomDetail(record?.base_uom_detail), mono: true },
        { label: 'Purchase UoM', value: formatUomDetail(record?.purchase_uom_detail), mono: true },
        { label: 'Sale UoM', value: formatUomDetail(record?.sale_uom_detail), mono: true },
        {
          label: 'Valuation Method Override',
          value:
            record?.valuation_method_override === 'WEIGHTED_AVG'
              ? 'Weighted Average'
              : record?.valuation_method_override === 'FIFO'
                ? 'FIFO'
                : 'System Default',
        },
        {
          label: 'Preferred Supplier',
          value:
            typeof record?.preferred_supplier === 'object'
              ? record?.preferred_supplier?.supplier_name || '—'
              : record?.preferred_supplier || '—',
        },
        {
          label: 'Status',
          render: () => <StatusBadge value={record?.is_active ? 'Active' : 'Inactive'} />,
        },
        {
          label: 'Type & Tracking Flags',
          col: 12,
          render: () => {
            const flags = [
              record?.is_stock_item && { key: 'stock', label: 'Stock Item', variant: 'primary' },
              record?.is_consumable && {
                key: 'consumable',
                label: 'Consumable',
                variant: 'secondary',
              },
              record?.is_service && { key: 'service', label: 'Service', variant: 'info' },
              record?.is_producible && {
                key: 'producible',
                label: 'Producible',
                variant: 'success',
              },
              record?.is_tool && { key: 'tool', label: 'Tool', variant: 'warning' },
              record?.is_batch_tracked && {
                key: 'batch',
                label: 'Batch Tracked',
                variant: 'dark',
              },
              record?.is_serial_tracked && {
                key: 'serial',
                label: 'Serial Tracked',
                variant: 'danger',
              },
            ].filter(Boolean);

            if (flags.length === 0) return <span className="text-muted">—</span>;
            return (
              <div className="d-flex flex-wrap gap-2">
                {flags.map((f) => (
                  <AppBadge key={f.key} variant={f.variant} size="sm" className="font-monospace">
                    {f.label}
                  </AppBadge>
                ))}
              </div>
            );
          },
        },
      ],
    },
    {
      title: 'Stock Control, Accounting & Catalogue',
      icon: 'solar:clipboard-list-broken',
      fields: [
        { label: 'Min Stock Level', value: record?.min_stock_level || '0.000', mono: true },
        { label: 'Reorder Quantity', value: record?.reorder_qty || '0.000', mono: true },
        { label: 'Inventory Account', value: formatAccount(record?.inventory_account) },
        { label: 'COGS Account', value: formatAccount(record?.cogs_account) },
        { label: 'Adjustment Account', value: formatAccount(record?.adjustment_account) },
        { label: 'Barcode', value: record?.barcode || '—', mono: true },
        { label: 'Brand', value: record?.brand || '—' },
        { label: 'Manufacturer', value: record?.manufacturer || '—' },
        { label: 'HS Code', value: record?.hs_code || '—', mono: true },
        {
          label: 'Weight',
          value: record?.weight
            ? `${record.weight} ${record?.weight_uom_detail?.symbol || ''}`.trim()
            : '—',
          mono: true,
        },
        {
          label: 'Dimensions (L × W × H)',
          value:
            record?.length || record?.width || record?.height
              ? `${record.length || 0} × ${record.width || 0} × ${record.height || 0}`
              : '—',
          mono: true,
        },
        ...(record?.description
          ? [{ label: 'Description', value: record.description, col: 12 }]
          : []),
        ...(record?.specification
          ? [{ label: 'Specification', value: record.specification, col: 12 }]
          : []),
      ],
    },
  ],
};

export default ITEM_DETAIL_CONFIG;
