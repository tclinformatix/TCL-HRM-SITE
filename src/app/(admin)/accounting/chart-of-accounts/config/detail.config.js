import React from 'react';
import { StatusBadge } from '@/core';
import { ACCOUNT_TYPE_COLORS } from './form.config';

export const ACCOUNT_DETAIL_CONFIG = {
  title: (record) => (record?.name ? `${record.code ? `${record.code} — ` : ''}${record.name}` : 'Account Details'),
  subtitle: (record) => record?.account_type || '',
  icon: 'solar:folder-open-broken',
  sections: [
    {
      title: 'Account Information',
      icon: 'solar:document-text-broken',
      fields: [
        {
          label: 'Account Code',
          key: 'code',
          render: (val) => (val ? <code className="fw-semibold text-primary">{val}</code> : '—'),
        },
        {
          label: 'Account Name',
          key: 'name',
        },
        {
          label: 'Account Type',
          key: 'account_type',
          render: (val) => (
            <StatusBadge
              value={val}
              variant={ACCOUNT_TYPE_COLORS[val] || 'secondary'}
              status_display={val || 'N/A'}
            />
          ),
        },
        {
          label: 'Normal Balance',
          key: 'normal_balance',
          render: (val) => (
            <StatusBadge
              value={val}
              variant={val === 'DEBIT' ? 'info' : 'warning'}
              status_display={val === 'DEBIT' ? 'Debit (DR)' : val === 'CREDIT' ? 'Credit (CR)' : val || '—'}
            />
          ),
        },
        {
          label: 'Status',
          key: 'is_active',
          render: (val) => (
            <StatusBadge
              value={val ? 'active' : 'inactive'}
              status_display={val ? 'Active' : 'Inactive'}
              variant={val ? 'success' : 'danger'}
            />
          ),
        },
        {
          label: 'Parent Account',
          key: 'parent_name',
          render: (val) => val || 'Root Account',
        },
        {
          label: 'COA Entity Type',
          key: 'coa_entity_type',
          hidden: (rec) => !rec?.coa_entity_id,
        },
        {
          label: 'COA Entity',
          key: 'coa_entity_name',
          hidden: (rec) => !rec?.coa_entity_id,
          render: (val, rec) => val || rec?.coa_entity_id || '—',
        },
        {
          label: 'Description',
          key: 'description',
          colSpan: 2,
          render: (val) => val || '—',
        },
      ],
    },
  ],
};

export default ACCOUNT_DETAIL_CONFIG;
