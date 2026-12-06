'use client';

import { useMemo } from 'react';
import { AppBadge } from '@/core';
import { truncateText } from '@/utils/text';

/**
 * Pure column schema for Asset Sub-Category Signatory Layers (`CrudListPage`).
 */
export const useAssetSubCategorySignatoryTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'level_number',
        label: 'Level',
        align: 'center',
        width: 90,
        render: (value) => (
          <AppBadge variant="secondary" size="sm" className="font-monospace">
            {value ?? '—'}
          </AppBadge>
        ),
      },
      {
        key: 'name',
        label: 'Layer Name',
        underlineOnHover: true,
        render: (value) => <span className="fw-medium text-dark">{truncateText(value, 28)}</span>,
      },
      {
        key: 'signatory_count',
        label: 'Signatories',
        align: 'center',
        width: 110,
        render: (value) => (
          <AppBadge variant="info" size="sm" className="font-monospace">
            {value ?? 0}
          </AppBadge>
        ),
      },
      {
        key: 'category_name',
        label: 'Category',
        render: (value) => <span>{truncateText(value || '—', 24)}</span>,
      },
      {
        key: 'sub_category_name',
        label: 'Sub-Category',
        render: (value) => <span>{truncateText(value || '—', 24)}</span>,
      },
    ],
    []
  );

  return { columns };
};

export default useAssetSubCategorySignatoryTableConfig;
