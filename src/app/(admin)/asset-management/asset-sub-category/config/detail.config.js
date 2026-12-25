export const ASSET_SUB_CATEGORY_DETAIL_CONFIG = {
  guideId: 'asset-sub-category/detail',
  fallbackUrl: '/asset-management/asset-sub-category',
  title: (record) => record?.name || 'Asset Sub Category Details',
  subtitle: (record) =>
    [record?.code_prefix, record?.category_name].filter(Boolean).join(' · '),
  actions: ['edit', 'delete', 'history'],
  statsGuideAnchor: 'asset-sub-category/detail.stats',
  stats: (record) => [
    {
      label: 'Code Prefix',
      value: record?.code_prefix || '—',
      icon: 'solar:tag-broken',
      variant: 'secondary',
    },
    {
      label: 'Parent Category',
      value: record?.category_name || '—',
      icon: 'solar:folder-with-files-broken',
      variant: 'primary',
    },
    {
      label: 'Inherited Rules',
      value: String(record?.inherited_field_requirements?.length ?? 0),
      icon: 'solar:layers-minimalistic-broken',
      variant: 'info',
    },
    {
      label: 'Specific Rules',
      value: String(record?.asset_sub_category_field_requirements?.length ?? 0),
      icon: 'solar:checklist-minimalistic-broken',
      variant: 'success',
    },
  ],
  sections: [
    {
      key: 'specifications',
      title: 'Sub-Category Details',
      icon: 'solar:folder-open-broken',
      guideAnchor: 'asset-sub-category/detail.overview',
      fields: [
        { label: 'Code Prefix', key: 'code_prefix', type: 'code' },
        { label: 'Parent Category', key: 'category_name' },
        { label: 'Description', key: 'description', xl: 12, lg: 12, sm: 12 },
      ],
    },
  ],
};

export default ASSET_SUB_CATEGORY_DETAIL_CONFIG;
