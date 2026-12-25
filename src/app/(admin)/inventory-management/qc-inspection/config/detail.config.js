import Link from 'next/link';
import { StatusBadge } from '@/core';

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-GB');
};

export const QC_INSPECTION_DETAIL_CONFIG = {
  title: (record) => record?.qc_no || `QC Inspection #${record?.id ?? ''}`,
  subtitle: (record) => (record?.grn_no ? `GRN: ${record.grn_no}` : 'QC Inspection Details'),
  fallbackUrl: '/inventory-management/qc-inspection',
  guideId: 'qc-inspection/detail',
  sections: (record) => {
    const companyId = record?.company_id || record?.company || '';
    const companyQS = companyId ? `?company_id=${companyId}` : '';

    return [
      {
        title: 'QC Inspection Overview',
        icon: 'solar:shield-check-broken',
        fields: [
          {
            label: 'QC Number',
            value: record?.qc_no || '—',
            fontMonospace: true,
            copyable: Boolean(record?.qc_no),
          },
          {
            label: 'Status',
            render: () => (
              <StatusBadge value={record?.status} status_display={record?.status_display} />
            ),
          },
          {
            label: 'Inspection Type',
            value: record?.inspection_type_display || record?.inspection_type || '—',
          },
          {
            label: 'GRN Number',
            render: () =>
              record?.grn ? (
                <Link
                  href={`/inventory-management/manage-meterials-received/${record.grn}${companyQS}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary fw-semibold font-monospace fs-13 text-decoration-none"
                >
                  {record?.grn_no || '—'}
                </Link>
              ) : (
                <span className="font-monospace fw-semibold text-dark">
                  {record?.grn_no || '—'}
                </span>
              ),
          },
          {
            label: 'Supplier',
            value: record?.supplier_name || '—',
          },
          {
            label: 'Warehouse',
            render: () =>
              record?.warehouse ? (
                <Link
                  href={`/inventory-management/warehouse-management/${record.warehouse_id || record.warehouse}${companyQS}`}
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
                record?.warehouse_name || '—'
              ),
          },
          {
            label: 'Inspected By',
            value: record?.inspected_by_name
              ? `${record.inspected_by_name}${record?.inspected_by ? ` (${record.inspected_by})` : ''}`
              : '—',
          },
          {
            label: 'Inspected At',
            value: formatDate(record?.inspected_at),
            fontMonospace: true,
          },
          ...(record?.approved_by_name
            ? [{ label: 'Approved By', value: record.approved_by_name }]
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
          {
            label: 'Overall Remarks',
            value: record?.overall_remarks || '—',
            colProps: { xl: 12, lg: 12, sm: 12 },
          },
        ],
      },
    ];
  },
};

export default QC_INSPECTION_DETAIL_CONFIG;
