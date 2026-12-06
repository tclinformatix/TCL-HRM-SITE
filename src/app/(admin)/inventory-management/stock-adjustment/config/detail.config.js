import Link from 'next/link';
import { AppBadge, StatusBadge } from '@/core';
import VoucherLink from '@/components/ui/VoucherLink';
import { formatNumber } from '@/utils/numberFormatter';
import { reasonVariant } from '../hooks/useStockAdjustmentTableConfig';

const formatAmount = (value) =>
  value !== null && value !== undefined && value !== ''
    ? formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
    : '—';

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-GB');
};

export const STOCK_ADJUSTMENT_DETAIL_CONFIG = {
  title: (record) =>
    record?.adjustment_no
      ? `Adjustment ${record.adjustment_no}`
      : `Stock Adjustment #${record?.id ?? ''}`,
  subtitle: (record) =>
    record?.warehouse_name ? `Warehouse: ${record.warehouse_name}` : 'Stock Adjustment Details',
  fallbackUrl: '/inventory-management/stock-adjustment?tab=adjustment',
  guideId: 'stock-adjustment/detail',
  sections: (record) => {
    const companyQuery = record?.company ? `?company_id=${record.company}` : '';

    return [
      {
        title: 'Overview Specification',
        icon: 'solar:tuning-2-broken',
        fields: [
          {
            label: 'Adjustment Number',
            value: record?.adjustment_no || '—',
            fontMonospace: true,
            copyable: Boolean(record?.adjustment_no),
          },
          {
            label: 'Status',
            render: () => (
              <StatusBadge value={record?.status} status_display={record?.status_display} />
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
            label: 'Reason Category',
            render: () => (
              <AppBadge variant={reasonVariant(record?.reason_code)} size="sm">
                {record?.reason_code_display || record?.reason_code || '—'}
              </AppBadge>
            ),
          },
          {
            label: 'Cost Center',
            value: record?.cost_center_name || '—',
          },
          {
            label: 'Adjustment Date',
            value: formatDate(record?.adjustment_date),
            fontMonospace: true,
          },
          {
            label: 'Adjusted By',
            value: record?.adjusted_by || '—',
          },
          {
            label: 'Net Value (Base)',
            value: formatAmount(record?.adjustment_value_base),
            fontMonospace: true,
          },
          ...(record?.approved_by ? [{ label: 'Approved By', value: record.approved_by }] : []),
          ...(record?.approved_at
            ? [
                {
                  label: 'Approved At',
                  value: formatDate(record.approved_at),
                  fontMonospace: true,
                },
              ]
            : []),
          ...(record?.rejected_by ? [{ label: 'Rejected By', value: record.rejected_by }] : []),
          ...(record?.rejected_at
            ? [
                {
                  label: 'Rejected At',
                  value: formatDate(record.rejected_at),
                  fontMonospace: true,
                },
              ]
            : []),
          ...(record?.rejection_reason
            ? [{ label: 'Rejection Reason', value: record.rejection_reason }]
            : []),
          {
            label: 'Reversed',
            render: () => (
              <AppBadge variant={record?.is_reversed ? 'soft-danger' : 'soft-secondary'} size="sm">
                {record?.is_reversed ? 'Yes' : 'No'}
              </AppBadge>
            ),
          },
          ...(record?.reversal_of
            ? [{ label: 'Reversal Of', value: record.reversal_of, fontMonospace: true }]
            : []),
          ...(record?.journal_entry
            ? [
                {
                  label: 'Accounting Voucher',
                  render: () => (
                    <VoucherLink
                      entryId={record.journal_entry}
                      docNo={record.journal_doc_no || record.journal_entry_no}
                      status={record.journal_entry_status}
                      company={record.company}
                    />
                  ),
                },
              ]
            : []),
          ...(record?.resolved_accounts?.length > 0
            ? [
                {
                  label: 'Gain / Loss Account',
                  colProps: { xl: 6, lg: 6, sm: 12 },
                  render: () => (
                    <div className="d-flex flex-column gap-1">
                      {record.resolved_accounts.map((row) => (
                        <div key={row.item_category} className="fs-13">
                          <span className="text-muted">{row.item_category}: </span>
                          {row.account_code ? (
                            <>
                              <span className="font-monospace text-dark fw-semibold">
                                {row.account_code} — {row.account_name}
                              </span>
                              <span className="text-muted fs-11 ms-1">
                                {row.source === 'reason_mapping'
                                  ? '(from reason mapping)'
                                  : '(item category default)'}
                              </span>
                            </>
                          ) : (
                            <span className="text-danger fw-semibold">
                              Not configured — approval will fail
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ),
                },
              ]
            : []),
          {
            label: 'Reason Details',
            value: record?.reason || '—',
            colProps: { xl: 6, lg: 6, sm: 12 },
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

export default STOCK_ADJUSTMENT_DETAIL_CONFIG;
