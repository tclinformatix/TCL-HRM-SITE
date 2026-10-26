'use client';

import React, { useState } from 'react';
import { CrudDetailsPage, formatCurrency, showToast } from '@/core';
import { ApproveModal, RejectModal } from '@/components/modals';

import { BONUS_RECORD_CONFIG } from '../config/module.config';
import { bonusRecordsApi } from '../utils/bonusRecordsApi';
import { BONUS_RECORD_DETAIL_CONFIG } from '../config/detail.config';
import BonusRecordKpiCards from '../components/BonusRecordKpiCards';
import EditBonusRecordModal from '../modals/EditBonusRecordModal';

/**
 * Bonus Record Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Config-driven dynamic title, subtitle, status, and details grid from detail.config.js
 * - Top KPI metrics cards rendered in beforeSections slot
 * - Direct EditModal component reference adhering to Autonomous Company Protocol
 * - Integrated workflow actions (Approve, Reject, Mark as Paid, Edit, Delete, History)
 */
export default function BonusRecordDetailsPage() {
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showMarkAsPaidModal, setShowMarkAsPaidModal] = useState(false);
  const [actionSubmitting, setActionSubmitting] = useState(false);

  const handleConfirmApprove = async (recordId, remarks = '', reload) => {
    setActionSubmitting(true);
    try {
      const res = await bonusRecordsApi.approve(recordId, remarks);
      showToast(res?.detail || res?.message || 'Bonus record approved successfully.', 'success');
      setShowApproveModal(false);
      await reload();
    } catch (err) {
      showToast(err?.detail || err?.message || 'Failed to approve bonus record.', 'danger');
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleConfirmReject = async (recordId, remarks = '', reload) => {
    if (!remarks?.trim()) {
      showToast('Please provide a reason for rejection.', 'warning');
      return;
    }
    setActionSubmitting(true);
    try {
      const res = await bonusRecordsApi.reject(recordId, remarks.trim());
      showToast(res?.detail || res?.message || 'Bonus record rejected successfully.', 'success');
      setShowRejectModal(false);
      await reload();
    } catch (err) {
      showToast(err?.detail || err?.message || 'Failed to reject bonus record.', 'danger');
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleConfirmMarkAsPaid = async (recordId, reload) => {
    setActionSubmitting(true);
    try {
      const res = await bonusRecordsApi.markAsPaid(recordId);
      showToast(res?.detail || res?.message || 'Bonus record marked as paid successfully.', 'success');
      setShowMarkAsPaidModal(false);
      await reload();
    } catch (err) {
      showToast(err?.detail || err?.message || 'Failed to mark bonus record as paid.', 'danger');
    } finally {
      setActionSubmitting(false);
    }
  };

  return (
    <CrudDetailsPage
      config={BONUS_RECORD_CONFIG}
      detailConfig={BONUS_RECORD_DETAIL_CONFIG}
      api={bonusRecordsApi}
      EditModal={EditBonusRecordModal}
      beforeSections={({ record }) => <BonusRecordKpiCards details={record} />}
      customHandlers={{
        approve: () => setShowApproveModal(true),
        reject: () => setShowRejectModal(true),
        mark_as_paid: () => setShowMarkAsPaidModal(true),
      }}
      extraModals={({ record, reload }) => {
        const employeeName = record?.employee_details?.employee_full_name || record?.employee_full_name || 'Employee';
        return (
          <>
            {/* Approve Confirmation Modal with Optional Remarks */}
            <ApproveModal
              show={showApproveModal}
              onHide={() => setShowApproveModal(false)}
              onConfirm={(remarks) => handleConfirmApprove(record?.id, remarks, reload)}
              title="Approve Bonus Record"
              submitting={actionSubmitting}
              message={
                <>
                  Are you sure you want to approve this bonus record of{' '}
                  <strong>{formatCurrency(record?.bonus_amount)}</strong> for{' '}
                  <strong>{employeeName}</strong>?
                </>
              }
            />

            {/* Reject Confirmation Modal with Required Reason */}
            <RejectModal
              show={showRejectModal}
              onHide={() => setShowRejectModal(false)}
              onConfirm={(remarks) => handleConfirmReject(record?.id, remarks, reload)}
              title="Reject Bonus Record"
              submitting={actionSubmitting}
              message={
                <>
                  You are about to reject the bonus record of{' '}
                  <strong>{formatCurrency(record?.bonus_amount)}</strong> for{' '}
                  <strong>{employeeName}</strong>.
                </>
              }
            />

            {/* Mark as Paid Confirmation Modal */}
            <ApproveModal
              show={showMarkAsPaidModal}
              onHide={() => setShowMarkAsPaidModal(false)}
              onConfirm={() => handleConfirmMarkAsPaid(record?.id, reload)}
              title="Mark Bonus as Paid"
              icon="solar:wallet-money-broken"
              confirmLabel="Confirm Mark as Paid"
              showRemarks={false}
              submitting={actionSubmitting}
              message={
                <>
                  Are you sure you want to mark this bonus record of{' '}
                  <strong>{formatCurrency(record?.bonus_amount)}</strong> for{' '}
                  <strong>{employeeName}</strong> as <strong>Paid</strong>?
                </>
              }
            />
          </>
        );
      }}
    />
  );
}
