'use client';

import React, { useState } from 'react';
import { CrudDetailsPage, useModal, showToast } from '@/core';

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

  const handleApprove = async (recordId, formData, reload) => {
    setSubmittingApprove(true);
    try {
      await automatedSalaryAppraisalApi.approve(recordId, formData);
      showToast('Automated salary appraisal approved successfully.', 'success');
      approveModal.hide();
      await reload();
    } catch (err) {
      showToast(err.message || 'Failed to approve automated salary appraisal.', 'danger');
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
        <AutomatedAppraisalTransitionCard details={record} colProps={{ xl: 12 }} />
      )}
      extraModals={({ record, reload }) => (
        <ApproveSalaryAppraisalModal
          show={approveModal.open}
          onHide={approveModal.hide}
          record={record}
          submitting={submittingApprove}
          onSubmit={(formData) => handleApprove(record?.id, formData, reload)}
        />
      )}
    />
  );
}
