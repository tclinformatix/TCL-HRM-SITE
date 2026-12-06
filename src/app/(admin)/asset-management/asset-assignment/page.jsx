'use client';

import { Suspense, useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetAssignmentApi } from './utils/assetAssignmentApi';
import { ASSET_ASSIGNMENT_CONFIG } from './config/module.config';
import { useAssetAssignmentTableConfig } from './hooks/useAssetAssignmentTableConfig';
import AssetAssignmentModal from './modals/AssetAssignmentModal';

function AssetAssignmentContent() {
  const crud = useCrudList(ASSET_ASSIGNMENT_CONFIG, assetAssignmentApi);
  const { columns } = useAssetAssignmentTableConfig();

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'delete',
        label: 'Remove',
        icon: 'solar:minus-circle-broken',
        variant: 'soft-danger',
        visibleWhen: (row) => Boolean(row?.can_remove_assignment),
      },
      { key: 'history' },
    ],
    []
  );

  const modalProps = useMemo(() => ({ companyId: crud.company }), [crud.company]);

  return (
    <CrudListPage
      config={ASSET_ASSIGNMENT_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={AssetAssignmentModal}
      createModalProps={modalProps}
      createLabel="Create Assignment"
      titleIcon="solar:clipboard-list-broken"
      tableTitle="Asset Assignments"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Asset Assignments.',
      }}
    />
  );
}

export default function AssetAssignmentPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Assignments"
          message="Loading asset assignments..."
        />
      }
    >
      <AssetAssignmentContent />
    </Suspense>
  );
}
