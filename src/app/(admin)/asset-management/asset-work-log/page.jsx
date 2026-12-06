'use client';

import { Suspense, useMemo, useState } from 'react';
import { AnalyticsButton, CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetWorkLogApi } from './utils/assetWorkLogApi';
import { ASSET_WORK_LOG_CONFIG } from './config/module.config';
import { useAssetWorkLogTableConfig } from './hooks/useAssetWorkLogTableConfig';
import AssetWorkLogStats from './components/AssetWorkLogStats';
import AssetWorkLogModal from './modals/AssetWorkLogModal';

function AssetWorkLogContent() {
  const [showStats, setShowStats] = useState(false);
  const crud = useCrudList(ASSET_WORK_LOG_CONFIG, assetWorkLogApi);
  const { columns } = useAssetWorkLogTableConfig();

  const modalProps = useMemo(() => ({ companyId: crud.company }), [crud.company]);

  const beforeTable = crud.company ? (
    <AssetWorkLogStats
      grandTotalHours={crud.rawData?.grand_total_run_hours || 0}
      filteredTotalHours={crud.rawData?.filtered_total_run_hours || 0}
      loading={crud.tableLoading}
      isOpen={showStats}
      onClose={() => setShowStats(false)}
    />
  ) : null;

  return (
    <CrudListPage
      config={ASSET_WORK_LOG_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={AssetWorkLogModal}
      createModalProps={modalProps}
      createLabel="Create Work Log"
      titleIcon="solar:clipboard-list-broken"
      tableTitle="Asset Work Logs"
      preActions={
        <AnalyticsButton show={showStats} onClick={() => setShowStats((s) => !s)} />
      }
      beforeTable={beforeTable}
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Asset Work Logs.',
      }}
    />
  );
}

export default function AssetWorkLogPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Work Logs"
          message="Loading work logs..."
        />
      }
    >
      <AssetWorkLogContent />
    </Suspense>
  );
}
