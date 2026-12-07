'use client';

import React, { useMemo } from 'react';
import { AppBadge, makeCodeColumn, makeTextColumn } from '@/core';

export const useVoucherTypeTableConfig = ({ onTypeClick } = {}) => {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'code',
        label: 'Code',
        copyable: true,
      }),
      makeTextColumn({
        key: 'name',
        label: 'Name',
        weight: 'semibold',
        underlineOnHover: true,
      }),
      {
        key: 'category',
        label: 'Type',
        align: 'center',
        render: (value, record) => (
          <AppBadge
            variant="primary"
            size="sm"
            className="text-decoration-underline cursor-pointer"
            role="button"
            title="Filter vouchers by this type"
            onClick={(e) => {
              e.stopPropagation();
              onTypeClick?.(record);
            }}
          >
            {value || record?.type || 'N/A'}
          </AppBadge>
        ),
      },
      makeTextColumn({
        key: 'company_name',
        label: 'Company',
      }),
      {
        key: 'default_currency_name',
        label: 'Currency',
        align: 'center',
        render: (value) => value || '—',
      },
    ],
    [onTypeClick]
  );

  return { columns };
};

export default useVoucherTypeTableConfig;
