'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CrudListPage, showToast, useCrudList, useModal, useUrlFilter } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import InfoAlert from '@/components/ui/InfoAlert';
import { projectSignatoryApi } from './utils/projectSignatoryApi';
import { PROJECT_SIGNATORY_CONFIG } from './config/module.config';
import { useProjectSignatoryTableConfig } from './hooks/useProjectSignatoryTableConfig';
import ProjectSignatoryLayerModal from './modals/ProjectSignatoryLayerModal';
import ViewLayerModal from './modals/ViewLayerModal';

function ProjectSignatoryContent() {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  // Support legacy `?project=` query param redirects from Project Details by syncing to `project_pk`
  useEffect(() => {
    const legacyProject = searchParams.get('project');
    const currentPk = searchParams.get('project_pk');
    if (legacyProject && !currentPk) {
      patchUrl({ project_pk: legacyProject }, ['project']);
    }
  }, [searchParams, patchUrl]);

  const crud = useCrudList(PROJECT_SIGNATORY_CONFIG, projectSignatoryApi);
  const { columns } = useProjectSignatoryTableConfig();

  const viewModal = useModal();
  const [viewDetail, setViewDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const selectedProjectCode = crud.filterValues?.project_pk || '';

  const handleOpenView = useCallback(
    async (row) => {
      if (!row?.id) return;
      setViewDetail(row);
      setLoadingDetail(true);
      viewModal.show();
      try {
        const detail = await projectSignatoryApi.getById(row.id);
        setViewDetail(detail);
      } catch (err) {
        showToast(err?.message || 'Failed to load signatory layer details.', 'danger');
      } finally {
        setLoadingDetail(false);
      }
    },
    [viewModal]
  );

  const actions = useMemo(
    () => [
      { key: 'view', onClick: handleOpenView },
      { key: 'edit' },
      { key: 'delete' },
      { key: 'history' },
    ],
    [handleOpenView]
  );

  const createModalProps = useMemo(
    () => ({
      companyId: crud.company,
      projectCode: selectedProjectCode,
      nextLayerNumber: (crud.pagination?.totalRecords ?? crud.records?.length ?? 0) + 1,
    }),
    [crud.company, crud.pagination?.totalRecords, crud.records?.length, selectedProjectCode]
  );

  const editModalProps = useMemo(
    () => ({
      companyId: crud.company,
      projectCode: selectedProjectCode,
    }),
    [crud.company, selectedProjectCode]
  );

  return (
    <>
      <CrudListPage
        config={PROJECT_SIGNATORY_CONFIG}
        crud={crud}
        columns={columns}
        actions={actions}
        CreateModal={ProjectSignatoryLayerModal}
        EditModal={ProjectSignatoryLayerModal}
        createModalProps={createModalProps}
        editModalProps={editModalProps}
        createLabel="Create Layer"
        titleIcon="solar:user-speak-broken"
        tableTitle="Project Signatory Layers"
        onRowClick={handleOpenView}
        beforeTable={
          !selectedProjectCode ? (
            <InfoAlert className="mb-3">
              <strong>How project signatory layers work:</strong> Each Project has ordered approval
              layers. Layer 1 approves first, then Layer 2, and so on. Select a{' '}
              <strong>Company</strong>, then a <strong>Project</strong> to view and manage its
              signatory layers.
            </InfoAlert>
          ) : null
        }
        tableProps={{
          rowClassName: 'entity-list-row cursor-pointer',
          emptyText: !selectedProjectCode
            ? 'Select a Project to load signatory layers.'
            : 'No Signatory Layers Found.',
          selectCompanyText: 'Select A Company To Load Project Signatory Layers.',
        }}
      />

      <ViewLayerModal
        show={viewModal.open}
        onHide={() => {
          viewModal.hide();
          setViewDetail(null);
        }}
        layer={viewDetail}
        loading={loadingDetail}
      />
    </>
  );
}

export default function ProjectSignatoryPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Project Management"
          title="Project Signatory"
          message="Loading project signatory layers..."
        />
      }
    >
      <ProjectSignatoryContent />
    </Suspense>
  );
}
