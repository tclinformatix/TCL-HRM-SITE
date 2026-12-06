import Link from 'next/link';
import { AppBadge, StatusBadge } from '@/core';
import VoucherLink from '@/components/ui/VoucherLink';

const formatMoney = (value) =>
  value != null && !Number.isNaN(Number(value))
    ? Number(value).toLocaleString('en-US', {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
      })
    : '—';

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-GB');
};

export const GRN_DETAIL_CONFIG = {
  title: (record) => record?.grn_no || 'Materials Received',
  subtitle: (record) => {
    const isEmployeeSettled = record?.settlement_mode === 'EMPLOYEE';
    const shopChallans = record?.challans || [];
    if (isEmployeeSettled) {
      return (
        [
          record?.settlement_employee_name ? `Purchased by: ${record.settlement_employee_name}` : null,
          shopChallans.length
            ? `${shopChallans.length} shop bill${shopChallans.length === 1 ? '' : 's'}`
            : null,
        ]
          .filter(Boolean)
          .join(' · ') || 'Materials Received'
      );
    }
    return record?.challan_no ? `Challan: ${record.challan_no}` : 'Materials Received';
  },
  fallbackUrl: '/inventory-management/manage-meterials-received',
  guideId: 'manage-meterials-received/detail',
  sections: (record) => {
    const companyId = record?.company_id || record?.company || '';
    const companyQS = companyId ? `?company_id=${companyId}` : '';
    const isEmployeeSettled = record?.settlement_mode === 'EMPLOYEE';
    const isGeneralReceipt = record?.source_type === 'REQUISITION_GENERAL';
    const shopChallans = record?.challans || [];

    const displayCurrency =
      typeof record?.transport_cost_currency === 'object' && record?.transport_cost_currency
        ? record.transport_cost_currency.code || record.transport_cost_currency.name || '—'
        : record?.transport_cost_currency_code || record?.transport_cost_currency || '—';

    return [
      {
        title: 'Materials Received Overview',
        icon: 'solar:box-broken',
        fields: [
          {
            label: 'GRN Number',
            value: record?.grn_no || '—',
            fontMonospace: true,
            copyable: Boolean(record?.grn_no),
          },
          {
            label: 'Status',
            render: () => (
              <StatusBadge value={record?.status} status_display={record?.status_display} />
            ),
          },
          {
            label: 'Source',
            value: isGeneralReceipt ? 'General Items from Requisition' : 'Purchase Order',
          },
          ...(isGeneralReceipt
            ? [
                {
                  label: 'Requisition',
                  render: () =>
                    record?.requisition ? (
                      <Link
                        href={`/requisition-management/requisition-details/${record.requisition}${companyQS}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-monospace text-primary fw-semibold fs-13"
                      >
                        {record?.requisition_no || '—'}
                      </Link>
                    ) : (
                      '—'
                    ),
                },
              ]
            : [
                {
                  label: 'Purchase Order',
                  render: () => {
                    const poId = record?.po || record?.purchase_order || record?.po_id;
                    return poId ? (
                      <Link
                        href={`/procurement-management/purchase-order/${poId}${companyQS}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-monospace text-primary fw-semibold fs-13"
                      >
                        {record?.po_no || '—'}
                      </Link>
                    ) : (
                      '—'
                    );
                  },
                },
                {
                  label: isEmployeeSettled ? 'Shops' : 'Supplier',
                  value: record?.supplier_name || '—',
                },
                ...(isEmployeeSettled
                  ? [
                      {
                        label: 'Purchased by',
                        value: record?.settlement_employee_name || '—',
                      },
                    ]
                  : []),
                ...(record?.po_requisition_detail
                  ? [
                      {
                        label: 'Tagged Requisition',
                        render: () => (
                          <div>
                            <Link
                              href={`/requisition-management/requisition-details/${record.po_requisition_detail.requisition_id}${companyQS}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-monospace text-primary fw-semibold fs-13"
                            >
                              {record.po_requisition_detail.requisition_no || '—'}
                            </Link>
                            {record.po_requisition_detail.requisition_date && (
                              <small className="d-block text-muted fs-12">
                                {formatDate(record.po_requisition_detail.requisition_date)}
                              </small>
                            )}
                          </div>
                        ),
                      },
                    ]
                  : []),
              ]),
          {
            label: 'Warehouse',
            render: () => {
              const whId = record?.warehouse_pk || record?.warehouse;
              return whId ? (
                <Link
                  href={`/inventory-management/warehouse-management/${whId}${companyQS}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-inline-flex flex-column fw-semibold text-dark text-decoration-none"
                >
                  <span>{record?.warehouse_name || '—'}</span>
                  {record?.warehouse_code && (
                    <small className="font-monospace text-primary">{record.warehouse_code}</small>
                  )}
                </Link>
              ) : (
                '—'
              );
            },
          },
          isEmployeeSettled
            ? {
                label: 'Shop bills',
                render: () =>
                  shopChallans.length === 0 ? (
                    <span className="text-muted">—</span>
                  ) : (
                    <span className="d-flex flex-column gap-1">
                      {shopChallans.map((row) => (
                        <span key={row.id} className="fs-13">
                          <span className="text-dark fw-medium">{row.shop}</span>
                          <span className="text-muted font-monospace ms-1">
                            {row.document_no || 'No challan'}
                          </span>
                        </span>
                      ))}
                    </span>
                  ),
              }
            : {
                label: 'Challan Number',
                value: record?.challan_no || '—',
                fontMonospace: true,
              },
          {
            label: 'Receive Date',
            value: formatDate(record?.receive_date),
            fontMonospace: true,
          },
          {
            label: 'Transport Cost Currency',
            value: displayCurrency,
          },
          {
            label: 'Exchange Rate',
            value: record?.transport_cost_exchange_rate ?? '—',
            fontMonospace: true,
          },
          {
            label: 'Total Transport Cost',
            value: record?.total_transport_cost ?? '—',
            fontMonospace: true,
          },
          {
            label: 'Total Transport Cost (Base)',
            value: formatMoney(record?.total_transport_cost_base),
            fontMonospace: true,
          },
          {
            label: 'Total Load/Unload Cost',
            value: record?.total_load_unload_cost ?? '—',
            fontMonospace: true,
          },
          {
            label: 'Total Load/Unload Cost (Base)',
            value: formatMoney(record?.total_load_unload_cost_base),
            fontMonospace: true,
          },
          ...(record?.po_adjustments?.length > 0
            ? [
                {
                  label: 'PO Charges & Deductions',
                  colProps: { xl: 6, lg: 8, sm: 12 },
                  render: () => (
                    <div className="d-flex flex-column gap-1 fs-12">
                      {record.po_adjustments.map((adj) => (
                        <span key={adj.id}>
                          <span
                            className={`font-monospace fw-semibold ${
                              adj.direction === 'DEDUCT' ? 'text-danger' : 'text-success'
                            }`}
                          >
                            {adj.direction === 'DEDUCT' ? '−' : '+'} {formatMoney(adj.amount)}
                          </span>{' '}
                          {adj.name}{' '}
                          <span className="text-muted">
                            {adj.in_item_cost
                              ? '· shared into line stock cost'
                              : '· not in stock cost (booked on the bill)'}
                          </span>
                        </span>
                      ))}
                      <span className="text-muted" style={{ fontSize: '0.68rem' }}>
                        Already on the purchase order — enter only third-party costs as transport /
                        load-unload here.
                      </span>
                    </div>
                  ),
                },
              ]
            : []),
          {
            label: 'GRN Value (Base)',
            render: () => (
              <span className="text-primary fw-semibold font-monospace">
                {formatMoney(record?.grn_value_base)}
              </span>
            ),
          },
          {
            label: 'Landed Cost Summary',
            value:
              record?.landed_cost_summary != null &&
              !Number.isNaN(Number(record.landed_cost_summary))
                ? formatMoney(record.landed_cost_summary)
                : record?.landed_cost_summary || '—',
            fontMonospace: true,
          },
          ...(!isGeneralReceipt
            ? [
                {
                  label: 'Payable Status',
                  value: record?.payable_status || '—',
                  fontMonospace: true,
                },
                {
                  label: 'Payable Total',
                  value: record?.payable_total ?? '—',
                  fontMonospace: true,
                },
              ]
            : []),
          {
            label: 'Accounting Voucher',
            render: () => (
              <VoucherLink
                entryId={record?.journal_entry}
                docNo={record?.journal_doc_no}
                status={record?.journal_entry_status}
                company={companyId}
              />
            ),
          },
          {
            label: 'Received By',
            value: record?.received_by_name || '—',
            fontMonospace: true,
          },
          {
            label: 'Reversed',
            render: () => (
              <AppBadge
                variant={record?.is_reversed ? 'soft-danger' : 'soft-secondary'}
                size="sm"
              >
                {record?.is_reversed ? 'Yes' : 'No'}
              </AppBadge>
            ),
          },
          ...(record?.is_reversed
            ? [
                {
                  label: 'Reversal Reference',
                  value: record?.reversal_of_grn_no || record?.reversal_reason || '—',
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

export default GRN_DETAIL_CONFIG;
