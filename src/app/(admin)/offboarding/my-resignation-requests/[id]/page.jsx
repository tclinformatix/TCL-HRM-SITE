'use client';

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

import { MY_RESIGNATION_CONFIG } from '../config/module.config';
import { myResignationRequestApi } from '../utils/myResignationRequestApi';
import { useMyResignationDetailsConfig } from '../hooks/useMyResignationDetailsConfig';
import EditMyResignationRequestModal from '../modals/EditMyResignationRequestModal';

export default function MyResignationDetailsPage() {
  const params = useParams();
  const recordId = params?.id;

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(MY_RESIGNATION_CONFIG);

  // 2. TanStack Query for record details (only runs if user has view permission)
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [MY_RESIGNATION_CONFIG.queryKey, 'details', recordId],
    queryFn: () => myResignationRequestApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  // Authenticated Employee Profile & Company Context
  const { companyId: profileCompanyId } = useCurrentEmployee();
  const companyId = details?.company_id || profileCompanyId;

  // 3. Modals & Actions
  const editModal = useModal();

  const recordActions = useRecordActions({
    modelName: MY_RESIGNATION_CONFIG.modelName,
    basePath: MY_RESIGNATION_CONFIG.basePath,
    historyApiFn: myResignationRequestApi.getHistory,
    recordLabel: (row) =>
      row?.resignation_reason_display || 'Resignation Request',
  });

  // 4. Universal Workflow Actions Hook (TanStack Query + Dynamic Backend Toasts)
  const { handlers, actionLoading } = useDetailsWorkflow({
    config: MY_RESIGNATION_CONFIG,
    api: myResignationRequestApi,
    recordId,
    onSuccess: loadDetails,
    customHandlers: {
      edit: editModal.show,
      history: () => recordActions.recordHistoryModal.show(recordId),
    },
  });

  // 5. Declarative Details Sections Configuration Hook
  const { sections } = useMyResignationDetailsConfig({ details });

  const reasonTitle = details?.resignation_reason_display || details?.resignation_reason || 'Resignation Request';

  return (
    <DetailsStateGuard
      config={MY_RESIGNATION_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title={`My Resignation Request - ${reasonTitle}`}
        subtitle={MY_RESIGNATION_CONFIG.title}
        status={details?.status_display}
        fallbackUrl={MY_RESIGNATION_CONFIG.basePath}
        actions={['edit', 'submit', 'cancel', 'history']}
        record={details}
        can={can}
        actionLoading={actionLoading}
        handlers={handlers}
        config={MY_RESIGNATION_CONFIG}
        api={myResignationRequestApi}
        isHrm={true}
        onSignatorySuccess={loadDetails}
      />

      {/* Declarative Details Section Rows */}
      <DetailsGrid sections={sections} />

      {/* Edit Modal */}
      <EditMyResignationRequestModal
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
