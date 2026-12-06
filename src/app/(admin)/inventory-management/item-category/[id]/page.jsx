'use client';

import { Suspense, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  AppBadge,
  AppButton,
  CrudDetailsPage,
  FEATURE_KEYS,
  SmartTableSection,
  useFeaturePermissions,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { itemCategoryApi } from '../utils/itemCategoryApi';
import { ITEM_CATEGORY_CONFIG } from '../config/module.config';
import { ITEM_CATEGORY_DETAIL_CONFIG } from '../config/detail.config';
import CreateCategoryModal from '../modals/CreateCategoryModal';
import { useItemSubCategoryTableConfig } from '../../item-sub-category/hooks/useItemSubCategoryTableConfig';
import { useItemTableConfig } from '../../item/hooks/useItemTableConfig';

function CategoryRelatedTables({ record }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const categoryId = record?.id;
  const companyId = record?.company?.id ?? record?.company ?? searchParams.get('company') ?? '';

  const { can: subCatCan } = useFeaturePermissions(FEATURE_KEYS.ITEM_SUB_CATEGORY, ['create']);
  const { can: itemCan } = useFeaturePermissions(FEATURE_KEYS.ITEM, ['create']);

  const [subSearchText, setSubSearchText] = useState('');
  const [subPage, setSubPage] = useState(1);
  const [subPageSize, setSubPageSize] = useState(10);

  const [itemSearchText, setItemSearchText] = useState('');
  const [itemPage, setItemPage] = useState(1);
  const [itemPageSize, setItemPageSize] = useState(10);

  const { data: subcategories = [], isLoading: subcategoriesLoading } = useQuery({
    queryKey: ['item-category-subcategories', companyId, categoryId],
    queryFn: async () => {
      const res = await itemCategoryApi.getSubCategories(companyId, categoryId);
      return Array.isArray(res) ? res : res?.results || [];
    },
    enabled: Boolean(companyId && categoryId),
  });

  const { data: items = [], isLoading: itemsLoading } = useQuery({
    queryKey: ['item-category-items', companyId, categoryId],
    queryFn: async () => {
      const res = await itemCategoryApi.getItems(companyId, categoryId);
      return Array.isArray(res) ? res : res?.results || [];
    },
    enabled: Boolean(companyId && categoryId),
  });

  const { columns: rawSubColumns } = useItemSubCategoryTableConfig({});
  const subCategoryColumns = useMemo(
    () =>
      (rawSubColumns || []).filter(
        (col) => col.key !== 'category_name' && col.key !== 'category_code'
      ),
    [rawSubColumns]
  );

  const { columns: rawItemColumns } = useItemTableConfig({});
  const itemColumns = useMemo(
    () =>
      (rawItemColumns || []).filter(
        (col) => col.key !== 'checkbox' && col.key !== 'category_name'
      ),
    [rawItemColumns]
  );

  const filteredSubcategories = useMemo(() => {
    const q = subSearchText.trim().toLowerCase();
    if (!q) return subcategories;
    return subcategories.filter(
      (s) => s.name?.toLowerCase().includes(q) || s.code?.toLowerCase().includes(q)
    );
  }, [subcategories, subSearchText]);

  const paginatedSubcategories = useMemo(() => {
    const start = (subPage - 1) * subPageSize;
    return filteredSubcategories.slice(start, start + subPageSize);
  }, [filteredSubcategories, subPage, subPageSize]);

  const subPagination = useMemo(
    () => ({
      currentPage: subPage,
      totalPage: Math.max(1, Math.ceil(filteredSubcategories.length / subPageSize)),
      totalRecords: filteredSubcategories.length,
    }),
    [filteredSubcategories.length, subPage, subPageSize]
  );

  const filteredItems = useMemo(() => {
    const q = itemSearchText.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.name?.toLowerCase().includes(q) || item.sku?.toLowerCase().includes(q)
    );
  }, [items, itemSearchText]);

  const paginatedItems = useMemo(() => {
    const start = (itemPage - 1) * itemPageSize;
    return filteredItems.slice(start, start + itemPageSize);
  }, [filteredItems, itemPage, itemPageSize]);

  const itemPagination = useMemo(
    () => ({
      currentPage: itemPage,
      totalPage: Math.max(1, Math.ceil(filteredItems.length / itemPageSize)),
      totalRecords: filteredItems.length,
    }),
    [filteredItems.length, itemPage, itemPageSize]
  );

  const subCategoryActions = useMemo(
    () => [
      {
        key: 'view',
        onClick: (row) =>
          router.push(
            `/inventory-management/item-sub-category/${row.id}?company=${encodeURIComponent(companyId)}&from=item-category&source_id=${categoryId}`
          ),
      },
    ],
    [router, companyId, categoryId]
  );

  const itemActions = useMemo(
    () => [
      {
        key: 'view',
        onClick: (row) =>
          router.push(
            `/inventory-management/item/${row.id}?company=${encodeURIComponent(companyId)}`
          ),
      },
    ],
    [router, companyId]
  );

  return (
    <Row className="mt-3 g-4">
      <Col xs={12}>
        <div className="d-flex align-items-center gap-2 mb-2">
          <h6 className="mb-0 fs-14 text-dark fw-bold">Subcategories</h6>
          <AppBadge variant="light" size="sm" className="text-dark border font-monospace">
            {subcategories.length}
          </AppBadge>
        </div>
        <SmartTableSection
          data={paginatedSubcategories}
          columns={subCategoryColumns}
          actions={subCategoryActions}
          can={{ view: true, delete: false, auditView: false }}
          searchPlaceholder="Search subcategories by name or code…"
          pagination={subPagination}
          tableLoading={subcategoriesLoading}
          searchText={subSearchText}
          onSearchChange={(val) => {
            setSubSearchText(val);
            setSubPage(1);
          }}
          searchActions={
            subCatCan?.create && (
              <AppButton
                variant="soft-primary"
                size="sm"
                icon="solar:add-circle-broken"
                onClick={() =>
                  router.push(
                    `/inventory-management/item-sub-category?company=${encodeURIComponent(companyId)}&category_id=${categoryId}&create=true`
                  )
                }
              >
                Create Subcategory
              </AppButton>
            )
          }
          pageSize={subPageSize}
          onPageSizeChange={(size) => {
            setSubPageSize(size);
            setSubPage(1);
          }}
          onPageChange={setSubPage}
          company={companyId || '1'}
          onRowClick={(row) =>
            router.push(
              `/inventory-management/item-sub-category/${row.id}?company=${encodeURIComponent(companyId)}&from=item-category&source_id=${categoryId}`
            )
          }
          emptyText="No Item Subcategories Found."
        />
      </Col>

      <Col xs={12}>
        <div className="d-flex align-items-center gap-2 mb-2">
          <h6 className="mb-0 fs-14 text-dark fw-bold">Items</h6>
          <AppBadge variant="light" size="sm" className="text-dark border font-monospace">
            {items.length}
          </AppBadge>
        </div>
        <SmartTableSection
          data={paginatedItems}
          columns={itemColumns}
          actions={itemActions}
          can={{ view: true, delete: false, auditView: false }}
          searchPlaceholder="Search items by name or SKU…"
          pagination={itemPagination}
          tableLoading={itemsLoading}
          searchText={itemSearchText}
          onSearchChange={(val) => {
            setItemSearchText(val);
            setItemPage(1);
          }}
          searchActions={
            itemCan?.create && (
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
            )
          }
          pageSize={itemPageSize}
          onPageSizeChange={(size) => {
            setItemPageSize(size);
            setItemPage(1);
          }}
          onPageChange={setItemPage}
          company={companyId || '1'}
          onRowClick={(row) =>
            router.push(
              `/inventory-management/item/${row.id}?company=${encodeURIComponent(companyId)}`
            )
          }
          emptyText="No Items Found."
        />
      </Col>
    </Row>
  );
}

function ItemCategoryDetailContent() {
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

  const actions = useMemo(() => [{ key: 'edit' }, { key: 'delete' }, { key: 'history' }], []);

  return (
    <CrudDetailsPage
      config={ITEM_CATEGORY_CONFIG}
      detailConfig={detailConfig}
      api={itemCategoryApi}
      recordId={id}
      actions={actions}
      EditModal={CreateCategoryModal}
      afterSections={({ record }) => (record ? <CategoryRelatedTables record={record} /> : null)}
    />
  );
}

export default function ItemCategoryDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Item Category Details"
          message="Loading item category details…"
        />
      }
    >
      <ItemCategoryDetailContent />
    </Suspense>
  );
}
