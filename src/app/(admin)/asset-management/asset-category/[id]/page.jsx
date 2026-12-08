'use client';

import { useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import {
  CrudDetailsPage,
  CrudTabTable,
  CrudTabs,
  FEATURE_KEYS,
  useFeaturePermissions,
} from '@/core';
import { assetCategoryApi } from '../utils/assetCategoryApi';
import {
  ASSET_CATEGORY_CONFIG,
  CATEGORY_ASSETS_TAB_CONFIG,
  CATEGORY_SUB_CATEGORIES_TAB_CONFIG,
} from '../config/module.config';
import { ASSET_CATEGORY_DETAIL_CONFIG } from '../config/detail.config';
import { ASSET_CATEGORY_FORM_CONFIG } from '../config/form.config';
import AssetFieldRequirementsCard from '../components/AssetFieldRequirementsCard';
import { assetSubCategoryApi } from '../../asset-sub-category/utils/assetSubCategoryApi';
import { buildAssetSubCategoryFormConfig } from '../../asset-sub-category/config/form.config';
import { useAssetSubCategoryTableConfig } from '../../asset-sub-category/hooks/useAssetSubCategoryTableConfig';
import { assetApi } from '../../asset/utils/assetApi';
import { useAssetTableConfig } from '../../asset/hooks/useAssetTableConfig';
import AssetModal from '../../asset/modals/AssetModal';

function CategorySubCategoriesTab({ category, companyId }) {
  const router = useRouter();
  const { columns } = useAssetSubCategoryTableConfig({ company: companyId, router });

  const parentRecord = useMemo(
    () => ({ ...category, company_id: companyId }),
    [category, companyId]
  );

  const formConfig = useMemo(
    () =>
      buildAssetSubCategoryFormConfig({
        defaultCompanyId: companyId,
        defaultCategoryId: String(category?.id || ''),
        defaultCategoryLabel: category?.name || '',
        lockCategory: true,
      }),
    [companyId, category?.id, category?.name]
  );

  const tabApi = useMemo(
    () => ({
      ...assetSubCategoryApi,
      create: ({ category_id, ...body }) =>
        assetSubCategoryApi.create({
          ...body,
          category: Number(body.category || category_id),
        }),
    }),
    []
  );

  const mapRowActions = (baseActions) => [
    {
      key: 'view',
      label: 'View Details',
      icon: 'solar:eye-broken',
      variant: 'primary',
      permission: 'view',
      onClick: (row) =>
        router.push(`/asset-management/asset-sub-category/${row.id}?company=${companyId}`),
    },
    ...baseActions.filter((a) => a.key !== 'view'),
  ];

  return (
    <CrudTabTable
      config={CATEGORY_SUB_CATEGORIES_TAB_CONFIG}
      api={tabApi}
      parentRecord={parentRecord}
      columns={columns}
      formConfig={formConfig}
      rowActions={mapRowActions}
      colProps={false}
    />
  );
}

function CategoryAssetsTab({ category, companyId }) {
  const router = useRouter();
  const { columns } = useAssetTableConfig();

  const parentRecord = useMemo(
    () => ({ ...category, company_id: companyId }),
    [category, companyId]
  );

  const tabApi = useMemo(
    () => ({
      ...assetApi,
      get: (params) =>
        assetApi.get({
          ...params,
          company_id: companyId,
          category_id: category?.id,
        }),
      create: ({ category_id: _cid, company_id: _co, ...payload }) => assetApi.create(payload),
    }),
    [companyId, category?.id]
  );

  const createModalProps = useMemo(
    () => ({
      companyId,
      lockedCategoryId: String(category?.id || ''),
      lockedCategoryLabel: category?.name || '',
    }),
    [companyId, category?.id, category?.name]
  );

  const mapRowActions = (baseActions) => [
    {
      key: 'view',
      label: 'View Details',
      icon: 'solar:eye-broken',
      variant: 'primary',
      permission: 'view',
      onClick: (row) => router.push(`/asset-management/asset/${row.id}?company=${companyId}`),
    },
    ...baseActions
      .filter((a) => a.key !== 'view')
      .map((a) =>
        a.key === 'delete'
          ? { ...a, hidden: (row) => !row?.can_delete }
          : a
      ),
  ];

  return (
    <CrudTabTable
      config={CATEGORY_ASSETS_TAB_CONFIG}
      api={tabApi}
      parentRecord={parentRecord}
      columns={columns}
      CreateModal={AssetModal}
      createModalProps={createModalProps}
      rowActions={mapRowActions}
      colProps={false}
    />
  );
}

export default function AssetCategoryDetailPage() {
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
      formConfig={ASSET_CATEGORY_FORM_CONFIG}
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
