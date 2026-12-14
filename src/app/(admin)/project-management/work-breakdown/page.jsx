'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  AnalyticsButton,
  CrudTreeListPage,
  handleFormError,
  showToast,
  useCrudList,
  useLazyTree,
  useModal,
} from '@/core';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../utils/projectReportApi';
import { workBreakdownApi, workBreakdownBulkApi } from './utils/workBreakdownApi';
import { WORK_BREAKDOWN_CONFIG } from './config/module.config';
import { useWorkBreakdownTableConfig } from './hooks/useWorkBreakdownTableConfig';
import WorkBreakdownStatsStrip from './components/WorkBreakdownStatsStrip';
import WorkBreakdownModal from './modals/WorkBreakdownModal';

const EMPTY_PRESELECT = {
  project: '',
  projectLabel: '',
  workType: '',
  workTypeLabel: '',
  parent: '',
  parentLabel: '',
};

export default function WorkBreakdownPage() {
  const [showStats, setShowStats] = useState(false);
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);

  const crud = useCrudList(WORK_BREAKDOWN_CONFIG, workBreakdownApi, {
    onDeleteSuccess: () => {
      crud.refetch?.();
      setStatsRefreshKey((prev) => prev + 1);
    },
  });

  const { columns } = useWorkBreakdownTableConfig();

  // Unified @/core lazy tree engine synchronized with useCrudList root records
  const tree = useLazyTree({
    roots: crud.records || [],
    fetchChildren: async (parentNode) =>
      workBreakdownApi.get({
        company_id: crud.company,
        parent_id: parentNode.id,
      }),
    onError: (err) => {
      showToast(err?.message || 'Failed to load child breakdowns.', 'danger');
    },
  });

  // Create (root / child) and detail-backed Edit modal state
  const createModal = useModal();
  const editModal = useModal();
  const [submitting, setSubmitting] = useState(false);
  const [editRecord, setEditRecord] = useState(null);
  const [preselect, setPreselect] = useState(EMPTY_PRESELECT);

  const projectCode = crud.filterValues?.project_code || '';
  const workTypeId = crud.filterValues?.work_type_id || '';

  const handleOpenCreateRoot = useCallback(() => {
    setPreselect({
      ...EMPTY_PRESELECT,
      project: projectCode,
      workType: workTypeId,
    });
    createModal.show();
  }, [createModal, projectCode, workTypeId]);

  const handleOpenCreateChild = useCallback(
    async (row) => {
      try {
        const detail = await workBreakdownApi.getById(row.id);
        const pCode = detail?.project?.project_code || '';
        const pLabel = detail?.project?.project_name
          ? `${detail.project.project_name} (${pCode})`
          : pCode;
        setPreselect({
          project: pCode,
          projectLabel: pLabel,
          workType: String(detail?.work_type?.id || ''),
          workTypeLabel: detail?.work_type?.work_type || '',
          parent: String(row.id),
          parentLabel: detail?.code ? `${detail.name} (${detail.code})` : detail?.name || '',
        });
        createModal.show();
      } catch (err) {
        showToast(err?.message || 'Failed to load parent breakdown details.', 'danger');
      }
    },
    [createModal]
  );

  const handleOpenEdit = useCallback(
    async (row) => {
      try {
        const detail = await workBreakdownApi.getById(row.id);
        setEditRecord(detail);
        editModal.show();
      } catch (err) {
        showToast(err?.message || 'Failed to load breakdown details.', 'danger');
      }
    },
    [editModal]
  );

  const handleCreateSubmit = useCallback(
    async (payload, form) => {
      setSubmitting(true);
      try {
        await workBreakdownApi.create(payload);
        showToast('Work Breakdown created successfully.', 'success');
        const createdParentId = preselect.parent || payload?.parent || null;
        createModal.hide();
        setStatsRefreshKey((prev) => prev + 1);
        if (createdParentId) {
          await tree.reloadParent(createdParentId);
        } else {
          crud.refetch?.();
        }
      } catch (err) {
        handleFormError(err, form, 'Failed to create work breakdown.');
      } finally {
        setSubmitting(false);
      }
    },
    [createModal, crud, preselect.parent, tree]
  );

  const handleEditSubmit = useCallback(
    async (payload, form) => {
      if (!editRecord?.id) return;
      setSubmitting(true);
      try {
        await workBreakdownApi.update(editRecord.id, payload);
        showToast('Work Breakdown updated successfully.', 'success');
        const parentId = editRecord?.parent?.id ?? editRecord?.parent ?? null;
        editModal.hide();
        setEditRecord(null);
        if (parentId) {
          await tree.reloadParent(parentId);
        } else {
          crud.refetch?.();
        }
      } catch (err) {
        handleFormError(err, form, 'Failed to update work breakdown.');
      } finally {
        setSubmitting(false);
      }
    },
    [crud, editModal, editRecord, tree]
  );

  const actions = useMemo(
    () => [
      {
        key: 'create_child',
        label: 'Create Child Breakdown',
        title: 'Create Child Breakdown',
        icon: 'solar:add-folder-bold',
        variant: 'soft-success',
        visible: () => Boolean(crud.can?.create),
        onClick: handleOpenCreateChild,
      },
      {
        key: 'view',
        title: 'View Details',
      },
      {
        key: 'edit',
        title: 'Edit Work Breakdown',
        visible: () => Boolean(crud.can?.update),
        onClick: handleOpenEdit,
      },
      {
        key: 'delete',
        title: 'Delete Work Breakdown',
        visible: (row) => Boolean(crud.can?.delete) && !row?.has_children,
      },
      {
        key: 'history',
        title: 'View History',
        visible: () => Boolean(crud.can?.auditView || crud.can?.auditViewModel),
      },
    ],
    [crud.can, handleOpenCreateChild, handleOpenEdit]
  );

  return (
    <CrudTreeListPage
      config={WORK_BREAKDOWN_CONFIG}
      crud={crud}
      tree={tree}
      treeKey="name"
      indentSize={28}
      tableTitle="Work Breakdown Tree"
      titleIcon="solar:folder-open-broken"
      columns={columns}
      actions={actions}
      createLabel="Create Breakdown"
      onCreateClick={handleOpenCreateRoot}
      onEdit={handleOpenEdit}
      preActions={
        <AnalyticsButton show={showStats} onClick={() => setShowStats((prev) => !prev)} />
      }
      extraActions={
        <ExportButtons
          slug="work-breakdowns"
          companyId={crud.company}
          reportApi={projectReportApi}
          filters={{
            project_code: projectCode || undefined,
            work_type_id: workTypeId || undefined,
            search: crud.searchText || undefined,
          }}
          canExport={crud.can?.export}
          disabled={!crud.company}
        />
      }
      beforeTable={
        crud.company ? (
          <WorkBreakdownStatsStrip
            companyId={crud.company}
            projectCode={projectCode}
            isOpen={showStats}
            onClose={() => setShowStats(false)}
            refreshTrigger={statsRefreshKey}
          />
        ) : null
      }
      bulkUpload={{
        api: workBreakdownBulkApi,
        title: 'Bulk Upload Work Breakdowns',
        historyTitle: 'Work Breakdown Bulk Upload History',
        onCompleted: () => {
          setStatsRefreshKey((prev) => prev + 1);
        },
      }}
      treeProps={{
        selectCompanyText: 'Select a company to load work breakdowns.',
        emptyText: projectCode
          ? 'This project has no work breakdowns yet.'
          : 'Create the first work breakdown to get started.',
      }}
    >
      <WorkBreakdownModal
        show={createModal.open}
        onHide={createModal.hide}
        preselectedProject={preselect.project}
        preselectedProjectLabel={preselect.projectLabel}
        preselectedWorkType={preselect.workType}
        preselectedWorkTypeLabel={preselect.workTypeLabel}
        preselectedParent={preselect.parent}
        preselectedParentLabel={preselect.parentLabel}
        onSubmit={handleCreateSubmit}
        submitting={submitting}
        guideId="work-breakdown.create"
      />

      <WorkBreakdownModal
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          setEditRecord(null);
        }}
        record={editRecord}
        onSubmit={handleEditSubmit}
        submitting={submitting}
        guideId="work-breakdown.edit"
      />
    </CrudTreeListPage>
  );
}
