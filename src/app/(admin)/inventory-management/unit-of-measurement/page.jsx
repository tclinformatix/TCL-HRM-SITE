'use client';

import { Suspense, useMemo } from 'react';
import { CrudListPage, useCrudList, useFeaturePermissions, FEATURE_KEYS } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ExportButtons from '@/components/ui/ExportButtons';
import { uomApi, uomBulkApi } from './utils/uomApi';
import { UOM_CONFIG } from './config/module.config';
import { useUomTableConfig } from './hooks/useUomTableConfig';
import CreateUomModal from './modals/CreateUomModal';

function UomListContent() {
  const crud = useCrudList(UOM_CONFIG, uomApi);
  const { can: reportsCan } = useFeaturePermissions(FEATURE_KEYS.INVENTORY_REPORTS, ['export']);

  const { columns } = useUomTableConfig();

  const actions = useMemo(() => [{ key: 'view' }, { key: 'delete' }, { key: 'history' }], []);

  const bulkUpload = useMemo(
    () => ({
      api: uomBulkApi,
      title: 'Bulk Upload UOM',
      historyTitle: 'UOM Bulk Upload History',
    }),
    []
  );

  return (
    <CrudListPage
      config={UOM_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={CreateUomModal}
      createLabel="Create UOM"
      bulkUpload={bulkUpload}
      titleIcon="solar:ruler-pen-broken"
      tableTitle="Units of Measurement"
      extraActions={
        <ExportButtons
          slug="uom"
          companyId={crud.company}
          canExport={Boolean(reportsCan?.export)}
          disabled={!crud.company}
        />
      }
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Unit of Measurement Records.',
      }}
    />
  );
}

export default function UomPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Unit of Measurement"
          message="Loading units of measurement…"
        />
      }
    >
      <UomListContent />
    </Suspense>
  );
}
