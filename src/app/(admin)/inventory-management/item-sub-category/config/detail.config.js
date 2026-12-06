import Link from 'next/link';

export const ITEM_SUB_CATEGORY_DETAIL_CONFIG = {
  title: (record) => record?.name || `Item Subcategory #${record?.id ?? ''}`,
  subtitle: (record) =>
    [record?.code ? `Code: ${record.code}` : null, record?.category_name, record?.company_name]
      .filter(Boolean)
      .join(' · '),
  fallbackUrl: '/inventory-management/item-sub-category',
  guideId: 'item-sub-category/detail',
  sections: (record) => [
    {
      title: 'Subcategory Specifications',
      icon: 'solar:folder-open-broken',
      fields: [
        {
          label: 'Subcategory Name',
          value: record?.name || '—',
        },
        {
          label: 'Subcategory Code',
          value: record?.code || '—',
          mono: true,
        },
        {
          label: 'Category Name',
          value: record?.category_name || '—',
        },
        {
          label: 'Category Code',
          render: () =>
            record?.category_code && record?.category ? (
              <Link
                href={`/inventory-management/item-category/${record.category}?from=item-sub-category`}
                className="text-primary fw-semibold font-monospace fs-13"
              >
                {record.category_code}
              </Link>
            ) : (
              <span>—</span>
            ),
        },
        {
          label: 'Company',
          value: record?.company_name || '—',
        },
        {
          label: 'Items Count',
          value: String(record?.items_count ?? 0),
          mono: true,
        },
      ],
    },
  ],
};

export default ITEM_SUB_CATEGORY_DETAIL_CONFIG;
