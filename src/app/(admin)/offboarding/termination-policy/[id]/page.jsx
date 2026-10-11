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

import { TERMINATION_POLICY_CONFIG } from '../config/module.config';
import { terminationPolicyApi } from '../utils/terminationPolicyApi';
import { useTerminationPolicyDetailsConfig } from '../hooks/useTerminationPolicyDetailsConfig';
import EditTerminationPolicyModal from '../modals/EditTerminationPolicyModal';

export default function TerminationPolicyDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const recordId = params?.id;

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(TERMINATION_POLICY_CONFIG);

  // 2. TanStack Query for record details
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [TERMINATION_POLICY_CONFIG.queryKey, 'details', recordId],
    queryFn: () => terminationPolicyApi.getById(recordId),
    enabled: Boolean(recordId && can?.view !== false),
  });

  // Extract company_id directly without arbitrary fallbacks
  const companyId = details?.company_id || details?.company;

  // 3. Modals & Actions
  const editModal = useModal();

  const recordActions = useRecordActions({
    modelName: TERMINATION_POLICY_CONFIG.modelName,
    basePath: TERMINATION_POLICY_CONFIG.basePath,
    deleteApiFn: terminationPolicyApi.delete,
    historyApiFn: terminationPolicyApi.getHistory,
    recordLabel: (row) => row?.notice_period_name || 'Termination Policy',
    onDeleteSuccess: () => {
      router.push(TERMINATION_POLICY_CONFIG.basePath);
    },
  });

  // 4. Universal Workflow Actions Hook
  const { handlers, actionLoading } = useDetailsWorkflow({
    config: TERMINATION_POLICY_CONFIG,
    api: terminationPolicyApi,
    recordId,
    onSuccess: loadDetails,
    customHandlers: {
      edit: editModal.show,
      delete: () => recordActions.deleteConfirmModal.show(details),
      history: () => recordActions.recordHistoryModal.show(recordId),
    },
  });

  // 5. Declarative Details Sections Configuration Hook
  const { sections } = useTerminationPolicyDetailsConfig({ details });

  const policyTitle = details?.notice_period_name || 'Termination Policy';

  return (
    <DetailsStateGuard
      config={TERMINATION_POLICY_CONFIG}
      can={can}
      permissionsLoading={permissionsLoading}
      dataLoading={pageLoading}
      record={details}
      error={fetchError}
    >
      {/* Declarative Details Header */}
      <DetailsHeader
        title={policyTitle}
        subtitle={TERMINATION_POLICY_CONFIG.title}
        fallbackUrl={TERMINATION_POLICY_CONFIG.basePath}
        actions={['edit', 'delete', 'history']}
        record={details}
        can={can}
        actionLoading={actionLoading}
        handlers={handlers}
        config={TERMINATION_POLICY_CONFIG}
        api={terminationPolicyApi}
        isHrm={false}
      />

      {/* Declarative Details Section Rows */}
      <DetailsGrid sections={sections} />

      {/* Edit Modal */}
      <EditTerminationPolicyModal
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
