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
  FEATURE_KEYS,
  showToast,
  useFeaturePermissions,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import { assetSubCategoryApi } from '../utils/assetSubCategoryApi';
import { ASSET_SUB_CATEGORY_CONFIG } from '../config/module.config';
import { ASSET_SUB_CATEGORY_DETAIL_CONFIG } from '../config/detail.config';
import AssetSubCategoryModal from '../modals/AssetSubCategoryModal';
import AssetFieldRequirementsCard from '../../asset-category/components/AssetFieldRequirementsCard';
import { assetApi } from '../../asset/utils/assetApi';
import { useAssetTableConfig } from '../../asset/hooks/useAssetTableConfig';
import AssetModal from '../../asset/modals/AssetModal';

function SubCategoryAssetsSection({ subCategory, companyId }) {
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
    queryKey: ['erp-subcategory-assets', companyId, subCategory?.id, page, pageSize, search],
    queryFn: () =>
      assetSubCategoryApi.getAssetsBySubCategory(companyId, subCategory.id, {
        pageSize,
        page,
        filters: { search },
      }),
    enabled: Boolean(companyId && subCategory?.id && can.view),
    staleTime: 30 * 1000,
  });

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['erp-subcategory-assets'] });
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

  if (!can.view) return null;

  const categoryId = subCategory?.category_id || subCategory?.category || '';
  const categoryName =
    subCategory?.category_name || subCategory?.category_details?.name || '';

  return (
    <>
      <Row className="g-3 mb-3">
        <Col xl={12}>
          <CrudSubTable
            tableKey="asset_sub_category_assets"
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
            emptyText="No assets found in this sub-category."
            colProps={false}
          />
        </Col>
      </Row>

      <AssetModal
        show={showCreate}
        onHide={() => setShowCreate(false)}
        companyId={companyId}
        lockedCategoryId={String(categoryId)}
        lockedCategoryLabel={categoryName}
        lockedSubCategoryId={String(subCategory?.id || '')}
        lockedSubCategoryLabel={subCategory?.name || ''}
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

function AssetSubCategoryDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...ASSET_SUB_CATEGORY_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/asset-sub-category?${qs}`
        : '/asset-management/asset-sub-category',
    };
  }, [searchParams]);

  const BoundEditModal = useMemo(() => {
    const ModalWithCompany = (props) => (
      <AssetSubCategoryModal
        {...props}
        companyId={urlCompany || props.record?.company_id || props.record?.company}
      />
    );
    return ModalWithCompany;
  }, [urlCompany]);

  return (
    <CrudDetailsPage
      config={ASSET_SUB_CATEGORY_CONFIG}
      detailConfig={detailConfig}
      api={assetSubCategoryApi}
      recordId={id}
      EditModal={BoundEditModal}
    >
      {({ record, reload }) => {
        if (!record) return null;
        const resolvedCompanyId =
          urlCompany ||
          record?.company_id ||
          record?.company?.id ||
          record?.company ||
          record?.category_details?.company_id ||
          '';

        return (
          <>
            <Row className="g-3 mb-3">
              <Col xl={12}>
                <AssetFieldRequirementsCard
                  title="Asset Field Requirements"
                  ownerId={id}
                  companyId={resolvedCompanyId}
                  subCategoryId={id}
                  requirements={
                    Array.isArray(record?.asset_sub_category_field_requirements)
                      ? record.asset_sub_category_field_requirements
                      : []
                  }
                  inheritedRequirements={
                    Array.isArray(record?.inherited_field_requirements)
                      ? record.inherited_field_requirements
                      : []
                  }
                  utilsApi={assetSubCategoryApi.getUtils}
                  onAddRequirement={(payload) =>
                    assetSubCategoryApi.setFieldRequirement(id, payload)
                  }
                  onUpdateRequirement={(reqId, payload) =>
                    assetSubCategoryApi.updateFieldRequirement(id, reqId, payload)
                  }
                  onDeleteRequirement={(reqId) =>
                    assetSubCategoryApi.deleteFieldRequirement(id, reqId)
                  }
                  onGetHistory={(ownerId, reqId) =>
                    assetSubCategoryApi.getFieldRequirementHistory(ownerId, reqId)
                  }
                  onChanged={reload}
                  guideId="asset-sub-category/detail.field_requirements"
                />
              </Col>
            </Row>

            <SubCategoryAssetsSection subCategory={record} companyId={resolvedCompanyId} />
          </>
        );
      }}
    </CrudDetailsPage>
  );
}

export default function AssetSubCategoryDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Sub Category Details"
          message="Loading asset sub-category..."
        />
      }
    >
      <AssetSubCategoryDetailContent />
    </Suspense>
  );
}
