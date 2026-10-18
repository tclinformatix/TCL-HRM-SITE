'use client';

import React, { useState } from 'react';
import { CrudDetailsPage, useModal, formatCurrency, showToast } from '@/core';
import { ApproveModal, RejectModal } from '@/components/modals';

import { BONUS_RECORD_CONFIG } from '../config/module.config';
import { bonusRecordsApi } from '../utils/bonusRecordsApi';
import {
  buildBonusRecordDetailsSections,
  BONUS_RECORD_DETAILS_ACTIONS,
} from '../hooks/useBonusRecordDetailsConfig';
import BonusRecordKpiCards from '../components/BonusRecordKpiCards';
import EditBonusRecordModal from '../modals/EditBonusRecordModal';

/**
 * Bonus Record Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Config-driven dynamic title, subtitle, status, and details grid
 * - Top KPI metrics cards rendered in beforeSections slot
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
      await bonusRecordsApi.approve(recordId, remarks);
      showToast('Bonus record approved successfully.', 'success');
      setShowApproveModal(false);
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to approve bonus record.', 'danger');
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
      await bonusRecordsApi.reject(recordId, remarks.trim());
      showToast('Bonus record rejected successfully.', 'success');
      setShowRejectModal(false);
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to reject bonus record.', 'danger');
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleConfirmMarkAsPaid = async (recordId, reload) => {
    setActionSubmitting(true);
    try {
      await bonusRecordsApi.markAsPaid(recordId);
      showToast('Bonus record marked as paid successfully.', 'success');
      setShowMarkAsPaidModal(false);
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to mark bonus record as paid.', 'danger');
    } finally {
      setActionSubmitting(false);
    }
  };

  return (
    <CrudDetailsPage
      config={BONUS_RECORD_CONFIG}
      api={bonusRecordsApi}
      actions={BONUS_RECORD_DETAILS_ACTIONS}
      title={(record) => {
        const employeeName = record?.employee_details?.employee_full_name || record?.employee_full_name || 'Employee';
        const bonusName = record?.bonus_type_details?.bonus_name || 'Bonus';
        return `${employeeName} - ${bonusName}`;
      }}
      subtitle={(record) => {
        const employee = record?.employee_details || {};
        const payPeriod = record?.pay_period_details || {};
        const employeeId = employee.employee_id || record?.employee || '—';
        const periodName = payPeriod.period_name || '—';
        const companyName = employee.company_name || '—';
        return `${BONUS_RECORD_CONFIG.title} • ID: ${employeeId} • Period: ${periodName} • Company: ${companyName}`;
      }}
      status={(record) => record?.status}
      status_display={(record) => record?.status_display}
      sections={(record) => buildBonusRecordDetailsSections(record)}
      customHandlers={{
        approve: () => setShowApproveModal(true),
        reject: () => setShowRejectModal(true),
        mark_as_paid: () => setShowMarkAsPaidModal(true),
      }}
      beforeSections={({ record }) => <BonusRecordKpiCards details={record} />}
      EditModal={(modalProps) => (
        <EditBonusRecordModal
          {...modalProps}
          record={modalProps.record}
          companyId={modalProps.record?.company_id}
          onSuccess={modalProps.onSuccess}
        />
      )}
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
