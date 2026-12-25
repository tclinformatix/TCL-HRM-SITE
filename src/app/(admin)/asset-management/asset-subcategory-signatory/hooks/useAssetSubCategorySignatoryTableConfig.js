'use client';

import { useMemo } from 'react';
import { defineColumn, makeBadgeColumn } from '@/core';
import { truncateText } from '@/utils/text';

/**
 * Pure column schema for Asset Sub-Category Signatory Layers (`CrudListPage`).
 */
export const useAssetSubCategorySignatoryTableConfig = () => {
  const columns = useMemo(
    () => [
      makeBadgeColumn({
        key: 'level_number',
        label: 'Level',
        align: 'center',
        width: 90,
        variant: 'secondary',
        badgeClassName: 'font-monospace',
      }),
      defineColumn({
        key: 'name',
        label: 'Layer Name',
        underlineOnHover: true,
        render: (value) => <span className="fw-medium text-dark">{truncateText(value, 28)}</span>,
      }),
      makeBadgeColumn({
        key: 'signatory_count',
        label: 'Signatories',
        align: 'center',
        width: 110,
        variant: 'info',
        badgeClassName: 'font-monospace',
        getValue: (row) => row?.signatory_count ?? 0,
      }),
      defineColumn({
        key: 'category_name',
        label: 'Category',
        render: (value) => <span>{truncateText(value || '—', 24)}</span>,
      }),
      defineColumn({
        key: 'sub_category_name',
        label: 'Sub-Category',
        render: (value) => <span>{truncateText(value || '—', 24)}</span>,
      }),
    ],
    []
  );

  return { columns };
};

export default useAssetSubCategorySignatoryTableConfig;
