import { formatDateText } from '@/core';

export const BATCH_DETAIL_CONFIG = {
  hasDetailsPage: false,
  size: 'md',
  title: (record) => (record?.batch_number ? `Batch — ${record.batch_number}` : 'Batch Details'),
  subtitle: (record) =>
    record?.item_sku
      ? `${record.item_sku}${record?.item_name ? ` — ${record.item_name}` : ''}`
      : record?.item_name || 'Inventory Batch',
  sections: [
    {
      title: 'Batch Details',
      icon: 'solar:box-minimalistic-broken',
      fields: [
        { label: 'Batch Number', key: 'batch_number', type: 'code', md: 6 },
        {
          label: 'Status',
          key: 'is_active',
          type: 'status',
          value: (r) => (r?.is_active ? 'Active' : 'Inactive'),
          md: 6,
        },
        { label: 'Item Code / SKU', key: 'item_sku', type: 'code', md: 6 },
        { label: 'Item Name', key: 'item_name', md: 6 },
        {
          label: 'Manufacture Date',
          key: 'manufacture_date',
          value: (r) => (r?.manufacture_date ? formatDateText(r.manufacture_date) : '—'),
          md: 6,
        },
        {
          label: 'Expiry Date',
          key: 'expiry_date',
          value: (r) => (r?.expiry_date ? formatDateText(r.expiry_date) : '—'),
          md: 6,
        },
      ],
    },
  ],
};

export default BATCH_DETAIL_CONFIG;
