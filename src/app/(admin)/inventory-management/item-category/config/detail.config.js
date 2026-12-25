import { StatusBadge } from '@/core';

export const ITEM_CATEGORY_DETAIL_CONFIG = {
  title: (record) => record?.name || `Item Category #${record?.id ?? ''}`,
  subtitle: (record) =>
    [record?.code ? `Code: ${record.code}` : null, record?.company_name]
      .filter(Boolean)
      .join(' · '),
  fallbackUrl: '/inventory-management/item-category',
  guideId: 'item-category/detail',
  sections: (record) => [
    {
      title: 'Category Specifications',
      icon: 'solar:folder-with-files-broken',
      fields: [
        {
          label: 'Category Code',
          value: record?.code || '—',
          mono: true,
        },
        {
          label: 'Category Name',
          value: record?.name || '—',
        },
        {
          label: 'Company',
          value: record?.company_name || record?.company?.company_name || '—',
        },
        {
          label: 'Parent Category',
          value: record?.parent_name || '—',
        },
        {
          label: 'Valuation Method',
          value: record?.valuation_method_display || record?.valuation_method || '—',
        },
        {
          label: 'Category Priority',
          value: String(record?.category_priority ?? 0),
          mono: true,
        },
        {
          label: 'Children Count',
          value: String(record?.children_count ?? 0),
          mono: true,
        },
        {
          label: 'Status',
          render: () => <StatusBadge value={record?.is_active ? 'Active' : 'Inactive'} />,
        },
      ],
    },
    {
      title: 'GL Account Mapping',
      icon: 'solar:book-bookmark-broken',
      fields: [
        {
          label: 'Inventory Account',
          value: record?.inventory_account_name || '—',
        },
        {
          label: 'COGS Account',
          value: record?.cogs_account_name || '—',
        },
        {
          label: 'Adjustment Account',
          value: record?.adjustment_account_name || '—',
        },
        {
          label: 'WIP Account',
          value: record?.wip_account_name || '—',
        },
        {
          label: 'Direct Cost Account',
          value: record?.direct_cost_account_name || '—',
        },
      ],
    },
  ],
};

export default ITEM_CATEGORY_DETAIL_CONFIG;
