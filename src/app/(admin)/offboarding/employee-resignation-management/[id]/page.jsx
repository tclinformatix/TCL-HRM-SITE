'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import DetailsStateGuard from '@/components/guards/DetailsStateGuard';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsHeader from '@/components/details/DetailsHeader';
import { DetailsGrid } from '@/components/details/DetailsCard';
import { showToast } from '@/utils/toast';

import { RESIGNATION_CONFIG } from '../config/module.config';
import { resignationApi } from '../utils/resignationApi';
import { useResignationDetailsConfig } from '../hooks/useResignationDetailsConfig';
import EditResignationModal from '../modals/EditResignationModal';

export default function ResignationDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const recordId = params?.id;
  const companyQuery = searchParams.get('company') || searchParams.get('company_id') || '';

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(RESIGNATION_CONFIG);

  // 2. TanStack Query for record details (only runs if user has view permission)
  const {
    data: details,
    isLoading: pageLoading,
    error: fetchError,
    refetch: loadDetails,
  } = useQuery({
    queryKey: [RESIGNATION_CONFIG.queryKey, 'details', recordId, companyQuery],
    queryFn: () =>
      resignationApi.getById(recordId, companyQuery ? { company_id: companyQuery } : {}),
    enabled: Boolean(recordId && can?.view !== false),
  });

  // 3. Modals & Action States
  const editModal = useModal();

  // Workflow mutations
  const submitMutation = useMutation({
    mutationFn: () => resignationApi.submit(recordId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [RESIGNATION_CONFIG.queryKey] });
      showToast('Resignation request submitted for approval successfully.', 'success');
      loadDetails();
    },
    onError: (err) => {
      showToast(err.message || 'Failed to submit resignation request.', 'danger');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => resignationApi.cancel(recordId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [RESIGNATION_CONFIG.queryKey] });
      showToast('Resignation request cancelled successfully.', 'success');
      loadDetails();
    },
    onError: (err) => {
      showToast(err.message || 'Failed to cancel resignation request.', 'danger');
    },
  });

  const handleCancelWorkflow = () => {
    if (window.confirm('Are you sure you want to cancel this resignation request?')) {
      cancelMutation.mutate();
    }
  };

  const recordActions = useRecordActions({
    modelName: RESIGNATION_CONFIG.modelName,
    basePath: RESIGNATION_CONFIG.basePath,
    historyApiFn: resignationApi.getHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || row?.employee_details?.name || 'Resignation Request',
  });

  // 4. Declarative Details Sections Configuration Hook
  const { sections } = useResignationDetailsConfig({ details });

  const employee = details?.employee_details || {};
  const fullName = employee?.employee_full_name || employee?.name || 'Employee';
  const employeeId = employee?.employee_id || '';
  const actionLoading = submitMutation.isPending || cancelMutation.isPending;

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
        status={details?.status_display || details?.status}
        backUrl={RESIGNATION_CONFIG.basePath}
        actions={['edit', 'submit', 'cancel', 'history']}
        record={details}
        can={can}
        actionLoading={actionLoading}
        handlers={{
          edit: editModal.show,
          submit: () => submitMutation.mutate(),
          cancel: handleCancelWorkflow,
          history: () => recordActions.recordHistoryModal.show(recordId),
        }}
      />

      {/* Declarative Details Section Rows */}
      <DetailsGrid sections={sections} />

      {/* Edit Modal */}
      <EditResignationModal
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
