'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  CrudSubTable,
  CrudTabs,
  FEATURE_KEYS,
  showToast,
  useFeaturePermissions,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import { assetCategoryApi } from '../utils/assetCategoryApi';
import { ASSET_CATEGORY_CONFIG } from '../config/module.config';
import { ASSET_CATEGORY_DETAIL_CONFIG } from '../config/detail.config';
import AssetCategoryModal from '../modals/AssetCategoryModal';
import AssetFieldRequirementsCard from '../components/AssetFieldRequirementsCard';
import { assetSubCategoryApi } from '../../asset-sub-category/utils/assetSubCategoryApi';
import { useAssetSubCategoryTableConfig } from '../../asset-sub-category/hooks/useAssetSubCategoryTableConfig';
import AssetSubCategoryModal from '../../asset-sub-category/modals/AssetSubCategoryModal';
import { assetApi } from '../../asset/utils/assetApi';
import { useAssetTableConfig } from '../../asset/hooks/useAssetTableConfig';
import AssetModal from '../../asset/modals/AssetModal';

function CategorySubCategoriesTab({ category, companyId }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { can } = useFeaturePermissions(FEATURE_KEYS.ASSET_SUB_CATEGORY);
  const { columns } = useAssetSubCategoryTableConfig();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [historyTarget, setHistoryTarget] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['erp-category-sub-categories', companyId, category?.id, page, pageSize, search],
    queryFn: () =>
      assetSubCategoryApi.get({
        company_id: companyId,
        category_id: category.id,
        page,
        page_size: pageSize,
        search,
      }),
    enabled: Boolean(companyId && category?.id && can.view),
    staleTime: 30 * 1000,
  });

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['erp-category-sub-categories'] });
  }, [queryClient]);

  const handleCreate = useCallback(
    async (payload) => {
      setSubmitting(true);
      try {
        await assetSubCategoryApi.create({ ...payload, company_id: companyId });
        showToast('Asset sub-category created successfully.', 'success');
        setShowCreate(false);
        refresh();
      } catch (err) {
        showToast(err.message || 'Failed to create asset sub-category.', 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [companyId, refresh]
  );

  const handleDelete = useCallback(async () => {
    if (!deleteTarget?.id) return;
    setDeleting(true);
    try {
      await assetSubCategoryApi.delete(deleteTarget.id);
      showToast('Asset sub-category deleted successfully.', 'success');
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      showToast(err.message || 'Failed to delete sub-category.', 'danger');
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, refresh]);

  const rowActions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'primary',
        hidden: () => !can.view,
        onClick: (row) =>
          router.push(`/asset-management/asset-sub-category/${row.id}?company=${companyId}`),
      },
      {
        key: 'history',
        label: 'Audit History',
        icon: 'solar:history-broken',
        variant: 'secondary',
        hidden: () => !can.auditView,
        onClick: (row) => setHistoryTarget(row),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'danger',
        hidden: () => !can.delete,
        onClick: (row) => setDeleteTarget(row),
      },
    ],
    [can.view, can.auditView, can.delete, companyId, router]
  );

  return (
    <>
      <CrudSubTable
        tableKey="asset_category_sub_categories"
        title="Sub Categories"
        titleIcon="solar:folder-open-broken"
        data={data?.results || []}
        totalCount={data?.count ?? 0}
        columns={columns}
        loading={isLoading}
        searchable
        searchPlaceholder="Search sub-categories…"
        serverPagination
        syncUrl={false}
        defaultPageSize={20}
        onPageChange={setPage}
        onPageSizeChange={(s) => {
          setPageSize(s);
          setPage(1);
        }}
        onSearchChange={(q) => {
          setSearch(q);
          setPage(1);
        }}
        headerActions={
          can.create ? (
            <AppButton
              variant="soft-primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={() => setShowCreate(true)}
            >
              Create Sub Category
            </AppButton>
          ) : null
        }
        rowActions={rowActions}
        emptyText="No sub-categories found for this category."
        colProps={false}
        className="border-0 shadow-none mb-0"
      />

      <AssetSubCategoryModal
        show={showCreate}
        onHide={() => setShowCreate(false)}
        companyId={companyId}
        initialCategoryId={String(category?.id || '')}
        categories={category?.id ? [{ id: category.id, name: category.name }] : null}
        onSubmit={handleCreate}
        submitting={submitting}
      />

      <ActionConfirmModal
        show={Boolean(deleteTarget)}
        onHide={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this asset sub-category?"
        itemName={deleteTarget?.name || `#${deleteTarget?.id ?? ''}`}
        submitting={deleting}
      />

      {historyTarget && (
        <RecordHistoryModal
          show={Boolean(historyTarget)}
          onHide={() => setHistoryTarget(null)}
          fetchData={() => assetSubCategoryApi.getHistory(historyTarget.id)}
          modelName="Asset Sub Category"
        />
      )}
    </>
  );
}

function CategoryAssetsTab({ category, companyId }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { can } = useFeaturePermissions(FEATURE_KEYS.ASSET);
  const { columns } = useAssetTableConfig();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [historyTarget, setHistoryTarget] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['erp-category-assets', companyId, category?.id, page, pageSize, search],
    queryFn: () =>
      assetApi.get({
        company_id: companyId,
        category_id: category.id,
        page,
        page_size: pageSize,
        search,
      }),
    enabled: Boolean(companyId && category?.id && can.view),
    staleTime: 30 * 1000,
  });

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['erp-category-assets'] });
  }, [queryClient]);

  const handleCreate = useCallback(
    async (payload) => {
      setSubmitting(true);
      try {
        await assetApi.create(payload);
        showToast('Asset created successfully.', 'success');
        setShowCreate(false);
        refresh();
      } catch (err) {
        showToast(err.message || 'Failed to create asset.', 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [refresh]
  );

  const handleDelete = useCallback(async () => {
    if (!deleteTarget?.id) return;
    setDeleting(true);
    try {
      await assetApi.delete(deleteTarget.id);
      showToast('Asset deleted successfully.', 'success');
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      showToast(err.message || 'Failed to delete asset.', 'danger');
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, refresh]);

  const rowActions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'primary',
        hidden: () => !can.view,
        onClick: (row) =>
          router.push(`/asset-management/asset/${row.id}?company=${companyId}`),
      },
      {
        key: 'history',
        label: 'Audit History',
        icon: 'solar:history-broken',
        variant: 'secondary',
        hidden: () => !can.auditView,
        onClick: (row) => setHistoryTarget(row),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'danger',
        hidden: (row) => !can.delete || !row?.can_delete,
        onClick: (row) => setDeleteTarget(row),
      },
    ],
    [can.view, can.auditView, can.delete, companyId, router]
  );

  return (
    <>
      <CrudSubTable
        tableKey="asset_category_assets"
        title="Assets"
        titleIcon="solar:box-minimalistic-broken"
        data={data?.results || []}
        totalCount={data?.count ?? 0}
        columns={columns}
        loading={isLoading}
        searchable
        searchPlaceholder="Search assets…"
        serverPagination
        syncUrl={false}
        defaultPageSize={20}
        onPageChange={setPage}
        onPageSizeChange={(s) => {
          setPageSize(s);
          setPage(1);
        }}
        onSearchChange={(q) => {
          setSearch(q);
          setPage(1);
        }}
        headerActions={
          can.create ? (
            <AppButton
              variant="soft-primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={() => setShowCreate(true)}
            >
              Create Asset
            </AppButton>
          ) : null
        }
        rowActions={rowActions}
        emptyText="No assets found in this category."
        colProps={false}
        className="border-0 shadow-none mb-0"
      />

      <AssetModal
        show={showCreate}
        onHide={() => setShowCreate(false)}
        companyId={companyId}
        lockedCategoryId={String(category?.id || '')}
        lockedCategoryLabel={category?.name || ''}
        onSubmit={handleCreate}
        submitting={submitting}
      />

      <ActionConfirmModal
        show={Boolean(deleteTarget)}
        onHide={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this asset?"
        itemName={deleteTarget?.name || deleteTarget?.asset_code || `#${deleteTarget?.id ?? ''}`}
        submitting={deleting}
      />

      {historyTarget && (
        <RecordHistoryModal
          show={Boolean(historyTarget)}
          onHide={() => setHistoryTarget(null)}
          fetchData={() => assetApi.getHistory(historyTarget.id)}
          modelName="Asset"
        />
      )}
    </>
  );
}

function AssetCategoryDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

  const { can: subCatCan } = useFeaturePermissions(FEATURE_KEYS.ASSET_SUB_CATEGORY);
  const { can: assetCan } = useFeaturePermissions(FEATURE_KEYS.ASSET);

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...ASSET_CATEGORY_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/asset-category?${qs}`
        : '/asset-management/asset-category',
    };
  }, [searchParams]);

  const BoundEditModal = useMemo(() => {
    const ModalWithCompany = (props) => (
      <AssetCategoryModal
        {...props}
        companyId={urlCompany || props.record?.company_id || props.record?.company}
      />
    );
    return ModalWithCompany;
  }, [urlCompany]);

  const relatedTabs = useMemo(() => {
    const list = [];
    if (subCatCan.view) {
      list.push({
        key: 'sub-categories',
        label: 'Sub Categories',
        icon: 'solar:folder-open-broken',
      });
    }
    if (assetCan.view) {
      list.push({
        key: 'assets',
        label: 'Assets',
        icon: 'solar:box-minimalistic-broken',
      });
    }
    return list;
  }, [subCatCan.view, assetCan.view]);

  return (
    <CrudDetailsPage
      config={ASSET_CATEGORY_CONFIG}
      detailConfig={detailConfig}
      api={assetCategoryApi}
      recordId={id}
      EditModal={BoundEditModal}
    >
      {({ record, reload }) => {
        if (!record) return null;
        const resolvedCompanyId =
          urlCompany || record?.company_id || record?.company?.id || record?.company || '';

        return (
          <>
            <Row className="g-3 mb-3">
              <Col xl={12}>
                <AssetFieldRequirementsCard
                  title="Asset Field Requirements"
                  ownerId={id}
                  companyId={resolvedCompanyId}
                  subCategoryId={null}
                  requirements={
                    Array.isArray(record?.asset_field_requirements)
                      ? record.asset_field_requirements
                      : []
                  }
                  utilsApi={assetCategoryApi.getUtils}
                  onAddRequirement={(payload) =>
                    assetCategoryApi.setFieldRequirement(id, payload)
                  }
                  onUpdateRequirement={(reqId, payload) =>
                    assetCategoryApi.updateFieldRequirement(id, reqId, payload)
                  }
                  onDeleteRequirement={(reqId) =>
                    assetCategoryApi.deleteFieldRequirement(id, reqId)
                  }
                  onGetHistory={(ownerId, reqId) =>
                    assetCategoryApi.getFieldRequirementHistory(ownerId, reqId)
                  }
                  onChanged={reload}
                  guideId="asset-category/detail.field_requirements"
                />
              </Col>
            </Row>

            {relatedTabs.length > 0 && (
              <Row className="g-3 mb-3">
                <Col xl={12}>
                  <CrudTabs tabs={relatedTabs} tabKey="cat_tab" defaultTab={relatedTabs[0]?.key}>
                    {({ activeTab }) => (
                      <>
                        {activeTab === 'sub-categories' && (
                          <CategorySubCategoriesTab
                            category={record}
                            companyId={resolvedCompanyId}
                          />
                        )}
                        {activeTab === 'assets' && (
                          <CategoryAssetsTab category={record} companyId={resolvedCompanyId} />
                        )}
                      </>
                    )}
                  </CrudTabs>
                </Col>
              </Row>
            )}
          </>
        );
      }}
    </CrudDetailsPage>
  );
}

export default function AssetCategoryDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Category Details"
          message="Loading asset category..."
        />
      }
    >
      <AssetCategoryDetailContent />
    </Suspense>
  );
}
