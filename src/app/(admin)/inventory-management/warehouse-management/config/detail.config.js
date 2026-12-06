import Link from 'next/link';
import { StatusBadge } from '@/core';

export const WAREHOUSE_DETAIL_CONFIG = {
  title: (record) => record?.name || `Warehouse #${record?.id ?? ''}`,
  subtitle: (record) =>
    [
      record?.code ? `Code: ${record.code}` : null,
      record?.warehouse_type_display || record?.warehouse_type,
      record?.company_name,
    ]
      .filter(Boolean)
      .join(' · '),
  fallbackUrl: '/inventory-management/warehouse-management',
  guideId: 'warehouse-management/detail',
  sections: (record) => [
    {
      title: 'Warehouse Specifications',
      icon: 'solar:buildings-2-broken',
      fields: [
        { label: 'Warehouse Code', value: record?.code || '—', mono: true },
        { label: 'Warehouse Name', value: record?.name || '—' },
        {
          label: 'Type',
          value: record?.warehouse_type_display || record?.warehouse_type || '—',
        },
        {
          label: 'Project',
          render: () =>
            record?.project_code ? (
              <Link
                href={`/project-management/project/${encodeURIComponent(record.project_code)}`}
                className="d-flex flex-column fw-semibold fs-13 text-dark text-decoration-none"
              >
                <span>{record?.project_name || ''}</span>
                <span className="font-monospace text-primary">{record.project_code}</span>
              </Link>
            ) : (
              <span>—</span>
            ),
        },
        { label: 'Cost Center', value: record?.cost_center_name || '—' },
        { label: 'Address', value: record?.address || '—' },
        { label: 'Bin Count', value: String(record?.bin_count ?? 0), mono: true },
        {
          label: 'Status',
          render: () => <StatusBadge value={record?.is_active ? 'Active' : 'Inactive'} />,
        },
      ],
    },
  ],
};

export default WAREHOUSE_DETAIL_CONFIG;
