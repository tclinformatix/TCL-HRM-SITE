import { formatAmount, formatDateText } from '@/core';
import {
  OPEN_ITEM_KINDS,
  WRITE_OFF_REASONS,
  WRITE_OFF_STATUSES,
  labelOf,
} from '@/components/sales/salesHelpers';

export const WRITE_OFF_DETAIL_CONFIG = {
  hasDetailsPage: false,
  size: 'md',
  title: (record) => (record?.document_no ? `Write-off — ${record.document_no}` : 'Write-off Details'),
  subtitle: (record) => record?.customer_name || 'Sales Write-off',
  status: (record) => record?.status,
  status_display: (record) => labelOf(WRITE_OFF_STATUSES, record?.status),
  sections: [
    {
      title: 'Write-off Summary',
      icon: 'solar:document-text-broken',
      fields: [
        { label: 'Document No', key: 'document_no', type: 'code', md: 6 },
        {
          label: 'Write-off Date',
          key: 'write_off_date',
          value: (r) => (r?.write_off_date ? formatDateText(r.write_off_date) : '—'),
          md: 6,
        },
        { label: 'Customer', key: 'customer_name', md: 6 },
        {
          label: 'Target Item',
          key: 'target_reference',
          value: (r) => {
            const ref = r?.target_reference || '—';
            const kind = OPEN_ITEM_KINDS[r?.kind] || r?.kind;
            return kind ? `${ref} (${kind})` : ref;
          },
          md: 6,
        },
        {
          label: 'Reason',
          key: 'reason',
          type: 'badge',
          badgeBg: 'warning',
          value: (r) => labelOf(WRITE_OFF_REASONS, r?.reason),
          md: 6,
        },
        {
          label: 'Amount',
          key: 'amount',
          type: 'code',
          value: (r) => (r?.amount != null ? formatAmount(r.amount) : '—'),
          md: 6,
        },
        { label: 'Raised By', key: 'created_by', md: 6 },
        {
          label: 'Journal Voucher',
          key: 'voucher_no',
          type: 'code',
          value: (r) => r?.voucher_no || '—',
          md: 6,
        },
      ],
    },
  ],
};

export default WRITE_OFF_DETAIL_CONFIG;
