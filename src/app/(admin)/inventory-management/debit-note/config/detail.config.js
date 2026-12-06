import { StatusBadge } from '@/core';
import IntercompanyLinkField from '@/components/sales/IntercompanyLinkField';
import VoucherLink from '@/components/ui/VoucherLink';
import { formatNumber } from '@/utils/numberFormatter';

const formatAmount = (value) =>
  value != null
    ? formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
    : '—';

export const DEBIT_NOTE_DETAIL_CONFIG = {
  title: (record) => record?.debit_note_no || `Debit Note #${record?.id ?? ''}`,
  subtitle: (record) => (record?.grn_no ? `GRN: ${record.grn_no}` : 'Debit Note Details'),
  fallbackUrl: '/inventory-management/qc-inspection?tab=debit-note',
  guideId: 'debit-note/detail',
  sections: (record) => [
    {
      title: 'Debit Note Overview',
      icon: 'solar:document-text-broken',
      fields: [
        {
          label: 'Debit Note No',
          value: record?.debit_note_no || '—',
          fontMonospace: true,
          copyable: Boolean(record?.debit_note_no),
          colProps: { xl: 3, lg: 4, sm: 6 },
        },
        {
          label: 'Status',
          colProps: { xl: 3, lg: 4, sm: 6 },
          render: () => (
            <StatusBadge value={record?.status} status_display={record?.status_display} />
          ),
        },
        {
          label: 'Reason Type',
          value: record?.reason_type_display || record?.reason_type || '—',
          colProps: { xl: 3, lg: 4, sm: 6 },
        },
        {
          label: 'GRN No',
          value: record?.grn_no || '—',
          fontMonospace: true,
          colProps: { xl: 3, lg: 4, sm: 6 },
        },
        {
          label: 'QC No',
          value: record?.qc_no || '—',
          fontMonospace: true,
          colProps: { xl: 3, lg: 4, sm: 6 },
        },
        {
          label: 'Supplier',
          value: record?.supplier_name || '—',
          colProps: { xl: 3, lg: 4, sm: 6 },
        },
        ...(record?.intercompany
          ? [
              {
                label: 'Intercompany',
                colProps: { xl: 6, lg: 8, sm: 12 },
                render: () => <IntercompanyLinkField summary={record.intercompany} bare />,
              },
            ]
          : []),
        {
          label: 'Gross Amount',
          value: formatAmount(record?.gross_amount),
          fontMonospace: true,
          colProps: { xl: 3, lg: 4, sm: 6 },
        },
        {
          label: 'Tax Amount',
          value: formatAmount(record?.tax_amount),
          fontMonospace: true,
          colProps: { xl: 3, lg: 4, sm: 6 },
        },
        {
          label: 'Total Amount',
          value: formatAmount(record?.total_amount),
          fontMonospace: true,
          colProps: { xl: 3, lg: 4, sm: 6 },
        },
        {
          label: 'Total Amount (Base)',
          value: formatAmount(record?.total_amount_base),
          fontMonospace: true,
          colProps: { xl: 3, lg: 4, sm: 6 },
        },
        {
          label: 'Exchange Rate',
          value: record?.exchange_rate ?? '—',
          fontMonospace: true,
          colProps: { xl: 3, lg: 4, sm: 6 },
        },
        {
          label: 'Accounting Voucher',
          colProps: { xl: 3, lg: 4, sm: 6 },
          render: () => (
            <VoucherLink
              entryId={record?.journal_entry}
              docNo={record?.journal_doc_no}
              status={record?.journal_entry_status}
              company={record?.company}
            />
          ),
        },
        {
          label: 'Remarks',
          value: record?.remarks || '—',
          colProps: { xl: 12, lg: 12, sm: 12 },
        },
        ...(record?.rejection_reason
          ? [
              {
                label: 'Rejection Reason',
                value: record.rejection_reason,
                colProps: { xl: 12, lg: 12, sm: 12 },
              },
            ]
          : []),
      ],
    },
  ],
};

export default DEBIT_NOTE_DETAIL_CONFIG;
