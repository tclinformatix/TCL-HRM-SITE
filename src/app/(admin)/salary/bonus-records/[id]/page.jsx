'use client';

import React, { useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';
import { ApproveModal, RejectModal } from '@/components/modals';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

import { BONUS_RECORD_CONFIG } from '../config/module.config';
import { bonusRecordsApi } from '../utils/bonusRecordsApi';
import {
  useBonusRecordDetailsConfig,
  BONUS_RECORD_DETAILS_ACTIONS,
} from '../hooks/useBonusRecordDetailsConfig';
import BonusRecordKpiCards from '../components/BonusRecordKpiCards';
import EditBonusRecordModal from '../modals/EditBonusRecordModal';

export default function BonusRecordDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const recordId = params?.id;

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(BONUS_RECORD_CONFIG);

  // 2. TanStack Query for record details
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [BONUS_RECORD_CONFIG.queryKey, 'details', recordId],
    queryFn: () => bonusRecordsApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  // Extract company_id directly from the details API response (no fallback)
  const companyId = details?.company_id;

  // 3. Modals & Actions
  const editModal = useModal();
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showMarkAsPaidModal, setShowMarkAsPaidModal] = useState(false);
  const [actionSubmitting, setActionSubmitting] = useState(false);

  const recordActions = useRecordActions({
    modelName: BONUS_RECORD_CONFIG.modelName,
    basePath: BONUS_RECORD_CONFIG.basePath,
    historyApiFn: bonusRecordsApi.getHistory,
    record: details,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name ||
      row?.employee_full_name ||
      row?.employee ||
      'Bonus Record',
  });

  // 4. Workflow Actions
  const handleConfirmApprove = async (remarks = '') => {
    setActionSubmitting(true);
    try {
      await bonusRecordsApi.approve(recordId, remarks);
      showToast('Bonus record approved successfully.', 'success');
      setShowApproveModal(false);
      await loadDetails();
    } catch (err) {
      showToast(err.message || 'Failed to approve bonus record.', 'danger');
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleConfirmReject = async (remarks = '') => {
    if (!remarks?.trim()) {
      showToast('Please provide a reason for rejection.', 'warning');
      return;
    }
    setActionSubmitting(true);
    try {
      await bonusRecordsApi.reject(recordId, remarks.trim());
      showToast('Bonus record rejected successfully.', 'success');
      setShowRejectModal(false);
      await loadDetails();
    } catch (err) {
      showToast(err.message || 'Failed to reject bonus record.', 'danger');
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleConfirmMarkAsPaid = async () => {
    setActionSubmitting(true);
    try {
      await bonusRecordsApi.markAsPaid(recordId);
      showToast('Bonus record marked as paid successfully.', 'success');
      setShowMarkAsPaidModal(false);
      await loadDetails();
    } catch (err) {
      showToast(err.message || 'Failed to mark bonus record as paid.', 'danger');
    } finally {
      setActionSubmitting(false);
    }
  };

  // 5. Header Action Handlers
  const handlers = useMemo(
    () => ({
      approve: () => setShowApproveModal(true),
      reject: () => setShowRejectModal(true),
      mark_as_paid: () => setShowMarkAsPaidModal(true),
      edit: editModal.show,
      delete: async () => {
        await bonusRecordsApi.delete(recordId);
        showToast('Bonus record deleted successfully.', 'success');
        router.push(BONUS_RECORD_CONFIG.basePath);
      },
      history: () => recordActions.recordHistoryModal.show(details || recordId),
    }),
    [recordId, router, editModal, recordActions, details]
  );

  // 6. Declarative Details Sections Configuration Hook
  const { sections } = useBonusRecordDetailsConfig({ details });

  const employee = details?.employee_details || {};
  const bonusType = details?.bonus_type_details || {};
  const payPeriod = details?.pay_period_details || {};

  const employeeName = employee.employee_full_name || 'Employee';
  const employeeId = employee.employee_id || details?.employee || '';
  const bonusName = bonusType.bonus_name || 'Bonus';
  const companyName = employee.company_name || '—';

  return (
    <DetailsStateGuard
      config={BONUS_RECORD_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title={`${employeeName} - ${bonusName}`}
        subtitle={`${BONUS_RECORD_CONFIG.title} • ID: ${employeeId || '—'} • Period: ${payPeriod.period_name || '—'} • Company: ${companyName}`}
        status={details?.status}
        status_display={details?.status_display}
        fallbackUrl={BONUS_RECORD_CONFIG.basePath}
        actions={BONUS_RECORD_DETAILS_ACTIONS}
        record={details}
        can={can}
        handlers={handlers}
        config={BONUS_RECORD_CONFIG}
        api={bonusRecordsApi}
        isHrm={true}
        onSignatorySuccess={loadDetails}
      />

      {/* Top KPI Metric Cards */}
      <BonusRecordKpiCards details={details} />

      {/* Declarative Details Section Rows */}
      <DetailsGrid sections={sections} />

      {/* Edit Modal */}
      <EditBonusRecordModal
        show={editModal.open}
        onHide={editModal.hide}
        record={details}
        companyId={companyId}
        onSuccess={loadDetails}
      />

      {/* Approve Confirmation Modal with Optional Remarks */}
      <ApproveModal
        show={showApproveModal}
        onHide={() => setShowApproveModal(false)}
        onConfirm={handleConfirmApprove}
        title="Approve Bonus Record"
        submitting={actionSubmitting}
        message={
          <>
            Are you sure you want to approve this bonus record of{' '}
            <strong>{formatCurrency(details?.bonus_amount)}</strong> for{' '}
            <strong>{employeeName}</strong>?
          </>
        }
      />

      {/* Reject Confirmation Modal with Required Reason */}
      <RejectModal
        show={showRejectModal}
        onHide={() => setShowRejectModal(false)}
        onConfirm={handleConfirmReject}
        title="Reject Bonus Record"
        submitting={actionSubmitting}
        message={
          <>
            You are about to reject the bonus record of{' '}
            <strong>{formatCurrency(details?.bonus_amount)}</strong> for{' '}
            <strong>{employeeName}</strong>.
          </>
        }
      />

      {/* Mark as Paid Confirmation Modal */}
      <ApproveModal
        show={showMarkAsPaidModal}
        onHide={() => setShowMarkAsPaidModal(false)}
        onConfirm={handleConfirmMarkAsPaid}
        title="Mark Bonus as Paid"
        icon="solar:wallet-money-broken"
        confirmLabel="Confirm Mark as Paid"
        showRemarks={false}
        submitting={actionSubmitting}
        message={
          <>
            Are you sure you want to mark this bonus record of{' '}
            <strong>{formatCurrency(details?.bonus_amount)}</strong> for{' '}
            <strong>{employeeName}</strong> as <strong>Paid</strong>?
          </>
        }
      />

      {/* Global Record History Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
