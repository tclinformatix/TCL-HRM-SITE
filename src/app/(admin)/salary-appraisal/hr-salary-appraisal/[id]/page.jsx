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

import { HR_SALARY_APPRAISAL_CONFIG } from '../config/module.config';
import { hrSalaryAppraisalApi } from '../utils/hrSalaryAppraisalApi';
import { useHrSalaryAppraisalDetailsConfig } from '../hooks/useHrSalaryAppraisalDetailsConfig';
import AppraisalTransitionCard from '../components/AppraisalTransitionCard';
import EditSalaryAppraisalModal from '../modals/EditSalaryAppraisalModal';

export default function HrSalaryAppraisalDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const recordId = params?.id;

  // 1. Declarative RBAC Permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    HR_SALARY_APPRAISAL_CONFIG
  );

  // 2. TanStack Query for record details
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [HR_SALARY_APPRAISAL_CONFIG.queryKey, 'details', recordId],
    queryFn: () => hrSalaryAppraisalApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  const companyId =
    details?.company_id ||
    details?.company_details?.id ||
    details?.current_working_location_details?.company_id;

  // 3. Modals & Actions
  const editModal = useModal();
  const [submittingUpdate, setSubmittingUpdate] = useState(false);

  const recordActions = useRecordActions({
    modelName: HR_SALARY_APPRAISAL_CONFIG.modelName,
    basePath: HR_SALARY_APPRAISAL_CONFIG.basePath,
    historyApiFn: hrSalaryAppraisalApi.getHistory,
    record: details,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || 'Salary Appraisal',
  });

  // 4. Universal Workflow Actions Hook
  const { handlers, actionLoading } = useDetailsWorkflow({
    config: HR_SALARY_APPRAISAL_CONFIG,
    api: hrSalaryAppraisalApi,
    recordId,
    onSuccess: loadDetails,
    customHandlers: {
      edit: editModal.show,
      history: () => recordActions.recordHistoryModal.show(details || recordId),
    },
  });

  // 5. Declarative Details Sections Configuration Hook
  const { sections } = useHrSalaryAppraisalDetailsConfig({ details });

  const emp = details?.employee_details || {};
  const fullName = emp.employee_full_name || 'Employee';
  const employeeId = emp.employee_id || '';

  const handleUpdate = async (formData) => {
    setSubmittingUpdate(true);
    try {
      await hrSalaryAppraisalApi.update(recordId, formData);
      showToast('Salary appraisal updated successfully.', 'success');
      editModal.hide();
      await loadDetails();
    } catch (err) {
      console.error('Failed to update salary appraisal:', err);
      showToast(err.message || 'Failed to update salary appraisal.', 'danger');
    } finally {
      setSubmittingUpdate(false);
    }
  };

  const handleDeleteSuccess = () => {
    router.push(HR_SALARY_APPRAISAL_CONFIG.basePath);
  };

  return (
    <DetailsStateGuard
      config={HR_SALARY_APPRAISAL_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title={`${fullName} (${employeeId || '—'})`}
        subtitle={`${HR_SALARY_APPRAISAL_CONFIG.title} • ID: ${employeeId || '—'}`}
        status={details?.is_applied !== undefined ? (details.is_applied ? 'applied' : 'scheduled') : (details?.auto_created_approval_status || details?.status)}
        fallbackUrl={HR_SALARY_APPRAISAL_CONFIG.basePath}
        actions={['edit', 'delete', 'history']}
        record={details}
        can={can}
        actionLoading={actionLoading}
        handlers={handlers}
        config={HR_SALARY_APPRAISAL_CONFIG}
        api={hrSalaryAppraisalApi}
        isHrm={true}
        canUpdate={can.update !== false && details?.can_edit !== false}
        canDelete={can.delete !== false && details?.can_delete !== false}
        onDeleteSuccess={handleDeleteSuccess}
        onSignatorySuccess={loadDetails}
      />

      {/* Declarative Details Section Rows */}
      <DetailsGrid sections={sections}>
        {/* Side-by-Side Position & Structure Transition Comparison */}
        <AppraisalTransitionCard details={details} colProps={{ xl: 12 }} />
      </DetailsGrid>

      {/* Edit Modal */}
      <EditSalaryAppraisalModal
        show={editModal.open}
        onHide={editModal.hide}
        record={details}
        companyId={companyId}
        submitting={submittingUpdate}
        onSubmit={handleUpdate}
      />

      {/* Global Action Modals (Record History & Model History) */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
