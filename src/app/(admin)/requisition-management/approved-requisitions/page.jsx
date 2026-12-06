'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { Col } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import {
  CrudListPage,
  AnalyticsButton,
  UniversalDatePicker,
  useCrudList,
  useModal,
  useFeaturePermissions,
  showToast,
} from '@/core';
import { APPROVED_REQUISITIONS_CONFIG } from './config/module.config';
import { approvedRequisitionApi } from './utils/approvedRequisitionApi';
import { useRequisitionTableConfig } from '../hooks/useRequisitionTableConfig';
import ApprovedRequisitionStats from './components/ApprovedRequisitionStats';
import RaiseForPoModal from './modals/RaiseForPoModal';
import { raisedRequisitionApi } from '../../procurement-management/raised-requisitions-for-purchase/utils/raisedRequisitionApi';

const ensureDateTimeFormat = (val, defaultTime = '00:00:00') => {
  if (!val) return '';
  const t = String(val).replace(' ', 'T');
  if (t.includes('T')) {
    const [, timePart = ''] = t.split('T');
    return timePart.split(':').length === 2 ? `${t}:00` : t;
  }
  return `${t}T${defaultTime}`;
};

const getMaxDateTimeString = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
};

export default function ApprovedRequisitionsPage() {
  const router = useRouter();
  const crud = useCrudList(APPROVED_REQUISITIONS_CONFIG, approvedRequisitionApi, {
    extraFilterKeys: ['approval_date_from', 'approval_date_to'],
  });

  // Audit history endpoints are guarded under `requisition-list` on the ERP backend.
  const { can: requisitionPermissions } = useFeaturePermissions('requisition-list', [
    'audit-view',
    'audit-view-model',
  ]);
  const { can: raisePermissions } = useFeaturePermissions(
    'raised-requisitions-for-purchase',
    ['create']
  );

  const [showStats, setShowStats] = useState(false);
  const raiseForPoModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [raisingForPo, setRaisingForPo] = useState(false);
  const [raiseForPoError, setRaiseForPoError] = useState('');

  const { columns } = useRequisitionTableConfig({ from: 'approved' });

  const handleOpenDetails = useCallback(
    (row) => {
      if (row?.id) {
        router.push(`/requisition-management/requisition-details/${row.id}?from=approved`);
      }
    },
    [router]
  );

  const handleApprovalDateChange = useCallback(
    (key, rawValue) => {
      const value = rawValue ? String(rawValue).replace('T', ' ') : '';
      if (value) {
        const selected = new Date(value.replace(' ', 'T'));
        if (selected > new Date()) {
          showToast('Approval date cannot be in the future.', 'danger');
          return;
        }
        if (key === 'approval_date_from' && crud.filterValues.approval_date_to) {
          const toDate = new Date(crud.filterValues.approval_date_to.replace(' ', 'T'));
          if (selected > toDate) {
            showToast('From date cannot exceed To date.', 'danger');
            return;
          }
        }
        if (key === 'approval_date_to' && crud.filterValues.approval_date_from) {
          const fromDate = new Date(crud.filterValues.approval_date_from.replace(' ', 'T'));
          if (fromDate > selected) {
            showToast('From date cannot exceed To date.', 'danger');
            return;
          }
        }
      }
      crud.handleFilterChange(key, value);
    },
    [crud]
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
            `/procurement-management/raised-requisitions-for-purchase/${result.id}?company_id=${crud.company}&from=approved-requisitions`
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

  const mergedCan = useMemo(
    () => ({
      ...crud.can,
      auditView: Boolean(requisitionPermissions?.auditView),
      auditViewModel: Boolean(requisitionPermissions?.auditViewModel),
      raiseForPo: Boolean(raisePermissions?.create),
    }),
    [crud.can, requisitionPermissions, raisePermissions]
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
      { key: 'history', onClick: crud.onRowHistory },
    ],
    [handleOpenDetails, handleRaiseForPoClick, crud.onRowHistory]
  );

  const maxDateTime = getMaxDateTimeString();

  const extraFilters = (
    <>
      <Col xs={12} sm={6} md={4} lg={3}>
        <UniversalDatePicker
          label="Approval Date From"
          type="datetime-local"
          step="1"
          compact={true}
          max={
            crud.filterValues.approval_date_to
              ? ensureDateTimeFormat(crud.filterValues.approval_date_to, '23:59:59')
              : maxDateTime
          }
          value={ensureDateTimeFormat(crud.filterValues.approval_date_from, '00:00:00')}
          onChange={(e) => handleApprovalDateChange('approval_date_from', e.target.value)}
        />
      </Col>
      <Col xs={12} sm={6} md={4} lg={3}>
        <UniversalDatePicker
          label="Approval Date To"
          type="datetime-local"
          step="1"
          compact={true}
          min={
            crud.filterValues.approval_date_from
              ? ensureDateTimeFormat(crud.filterValues.approval_date_from, '00:00:00')
              : undefined
          }
          max={maxDateTime}
          value={ensureDateTimeFormat(crud.filterValues.approval_date_to, '23:59:59')}
          onChange={(e) => handleApprovalDateChange('approval_date_to', e.target.value)}
        />
      </Col>
    </>
  );

  return (
    <>
      <CrudListPage
        config={{
          ...APPROVED_REQUISITIONS_CONFIG,
          headerActions: mergedCan.auditViewModel ? ['modelHistory'] : [],
        }}
        crud={{ ...crud, can: mergedCan }}
        columns={columns}
        actions={rowActions}
        tableTitle="Approved Requisitions"
        titleIcon="solar:clipboard-check-broken"
        extraFilters={extraFilters}
        onRowClick={handleOpenDetails}
        onView={handleOpenDetails}
        tableProps={{
          can: mergedCan,
          searchPlaceholder: APPROVED_REQUISITIONS_CONFIG.searchPlaceholder,
          getRowUrl: (row) =>
            row?.id
              ? `/requisition-management/requisition-details/${row.id}?from=approved`
              : null,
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
            isApprovedOnly={true}
            isOpen={showStats}
            onClose={() => setShowStats(false)}
            onProjectClick={(code) => crud.handleFilterChange('project', code)}
            onPriorityClick={(code) => crud.handleFilterChange('priority', code)}
            onRaisedForPOClick={(val) => crud.handleFilterChange('raised_for_po', val)}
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
