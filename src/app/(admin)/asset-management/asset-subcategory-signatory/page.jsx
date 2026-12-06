'use client';

import { Suspense, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CrudListPage, showToast, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetSubCategorySignatoryApi } from './utils/assetSubCategorySignatoryApi';
import { ASSET_SIGNATORY_CONFIG } from './config/module.config';
import { useAssetSubCategorySignatoryTableConfig } from './hooks/useAssetSubCategorySignatoryTableConfig';
import AssetSubCategorySignatoryModal from './modals/AssetSubCategorySignatoryModal';

const getExcludedEmployeeIdsFromLayers = (layers) => {
  const excluded = new Set();
  (layers || []).forEach((layer) => {
    const signatories = layer?.signatories || [];
    if (Array.isArray(signatories)) {
      signatories.forEach((s) => {
        if (s?.employee_id) excluded.add(String(s.employee_id));
      });
    }
  });
  return excluded;
};

function AssetSubCategorySignatoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Guard list fetch until both category_id & sub_category_id are selected (backend requires all 3)
  const guardedApi = useMemo(
    () => ({
      ...assetSubCategorySignatoryApi,
      get: (params = {}) => {
        if (!params.company_id || !params.category_id || !params.sub_category_id) {
          return Promise.resolve({
            results: [],
            count: 0,
            current_page: 1,
            total_pages: 1,
          });
        }
        return assetSubCategorySignatoryApi.get(params);
      },
    }),
    []
  );

  const crud = useCrudList(ASSET_SIGNATORY_CONFIG, guardedApi);
  const { columns } = useAssetSubCategorySignatoryTableConfig();

  const categoryId = crud.filterValues?.category_id || '';
  const subCategoryId = crud.filterValues?.sub_category_id || '';
  const hasRequiredFilters = Boolean(crud.company && categoryId && subCategoryId);

  const excludedEmployeeIds = useMemo(
    () => getExcludedEmployeeIdsFromLayers(crud.records),
    [crud.records]
  );

  const handleCreateSubmit = useCallback(
    async (payload, { createModal, setSubmitting }) => {
      setSubmitting(true);
      try {
        const created = await assetSubCategorySignatoryApi.create(payload);
        showToast('Signatory layer created successfully.', 'success');
        createModal.hide();
        const createdId = created?.id ?? created?.data?.id;
        if (createdId) {
          const qs = searchParams.toString();
          router.push(
            qs
              ? `/asset-management/asset-subcategory-signatory/${createdId}?${qs}`
              : `/asset-management/asset-subcategory-signatory/${createdId}`
          );
          return;
        }
        crud.refetch();
      } catch (err) {
        showToast(err.message || 'Failed to create signatory layer.', 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [crud, router, searchParams]
  );

  const handleView = useCallback(
    (row) => {
      const id = row?.id ?? row?.pk;
      if (!id) return;
      const qs = searchParams.toString();
      router.push(
        qs
          ? `/asset-management/asset-subcategory-signatory/${id}?${qs}`
          : `/asset-management/asset-subcategory-signatory/${id}`
      );
    },
    [router, searchParams]
  );

  const createModalProps = useMemo(
    () => ({
      companyId: crud.company,
      subCategoryId,
      excludedEmployeeIds,
    }),
    [crud.company, subCategoryId, excludedEmployeeIds]
  );

  return (
    <CrudListPage
      config={ASSET_SIGNATORY_CONFIG}
      crud={crud}
      columns={columns}
      onView={handleView}
      onRowClick={handleView}
      CreateModal={AssetSubCategorySignatoryModal}
      createModalProps={createModalProps}
      onCreateSubmit={handleCreateSubmit}
      canCreate={Boolean(crud.can?.create && hasRequiredFilters)}
      createLabel="Create Layer"
      defaultCollapsedFilters={false}
      titleIcon="solar:shield-user-broken"
      tableTitle="Asset Sub Category Signatories"
      emptyText={
        hasRequiredFilters
          ? 'No approval layers found for this sub-category.'
          : 'Select company, category, and sub-category to load approval layers.'
      }
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Approval Layers.',
      }}
    />
  );
}

export default function AssetSubCategorySignatoryPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Sub Category Signatories"
          message="Loading signatory layers..."
        />
      }
    >
      <AssetSubCategorySignatoryContent />
    </Suspense>
  );
}
