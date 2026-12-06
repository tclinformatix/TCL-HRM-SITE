'use client';

import { Suspense, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetAssignmentApi } from '../utils/assetAssignmentApi';
import { ASSET_ASSIGNMENT_CONFIG } from '../config/module.config';
import { ASSET_ASSIGNMENT_DETAIL_CONFIG } from '../config/detail.config';
import AssetAssignmentModal from '../modals/AssetAssignmentModal';

function AssetAssignmentDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...ASSET_ASSIGNMENT_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/asset-assignment?${qs}`
        : '/asset-management/asset-assignment',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      { key: 'edit', visibleWhen: (r) => Boolean(r?.can_edit) },
      {
        key: 'delete',
        label: 'Remove',
        icon: 'solar:minus-circle-broken',
        visibleWhen: (r) => Boolean(r?.can_remove_assignment),
      },
      { key: 'history' },
    ],
    []
  );

  const BoundEditModal = useMemo(() => {
    const ModalWithCompany = (props) => (
      <AssetAssignmentModal
        {...props}
        companyId={urlCompany || props.record?.company_id || props.record?.company}
      />
    );
    return ModalWithCompany;
  }, [urlCompany]);

  return (
    <CrudDetailsPage
      config={ASSET_ASSIGNMENT_CONFIG}
      detailConfig={detailConfig}
      api={assetAssignmentApi}
      recordId={id}
      actions={actions}
      EditModal={BoundEditModal}
    />
  );
}

export default function AssetAssignmentDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Assignment Details"
          message="Loading assignment details..."
        />
      }
    >
      <AssetAssignmentDetailContent />
    </Suspense>
  );
}
