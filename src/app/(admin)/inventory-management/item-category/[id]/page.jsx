'use client';

import { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { AppButton, CrudDetailsPage, CrudTabTable } from '@/core';
import { itemCategoryApi } from '../utils/itemCategoryApi';
import {
  ITEM_CATEGORY_CONFIG,
  ITEM_CATEGORY_ITEMS_TAB,
  ITEM_CATEGORY_SUBCATEGORIES_TAB,
} from '../config/module.config';
import { ITEM_CATEGORY_DETAIL_CONFIG } from '../config/detail.config';
import { ITEM_CATEGORY_FORM_CONFIG } from '../config/form.config';
import { itemSubcategoryApi } from '../../item-sub-category/utils/itemSubcategoryApi';
import { buildItemSubcategoryFormConfig } from '../../item-sub-category/config/form.config';
import { useItemSubCategoryTableConfig } from '../../item-sub-category/hooks/useItemSubCategoryTableConfig';
import { itemApi } from '../../item/utils/itemApi';
import { useItemTableConfig } from '../../item/hooks/useItemTableConfig';

function CategoryRelatedTables({ record }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const categoryId = record?.id;
  const companyId = record?.company?.id ?? record?.company ?? searchParams.get('company') ?? '';

  const parentRecord = useMemo(
    () => ({ ...record, company_id: companyId }),
    [record, companyId]
  );

  const { columns: rawSubColumns } = useItemSubCategoryTableConfig();
  const subCategoryColumns = useMemo(
    () =>
      (rawSubColumns || []).filter(
        (col) => col.key !== 'category_name' && col.key !== 'category_code'
      ),
    [rawSubColumns]
  );

  const { columns: rawItemColumns } = useItemTableConfig({ company: companyId });
  const itemColumns = useMemo(
    () =>
      (rawItemColumns || []).filter(
        (col) => col.key !== 'checkbox' && col.key !== 'category_name'
      ),
    [rawItemColumns]
  );

  const subCategoryFormConfig = useMemo(
    () =>
      buildItemSubcategoryFormConfig({
        defaultCompanyId: String(companyId || ''),
        defaultCategoryId: String(categoryId || ''),
        defaultCategoryLabel: record?.name
          ? record?.code
            ? `${record.name} (${record.code})`
            : record.name
          : '',
        lockCompany: true,
        lockCategory: true,
      }),
    [companyId, categoryId, record?.name, record?.code]
  );

  const subCategoryTabApi = useMemo(
    () => ({
      ...itemSubcategoryApi,
      create: ({ category_id, ...body }) =>
        itemSubcategoryApi.create({
          ...body,
          category: Number(body.category || category_id),
        }),
    }),
    []
  );

  const subCategoryRowActions = useMemo(
    () => (baseActions) => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        permission: 'view',
        onClick: (row) =>
          router.push(
            `/inventory-management/item-sub-category/${row.id}?company=${encodeURIComponent(companyId)}&from=item-category&source_id=${categoryId}`
          ),
      },
      ...baseActions.filter((a) => a.key !== 'view'),
    ],
    [router, companyId, categoryId]
  );

  const itemRowActions = useMemo(
    () => () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        permission: 'view',
        onClick: (row) =>
          router.push(
            `/inventory-management/item/${row.id}?company=${encodeURIComponent(companyId)}&from=item-category&source_id=${categoryId}`
          ),
      },
    ],
    [router, companyId, categoryId]
  );

  return (
    <Row className="mt-3 g-3">
      <Col xs={12}>
        <CrudTabTable
          config={ITEM_CATEGORY_SUBCATEGORIES_TAB}
          api={subCategoryTabApi}
          parentRecord={parentRecord}
          columns={subCategoryColumns}
          formConfig={subCategoryFormConfig}
          rowActions={subCategoryRowActions}
          onRowClick={(row) =>
            router.push(
              `/inventory-management/item-sub-category/${row.id}?company=${encodeURIComponent(companyId)}&from=item-category&source_id=${categoryId}`
            )
          }
          colProps={false}
        />
      </Col>

      <Col xs={12}>
        <CrudTabTable
          config={ITEM_CATEGORY_ITEMS_TAB}
          api={itemApi}
          parentRecord={parentRecord}
          columns={itemColumns}
          rowActions={itemRowActions}
          headerActions={({ can }) =>
            can?.create ? (
              <AppButton
                variant="soft-primary"
                size="sm"
                icon="solar:add-circle-broken"
                onClick={() =>
                  router.push(
                    `/inventory-management/item?company=${encodeURIComponent(companyId)}&category_id=${categoryId}&create=true`
                  )
                }
              >
                Create Item
              </AppButton>
            ) : null
          }
          onRowClick={(row) =>
            router.push(
              `/inventory-management/item/${row.id}?company=${encodeURIComponent(companyId)}&from=item-category&source_id=${categoryId}`
            )
          }
          colProps={false}
        />
      </Col>
    </Row>
  );
}

export default function ItemCategoryDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const company = searchParams.get('company');
    return {
      ...ITEM_CATEGORY_DETAIL_CONFIG,
      fallbackUrl: company
        ? `/inventory-management/item-category?company=${encodeURIComponent(company)}`
        : '/inventory-management/item-category',
    };
  }, [searchParams]);

  return (
    <CrudDetailsPage
      config={ITEM_CATEGORY_CONFIG}
      detailConfig={detailConfig}
      api={itemCategoryApi}
      recordId={id}
      formConfig={ITEM_CATEGORY_FORM_CONFIG}
      afterSections={({ record }) => (record ? <CategoryRelatedTables record={record} /> : null)}
    />
  );
}
