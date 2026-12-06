import Link from 'next/link';
import { AppBadge, StatusBadge } from '@/core';
import VoucherLink from '@/components/ui/VoucherLink';
import { formatNumber } from '@/utils/numberFormatter';

const formatAmount = (value) =>
  value != null && !Number.isNaN(Number(value))
    ? formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
    : '—';

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-GB');
};

export const MATERIAL_ISSUE_DETAIL_CONFIG = {
  title: (record) => record?.issue_no || `Material Issue #${record?.id ?? ''}`,
  subtitle: (record) =>
    record?.warehouse_name ? `Warehouse: ${record.warehouse_name}` : 'Material Issue Details',
  fallbackUrl: '/inventory-management/material-issue',
  guideId: 'material-issue/detail',
  sections: (record) => {
    const companyId = record?.company || '';
    const companyQS = companyId ? `?company_id=${companyId}` : '';

    return [
      {
        title: 'Overview Specification',
        icon: 'solar:export-broken',
        fields: [
          {
            label: 'Issue Number',
            value: record?.issue_no || '—',
            fontMonospace: true,
            copyable: Boolean(record?.issue_no),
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
                  href={`/inventory-management/warehouse-management/${record.warehouse}${companyQS}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-inline-flex flex-column fw-semibold text-dark text-decoration-none"
                >
                  <span>{record?.warehouse_name || '—'}</span>
                  <span className="font-monospace text-primary small">
                    {record?.warehouse_code || '—'}
                  </span>
                </Link>
              ) : (
                '—'
              ),
          },
          {
            label: 'Project',
            render: () =>
              record?.project ? (
                <Link
                  href={`/project-management/project/${record.project}${companyQS}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-inline-flex flex-column fw-semibold text-dark text-decoration-none"
                >
                  <span>{record?.project_name || '—'}</span>
                  <span className="font-monospace text-primary small">{record.project}</span>
                </Link>
              ) : (
                '—'
              ),
          },
          {
            label: 'Cost Center',
            value: record?.cost_center_name || '—',
          },
          {
            label: 'Requisition',
            render: () =>
              record?.requisition ? (
                <Link
                  href={`/requisition-management/requisition-details/${record.requisition}?from=material-issue&issueId=${record.id}${companyId ? `&company=${companyId}` : ''}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary fw-semibold font-monospace fs-13"
                >
                  {record.requisition_no || record.requisition}
                </Link>
              ) : (
                '—'
              ),
          },
          {
            label: 'Source GRN',
            render: () =>
              record?.source_grn ? (
                <Link
                  href={`/inventory-management/manage-meterials-received/${record.source_grn}${companyQS}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary fw-semibold font-monospace fs-13"
                >
                  {record.source_grn_no || record.source_grn}
                </Link>
              ) : (
                '—'
              ),
          },
          {
            label: 'Purchase Order',
            render: () =>
              record?.purchase_order ? (
                <Link
                  href={`/procurement-management/purchase-order/${record.purchase_order}${companyQS}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary fw-semibold font-monospace fs-13"
                >
                  {record.purchase_order_no || record.purchase_order}
                </Link>
              ) : (
                '—'
              ),
          },
          {
            label: 'Issue Date',
            value: formatDate(record?.issue_date),
            fontMonospace: true,
          },
          {
            label: 'Issued By',
            value: record?.issued_by || '—',
          },
          {
            label: 'Total Consumed Value',
            value: formatAmount(record?.issue_value_base),
            fontMonospace: true,
          },
          {
            label: 'Reversed',
            render: () => (
              <AppBadge variant={record?.is_reversed ? 'soft-danger' : 'soft-secondary'} size="sm">
                {record?.is_reversed ? 'Yes' : 'No'}
              </AppBadge>
            ),
          },
          ...(record?.approved_by
            ? [{ label: 'Approved By', value: record.approved_by }]
            : []),
          ...(record?.approved_at
            ? [
                {
                  label: 'Approved At',
                  value: formatDate(record.approved_at),
                  fontMonospace: true,
                },
              ]
            : []),
          ...(record?.journal_entry
            ? [
                {
                  label: 'Accounting Voucher',
                  render: () => (
                    <VoucherLink
                      entryId={record.journal_entry}
                      docNo={record.journal_doc_no}
                      status={record.journal_entry_status}
                      href={`/accounting/voucher-details/${record.journal_entry}?from=material-issue&issueId=${record.id}${companyId ? `&company=${companyId}` : ''}`}
                    />
                  ),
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
            label: 'Purpose',
            value: record?.purpose || '—',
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

export default MATERIAL_ISSUE_DETAIL_CONFIG;
