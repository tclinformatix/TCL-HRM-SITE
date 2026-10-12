'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDetailsWorkflow from '@/hooks/useDetailsWorkflow';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';

import { EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG } from '../config/module.config';
import { employeeSalaryIncrementRequestApi } from '../utils/employeeSalaryIncrementRequestApi';
import { useEmployeeSalaryIncrementRequestDetailsConfig } from '../hooks/useEmployeeSalaryIncrementRequestDetailsConfig';
import AssignmentComparisonCard from '../components/AssignmentComparisonCard';
import EditSalaryIncrementRequestModal from '../modals/EditSalaryIncrementRequestModal';

export default function EmployeeSalaryIncrementRequestDetailsPage() {
  const params = useParams();
  const recordId = params?.id;

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG
  );

  // 2. Authenticated Employee Profile & Company Context
  const { companyId: profileCompanyId } = useCurrentEmployee();

  // 3. TanStack Query for record details
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.queryKey, 'details', recordId],
    queryFn: () => employeeSalaryIncrementRequestApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  const companyId =
    details?.company ||
    details?.company_id ||
    details?.salary_structure_details?.company ||
    details?.employee_details?.company_id ||
    profileCompanyId ||
    '';

  // 3. Modals & Actions
  const editModal = useModal();

  const recordActions = useRecordActions({
    modelName: EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.modelName,
    basePath: EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.basePath,
    historyApiFn: employeeSalaryIncrementRequestApi.getHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name
        ? `${row.employee_details.employee_full_name} (#${row.id})`
        : `Request #${row?.id}`,
  });

  // 4. Universal Workflow Actions Hook
  const { handlers, actionLoading } = useDetailsWorkflow({
    config: EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG,
    api: employeeSalaryIncrementRequestApi,
    recordId,
    onSuccess: loadDetails,
    customHandlers: {
      edit: editModal.show,
      history: () => recordActions.recordHistoryModal.show(recordId),
    },
  });

  // 5. Declarative Details Sections Configuration Hook
  const { sections } = useEmployeeSalaryIncrementRequestDetailsConfig({ details });

  const employeeName = details?.employee_details?.employee_full_name;
  const pageTitle = employeeName
    ? `${employeeName} - Increment Request #${details?.id}`
    : `Salary Increment Request #${details?.id || recordId}`;

  return (
    <DetailsStateGuard
      config={EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title={pageTitle}
        subtitle={EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.title}
        status={details?.status_display}
        fallbackUrl={EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.basePath}
        actions={['edit', 'submit', 'cancel', 'history']}
        record={details}
        can={can}
        actionLoading={actionLoading}
        handlers={handlers}
        config={EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG}
        api={employeeSalaryIncrementRequestApi}
        isHrm={true}
        onSignatorySuccess={loadDetails}
      />

      {/* Side-by-Side Current vs Proposed Assignment Comparison */}
      <div className="mb-3">
        <AssignmentComparisonCard details={details} colProps={null} />
      </div>

      {/* Declarative Details Section Rows */}
      <DetailsGrid sections={sections} />

      {/* Edit Request Modal */}
      <EditSalaryIncrementRequestModal
        show={editModal.open}
        onHide={editModal.hide}
        record={details}
        companyId={companyId}
        onSuccess={loadDetails}
      />

      {/* Global Record History Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
