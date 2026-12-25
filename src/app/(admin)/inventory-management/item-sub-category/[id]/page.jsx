'use client';

import { useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { AppButton, CrudDetailsPage, CrudTabTable } from '@/core';
import { itemSubcategoryApi } from '../utils/itemSubcategoryApi';
import {
  ITEM_SUB_CATEGORY_CONFIG,
  ITEM_SUBCATEGORY_ITEMS_TAB,
} from '../config/module.config';
import { ITEM_SUB_CATEGORY_DETAIL_CONFIG } from '../config/detail.config';
import { ITEM_SUBCATEGORY_FORM_CONFIG } from '../config/form.config';
import { itemApi } from '../../item/utils/itemApi';
import { useItemTableConfig } from '../../item/hooks/useItemTableConfig';

function SubcategoryItemsSection({ record }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const subcategoryId = record?.id;
  const companyId = record?.company?.id ?? record?.company ?? searchParams.get('company') ?? '';
  const categoryId = record?.category?.id ?? record?.category ?? '';

  const parentRecord = useMemo(
    () => ({ ...record, company_id: companyId }),
    [record, companyId]
  );

  const { columns: rawItemColumns } = useItemTableConfig({ company: companyId });
  const itemColumns = useMemo(
    () =>
      (rawItemColumns || []).filter(
        (col) => col.key !== 'checkbox' && col.key !== 'category_name'
      ),
    [rawItemColumns]
  );

  const rowActions = useMemo(
    () => () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        permission: 'view',
        onClick: (row) =>
          router.push(
            `/inventory-management/item/${row.id}?company=${encodeURIComponent(companyId)}&from=item-sub-category&source_id=${subcategoryId}`
          ),
      },
    ],
    [router, companyId, subcategoryId]
  );

  return (
    <CrudTabTable
      config={ITEM_SUBCATEGORY_ITEMS_TAB}
      api={itemApi}
      parentRecord={parentRecord}
      columns={itemColumns}
      rowActions={rowActions}
      headerActions={({ can }) =>
        can?.create ? (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:add-circle-broken"
            onClick={() =>
              router.push(
                `/inventory-management/item?company=${encodeURIComponent(companyId)}&category_id=${categoryId}&sub_category_id=${subcategoryId}&create=true`
              )
            }
          >
            Create Item
          </AppButton>
        ) : null
      }
      onRowClick={(row) =>
        router.push(
          `/inventory-management/item/${row.id}?company=${encodeURIComponent(companyId)}&from=item-sub-category&source_id=${subcategoryId}`
        )
      }
      colProps={false}
      wrapperClassName="mt-3"
    />
  );
}

export default function ItemSubCategoryDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const company = searchParams.get('company');
    const from = searchParams.get('from');
    const sourceId = searchParams.get('source_id');
    const compQuery = company ? `?company=${encodeURIComponent(company)}` : '';

    let fallbackUrl = `/inventory-management/item-sub-category${compQuery}`;
    if (from === 'item') {
      fallbackUrl = `/inventory-management/item${compQuery}`;
    } else if (from === 'item-category' && sourceId) {
      fallbackUrl = `/inventory-management/item-category/${sourceId}${compQuery}`;
    }

    return {
      ...ITEM_SUB_CATEGORY_DETAIL_CONFIG,
      fallbackUrl,
    };
  }, [searchParams]);

  return (
    <CrudDetailsPage
      config={ITEM_SUB_CATEGORY_CONFIG}
      detailConfig={detailConfig}
      api={itemSubcategoryApi}
      recordId={id}
      formConfig={ITEM_SUBCATEGORY_FORM_CONFIG}
      afterSections={({ record }) => (record ? <SubcategoryItemsSection record={record} /> : null)}
    />
  );
}
