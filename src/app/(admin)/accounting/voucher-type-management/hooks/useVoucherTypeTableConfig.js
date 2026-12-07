'use client';

import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';

export const useVoucherTypeTableConfig = ({ onTypeClick } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'code',
        label: 'Code',
        copyable: true,
        render: (value) => (
          <span className="font-monospace text-secondary">{value || '—'}</span>
        ),
      },
      {
        key: 'name',
        label: 'Name',
        underlineOnHover: true,
        render: (value) => (
          <span className="fw-semibold text-dark">{value || '—'}</span>
        ),
      },
      {
        key: 'category',
        label: 'Type',
        align: 'center',
        render: (value, record) => (
          <Badge
            bg="primary"
            className="bg-opacity-10 text-primary fw-semibold text-decoration-underline cursor-pointer"
            role="button"
            title="Filter vouchers by this type"
            onClick={(e) => {
              e.stopPropagation();
              if (onTypeClick) onTypeClick(record);
            }}
          >
            {value || record?.type || 'N/A'}
          </Badge>
        ),
      },
      {
        key: 'company_name',
        label: 'Company',
      },
      {
        key: 'default_currency_name',
        label: 'Currency',
        align: 'center',
      },
    ],
    [onTypeClick]
  );

  return { columns };
};

export default useVoucherTypeTableConfig;
