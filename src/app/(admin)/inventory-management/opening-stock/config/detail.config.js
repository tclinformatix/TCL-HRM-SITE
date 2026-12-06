import Link from 'next/link';
import { AppBadge, StatusBadge } from '@/core';
import { formatNumber } from '@/utils/numberFormatter';

const formatAmount = (value) =>
  value !== null && value !== undefined && value !== ''
    ? formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
    : '—';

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

export const OPENING_STOCK_DETAIL_CONFIG = {
  title: (record) =>
    record?.opening_no ? `Opening ${record.opening_no}` : `Opening Stock #${record?.id ?? ''}`,
  subtitle: (record) =>
    record?.warehouse_name ? `Warehouse: ${record.warehouse_name}` : 'Opening Stock',
  fallbackUrl: '/inventory-management/opening-stock',
  guideId: 'opening-stock/detail',
  sections: (record) => {
    const companyQuery = record?.company ? `?company_id=${record.company}` : '';

    return [
      {
        title: 'Overview Specification',
        icon: 'solar:inbox-in-broken',
        fields: [
          {
            label: 'Opening Number',
            value: record?.opening_no || '—',
            fontMonospace: true,
            copyable: Boolean(record?.opening_no),
          },
          {
            label: 'Status',
            render: () => (
              <StatusBadge value={record?.status} status_display={record?.status_display} />
            ),
          },
          {
            label: 'Opening Date',
            value: formatDate(record?.opening_date),
            fontMonospace: true,
          },
          {
            label: 'Opening Value (Base)',
            value: formatAmount(record?.opening_value_base),
            fontMonospace: true,
          },
          {
            label: 'Project',
            value: record?.warehouse_project_name || record?.warehouse_project || '—',
          },
          {
            label: 'Cost Center',
            value: record?.cost_center_name || '—',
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
                  title="View Warehouse Details"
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
            label: 'Equity Account',
            value: record?.equity_account_name || record?.equity_account || '—',
          },
          {
            label: 'Reversed',
            render: () => (
              <AppBadge variant={record?.is_reversed ? 'soft-danger' : 'soft-secondary'} size="sm">
                {record?.is_reversed ? 'Yes' : 'No'}
              </AppBadge>
            ),
          },
          ...(record?.reversal_of
            ? [
                {
                  label: 'Reversal Of',
                  value: record.reversal_of,
                  fontMonospace: true,
                },
              ]
            : []),
          ...(record?.reversal_reason
            ? [
                {
                  label: 'Reversal Reason',
                  value: record.reversal_reason,
                  colProps: { xl: 12, lg: 12, sm: 12 },
                },
              ]
            : []),
          {
            label: 'Created By',
            value: record?.created_by || '—',
          },
          {
            label: 'Created At',
            value: formatDateTime(record?.created_at),
            fontMonospace: true,
          },
          {
            label: 'Last Updated By',
            value: record?.last_updated_by || '—',
          },
          {
            label: 'Last Updated At',
            value: formatDateTime(record?.last_updated_at),
            fontMonospace: true,
          },
          ...(record?.approved_by
            ? [{ label: 'Approved By', value: record.approved_by }]
            : []),
          ...(record?.approved_at
            ? [
                {
                  label: 'Approved At',
                  value: formatDateTime(record.approved_at),
                  fontMonospace: true,
                },
              ]
            : []),
          {
            label: 'Remarks',
            value: record?.remarks || '—',
            colProps: { xl: 12, lg: 12, sm: 12 },
          },
        ],
      },
    ];
  },
};

export default OPENING_STOCK_DETAIL_CONFIG;
