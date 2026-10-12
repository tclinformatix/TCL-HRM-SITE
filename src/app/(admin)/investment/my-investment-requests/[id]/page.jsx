'use client';

import { useMemo } from 'react';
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
import formatDateText from '@/utils/formatDateText';

import { MY_INVESTMENT_CONFIG } from '../config/module.config';
import { employeeInvestmentRequestApi } from '../utils/employeeInvestmentRequestApi';
import { useMyInvestmentRequestDetailsConfig } from '../hooks/useMyInvestmentRequestDetailsConfig';
import EditEmployeeInvestmentRequestModal from '../modals/EditEmployeeInvestmentRequestModal';

export default function MyInvestmentRequestDetailsPage() {
  const params = useParams();
  const recordId = params?.id;

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(MY_INVESTMENT_CONFIG);

  // 2. Authenticated Employee Profile & Company Context
  const { companyId: profileCompanyId } = useCurrentEmployee();

  // 3. TanStack Query for record details
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [MY_INVESTMENT_CONFIG.queryKey, 'details', recordId],
    queryFn: () => employeeInvestmentRequestApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  const companyId = details?.company_id || details?.company || profileCompanyId || '';

  // 3. Modals & Actions
  const editModal = useModal();

  const recordActions = useRecordActions({
    modelName: MY_INVESTMENT_CONFIG.modelName,
    basePath: MY_INVESTMENT_CONFIG.basePath,
    record: details,
    recordLabel: (row) => row?.investment_type_display || 'Investment Request',
  });

  // 4. Universal Workflow Actions Hook (submit, cancel, edit)
  const { handlers, actionLoading } = useDetailsWorkflow({
    config: MY_INVESTMENT_CONFIG,
    api: employeeInvestmentRequestApi,
    recordId,
    onSuccess: loadDetails,
    customHandlers: {
      edit: editModal.show,
    },
  });

  // 5. Declarative Details Sections Configuration Hook
  const { sections } = useMyInvestmentRequestDetailsConfig({ details });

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
      config={MY_INVESTMENT_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title="My Investment Request"
        subtitle={`Fiscal Year: ${details?.fiscal_year || '—'} | Declared: ${details?.declaration_date ? formatDateText(details.declaration_date) : '—'}`}
        status={details?.declaration_status_display || details?.declaration_status}
        fallbackUrl={MY_INVESTMENT_CONFIG.basePath}
        actions={['edit', 'submit', 'cancel']}
        record={normalizedRecord}
        can={can}
        actionLoading={actionLoading}
        handlers={handlers}
        config={MY_INVESTMENT_CONFIG}
        api={employeeInvestmentRequestApi}
        isHrm={true}
        showSignatory={false}
      />

      {/* Declarative Details Section Rows */}
      <DetailsGrid sections={sections} />

      {/* Edit Investment Request Modal */}
      <EditEmployeeInvestmentRequestModal
        show={editModal.open}
        onHide={editModal.hide}
        record={details}
        companyId={companyId}
        onSuccess={loadDetails}
      />

      {/* Global Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
