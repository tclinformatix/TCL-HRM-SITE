import Link from 'next/link';
import { AppBadge } from '@/core';
import { PRIORITY_COLORS, fmt, fmtDate } from '../../../requisition-list/utils/helper';
import { FULFILMENT_STATUS_COLORS, humanizeStatus } from '@/components/views/fulfilmentStatus';

export const REQUISITION_DETAIL_CONFIG = {
  title: (record) => record?.requisition_no || `Requisition #${record?.id ?? ''}`,
  subtitle: (record) =>
    record?.project_name ? `Project: ${record.project_name}` : 'Requisition Details',
  status: (record) => record?.requisition_status,
  status_display: (record) => record?.requisition_status_display || record?.requisition_status,
  fallbackUrl: '/requisition-management/requisition-list',
  guideId: 'requisition-list/detail',
  sections: (record) => {
    const companyId = record?.company_id || record?.company || '';
    const companyQS = companyId ? `?company=${companyId}` : '';

    return [
      {
        title: 'Overview',
        icon: 'solar:clipboard-list-broken',
        guideAnchor: 'requisition-list/detail.overview',
        fields: [
          {
            label: 'Project',
            render: () =>
              record?.project_code ? (
                <Link
                  href={`/project-management/project/${record.project_id || record.project || record.project_code}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-body-emphasis text-decoration-none"
                  style={{ whiteSpace: 'normal' }}
                  title="Click to view Project Details"
                >
                  {record.project_name && (
                    <span className="text-body-emphasis fs-13 fw-semibold">
                      {record.project_name}
                      {record.project_short_name && (
                        <small className="text-muted fw-normal"> ({record.project_short_name})</small>
                      )}
                    </span>
                  )}
                  <span className="font-monospace text-primary">{record.project_code}</span>
                </Link>
              ) : (
                <span className="text-body-emphasis fs-13 fw-semibold">
                  {record?.project_name || '—'}
                </span>
              ),
          },
          {
            label: 'Cost Center',
            render: () =>
              record?.cost_center_name ? (
                <span className="text-body-emphasis fs-13 fw-semibold">
                  {record.cost_center_name}
                  {record.cost_center_short_name && (
                    <small className="d-block text-muted fw-normal">
                      {record.cost_center_short_name}
                    </small>
                  )}
                </span>
              ) : (
                '—'
              ),
          },
          {
            label: 'Fulfilment',
            render: () => (
              <AppBadge
                variant={`soft-${FULFILMENT_STATUS_COLORS[record?.fulfilment_status] ?? 'secondary'}`}
                size="sm"
              >
                {humanizeStatus(record?.fulfilment_status, 'Not Started')}
              </AppBadge>
            ),
          },
          {
            label: 'Priority',
            render: () => (
              <AppBadge
                variant={`soft-${PRIORITY_COLORS[record?.priority] ?? 'secondary'}`}
                size="sm"
              >
                {record?.priority_display || record?.priority || '—'}
              </AppBadge>
            ),
          },
          {
            label: 'From Store',
            render: () =>
              record?.from_store_name ? (
                <Link
                  href={`/inventory-management/warehouse-management/${record.from_store}${companyQS}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-dark text-decoration-none"
                  style={{ whiteSpace: 'normal' }}
                  title="Click to view From Store Details"
                >
                  <span>{record.from_store_name}</span>
                  <span>
                    <span className="font-monospace text-primary">
                      {record.from_store_code || '—'}
                    </span>
                    {record.from_store_type && (
                      <small className="text-muted fw-normal"> · {record.from_store_type}</small>
                    )}
                  </span>
                </Link>
              ) : (
                <span className="text-muted">Vendor purchase (no store)</span>
              ),
          },
          {
            label: 'To Store',
            render: () =>
              record?.to_store_name ? (
                <Link
                  href={`/inventory-management/warehouse-management/${record.to_store}${companyQS}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-dark text-decoration-none"
                  style={{ whiteSpace: 'normal' }}
                  title="Click to view To Store Details"
                >
                  <span>{record.to_store_name}</span>
                  <span>
                    <span className="font-monospace text-primary">
                      {record.to_store_code || '—'}
                    </span>
                    {record.to_store_type && (
                      <small className="text-muted fw-normal"> · {record.to_store_type}</small>
                    )}
                  </span>
                </Link>
              ) : (
                '—'
              ),
          },
          {
            label: 'Total Amount',
            value: fmt(record?.total_amount),
            fontMonospace: true,
          },
          {
            label: 'Items / Total Qty',
            value: `${record?.line_item_count ?? 0} items · ${record?.total_quantity ?? 0}`,
            fontMonospace: true,
          },
          {
            label: 'Description',
            value: record?.description || '—',
            colProps: { xl: 6, lg: 6, sm: 12 },
          },
          {
            label: 'Remarks',
            value: record?.remarks || '—',
            colProps: { xl: 6, lg: 6, sm: 12 },
          },
          {
            label: 'Requested By',
            value: record?.requested_by_name
              ? `${record.requested_by_name}${record.requested_by ? ` (${record.requested_by})` : ''}`
              : '—',
          },
          {
            label: 'Required By',
            value: fmtDate(record?.required_by_date),
            fontMonospace: true,
          },
          {
            label: 'Expected Delivery',
            value: fmtDate(record?.expected_delivery_date),
            fontMonospace: true,
          },
          {
            label: 'Created By',
            render: () => (
              <span className="text-dark fs-13 fw-semibold">
                {`${record?.created_by_name || '—'}${record?.created_by ? ` (${record.created_by})` : ''}`}
                <small className="d-block text-muted fw-normal font-monospace">
                  {fmtDate(record?.created_at)}
                </small>
              </span>
            ),
          },
          ...(record?.submitted_by_name || record?.submitted_by
            ? [
                {
                  label: 'Submitted By',
                  render: () => (
                    <span className="text-dark fs-13 fw-semibold">
                      {`${record?.submitted_by_name || '—'}${record?.submitted_by ? ` (${record.submitted_by})` : ''}`}
                      <small className="d-block text-muted fw-normal font-monospace">
                        {fmtDate(record?.submitted_at)}
                      </small>
                    </span>
                  ),
                },
              ]
            : []),
          ...(record?.last_updated_by_name || record?.last_updated_by
            ? [
                {
                  label: 'Last Updated By',
                  render: () => (
                    <span className="text-dark fs-13 fw-semibold">
                      {`${record?.last_updated_by_name || '—'}${record?.last_updated_by ? ` (${record.last_updated_by})` : ''}`}
                      <small className="d-block text-muted fw-normal font-monospace">
                        {fmtDate(record?.last_updated_at)}
                      </small>
                    </span>
                  ),
                },
              ]
            : []),
          ...(record?.rejection_reason || record?.rejected_by
            ? [
                {
                  label: 'Rejected By',
                  render: () => (
                    <span className="text-danger fs-13 fw-semibold">
                      {`${record?.rejected_by_name || '—'}${record?.rejected_by ? ` (${record.rejected_by})` : ''}`}
                      <small className="d-block text-muted fw-normal font-monospace">
                        {fmtDate(record?.rejected_at)}
                      </small>
                    </span>
                  ),
                },
                {
                  label: 'Rejection Reason',
                  value: record?.rejection_reason || '—',
                  colProps: { xl: 6, lg: 6, sm: 12 },
                },
              ]
            : []),
        ],
      },
    ];
  },
};

export default REQUISITION_DETAIL_CONFIG;
