'use client';

import { useMemo } from 'react';
import { AppBadge, makeCodeColumn } from '@/core';
import { truncateText } from '@/utils/text';
import { DEPRECIATION_METHOD_LABELS } from '../config/form.config';

/**
 * Pure column schema for Asset Categories (`CrudListPage`).
 */
export const useAssetCategoryTableConfig = ({ company = '', router } = {}) => {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'code_prefix',
        label: 'Code',
        width: 120,
      }),
      {
        key: 'name',
        label: 'Category Name',
        underlineOnHover: true,
        render: (value) => <span className="fw-medium text-dark">{truncateText(value, 28)}</span>,
      },
      {
        key: 'default_depreciation_method',
        label: 'Depreciation Method',
        render: (val) => (
          <span>{DEPRECIATION_METHOD_LABELS[val] ?? val ?? '—'}</span>
        ),
      },
      {
        key: 'default_is_depreciable',
        label: 'Is Depreciable',
        align: 'center',
        render: (val) => (
          <AppBadge variant={val ? 'success' : 'danger'} size="sm">
            {val ? 'Yes' : 'No'}
          </AppBadge>
        ),
      },
      {
        key: 'sub_category_counts',
        label: 'Sub-Categories',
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
                router.push(
                  `/asset-management/asset-sub-category?page=1&page_size=20&company=${company}&category_id=${row.id}`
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
                router.push(
                  `/asset-management/asset?page=1&page_size=20&company=${company}&category_id=${row.id}`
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

export default useAssetCategoryTableConfig;
