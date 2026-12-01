'use client';

import React, { useState } from 'react';
import { CrudDetailsPage, useModal, showToast, applyServerErrors } from '@/core';

import { AUTOMATED_SALARY_APPRAISAL_CONFIG } from '../config/module.config';
import { detailConfig } from '../config/detail.config';
import { automatedSalaryAppraisalApi } from '../utils/automatedSalaryAppraisalApi';
import AutomatedAppraisalTransitionCard from '../components/AutomatedAppraisalTransitionCard';
import ApproveSalaryAppraisalModal from '../modals/ApproveSalaryAppraisalModal';

/**
 * Automated Salary Appraisal Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - Fully declarative RBAC permission guard & TanStack Query lifecycle
 * - Config-driven title, subtitle, status, sections, and actions from detail.config.js
 * - Transition comparison card rendered in afterSections slot
 * - Approval modal workflow connected via customHandlers
 */
export default function AutomatedSalaryAppraisalDetailsPage() {
  const approveModal = useModal();
  const [submittingApprove, setSubmittingApprove] = useState(false);

  const handleApprove = async (recordId, formData, form, reload) => {
    setSubmittingApprove(true);
    try {
      const res = await automatedSalaryAppraisalApi.approve(recordId, formData);
      const successMsg =
        res?.detail ||
        res?.message ||
        res?.msg ||
        'Automated salary appraisal approved successfully.';
      showToast(successMsg, 'success');
      approveModal.hide();
      await reload();
    } catch (err) {
      const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
      if (!mapped) {
        const errorMsg =
          err.response?.data?.detail ||
          err.response?.data?.message ||
          err.response?.data?.msg ||
          err.detail ||
          err.message ||
          'Failed to approve automated salary appraisal.';
        showToast(errorMsg, 'danger');
      }
    } finally {
      setSubmittingApprove(false);
    }
  };

  return (
    <CrudDetailsPage
      config={AUTOMATED_SALARY_APPRAISAL_CONFIG}
      detailConfig={detailConfig}
      api={automatedSalaryAppraisalApi}
      customHandlers={{
        approve: approveModal.show,
      }}
      afterSections={({ record }) => (
        <AutomatedAppraisalTransitionCard
          details={record}
          colProps={{ xl: 12 }}
          guideAnchor="auto-created-appraisals/detail.transition"
        />
      )}
      extraModals={({ record, reload }) => (
        <ApproveSalaryAppraisalModal
          show={approveModal.open}
          onHide={approveModal.hide}
          record={record}
          submitting={submittingApprove}
          onSubmit={(formData, form) => handleApprove(record?.id, formData, form, reload)}
          guideId="auto-created-appraisals/detail.approve"
        />
      )}
    />
  );
}
