import { StatusBadge } from '@/core';

export const UOM_CONVERSION_DETAIL_CONFIG = {
  title: (record) =>
    record?.from_uom_name && record?.to_uom_name
      ? `${record.from_uom_name} → ${record.to_uom_name}`
      : `UOM Conversion #${record?.id ?? ''}`,
  subtitle: (record) =>
    [record?.conversion_type_display || record?.conversion_type, record?.company_name]
      .filter(Boolean)
      .join(' · '),
  fallbackUrl: '/inventory-management/uom-conversion',
  guideId: 'uom-conversion/detail',
  sections: (record) => {
    const typeFields =
      record?.conversion_type === 'FORMULA'
        ? [
            {
              label: 'Forward Formula',
              value: record?.formula || '—',
              mono: true,
            },
            {
              label: 'Inverse Formula',
              value: record?.inverse_formula || '—',
              mono: true,
            },
          ]
        : [
            {
              label: 'Conversion Factor',
              value:
                record?.factor !== null && record?.factor !== undefined
                  ? String(parseFloat(record.factor) || record.factor)
                  : '—',
              mono: true,
            },
          ];

    return [
      {
        title: 'Conversion Specifications',
        icon: 'solar:refresh-circle-broken',
        fields: [
          {
            label: 'From UOM',
            render: () => (
              <span className="fw-semibold text-dark">
                {record?.from_uom_name || '—'}{' '}
                {record?.from_uom_symbol ? (
                  <span className="text-muted font-monospace fs-12">({record.from_uom_symbol})</span>
                ) : null}
              </span>
            ),
          },
          {
            label: 'To UOM',
            render: () => (
              <span className="fw-semibold text-dark">
                {record?.to_uom_name || '—'}{' '}
                {record?.to_uom_symbol ? (
                  <span className="text-muted font-monospace fs-12">({record.to_uom_symbol})</span>
                ) : null}
              </span>
            ),
          },
          {
            label: 'Company',
            value: record?.company_name || record?.company?.company_name || '—',
          },
          {
            label: 'Conversion Type',
            value: record?.conversion_type_display || record?.conversion_type || '—',
          },
          ...typeFields,
          {
            label: 'Status',
            render: () => <StatusBadge value={record?.is_active ? 'Active' : 'Inactive'} />,
          },
        ],
      },
    ];
  },
};

export default UOM_CONVERSION_DETAIL_CONFIG;
