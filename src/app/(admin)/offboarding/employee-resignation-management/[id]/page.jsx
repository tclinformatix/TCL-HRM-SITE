'use client';

import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useDetailsWorkflow from '@/hooks/useDetailsWorkflow';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';

import { RESIGNATION_CONFIG } from '../config/module.config';
import { resignationApi } from '../utils/resignationApi';
import { useResignationDetailsConfig } from '../hooks/useResignationDetailsConfig';
import EditResignationModal from '../modals/EditResignationModal';

export default function ResignationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const recordId = params?.id;

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(RESIGNATION_CONFIG);

  // 2. TanStack Query for record details (only runs if user has view permission)
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [RESIGNATION_CONFIG.queryKey, 'details', recordId],
    queryFn: () => resignationApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  // Extract company_id directly from the details API response (no fallback)
  const companyId = details?.company_id;

  // 3. Modals & Actions
  const editModal = useModal();

  const recordActions = useRecordActions({
    modelName: RESIGNATION_CONFIG.modelName,
    basePath: RESIGNATION_CONFIG.basePath,
    historyApiFn: resignationApi.getHistory,
    record: details,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || 'Resignation Request',
  });

  // 4. Universal Workflow Actions Hook (TanStack Query + Dynamic Backend Toasts)
  const { handlers, actionLoading } = useDetailsWorkflow({
    config: RESIGNATION_CONFIG,
    api: resignationApi,
    recordId,
    onSuccess: loadDetails,
    customHandlers: {
      edit: editModal.show,
      history: () => recordActions.recordHistoryModal.show(details || recordId),
    },
  });

  // 5. Declarative Details Sections Configuration Hook
  const { sections } = useResignationDetailsConfig({ details });

  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name || 'Resignation Request';
  const employeeId = employee?.employee_id || '';

  return (
    <DetailsStateGuard
      config={RESIGNATION_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title={`${fullName} - Resignation`}
        subtitle={`${RESIGNATION_CONFIG.title} • ID: ${employeeId || '—'}`}
        status={details?.status_display}
        fallbackUrl={RESIGNATION_CONFIG.basePath}
        actions={['edit', 'submit', 'cancel', 'history']}
        record={details}
        can={can}
        actionLoading={actionLoading}
        handlers={handlers}
        config={RESIGNATION_CONFIG}
        api={resignationApi}
        isHrm={true}
        onSignatorySuccess={loadDetails}
      />

      {/* Declarative Details Section Rows */}
      <DetailsGrid sections={sections} />

      {/* Edit Modal */}
      <EditResignationModal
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
