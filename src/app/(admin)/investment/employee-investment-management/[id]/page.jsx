'use client';

import { useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDetailsWorkflow from '@/hooks/useDetailsWorkflow';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';
import formatDateText from '@/utils/formatDateText';

import { EMPLOYEE_INVESTMENT_CONFIG } from '../config/module.config';
import { employeeInvestmentManagementApi } from '../utils/employeeInvestmentManagementApi';
import { useEmployeeInvestmentManagementDetailsConfig } from '../hooks/useEmployeeInvestmentManagementDetailsConfig';
import EditEmployeeInvestmentManagementModal from '../modals/EditEmployeeInvestmentManagementModal';

export default function EmployeeInvestmentManagementDetailsPage() {
  const params = useParams();
  const recordId = params?.id;

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(EMPLOYEE_INVESTMENT_CONFIG);

  // 2. TanStack Query for record details
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [EMPLOYEE_INVESTMENT_CONFIG.queryKey, 'details', recordId],
    queryFn: () => employeeInvestmentManagementApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  // 3. Modals & Actions
  const editModal = useModal();

  const recordActions = useRecordActions({
    modelName: EMPLOYEE_INVESTMENT_CONFIG.modelName,
    basePath: EMPLOYEE_INVESTMENT_CONFIG.basePath,
    historyApiFn: employeeInvestmentManagementApi.getHistory,
    record: details,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name
        ? `${row.employee_details.employee_full_name} (${row.investment_type_display || row.investment_type || 'Investment'})`
        : 'Employee Investment',
  });

  // 4. Universal Workflow Actions Hook (submit, cancel, edit, history)
  const { handlers, actionLoading } = useDetailsWorkflow({
    config: EMPLOYEE_INVESTMENT_CONFIG,
    api: employeeInvestmentManagementApi,
    recordId,
    onSuccess: loadDetails,
    customHandlers: {
      edit: editModal.show,
      history: () => recordActions.recordHistoryModal.show(details || recordId),
    },
  });

  // 5. Declarative Details Sections Configuration Hook
  const { sections } = useEmployeeInvestmentManagementDetailsConfig({ details });

  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name || employee?.name || 'Employee';
  const employeeId = employee?.employee_id || '';

  // Normalized record to bridge declaration_status with standard status contracts
  const normalizedRecord = useMemo(() => {
    if (!details) return null;
    return {
      ...details,
      status: details.declaration_status,
      status_display: details.declaration_status_display || details.declaration_status,
    };
  }, [details]);

  return (
    <DetailsStateGuard
      config={EMPLOYEE_INVESTMENT_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title={`${fullName} - Investment Details`}
        subtitle={`Fiscal Year: ${details?.fiscal_year || '—'} | Declared: ${details?.declaration_date ? formatDateText(details.declaration_date) : '—'}`}
        status={details?.declaration_status_display || details?.declaration_status}
        fallbackUrl={EMPLOYEE_INVESTMENT_CONFIG.basePath}
        actions={['edit', 'submit', 'cancel', 'history']}
        record={normalizedRecord}
        can={can}
        actionLoading={actionLoading}
        handlers={handlers}
        config={EMPLOYEE_INVESTMENT_CONFIG}
        api={employeeInvestmentManagementApi}
        isHrm={true}
        showSignatory={true}
        onSignatorySuccess={loadDetails}
      />

      {/* Declarative Details Section Rows */}
      <DetailsGrid sections={sections} />

      {/* Edit Investment Modal */}
      <EditEmployeeInvestmentManagementModal
        show={editModal.open}
        onHide={editModal.hide}
        record={details}
        onSuccess={loadDetails}
      />

      {/* Global Record History Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
