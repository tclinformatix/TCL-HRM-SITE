export const ASSET_SIGNATORY_DETAIL_CONFIG = {
  guideId: 'asset-subcategory-signatory/detail',
  fallbackUrl: '/asset-management/asset-subcategory-signatory',
  title: (record) => (record?.level_number ? `Layer #${record.level_number} — ${record?.name || ''}` : record?.name || 'Signatory Layer Details'),
  subtitle: (record) =>
    [record?.category_name, record?.sub_category_name].filter(Boolean).join(' · '),
  actions: ['edit', 'delete', 'history'],
  statsGuideAnchor: 'asset-subcategory-signatory/detail.stats',
  stats: (record) => [
    {
      label: 'Approval Level',
      value: record?.level_number ? `Level ${record.level_number}` : '—',
      icon: 'solar:layers-minimalistic-broken',
      variant: 'primary',
    },
    {
      label: 'Signatories',
      value: String(
        record?.signatory_count ??
          (Array.isArray(record?.signatories) ? record.signatories.length : 0)
      ),
      icon: 'solar:users-group-rounded-broken',
      variant: 'info',
    },
    {
      label: 'Category',
      value: record?.category_name || '—',
      icon: 'solar:folder-with-files-broken',
      variant: 'secondary',
    },
    {
      label: 'Sub-Category',
      value: record?.sub_category_name || '—',
      icon: 'solar:folder-open-broken',
      variant: 'success',
    },
  ],
  sections: [
    {
      key: 'specifications',
      title: 'Signatory Layer Specifications',
      icon: 'solar:shield-user-broken',
      guideAnchor: 'asset-subcategory-signatory/detail.overview',
      fields: [
        { label: 'Layer Name', key: 'name' },
        { label: 'Level', key: 'level_number', type: 'code' },
        { label: 'Category', key: 'category_name' },
        { label: 'Sub-Category', key: 'sub_category_name' },
      ],
    },
  ],
};

export default ASSET_SIGNATORY_DETAIL_CONFIG;
