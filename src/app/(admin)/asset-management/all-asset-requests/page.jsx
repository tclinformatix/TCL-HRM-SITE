'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { CrudListPage, useCrudList, useModal, useToast } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { allAssetRequestApi } from './utils/allAssetRequestApi';
import { ALL_ASSET_REQUESTS_CONFIG } from './config/module.config';
import { useAllAssetRequestTableConfig } from './hooks/useAllAssetRequestTableConfig';
import AssetAssignModal from './modals/AssetAssignModal';

function AllAssetRequestsContent() {
  const crud = useCrudList(ALL_ASSET_REQUESTS_CONFIG, allAssetRequestApi);
  const { columns } = useAllAssetRequestTableConfig();
  const { showToast } = useToast();

  const assignModal = useModal();
  const [assignTarget, setAssignTarget] = useState(null);
  const [assigning, setAssigning] = useState(false);

  const handleOpenAssign = useCallback(
    async (row) => {
      setAssignTarget(row);
      assignModal.show();

      if (row?.id && !row?.sub_category?.id) {
        try {
          const detail = await allAssetRequestApi.getById(row.id, { company_id: crud.company });
          if (detail) setAssignTarget(detail);
        } catch {
          // Non-fatal: modal still works with list row context
        }
      }
    },
    [assignModal, crud.company]
  );

  const handleCloseAssign = useCallback(() => {
    if (assigning) return;
    assignModal.hide();
    setAssignTarget(null);
  }, [assignModal, assigning]);

  const handleAssignSubmit = useCallback(
    async (payload) => {
      if (!assignTarget?.id) return;
      setAssigning(true);
      try {
        await allAssetRequestApi.assign(assignTarget.id, payload);
        showToast('Asset assigned to request successfully.', 'success');
        assignModal.hide();
        setAssignTarget(null);
        crud.refresh();
      } catch (err) {
        showToast(err?.message || 'Failed to assign asset.', 'danger');
      } finally {
        setAssigning(false);
      }
    },
    [assignModal, assignTarget, crud, showToast]
  );

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'assign',
        label: 'Assign Asset',
        icon: 'solar:box-broken',
        variant: 'outline-primary',
        permission: 'assign',
        visibleWhen: (row) =>
          String(row?.status || '').toUpperCase() === 'APPROVED' &&
          String(row?.asset_assignment_status || '').toUpperCase() !== 'ASSIGNED',
        onClick: handleOpenAssign,
      },
      { key: 'history' },
    ],
    [handleOpenAssign]
  );

  return (
    <>
      <CrudListPage
        config={ALL_ASSET_REQUESTS_CONFIG}
        crud={crud}
        columns={columns}
        actions={actions}
        titleIcon="solar:clipboard-list-broken"
        tableTitle="Asset Requests"
        tableProps={{
          rowClassName: 'entity-list-row cursor-pointer',
          selectCompanyText: 'Select A Company To Load Asset Requests.',
        }}
      />

      <AssetAssignModal
        show={assignModal.open}
        onHide={handleCloseAssign}
        record={assignTarget}
        companyId={crud.company}
        onSubmit={handleAssignSubmit}
        submitting={assigning}
        guideId="all-asset-requests.assign"
      />
    </>
  );
}

export default function AllAssetRequestsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="All Asset Requests"
          message="Loading asset requests..."
        />
      }
    >
      <AllAssetRequestsContent />
    </Suspense>
  );
}
