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
import { itemSubcategoryApi } from '../utils/itemSubcategoryApi';
import { ITEM_SUB_CATEGORY_CONFIG } from '../config/module.config';
import { ITEM_SUB_CATEGORY_DETAIL_CONFIG } from '../config/detail.config';
import CreateSubCategoryModal from '../modals/CreateSubCategoryModal';
import { useItemTableConfig } from '../../item/hooks/useItemTableConfig';

function SubcategoryItemsSection({ record }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const subcategoryId = record?.id;
  const companyId = record?.company?.id ?? record?.company ?? searchParams.get('company') ?? '';

  const { can: itemCan } = useFeaturePermissions(FEATURE_KEYS.ITEM, ['create']);

  const [itemSearchText, setItemSearchText] = useState('');
  const [itemPage, setItemPage] = useState(1);
  const [itemPageSize, setItemPageSize] = useState(10);

  const { data: items = [], isLoading: itemsLoading } = useQuery({
    queryKey: ['item-subcategory-items', companyId, subcategoryId],
    queryFn: async () => {
      const res = await itemSubcategoryApi.getItems(companyId, subcategoryId);
      return Array.isArray(res) ? res : res?.results || [];
    },
    enabled: Boolean(companyId && subcategoryId),
  });

  const { columns: rawItemColumns } = useItemTableConfig({});
  const itemColumns = useMemo(
    () =>
      (rawItemColumns || []).filter(
        (col) => col.key !== 'checkbox' && col.key !== 'category_name'
      ),
    [rawItemColumns]
  );

  const filteredItems = useMemo(() => {
    const q = itemSearchText.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.name?.toLowerCase().includes(q) ||
        item.sku?.toLowerCase().includes(q) ||
        item.brand?.toLowerCase().includes(q) ||
        item.manufacturer?.toLowerCase().includes(q)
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

  const itemActions = useMemo(
    () => [
      {
        key: 'view',
        onClick: (row) =>
          router.push(
            `/inventory-management/item/${row.id}?company=${encodeURIComponent(companyId)}&from=item-sub-category&source_id=${subcategoryId}`
          ),
      },
    ],
    [router, companyId, subcategoryId]
  );

  return (
    <Row className="g-3 mt-3">
      <Col xl={12}>
        <div className="d-flex align-items-center gap-2 mb-2">
          <h6 className="mb-0 fs-14 text-dark fw-bold">Associated Items</h6>
          <AppBadge variant="light" size="sm" className="text-dark border font-monospace">
            {items.length}
          </AppBadge>
        </div>
        <SmartTableSection
          data={paginatedItems}
          columns={itemColumns}
          actions={itemActions}
          can={{ view: true, delete: false, auditView: false }}
          searchPlaceholder="Search by name, SKU, brand…"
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
                onClick={() => {
                  const categoryId = record?.category?.id ?? record?.category ?? '';
                  router.push(
                    `/inventory-management/item?company=${encodeURIComponent(companyId)}&category_id=${categoryId}&sub_category_id=${subcategoryId}&create=true`
                  );
                }}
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
              `/inventory-management/item/${row.id}?company=${encodeURIComponent(companyId)}&from=item-sub-category&source_id=${subcategoryId}`
            )
          }
          emptyText="No Items Found."
        />
      </Col>
    </Row>
  );
}

function ItemSubCategoryDetailContent() {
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

  const actions = useMemo(() => [{ key: 'edit' }, { key: 'delete' }, { key: 'history' }], []);

  return (
    <CrudDetailsPage
      config={ITEM_SUB_CATEGORY_CONFIG}
      detailConfig={detailConfig}
      api={itemSubcategoryApi}
      recordId={id}
      actions={actions}
      EditModal={CreateSubCategoryModal}
      afterSections={({ record }) => (record ? <SubcategoryItemsSection record={record} /> : null)}
    />
  );
}

export default function ItemSubCategoryDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Item Subcategory Details"
          message="Loading item subcategory details…"
        />
      }
    >
      <ItemSubCategoryDetailContent />
    </Suspense>
  );
}
