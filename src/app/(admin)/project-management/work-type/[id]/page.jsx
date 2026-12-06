'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudDetailsPage,
  FEATURE_KEYS,
  IconifyIcon,
  ModuleActionModals,
  showToast,
  SmartTableSection,
  useFeaturePermissions,
  useModal,
  useRecordActions,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { workTypeApi } from '../utils/workTypeApi';
import { WORK_TYPE_CONFIG } from '../config/module.config';
import { WORK_TYPE_DETAIL_CONFIG } from '../config/detail.config';
import WorkTypeModal from '../modals/WorkTypeModal';
import { workBreakdownApi } from '../../work-breakdown/utils/workBreakdownApi';
import { useWorkBreakdownTableConfig } from '../../work-breakdown/hooks/useWorkBreakdownTableConfig';
import WorkBreakdownModal from '../../work-breakdown/modals/WorkBreakdownModal';

function AssociatedBreakdownsSection({ workTypeRecord }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { can: breakdownCan } = useFeaturePermissions(FEATURE_KEYS.WORK_BREAKDOWN);

  const [searchText, setSearchText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const createModal = useModal();

  const workTypeId = workTypeRecord?.id;
  const companyId = workTypeRecord?.company?.id || '';
  const projectCode = workTypeRecord?.project?.project_code || '';
  const projectLabel = workTypeRecord?.project?.project_name
    ? `${workTypeRecord.project.project_name}${projectCode ? ` (${projectCode})` : ''}`
    : projectCode;

  const queryKey = ['work-type-breakdowns', companyId, workTypeId, searchText];

  const { data: breakdowns = [], isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const res = await workBreakdownApi.get({
        company_id: companyId,
        work_type_id: workTypeId,
        search: searchText || undefined,
      });
      return Array.isArray(res) ? res : res?.results || [];
    },
    enabled: Boolean(companyId && workTypeId),
  });

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['work-type-breakdowns', companyId, workTypeId] }),
    [companyId, queryClient, workTypeId]
  );

  const recordActions = useRecordActions({
    modelName: 'Work Breakdown',
    basePath: '/project-management/work-breakdown',
    selectedCompany: companyId,
    deleteApiFn: workBreakdownApi.delete,
    historyApiFn: workBreakdownApi.getHistory,
    modelHistoryApiFn: workBreakdownApi.getHistory,
    recordLabel: (row) => row?.name || 'Work Breakdown',
    onDeleteSuccess: invalidate,
  });

  const { columns } = useWorkBreakdownTableConfig();

  const actions = useMemo(
    () => [
      { key: 'view', onClick: recordActions.handleView },
      {
        key: 'delete',
        visibleWhen: (row) => !row?.has_children,
        onClick: recordActions.deleteConfirmModal.show,
      },
      { key: 'history', onClick: recordActions.recordHistoryModal.show },
    ],
    [recordActions]
  );

  const handleCreateBreakdown = useCallback(
    async (payload) => {
      setSubmitting(true);
      try {
        const created = await workBreakdownApi.create({
          ...payload,
          work_type: Number(workTypeId),
        });
        showToast('Work Breakdown created successfully.', 'success');
        createModal.hide();
        await invalidate();
        if (created?.id) {
          router.push(`/project-management/work-breakdown/${created.id}?company=${companyId}`);
        }
      } catch (err) {
        showToast(err?.message || 'Failed to create work breakdown.', 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [companyId, createModal, invalidate, router, workTypeId]
  );

  return (
    <div className="mt-3">
      <SmartTableSection
        title="Associated Work Breakdowns"
        titleIcon="solar:folder-open-broken"
        data={breakdowns}
        columns={columns}
        actions={actions}
        can={breakdownCan}
        company={companyId}
        tableLoading={isLoading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search associated work breakdowns…"
        onRowClick={recordActions.handleView}
        emptyText="No associated work breakdowns found for this work type."
        headerActions={
          <div className="d-flex align-items-center gap-2">
            {breakdownCan?.create && (
              <AppButton variant="primary" size="sm" onClick={createModal.show}>
                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                Create Work Breakdown
              </AppButton>
            )}
            <ModelHistoryButton
              show={Boolean(breakdownCan?.auditViewModel)}
              onClick={recordActions.modelHistoryModal.show}
            />
          </div>
        }
      />

      <WorkBreakdownModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        preselectedProject={projectCode}
        preselectedProjectLabel={projectLabel}
        preselectedWorkType={String(workTypeId || '')}
        preselectedWorkTypeLabel={workTypeRecord?.work_type || ''}
        disableWorkType={true}
        onSubmit={handleCreateBreakdown}
        submitting={submitting}
      />

      <ModuleActionModals recordActions={recordActions} />
    </div>
  );
}

function WorkTypeDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...WORK_TYPE_DETAIL_CONFIG,
      fallbackUrl: qs ? `/project-management/work-type?${qs}` : '/project-management/work-type',
    };
  }, [searchParams]);

  const actions = useMemo(() => [{ key: 'edit' }, { key: 'delete' }, { key: 'history' }], []);

  return (
    <CrudDetailsPage
      config={WORK_TYPE_CONFIG}
      detailConfig={detailConfig}
      api={workTypeApi}
      recordId={id}
      actions={actions}
      EditModal={WorkTypeModal}
      afterSections={({ record }) =>
        record ? <AssociatedBreakdownsSection workTypeRecord={record} /> : null
      }
    />
  );
}

export default function WorkTypeDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Project Management"
          title="Work Type Details"
          message="Loading work type details..."
        />
      }
    >
      <WorkTypeDetailContent />
    </Suspense>
  );
}
