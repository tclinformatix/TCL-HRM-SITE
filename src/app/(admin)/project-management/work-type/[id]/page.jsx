'use client';

import { useCallback, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  CrudDetailsPage,
  CrudTabTable,
  handleFormError,
  HistoryViewModal,
  ModelHistoryButton,
  showToast,
  useModal,
} from '@/core';
import { workTypeApi } from '../utils/workTypeApi';
import {
  WORK_TYPE_BREAKDOWNS_TAB,
  WORK_TYPE_CONFIG,
} from '../config/module.config';
import { WORK_TYPE_DETAIL_CONFIG } from '../config/detail.config';
import { WORK_TYPE_FORM_CONFIG } from '../config/form.config';
import { workBreakdownApi } from '../../work-breakdown/utils/workBreakdownApi';
import { useWorkBreakdownTableConfig } from '../../work-breakdown/hooks/useWorkBreakdownTableConfig';
import WorkBreakdownModal from '../../work-breakdown/modals/WorkBreakdownModal';

function AssociatedBreakdownsSection({ workTypeRecord }) {
  const router = useRouter();
  const modelHistoryModal = useModal();
  const [submitting, setSubmitting] = useState(false);

  const workTypeId = workTypeRecord?.id;
  const companyId = workTypeRecord?.company?.id || '';
  const projectCode = workTypeRecord?.project?.project_code || '';
  const projectLabel = workTypeRecord?.project?.project_name
    ? `${workTypeRecord.project.project_name}${projectCode ? ` (${projectCode})` : ''}`
    : projectCode;

  const { columns } = useWorkBreakdownTableConfig();

  const createModalProps = useMemo(
    () => ({
      companyId,
      preselectedProject: projectCode,
      preselectedProjectLabel: projectLabel,
      preselectedWorkType: String(workTypeId || ''),
      preselectedWorkTypeLabel: workTypeRecord?.work_type || '',
      disableWorkType: true,
      submitting,
    }),
    [
      companyId,
      projectCode,
      projectLabel,
      workTypeId,
      workTypeRecord?.work_type,
      submitting,
    ]
  );

  const handleCreateBreakdown = useCallback(
    async (payload, crudTab, formArg) => {
      setSubmitting(true);
      try {
        const created = await workBreakdownApi.create({
          ...payload,
          work_type: Number(workTypeId),
        });
        showToast('Work Breakdown created successfully.', 'success');
        crudTab.createModal.hide();
        await crudTab.refetch();
        if (created?.id) {
          router.push(`/project-management/work-breakdown/${created.id}?company=${companyId}`);
        }
      } catch (err) {
        handleFormError(err, formArg, 'Failed to create work breakdown.');
      } finally {
        setSubmitting(false);
      }
    },
    [companyId, router, workTypeId]
  );

  return (
    <div className="mt-3">
      <CrudTabTable
        config={WORK_TYPE_BREAKDOWNS_TAB}
        api={workBreakdownApi}
        parentRecord={workTypeRecord}
        columns={columns}
        CreateModal={WorkBreakdownModal}
        createModalProps={createModalProps}
        onCreateSubmit={handleCreateBreakdown}
        headerActions={({ can }) => (
          <ModelHistoryButton
            show={Boolean(can?.auditViewModel || can?.auditView)}
            onClick={modelHistoryModal.show}
          />
        )}
        rowActions={(defaultActions) => [
          {
            key: 'view',
            label: 'View Details',
            icon: 'solar:eye-broken',
            variant: 'primary',
            onClick: (row) =>
              router.push(`/project-management/work-breakdown/${row.id}?company=${companyId}`),
          },
          ...defaultActions.map((act) =>
            act.key === 'delete'
              ? {
                  ...act,
                  hidden: (row) => Boolean(act.hidden?.(row)) || Boolean(row?.has_children),
                }
              : act
          ),
        ]}
        colProps={false}
        guideId="work_type.associated_breakdowns"
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={() => workBreakdownApi.getHistory()}
        modelName="Work Breakdown"
      />
    </div>
  );
}

export default function WorkTypeDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...WORK_TYPE_DETAIL_CONFIG,
      fallbackUrl: qs ? `/project-management/work-type?${qs}` : '/project-management/work-type',
    };
  }, [searchParams]);

  return (
    <CrudDetailsPage
      config={WORK_TYPE_CONFIG}
      detailConfig={detailConfig}
      api={workTypeApi}
      recordId={id}
      formConfig={WORK_TYPE_FORM_CONFIG}
      afterSections={({ record }) =>
        record ? <AssociatedBreakdownsSection workTypeRecord={record} /> : null
      }
    />
  );
}