'use client';

import { useMemo } from 'react';
import { AppBadge, makeCodeColumn } from '@/core';
import { truncateText } from '@/utils/text';

/**
 * Pure column schema for Asset Sub-Categories (`CrudListPage` & category detail tab).
 */
export const useAssetSubCategoryTableConfig = ({ company = '', router } = {}) => {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'code_prefix',
        label: 'Code',
        width: 120,
      }),
      {
        key: 'name',
        label: 'Sub-Category Name',
        underlineOnHover: true,
        render: (value) => <span className="fw-medium text-dark">{truncateText(value, 28)}</span>,
      },
      {
        key: 'category_name',
        label: 'Category',
        render: (value, row) => (
          <span>{truncateText(row?.category_name || value || '—', 24)}</span>
        ),
      },
      {
        key: 'asset_count',
        label: 'Assets',
        align: 'center',
        render: (val, row) => {
          const count = Number(val ?? 0);
          const isClickable = count > 0 && Boolean(router);
          return (
            <span
              role={isClickable ? 'button' : undefined}
              onClick={(e) => {
                if (!isClickable) return;
                e.stopPropagation();
                const catId = row.category || row.category_id || '';
                router.push(
                  `/asset-management/asset?page=1&page_size=20&company=${company}&category_id=${catId}&sub_category_id=${row.id}`
                );
              }}
              className={isClickable ? 'cursor-pointer' : undefined}
            >
              <AppBadge
                variant={isClickable ? 'primary' : 'secondary'}
                size="sm"
                className={`font-monospace ${isClickable ? 'text-decoration-underline' : ''}`}
              >
                {count}
              </AppBadge>
            </span>
          );
        },
      },
    ],
    [company, router]
  );

  return { columns };
};

export default useAssetSubCategoryTableConfig;
