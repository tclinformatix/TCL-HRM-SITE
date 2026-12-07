import { Table } from 'react-bootstrap';
import { formatAmount } from '@/core';
import { unwrapUtilsList } from '../../_shared/accountingApiUtils';

const EFT_STATUS_DISPLAY = {
  GENERATED: 'Generated',
  TRANSMITTED: 'Transmitted',
  ACKED: 'Acknowledged',
  SETTLED: 'Settled',
  REJECTED: 'Rejected',
};

export const EFT_DETAIL_CONFIG = {
  hasDetailsPage: false,
  fetchDetail: true,
  size: 'lg',
  title: (record) => (record?.file_ref ? `EFT — ${record.file_ref}` : 'EFT Instruction Details'),
  subtitle: (record) =>
    record?.channel
      ? `${record.channel}${record?.file_format ? ` · ${record.file_format}` : ''}`
      : 'Electronic Funds Transfer',
  status: (record) => record?.status,
  status_display: (record) => EFT_STATUS_DISPLAY[record?.status] || record?.status,
  sections: [
    {
      title: 'Instruction Summary',
      icon: 'solar:card-transfer-broken',
      fields: [
        { label: 'File Ref', key: 'file_ref', type: 'code', md: 6 },
        { label: 'Total Amount', key: 'total_amount', type: 'code', value: (r) => formatAmount(r?.total_amount), md: 6 },
        { label: 'Channel', key: 'channel', type: 'badge', badgeBg: 'secondary', md: 4 },
        { label: 'File Format', key: 'file_format', md: 4 },
        { label: 'Items Count', key: 'item_count', type: 'code', md: 4 },
        { label: 'Settlement Ref', key: 'settlement_ref', value: (r) => r?.settlement_ref || '—', md: 6 },
        { label: 'Rejection Reason', key: 'rejection_reason', value: (r) => r?.rejection_reason || '—', md: 6 },
      ],
    },
    {
      title: 'Payment Items',
      icon: 'solar:bill-list-broken',
      hideIfEmpty: false,
      children: ({ record }) => {
        const items = unwrapUtilsList(record?.items);
        if (items.length === 0) {
          return <div className="text-muted fs-13 fst-italic">No payment items attached.</div>;
        }
        return (
          <Table size="sm" bordered className="align-middle mb-0 fs-13">
            <thead className="table-light">
              <tr>
                <th>Payment</th>
                <th className="text-end">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id || it.payment}>
                  <td className="font-monospace">{it.payment_no || it.payment}</td>
                  <td className="text-end font-monospace">{formatAmount(it.amount)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        );
      },
    },
    {
      title: 'Generated File',
      icon: 'solar:file-text-broken',
      hideIfEmpty: true,
      children: ({ record }) =>
        record?.generated_content ? (
          <pre
            className="bg-light p-2 rounded small mb-0"
            style={{ maxHeight: 220, overflow: 'auto' }}
          >
            {record.generated_content}
          </pre>
        ) : null,
    },
  ],
};

export default EFT_DETAIL_CONFIG;
