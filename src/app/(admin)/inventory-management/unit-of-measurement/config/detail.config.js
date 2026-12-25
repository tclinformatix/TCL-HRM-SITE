export const UOM_DETAIL_CONFIG = {
  title: (record) => record?.name || `UOM #${record?.id ?? ''}`,
  subtitle: (record) =>
    [record?.symbol ? `Symbol: ${record.symbol}` : null, record?.company_name]
      .filter(Boolean)
      .join(' · '),
  fallbackUrl: '/inventory-management/unit-of-measurement',
  guideId: 'unit-of-measurement/detail',
  sections: (record) => [
    {
      title: 'UOM Specifications',
      icon: 'solar:ruler-pen-broken',
      fields: [
        {
          label: 'UOM Name',
          value: record?.name || '—',
        },
        {
          label: 'Symbol',
          value: record?.symbol || '—',
          mono: true,
        },
        {
          label: 'Company',
          value: record?.company_name || record?.company?.company_name || '—',
        },
        {
          label: 'Conversions (As From) Count',
          value: String(record?.conversions_as_from_count ?? 0),
          mono: true,
        },
        {
          label: 'Conversions (As To) Count',
          value: String(record?.conversions_as_to_count ?? 0),
          mono: true,
        },
      ],
    },
  ],
};

export default UOM_DETAIL_CONFIG;
