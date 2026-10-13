'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDetailsWorkflow from '@/hooks/useDetailsWorkflow';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';

import { TERMINATION_CONFIG } from '../config/module.config';
import { terminationApi } from '../utils/terminationApi';
import { useTerminationDetailsConfig } from '../hooks/useTerminationDetailsConfig';
import EditTerminationModal from '../modals/EditTerminationModal';

export default function TerminationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const recordId = params?.id;

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(TERMINATION_CONFIG);

  // 2. TanStack Query for record details (only runs if user has view permission)
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [TERMINATION_CONFIG.queryKey, 'details', recordId],
    queryFn: () => terminationApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  // Extract company_id directly from the details API response or query params
  const queryCompanyId = searchParams.get('company') || searchParams.get('company_id') || '';
  const rawCompany =
    details?.company_id ||
    (typeof details?.company === 'object' ? details?.company?.id : details?.company) ||
    details?.employee_details?.company_id ||
    (typeof details?.employee_details?.company === 'object'
      ? details?.employee_details?.company?.id
      : details?.employee_details?.company) ||
    queryCompanyId ||
    '';
  const companyId = rawCompany ? String(rawCompany) : '';

  // 3. Modals & Actions
  const editModal = useModal();

  const recordActions = useRecordActions({
    modelName: TERMINATION_CONFIG.modelName,
    basePath: TERMINATION_CONFIG.basePath,
    selectedCompany: companyId || undefined,
    historyApiFn: terminationApi.getHistory,
    record: details,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || 'Termination Record',
  });

  // 4. Universal Workflow Actions Hook (TanStack Query + Dynamic Backend Toasts)
  const { handlers, actionLoading } = useDetailsWorkflow({
    config: TERMINATION_CONFIG,
    api: terminationApi,
    recordId,
    onSuccess: loadDetails,
    customHandlers: {
      edit: editModal.show,
      history: () => recordActions.recordHistoryModal.show(details || recordId),
    },
  });

  // 5. Declarative Details Sections Configuration Hook
  const { sections } = useTerminationDetailsConfig({ details });

  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name || 'Termination Record';

  return (
    <DetailsStateGuard
      config={TERMINATION_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title={`${fullName} - Termination`}
        subtitle={TERMINATION_CONFIG.title}
        status={details?.status_display}
        fallbackUrl={TERMINATION_CONFIG.basePath}
        actions={['edit', 'submit', 'cancel', 'history']}
        record={details}
        can={can}
        actionLoading={actionLoading}
        handlers={handlers}
        config={TERMINATION_CONFIG}
        api={terminationApi}
        isHrm={true}
        onSignatorySuccess={loadDetails}
      />

      {/* Declarative Details Section Rows */}
      <DetailsGrid sections={sections} />

      {/* Edit Modal */}
      <EditTerminationModal
        show={editModal.open}
        onHide={editModal.hide}
        record={details}
        companyId={companyId}
        onSuccess={loadDetails}
      />

      {/* Global Record Actions Modals (Record History) */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
