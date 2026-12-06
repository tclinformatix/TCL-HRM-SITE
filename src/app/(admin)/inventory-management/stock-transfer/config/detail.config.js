import Link from 'next/link';
import { AppBadge, StatusBadge } from '@/core';
import VoucherLink from '@/components/ui/VoucherLink';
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

export const STOCK_TRANSFER_DETAIL_CONFIG = {
  title: (record) =>
    record?.transfer_no ? `Transfer ${record.transfer_no}` : `Stock Transfer #${record?.id ?? ''}`,
  subtitle: (record) =>
    record?.source_warehouse_name
      ? `From: ${record.source_warehouse_name} → To: ${record.destination_warehouse_name}`
      : 'Stock Transfer Details',
  fallbackUrl: '/inventory-management/stock-transfer',
  guideId: 'stock-transfer/detail',
  sections: (record) => {
    const companyQuery = record?.company ? `?company_id=${record.company}` : '';

    return [
      {
        title: 'Overview Specification',
        icon: 'solar:transfer-horizontal-broken',
        fields: [
          {
            label: 'Transfer Number',
            value: record?.transfer_no || '—',
            fontMonospace: true,
            copyable: Boolean(record?.transfer_no),
          },
          {
            label: 'Status',
            render: () => (
              <StatusBadge value={record?.status} status_display={record?.status_display} />
            ),
          },
          {
            label: 'Source Warehouse',
            render: () =>
              record?.source_warehouse ? (
                <Link
                  href={`/inventory-management/warehouse-management/${record.source_warehouse}${companyQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-inline-flex flex-column fw-semibold text-dark text-decoration-none"
                  title="Click to view Source Warehouse Details"
                >
                  <span>{record?.source_warehouse_name || '—'}</span>
                  {record?.source_warehouse_code && (
                    <span className="font-monospace text-primary small">
                      {record.source_warehouse_code}
                    </span>
                  )}
                </Link>
              ) : (
                '—'
              ),
          },
          {
            label: 'Destination Warehouse',
            render: () =>
              record?.destination_warehouse ? (
                <Link
                  href={`/inventory-management/warehouse-management/${record.destination_warehouse}${companyQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-inline-flex flex-column fw-semibold text-dark text-decoration-none"
                  title="Click to view Destination Warehouse Details"
                >
                  <span>{record?.destination_warehouse_name || '—'}</span>
                  {record?.destination_warehouse_code && (
                    <span className="font-monospace text-primary small">
                      {record.destination_warehouse_code}
                    </span>
                  )}
                </Link>
              ) : (
                '—'
              ),
          },
          {
            label: 'Transfer Date',
            value: formatDate(record?.transfer_date),
            fontMonospace: true,
          },
          {
            label: 'Requisition',
            render: () =>
              record?.requisition ? (
                <Link
                  href={`/requisition-management/requisition-details/${record.requisition}${
                    record?.company ? `?company=${record.company}` : ''
                  }`}
                  className="text-primary fw-semibold font-monospace fs-13"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {record.requisition_no || record.requisition}
                </Link>
              ) : (
                '—'
              ),
          },
          {
            label: 'Transferred By',
            value: record?.transferred_by
              ? `${record.transferred_by.transferred_by_name} (${record.transferred_by.transferred_by_employee_id})`
              : '—',
          },
          {
            label: 'Transfer Value (Base)',
            value: formatAmount(record?.transfer_value_base),
            fontMonospace: true,
          },
          ...(record?.journal_entry
            ? [
                {
                  label: 'Accounting Voucher',
                  render: () => (
                    <VoucherLink
                      entryId={record.journal_entry}
                      docNo={record.journal_doc_no}
                      status={record.journal_entry_status}
                      href={`/accounting/voucher-details/${record.journal_entry}${
                        record?.company ? `?company=${record.company}` : ''
                      }`}
                    />
                  ),
                },
              ]
            : []),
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
          {
            label: 'Reason',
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

export default STOCK_TRANSFER_DETAIL_CONFIG;
