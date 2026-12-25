import Link from 'next/link';
import { AppBadge } from '@/core';

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-GB');
};

const formatDateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString('en-GB');
};

const countStatusVariant = (statusValue) => {
  if (statusValue === 'DRAFT') return 'light';
  if (statusValue === 'COUNTED') return 'primary';
  if (statusValue === 'ADJUSTED') return 'success';
  return 'secondary';
};

export const PHYSICAL_COUNT_DETAIL_CONFIG = {
  title: (record) =>
    record?.count_no ? `Count ${record.count_no}` : `Physical Count #${record?.id ?? ''}`,
  subtitle: (record) =>
    record?.warehouse_name ? `Warehouse: ${record.warehouse_name}` : 'Physical Count Details',
  fallbackUrl: '/inventory-management/stock-adjustment?tab=physical-count',
  guideId: 'physical-count/detail',
  sections: (record) => {
    const companyQuery = record?.company ? `?company_id=${record.company}` : '';

    return [
      {
        title: 'Overview Specification',
        icon: 'solar:checklist-broken',
        fields: [
          {
            label: 'Count Number',
            value: record?.count_no || '—',
            fontMonospace: true,
            copyable: Boolean(record?.count_no),
          },
          {
            label: 'Status',
            render: () => (
              <AppBadge variant={countStatusVariant(record?.status)} size="sm">
                {record?.status_display || record?.status || '—'}
              </AppBadge>
            ),
          },
          {
            label: 'Warehouse',
            render: () =>
              record?.warehouse ? (
                <Link
                  href={`/inventory-management/warehouse-management/${record.warehouse}${companyQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-inline-flex flex-column fw-semibold text-dark text-decoration-none"
                  title="Click to view Warehouse Details"
                >
                  <span>{record?.warehouse_name || '—'}</span>
                  {record?.warehouse_code && (
                    <span className="font-monospace text-primary small">
                      {record.warehouse_code}
                    </span>
                  )}
                </Link>
              ) : (
                '—'
              ),
          },
          {
            label: 'Count Date',
            value: formatDate(record?.count_date),
            fontMonospace: true,
          },
          {
            label: 'Counted By',
            render: () => (
              <span className="text-dark fs-13 fw-semibold">
                {record?.counted_by?.counted_by_name || '—'}
                {record?.counted_by?.counted_by_employee_id && (
                  <small className="text-muted ms-1 font-monospace">
                    ({record.counted_by.counted_by_employee_id})
                  </small>
                )}
              </span>
            ),
          },
          {
            label: 'Created By',
            render: () => (
              <span className="text-dark fs-13 fw-semibold">
                {record?.created_by?.created_by_name || '—'}
                {record?.created_by?.created_by_employee_id && (
                  <small className="text-muted ms-1 font-monospace">
                    ({record.created_by.created_by_employee_id})
                  </small>
                )}
                <small className="d-block text-muted fw-normal font-monospace">
                  {formatDateTime(record?.created_by?.created_at)}
                </small>
              </span>
            ),
          },
          {
            label: 'Updated By',
            render: () => (
              <span className="text-dark fs-13 fw-semibold">
                {record?.updated_by?.updated_by_name || '—'}
                {record?.updated_by?.updated_by_employee_id && (
                  <small className="text-muted ms-1 font-monospace">
                    ({record.updated_by.updated_by_employee_id})
                  </small>
                )}
                <small className="d-block text-muted fw-normal font-monospace">
                  {formatDateTime(record?.updated_by?.updated_at)}
                </small>
              </span>
            ),
          },
          {
            label: 'Remarks',
            value: record?.remarks || '—',
            colProps: { xl: 6, lg: 6, sm: 12 },
          },
        ],
      },
    ];
  },
};

export default PHYSICAL_COUNT_DETAIL_CONFIG;
