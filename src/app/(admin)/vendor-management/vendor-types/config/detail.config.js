import React from 'react';
import { formatDateText } from '@/core';

export const VENDOR_TYPE_DETAIL_CONFIG = {
  hasDetailsPage: false,
  title: (record) => (record?.name ? `${record.name}` : 'Vendor Type Details'),
  subtitle: (record) => (record?.code ? `Code: ${record.code}` : 'Vendor Type'),
  status: (record) => (record?.is_active !== false ? 'ACTIVE' : 'INACTIVE'),
  sections: [
    {
      title: 'Vendor Type Information',
      icon: 'solar:tag-broken',
      fields: [
        { label: 'Code', key: 'code', type: 'code' },
        { label: 'Name', key: 'name' },
        {
          label: 'Type Scope',
          key: 'is_system',
          type: 'badge',
          badgeBg: 'info',
          value: (r) => (r?.is_system ? 'System Default' : 'Custom'),
        },
        {
          label: 'Active',
          key: 'is_active',
          type: 'badge',
          badgeBg: 'primary',
          value: (r) => (r?.is_active !== false ? 'Yes' : 'No'),
        },
        {
          label: 'Created',
          key: 'created_at',
          value: (r) => formatDateText(r?.created_at, '—'),
        },
        {
          label: 'Description',
          key: 'description',
          type: 'textBlock',
          xl: 12,
          lg: 12,
          sm: 12,
        },
      ],
    },
  ],
};

export default VENDOR_TYPE_DETAIL_CONFIG;
