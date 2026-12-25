import { smartHumanizeLabel } from '@/core';

export const SERIAL_DETAIL_CONFIG = {
  hasDetailsPage: false,
  size: 'md',
  title: (record) => (record?.serial_no ? `Serial — ${record.serial_no}` : 'Serial Details'),
  subtitle: (record) => {
    const code = record?.item_code || record?.item_sku;
    if (code && record?.item_name) return `${code} — ${record.item_name}`;
    return code || record?.item_name || 'Inventory Serial Number';
  },
  sections: [
    {
      title: 'Serial Details',
      icon: 'solar:qr-code-broken',
      fields: [
        { label: 'Serial Number', key: 'serial_no', type: 'code', md: 6 },
        {
          label: 'Lifecycle Status',
          key: 'status',
          type: 'badge',
          badgeBg: 'info',
          value: (r) =>
            r?.status_display || (r?.status ? smartHumanizeLabel(String(r.status)) : '—'),
          md: 6,
        },
        {
          label: 'Item Code / SKU',
          key: 'item_code',
          type: 'code',
          value: (r) => r?.item_code || r?.item_sku || '—',
          md: 6,
        },
        { label: 'Item Name', key: 'item_name', md: 6 },
        {
          label: 'Active State',
          key: 'is_active',
          type: 'status',
          value: (r) => (r?.is_active ? 'Active' : 'Inactive'),
          md: 6,
        },
      ],
    },
  ],
};

export default SERIAL_DETAIL_CONFIG;
