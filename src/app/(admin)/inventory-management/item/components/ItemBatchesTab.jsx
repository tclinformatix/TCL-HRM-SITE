'use client';

import { AppButton, FEATURE_KEYS, IconifyIcon, useFeaturePermissions } from '@/core';
import AccessDeniedView from '@/components/guards/AccessDeniedView';
import BatchManager from '@/app/(admin)/inventory-management/batch/components/BatchManager';

const ItemBatchesTab = ({ companyId, itemId, isActive = true }) => {
  const { loading: permissionsLoading, can } = useFeaturePermissions(FEATURE_KEYS.BATCH, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ]);

  if (permissionsLoading) {
    return (
      <div className="p-4 text-center">
        <span className="spinner-border spinner-border-sm me-2" role="status" />
        Checking Batch Permissions…
      </div>
    );
  }

  if (!can?.view) {
    return <AccessDeniedView tabName="Batch" onBack={() => {}} />;
  }

  return (
    <BatchManager
      companyId={companyId}
      itemId={itemId}
      can={can}
      hideItemColumn={true}
      isActive={isActive}
      renderSearchActions={({ createModal, modelHistoryModal }) => (
        <div className="d-flex align-items-center gap-2">
          {can?.create && (
            <AppButton
              variant="soft-primary"
              size="sm"
              onClick={createModal.show}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 32 }}
              disabled={!companyId || !itemId}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              Create Batch
            </AppButton>
          )}
          {can?.auditViewModel && (
            <AppButton
              variant="soft-secondary"
              size="sm"
              onClick={modelHistoryModal.show}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 32 }}
              disabled={!companyId}
            >
              <IconifyIcon icon="solar:history-broken" className="fs-16" />
              History
            </AppButton>
          )}
        </div>
      )}
    />
  );
};

export default ItemBatchesTab;
