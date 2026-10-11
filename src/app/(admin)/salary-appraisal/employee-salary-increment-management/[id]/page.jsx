'use client';

import { useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDetailsWorkflow from '@/hooks/useDetailsWorkflow';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';
import SignatoryCard, { hasSignatoryData } from '@/components/signatory/SignatoryCard';
import { showToast } from '@/utils/toast';

import { EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG } from '../config/module.config';
import { salaryIncrementManagementApi } from '../utils/salaryIncrementManagementApi';
import { useSalaryIncrementDetailsConfig } from '../hooks/useSalaryIncrementDetailsConfig';
import AssignmentComparisonCard from '../components/AssignmentComparisonCard';
import EditSalaryIncrementModal from '../modals/EditSalaryIncrementModal';

export default function EmployeeSalaryIncrementDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const recordId = params?.id;

  // 1. Declarative RBAC Permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG
  );

  // 2. TanStack Query for record details
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.queryKey, 'details', recordId],
    queryFn: () => salaryIncrementManagementApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  const companyId =
    details?.company_id

  // 3. Modals & Actions
  const editModal = useModal();
  const [submittingUpdate, setSubmittingUpdate] = useState(false);

  const recordActions = useRecordActions({
    modelName: EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.modelName,
    basePath: EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.basePath,
    historyApiFn: salaryIncrementManagementApi.getHistory,
    record: details,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || 'Salary Increment Request',
  });

  // 4. Universal Workflow Actions Hook
  const { handlers, actionLoading } = useDetailsWorkflow({
    config: EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG,
    api: salaryIncrementManagementApi,
    recordId,
    onSuccess: loadDetails,
    customHandlers: {
      edit: editModal.show,
      history: () => recordActions.recordHistoryModal.show(details || recordId),
    },
  });

  // 5. Declarative Details Sections Configuration Hook
  const { sections } = useSalaryIncrementDetailsConfig({ details });

  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name || 'Salary Increment';
  const employeeId = employee?.employee_id || '';

  const handleUpdate = async (formData) => {
    setSubmittingUpdate(true);
    try {
      await salaryIncrementManagementApi.update(recordId, formData);
      showToast('Salary increment request updated successfully.', 'success');
      editModal.hide();
      await loadDetails();
    } catch (err) {
      console.error('Failed to update salary increment:', err);
      showToast(err.message || 'Failed to update salary increment request.', 'danger');
    } finally {
      setSubmittingUpdate(false);
    }
  };

  return (
    <DetailsStateGuard
      config={EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title={`${fullName} - Salary Increment`}
        subtitle={`${EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.title} • ID: ${employeeId || '—'}`}
        status={details?.status_display || details?.status}
        backUrl={EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.basePath}
        actions={['edit', 'submit', 'cancel', 'history']}
        record={details}
        can={can}
        actionLoading={actionLoading}
        handlers={handlers}
        config={EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG}
        api={salaryIncrementManagementApi}
        isHrm={true}
        onSignatorySuccess={loadDetails}
      />

      <Row className="g-3">
        {/* Declarative Details Section Rows */}
        <Col xl={12}>
          <DetailsGrid sections={sections} />
        </Col>

        {/* Side-by-Side Assignment Progression Comparison */}
        <Col xl={12}>
          <AssignmentComparisonCard details={details} colProps={null} />
        </Col>

        {/* Signatory Approval Workflow Card (if present) */}
        {hasSignatoryData(details?.signatory_details) && (
          <Col xl={12}>
            <SignatoryCard
              signatoryData={details.signatory_details}
              isHrm={true}
              onActionSuccess={loadDetails}
            />
          </Col>
        )}
      </Row>

      {/* Edit Modal */}
      <EditSalaryIncrementModal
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
