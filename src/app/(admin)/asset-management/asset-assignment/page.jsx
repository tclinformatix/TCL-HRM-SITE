'use client';

import { CrudListPage, useCrudList } from '@/core';
import { assetAssignmentApi } from './utils/assetAssignmentApi';
import { ASSET_ASSIGNMENT_CONFIG } from './config/module.config';
import { ASSET_ASSIGNMENT_FORM_CONFIG } from './config/form.config';
import { useAssetAssignmentTableConfig } from './hooks/useAssetAssignmentTableConfig';

export default function AssetAssignmentPage() {
  const crud = useCrudList(ASSET_ASSIGNMENT_CONFIG, assetAssignmentApi);
  const { columns, actions } = useAssetAssignmentTableConfig();

  return (
    <CrudListPage
      config={ASSET_ASSIGNMENT_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      formConfig={ASSET_ASSIGNMENT_FORM_CONFIG}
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
