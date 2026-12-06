'use client';

import { Suspense, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import { CrudDetailsPage, CrudSubTable } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetSubCategorySignatoryApi } from '../utils/assetSubCategorySignatoryApi';
import { ASSET_SIGNATORY_CONFIG } from '../config/module.config';
import { ASSET_SIGNATORY_DETAIL_CONFIG } from '../config/detail.config';
import { useSignatoriesTableConfig } from '../hooks/useSignatoriesTableConfig';
import AssetSubCategorySignatoryModal from '../modals/AssetSubCategorySignatoryModal';

const getSignatories = (record) => {
  if (Array.isArray(record?.signatories)) return record.signatories;
  if (Array.isArray(record?.signatory_details)) return record.signatory_details;
  if (Array.isArray(record?.employees)) return record.employees;
  return [];
};

function AssetSubCategorySignatoryDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const { columns: signatoryColumns } = useSignatoriesTableConfig();

  const urlCompany = searchParams.get('company') || searchParams.get('company_id') || '';

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...ASSET_SIGNATORY_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/asset-subcategory-signatory?${qs}`
        : '/asset-management/asset-subcategory-signatory',
    };
  }, [searchParams]);

  const BoundEditModal = useMemo(() => {
    const ModalWithCompany = (props) => (
      <AssetSubCategorySignatoryModal {...props} companyId={urlCompany || props.record?.company_id || props.record?.company} />
    );
    return ModalWithCompany;
  }, [urlCompany]);

  return (
    <CrudDetailsPage
      config={ASSET_SIGNATORY_CONFIG}
      detailConfig={detailConfig}
      api={assetSubCategorySignatoryApi}
      recordId={id}
      EditModal={BoundEditModal}
    >
      {({ record }) => {
        if (!record) return null;
        const signatories = getSignatories(record);
        return (
          <Row className="g-3 mb-3">
            <Col xl={12}>
              <CrudSubTable
                tableKey="asset_signatory_members"
                title="Assigned Signatories"
                titleIcon="solar:users-group-rounded-broken"
                data={signatories}
                columns={signatoryColumns}
                searchable
                searchPlaceholder="Search signatory by name, ID, designation…"
                searchKeys={['employee_id', 'employee_full_name', 'employee_designation_title']}
                syncUrl={false}
                colProps={false}
                emptyText="No signatories found for this layer."
                guideId="asset-subcategory-signatory/detail.signatories"
              />
            </Col>
          </Row>
        );
      }}
    </CrudDetailsPage>
  );
}

export default function AssetSubCategorySignatoryDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Sub Category Signatory Details"
          message="Loading signatory layer..."
        />
      }
    >
      <AssetSubCategorySignatoryDetailContent />
    </Suspense>
  );
}
