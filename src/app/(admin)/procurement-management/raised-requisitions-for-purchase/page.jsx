'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AnalyticsButton,
  CrudListPage,
  showToast,
  useCrudList,
} from '@/core';
import { RAISED_REQUISITION_CONFIG } from './config/module.config';
import { raisedRequisitionApi } from './utils/raisedRequisitionApi';
import { useRaisedRequisitionTableConfig } from './hooks/useRaisedRequisitionTableConfig';
import RaisedRequisitionStats from './components/RaisedRequisitionStats';
import RaiseRequisitionModal from './modals/RaiseRequisitionModal';

export default function RaisedRequisitionsPage() {
  const router = useRouter();
  const crud = useCrudList(RAISED_REQUISITION_CONFIG, raisedRequisitionApi);
  const { columns } = useRaisedRequisitionTableConfig();
  const [showStats, setShowStats] = useState(false);

  const handleRaiseSubmit = useCallback(
    async (payload, { createModal }) => {
      const response = await raisedRequisitionApi.create(payload);
      createModal?.hide?.();
      showToast('Requisition raised successfully.', 'success');
      const newId = response?.id || response?.data?.id;
      if (newId) {
        router.push(
          `/procurement-management/raised-requisitions-for-purchase/${newId}?company_id=${crud.company}`
        );
      } else {
        crud.refetch();
      }
      return response;
    },
    [crud, router]
  );

  const createModalProps = useMemo(
    () => (crud.company ? { company: crud.company } : {}),
    [crud.company]
  );

  return (
    <CrudListPage
      config={RAISED_REQUISITION_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="All Raised Requisitions"
      titleIcon="solar:clipboard-list-broken"
      CreateModal={RaiseRequisitionModal}
      createModalProps={createModalProps}
      onCreateSubmit={handleRaiseSubmit}
      preActions={
        <AnalyticsButton
          show={showStats}
          onClick={() => setShowStats((prev) => !prev)}
        />
      }
      beforeTable={
        <RaisedRequisitionStats
          stats={crud.rawData?.statistics}
          show={showStats}
          onToggle={() => setShowStats((prev) => !prev)}
          onClose={() => setShowStats(false)}
          onStatusClick={(statusKey) =>
            crud.handleFilterChange?.('status', statusKey)
          }
        />
      }
      tableProps={{
        searchPlaceholder:
          'Search by Raised Requisition No, Project, Project Code…',
        emptyText: 'No Raised Requisitions found.',
        selectCompanyText: 'Select a company to load Raised Requisitions.',
      }}
    />
  );
}
