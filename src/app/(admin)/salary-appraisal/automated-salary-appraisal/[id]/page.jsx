'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDetailsWorkflow from '@/hooks/useDetailsWorkflow';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';
import { showToast } from '@/utils/toast';

import { AUTOMATED_SALARY_APPRAISAL_CONFIG } from '../config/module.config';
import { automatedSalaryAppraisalApi } from '../utils/automatedSalaryAppraisalApi';
import { useAutomatedSalaryAppraisalDetailsConfig } from '../hooks/useAutomatedSalaryAppraisalDetailsConfig';
import AutomatedAppraisalTransitionCard from '../components/AutomatedAppraisalTransitionCard';
import ApproveSalaryAppraisalModal from '../modals/ApproveSalaryAppraisalModal';

export default function AutomatedSalaryAppraisalDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const recordId = params?.id;

  // 1. Declarative RBAC Permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    AUTOMATED_SALARY_APPRAISAL_CONFIG
  );

  // 2. TanStack Query for record details
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [AUTOMATED_SALARY_APPRAISAL_CONFIG.queryKey, 'details', recordId],
    queryFn: () => automatedSalaryAppraisalApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  // 3. Modals & Actions
  const approveModal = useModal();
  const [submittingApprove, setSubmittingApprove] = useState(false);

  const recordActions = useRecordActions({
    modelName: AUTOMATED_SALARY_APPRAISAL_CONFIG.modelName,
    basePath: AUTOMATED_SALARY_APPRAISAL_CONFIG.basePath,
    historyApiFn: automatedSalaryAppraisalApi.getHistory,
    record: details,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || 'Automated Appraisal',
  });

  // 4. Universal Workflow Actions Hook
  const { handlers, actionLoading } = useDetailsWorkflow({
    config: AUTOMATED_SALARY_APPRAISAL_CONFIG,
    api: automatedSalaryAppraisalApi,
    recordId,
    onSuccess: loadDetails,
    customHandlers: {
      approve: approveModal.show,
      history: () => recordActions.recordHistoryModal.show(details || recordId),
    },
  });

  // 5. Declarative Details Sections Configuration Hook
  const { sections } = useAutomatedSalaryAppraisalDetailsConfig({ details });

  const emp = details?.employee_details || {};
  const fullName = emp.employee_full_name || 'Employee';
  const employeeId = emp.employee_id || '';

  const handleApprove = async (formData) => {
    setSubmittingApprove(true);
    try {
      await automatedSalaryAppraisalApi.approve(recordId, formData);
      showToast('Automated salary appraisal approved successfully.', 'success');
      approveModal.hide();
      await loadDetails();
    } catch (err) {
      console.error('Failed to approve automated salary appraisal:', err);
      showToast(err.message || 'Failed to approve automated salary appraisal.', 'danger');
    } finally {
      setSubmittingApprove(false);
    }
  };

  const handleDeleteSuccess = () => {
    router.push(AUTOMATED_SALARY_APPRAISAL_CONFIG.basePath);
  };

  return (
    <DetailsStateGuard
      config={AUTOMATED_SALARY_APPRAISAL_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title={`${fullName} (${employeeId || '—'})`}
        subtitle={`${AUTOMATED_SALARY_APPRAISAL_CONFIG.title} • ID: ${employeeId || '—'}`}
        status={details?.auto_created_approval_status || details?.status}
        fallbackUrl={AUTOMATED_SALARY_APPRAISAL_CONFIG.basePath}
        actions={['approve', 'reject', 'delete', 'history']}
        record={details}
        can={can}
        actionLoading={actionLoading}
        handlers={handlers}
        config={AUTOMATED_SALARY_APPRAISAL_CONFIG}
        api={automatedSalaryAppraisalApi}
        isHrm={true}
        canDelete={can.delete !== false && details?.can_delete !== false}
        onDeleteSuccess={handleDeleteSuccess}
      />

      {/* Declarative Details Section Rows */}
      <DetailsGrid sections={sections}>
        {/* Side-by-Side Position & Structure Transition Comparison */}
        <AutomatedAppraisalTransitionCard details={details} colProps={{ xl: 12 }} />
      </DetailsGrid>

      {/* Approve Modal */}
      <ApproveSalaryAppraisalModal
        show={approveModal.open}
        onHide={approveModal.hide}
        record={details}
        submitting={submittingApprove}
        onSubmit={handleApprove}
      />

      {/* Global Action Modals (Record History & Model History) */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
