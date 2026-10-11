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

import { RESIGNATION_POLICY_CONFIG } from '../config/module.config';
import { resignationPolicyApi } from '../utils/resignationPolicyApi';
import { useResignationPolicyDetailsConfig } from '../hooks/useResignationPolicyDetailsConfig';
import EditResignationPolicyModal from '../modals/EditResignationPolicyModal';

export default function ResignationPolicyDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const recordId = params?.id;

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(RESIGNATION_POLICY_CONFIG);

  // 2. TanStack Query for record details
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [RESIGNATION_POLICY_CONFIG.queryKey, 'details', recordId],
    queryFn: () => resignationPolicyApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  // Extract company_id directly without arbitrary fallbacks
  const companyId = details?.company_id || details?.company;

  // 3. Modals & Actions
  const editModal = useModal();

  const recordActions = useRecordActions({
    modelName: RESIGNATION_POLICY_CONFIG.modelName,
    basePath: RESIGNATION_POLICY_CONFIG.basePath,
    deleteApiFn: resignationPolicyApi.delete,
    historyApiFn: resignationPolicyApi.getHistory,
    recordLabel: (row) => row?.notice_period_name || 'Resignation Policy',
    onDeleteSuccess: () => {
      router.push(RESIGNATION_POLICY_CONFIG.basePath);
    },
  });

  // 4. Universal Workflow Actions Hook
  const { handlers, actionLoading } = useDetailsWorkflow({
    config: RESIGNATION_POLICY_CONFIG,
    api: resignationPolicyApi,
    recordId,
    onSuccess: loadDetails,
    customHandlers: {
      edit: editModal.show,
      delete: () => recordActions.deleteConfirmModal.show(details),
      history: () => recordActions.recordHistoryModal.show(recordId),
    },
  });

  // 5. Declarative Details Sections Configuration Hook
  const { sections } = useResignationPolicyDetailsConfig({ details });

  const policyTitle = details?.notice_period_name || 'Resignation Policy';

  return (
    <DetailsStateGuard
      config={RESIGNATION_POLICY_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title={policyTitle}
        subtitle={RESIGNATION_POLICY_CONFIG.title}
        fallbackUrl={RESIGNATION_POLICY_CONFIG.basePath}
        actions={['edit', 'delete', 'history']}
        record={details}
        can={can}
        actionLoading={actionLoading}
        handlers={handlers}
        config={RESIGNATION_POLICY_CONFIG}
        api={resignationPolicyApi}
        isHrm={false}
      />

      {/* Declarative Details Section Rows */}
      <DetailsGrid sections={sections} />

      {/* Edit Modal */}
      <EditResignationPolicyModal
        show={editModal.open}
        onHide={editModal.hide}
        record={details}
        onSuccess={loadDetails}
      />

      {/* Global Record Actions Modals (Delete Confirm & History) */}
      <ModuleActionModals recordActions={recordActions} />
    </DetailsStateGuard>
  );
}
