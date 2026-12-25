import {
  DEPRECIATION_METHOD_LABELS,
  DEPRECIATION_CONVENTION_LABELS,
} from './form.config';

export const ASSET_CATEGORY_DETAIL_CONFIG = {
  guideId: 'asset-category/detail',
  fallbackUrl: '/asset-management/asset-category',
  title: (record) => record?.name || 'Asset Category Details',
  subtitle: (record) => [record?.code_prefix, record?.company_name].filter(Boolean).join(' · '),
  actions: ['edit', 'delete', 'history'],
  statsGuideAnchor: 'asset-category/detail.stats',
  stats: (record) => [
    {
      label: 'Code Prefix',
      value: record?.code_prefix || '—',
      icon: 'solar:tag-broken',
      variant: 'secondary',
    },
    {
      label: 'Depreciable',
      value: record?.default_is_depreciable ? 'Yes' : 'No',
      icon: 'solar:chart-square-broken',
      variant: record?.default_is_depreciable ? 'success' : 'danger',
    },
    {
      label: 'Field Requirements',
      value: String(record?.asset_field_requirements?.length ?? 0),
      icon: 'solar:checklist-minimalistic-broken',
      variant: 'info',
    },
    {
      label: 'Useful Life',
      value: record?.default_useful_life_months ? `${record.default_useful_life_months} mo` : '—',
      icon: 'solar:clock-circle-broken',
      variant: 'primary',
    },
  ],
  sections: [
    {
      key: 'specifications',
      title: 'Category Specifications',
      icon: 'solar:folder-with-files-broken',
      guideAnchor: 'asset-category/detail.overview',
      fields: [
        {
          label: 'Depreciation Method',
          value: (rec) =>
            DEPRECIATION_METHOD_LABELS[rec?.default_depreciation_method] ||
            rec?.default_depreciation_method ||
            '—',
        },
        {
          label: 'Convention',
          value: (rec) =>
            DEPRECIATION_CONVENTION_LABELS[rec?.default_convention] ||
            rec?.default_convention ||
            '—',
        },
        {
          label: 'Useful Life',
          type: 'code',
          value: (rec) =>
            rec?.default_useful_life_months ? `${rec.default_useful_life_months} months` : '—',
        },
        {
          label: 'Residual Percent',
          type: 'code',
          value: (rec) =>
            rec?.default_residual_percent !== null && rec?.default_residual_percent !== undefined
              ? `${rec.default_residual_percent}%`
              : '—',
        },
        {
          label: 'Depreciation Rate',
          type: 'code',
          value: (rec) =>
            rec?.default_depreciation_rate !== null && rec?.default_depreciation_rate !== undefined
              ? `${rec.default_depreciation_rate}%`
              : '—',
        },
        {
          label: 'Default Is Depreciable',
          type: 'badge',
          badgeBg: 'success',
          value: (rec) => (rec?.default_is_depreciable ? 'Yes' : 'No'),
        },
        {
          label: 'Description',
          key: 'description',
          xl: 12,
          lg: 12,
          sm: 12,
        },
      ],
    },
  ],
};

export default ASSET_CATEGORY_DETAIL_CONFIG;
