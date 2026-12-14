'use client';

import { useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import {
  CrudDetailsPage,
  CrudTabTable,
  FEATURE_KEYS,
  useFeaturePermissions,
} from '@/core';
import { assetSubCategoryApi } from '../utils/assetSubCategoryApi';
import {
  ASSET_SUB_CATEGORY_CONFIG,
  SUB_CATEGORY_ASSETS_TAB_CONFIG,
} from '../config/module.config';
import { ASSET_SUB_CATEGORY_DETAIL_CONFIG } from '../config/detail.config';
import { ASSET_SUB_CATEGORY_FORM_CONFIG } from '../config/form.config';
import AssetFieldRequirementsCard from '../../asset-category/components/AssetFieldRequirementsCard';
import { assetApi } from '../../asset/utils/assetApi';
import { useAssetTableConfig } from '../../asset/hooks/useAssetTableConfig';
import AssetModal from '../../asset/modals/AssetModal';

function SubCategoryAssetsSection({ subCategory, companyId }) {
  const router = useRouter();
  const { can } = useFeaturePermissions(FEATURE_KEYS.ASSET);
  const { columns } = useAssetTableConfig();

  const parentRecord = useMemo(
    () => ({ ...subCategory, company_id: companyId }),
    [subCategory, companyId]
  );

  const tabApi = useMemo(
    () => ({
      ...assetApi,
      get: (params) =>
        assetSubCategoryApi.getAssetsBySubCategory(companyId, subCategory?.id, {
          pageSize: params?.page_size || 20,
          page: params?.page || 1,
          filters: { search: params?.search },
        }),
      create: ({ sub_category_id: _sid, company_id: _co, ...payload }) => assetApi.create(payload),
    }),
    [companyId, subCategory?.id]
  );

  const categoryId = subCategory?.category_id || subCategory?.category || '';
  const categoryName =
    subCategory?.category_name || subCategory?.category_details?.name || '';

  const createModalProps = useMemo(
    () => ({
      companyId,
      lockedCategoryId: String(categoryId),
      lockedCategoryLabel: categoryName,
      lockedSubCategoryId: String(subCategory?.id || ''),
      lockedSubCategoryLabel: subCategory?.name || '',
    }),
    [companyId, categoryId, categoryName, subCategory?.id, subCategory?.name]
  );

  if (!can.view) return null;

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
    <Row className="g-3 mb-3">
      <CrudTabTable
        config={SUB_CATEGORY_ASSETS_TAB_CONFIG}
        api={tabApi}
        parentRecord={parentRecord}
        columns={columns}
        CreateModal={AssetModal}
        createModalProps={createModalProps}
        rowActions={mapRowActions}
      />
    </Row>
  );
}

export default function AssetSubCategoryDetailPage() {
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

  return (
    <CrudDetailsPage
      config={ASSET_SUB_CATEGORY_CONFIG}
      detailConfig={detailConfig}
      api={assetSubCategoryApi}
      recordId={id}
      formConfig={ASSET_SUB_CATEGORY_FORM_CONFIG}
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
                  onGetHistory={(_ownerId, reqId) =>
                    assetSubCategoryApi.getFieldRequirementHistory(reqId)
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
