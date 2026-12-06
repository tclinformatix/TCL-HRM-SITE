'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  CrudDetailsPage,
  DETAILS_ACTIONS,
  FEATURE_KEYS,
  useModal,
  usePermissions,
  useToast,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetRequestApi } from '../utils/assetRequestApi';
import { MY_ASSET_REQUESTS_CONFIG } from '../config/module.config';
import { MY_ASSET_REQUESTS_DETAIL_CONFIG } from '../config/detail.config';
import AssetRequestModal from '../modals/AssetRequestModal';
import AssetReturnRequestModal from '../../my-asset-return-requests/modals/AssetReturnRequestModal';
import { assetReturnRequestApi } from '../../my-asset-return-requests/utils/assetReturnRequestApi';

function MyAssetRequestDetailContent() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const { can: returnCan } = usePermissions(FEATURE_KEYS.MY_ASSET_RETURN_REQUESTS);

  const returnModal = useModal();
  const [creatingReturn, setCreatingReturn] = useState(false);

  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...MY_ASSET_REQUESTS_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/asset-management/my-asset-requests?${qs}`
        : '/asset-management/my-asset-requests',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      { key: DETAILS_ACTIONS.SUBMIT, visibleWhen: (r) => r?.can_submit === true },
      { key: DETAILS_ACTIONS.RESUBMIT, visibleWhen: (r) => r?.can_resubmit === true },
      { key: DETAILS_ACTIONS.EDIT, visibleWhen: (r) => r?.can_edit === true },
      {
        key: DETAILS_ACTIONS.DELETE,
        visibleWhen: (r) => String(r?.status || '').toUpperCase() === 'DRAFT',
      },
      ...(returnCan?.create
        ? [
            {
              key: 'returnAsset',
              label: 'Return Asset',
              icon: 'solar:undo-left-round-broken',
              variant: 'outline-warning',
              visibleWhen: (r) =>
                String(r?.asset_assignment?.status || '').toUpperCase() === 'ASSIGNED',
            },
          ]
        : []),
      { key: DETAILS_ACTIONS.HISTORY },
    ],
    [returnCan?.create]
  );

  const customHandlers = useMemo(
    () => ({
      returnAsset: returnModal.show,
    }),
    [returnModal.show]
  );

  const handleReturnSubmit = useCallback(
    async (record, payload) => {
      setCreatingReturn(true);
      try {
        const res = await assetReturnRequestApi.create(payload);
        const createdPk = res?.pk ?? res?.id;
        const companyPk =
          record?.company_information?.company_pk || record?.company || urlCompany;
        showToast('Asset return request created successfully.', 'success');
        returnModal.hide();
        if (createdPk) {
          const query = companyPk ? `?company=${encodeURIComponent(companyPk)}` : '';
          router.push(`/asset-management/my-asset-return-requests/${createdPk}${query}`);
        } else {
          router.push('/asset-management/my-asset-return-requests');
        }
      } catch (err) {
        showToast(err?.message || 'Failed to create asset return request.', 'danger');
      } finally {
        setCreatingReturn(false);
      }
    },
    [returnModal, router, showToast, urlCompany]
  );

  return (
    <CrudDetailsPage
      config={MY_ASSET_REQUESTS_CONFIG}
      detailConfig={detailConfig}
      api={assetRequestApi}
      recordId={id}
      actions={actions}
      EditModal={AssetRequestModal}
      customHandlers={customHandlers}
      extraModals={({ record }) => {
        const assignment = record?.asset_assignment;
        const companyPk =
          record?.company_information?.company_pk || record?.company || urlCompany;

        const initialReturnData = assignment?.assignment_id
          ? {
              company: String(companyPk || ''),
              category_id: String(record?.sub_category?.category?.id || record?.category || ''),
              sub_category_id: String(record?.sub_category?.id || record?.sub_category || ''),
              assignment: String(assignment.assignment_id),
              assetLabel: assignment?.asset_name
                ? `${assignment.asset_name} (${assignment.asset_sub_category || 'Assigned'})`
                : `Assignment #${assignment.assignment_id}`,
            }
          : null;

        return (
          <AssetReturnRequestModal
            show={returnModal.open}
            onHide={() => !creatingReturn && returnModal.hide()}
            initialData={initialReturnData}
            companyId={companyPk}
            onSubmit={(payload) => handleReturnSubmit(record, payload)}
            submitting={creatingReturn}
            guideId="my-asset-requests/detail.return"
          />
        );
      }}
    />
  );
}

export default function MyAssetRequestDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Request Details"
          message="Loading asset request details..."
        />
      }
    >
      <MyAssetRequestDetailContent />
    </Suspense>
  );
}
