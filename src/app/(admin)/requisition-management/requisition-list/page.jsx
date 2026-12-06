'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  CrudListPage,
  AnalyticsButton,
  useCrudList,
  useModal,
  useFeaturePermissions,
  showToast,
  applyServerErrors,
} from '@/core';
import { REQUISITION_LIST_CONFIG } from './config/module.config';
import { requisitionApi } from './utils/requisitionApi';
import { useRequisitionTableConfig } from '../hooks/useRequisitionTableConfig';
import CreateRequisitionModal from './modals/CreateRequisitionModal';
import ApprovedRequisitionStats from '../approved-requisitions/components/ApprovedRequisitionStats';
import RaiseForPoModal from '../approved-requisitions/modals/RaiseForPoModal';
import { raisedRequisitionApi } from '../../procurement-management/raised-requisitions-for-purchase/utils/raisedRequisitionApi';

export default function RequisitionListPage() {
  const router = useRouter();
  const crud = useCrudList(REQUISITION_LIST_CONFIG, requisitionApi);
  const { can: raisePermissions } = useFeaturePermissions('raised-requisitions-for-purchase', ['create']);

  const [showStats, setShowStats] = useState(false);
  const raiseForPoModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [raisingForPo, setRaisingForPo] = useState(false);
  const [raiseForPoError, setRaiseForPoError] = useState('');

  const { columns } = useRequisitionTableConfig();

  const handleOpenDetails = useCallback(
    (row) => {
      if (row?.id) {
        router.push(`/requisition-management/requisition-details/${row.id}`);
      }
    },
    [router]
  );

  const handleRaiseForPoClick = useCallback(
    (row) => {
      setSelectedRecord(row);
      setRaiseForPoError('');
      raiseForPoModal.show();
    },
    [raiseForPoModal]
  );

  const handleRaiseForPoSubmit = useCallback(
    async (payload) => {
      setRaisingForPo(true);
      setRaiseForPoError('');
      try {
        const result = await raisedRequisitionApi.create(payload);
        raiseForPoModal.hide();
        setSelectedRecord(null);
        showToast('Successfully raised requisition for Purchase Order.', 'success');
        if (result?.id) {
          router.push(
            `/procurement-management/raised-requisitions-for-purchase/${result.id}?company_id=${crud.company}&from=requisition-list`
          );
        } else {
          crud.refetch();
        }
      } catch (err) {
        setRaiseForPoError(err.message || 'Failed to raise requisition for Purchase Order.');
      } finally {
        setRaisingForPo(false);
      }
    },
    [crud, raiseForPoModal, router]
  );

  const handleCreateSubmit = useCallback(
    async (payload, { createModal, form }) => {
      try {
        const created = await requisitionApi.create(payload);
        showToast('Requisition created successfully.', 'success');
        createModal.hide();
        const newId = created?.id || created?.requisition?.id;
        if (newId) {
          router.push(`/requisition-management/requisition-details/${newId}`);
        } else {
          crud.refetch();
        }
      } catch (err) {
        const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
        if (!mapped) {
          showToast(err?.message || 'Failed to create requisition.', 'danger');
        }
      }
    },
    [crud, router]
  );

  const mergedCan = useMemo(
    () => ({
      ...crud.can,
      raiseForPo: Boolean(raisePermissions?.create),
    }),
    [crud.can, raisePermissions?.create]
  );

  const rowActions = useMemo(
    () => [
      { key: 'view', onClick: handleOpenDetails },
      {
        key: 'raiseForPo',
        disabled: (r) => r?.can_raise_for_po?.can === false,
        title: (r) =>
          r?.can_raise_for_po?.can === false ? r.can_raise_for_po?.reason : 'Raise for PO',
        onClick: handleRaiseForPoClick,
      },
      {
        key: 'delete',
        visibleWhen: (r) => r?.requisition_status === 'DRAFT',
        onClick: crud.onDelete,
      },
      { key: 'history', onClick: crud.onRowHistory },
    ],
    [handleOpenDetails, handleRaiseForPoClick, crud.onDelete, crud.onRowHistory]
  );

  return (
    <>
      <CrudListPage
        config={REQUISITION_LIST_CONFIG}
        crud={crud}
        columns={columns}
        actions={rowActions}
        tableTitle="All Requisitions"
        titleIcon="solar:clipboard-list-broken"
        onRowClick={handleOpenDetails}
        onView={handleOpenDetails}
        CreateModal={CreateRequisitionModal}
        onCreateSubmit={handleCreateSubmit}
        tableProps={{
          can: mergedCan,
          searchPlaceholder: REQUISITION_LIST_CONFIG.searchPlaceholder,
          getRowUrl: (row) =>
            row?.id ? `/requisition-management/requisition-details/${row.id}` : null,
        }}
        preActions={
          <AnalyticsButton
            show={showStats}
            onClick={() => setShowStats((prev) => !prev)}
          />
        }
        beforeTable={
          <ApprovedRequisitionStats
            stats={crud.rawData?.statistics || null}
            isApprovedOnly={false}
            isOpen={showStats}
            onClose={() => setShowStats(false)}
            onProjectClick={(code) => crud.handleFilterChange('project', code)}
            onStatusClick={(code) => crud.handleFilterChange('status', code)}
            onPriorityClick={(code) => crud.handleFilterChange('priority', code)}
          />
        }
      />

      <RaiseForPoModal
        show={raiseForPoModal.open}
        onHide={() => {
          raiseForPoModal.hide();
          setSelectedRecord(null);
          setRaiseForPoError('');
        }}
        onSave={handleRaiseForPoSubmit}
        requisition={selectedRecord}
        companyId={crud.company}
        submitting={raisingForPo}
        error={raiseForPoError}
      />
    </>
  );
}
