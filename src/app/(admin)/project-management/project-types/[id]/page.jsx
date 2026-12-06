'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudDetailsPage,
  FEATURE_KEYS,
  IconifyIcon,
  ModuleActionModals,
  SmartTableSection,
  applyServerErrors,
  showToast,
  useFeaturePermissions,
  useModal,
  useRecordActions,
  useUrlFilter,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { toPositiveInt } from '@/utils/query';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';
import { projectTypeApi } from '../utils/projectTypeApi';
import { PROJECT_TYPES_CONFIG } from '../config/module.config';
import { PROJECT_TYPES_DETAIL_CONFIG } from '../config/detail.config';
import ProjectTypeModal from '../modals/ProjectTypeModal';
import { projectApi } from '../../project/utils/projectApi';
import { PROJECT_CONFIG } from '../../project/config/module.config';
import { useProjectTableConfig } from '../../project/hooks/useProjectTableConfig';
import ProjectModal from '../../project/modals/ProjectModal';

function AssignedProjectsSection({ projectTypeRecord }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const queryClient = useQueryClient();

  const { can: projectCan } = useFeaturePermissions(PROJECT_CONFIG);
  const { can: projectTypeCan } = useFeaturePermissions(FEATURE_KEYS.PROJECT_TYPES, ['create']);

  const projectTypeId = projectTypeRecord?.id;
  const companyId = projectTypeRecord?.company?.id || '';

  const page = toPositiveInt(searchParams.get('page'), 1);
  const pageSize = toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE);
  const urlSearch = searchParams.get('search') || '';

  const [searchText, setSearchText] = useState(urlSearch);
  const [submittingProject, setSubmittingProject] = useState(false);
  const createProjectModal = useModal();

  useEffect(() => {
    setSearchText(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchText !== urlSearch) {
        patchUrl({ search: searchText || '', page: '1' });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText, urlSearch, patchUrl]);

  const { data, isLoading } = useQuery({
    queryKey: ['project-type-projects', companyId, projectTypeId, urlSearch, page, pageSize],
    queryFn: () =>
      projectApi.get({
        company_id: companyId,
        project_type: projectTypeId,
        search: urlSearch || undefined,
        page,
        page_size: pageSize,
      }),
    enabled: Boolean(companyId && projectTypeId),
  });

  const projectsList = useMemo(
    () => (Array.isArray(data) ? data : data?.results || []),
    [data]
  );

  const pagination = useMemo(() => {
    if (!data || Array.isArray(data)) return EMPTY_PAGINATION;
    return {
      currentPage: data.current_page ?? page,
      totalPage: data.total_pages ?? 1,
      previousPage: data.previous ?? null,
      nextPage: data.next ?? null,
      totalRecords: data.count ?? projectsList.length,
    };
  }, [data, page, projectsList.length]);

  const invalidate = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: ['project-type-projects', companyId, projectTypeId],
      }),
    [companyId, projectTypeId, queryClient]
  );

  const projectRecordActions = useRecordActions({
    modelName: 'Project',
    basePath: '/project-management/project',
    rowKey: 'project_code',
    selectedCompany: companyId,
    deleteApiFn: projectApi.delete,
    historyApiFn: projectApi.getHistory,
    modelHistoryApiFn: projectApi.getHistory,
    recordLabel: (row) => row?.project_name || row?.project_code || 'Project',
    onDeleteSuccess: invalidate,
  });

  const handleWorksClick = useCallback(
    (row) => {
      const compId = row?.company?.id || row?.company || companyId;
      router.push(
        `/project-management/project-works?company=${encodeURIComponent(compId || '')}&project_code=${encodeURIComponent(row?.project_code || '')}`
      );
    },
    [companyId, router]
  );

  const { columns } = useProjectTableConfig({ onWorksClick: handleWorksClick });

  const actions = useMemo(
    () => [
      { key: 'view', label: 'Project Works', onClick: projectRecordActions.handleView },
      { key: 'delete', onClick: projectRecordActions.deleteConfirmModal.show },
      { key: 'history', onClick: projectRecordActions.recordHistoryModal.show },
    ],
    [projectRecordActions]
  );

  const handleCreateProject = useCallback(
    async (payload, form) => {
      setSubmittingProject(true);
      try {
        const res = await projectApi.create({
          ...payload,
          company: companyId || payload.company,
          project_type: payload.project_type || Number(projectTypeId),
        });
        showToast('Project created successfully.', 'success');
        createProjectModal.hide();
        await invalidate();
        const newCode = res?.project_code || res?.data?.project_code;
        if (newCode) {
          router.push(`/project-management/project/${newCode}?company=${encodeURIComponent(companyId || '')}`);
        }
      } catch (err) {
        const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
        if (!mapped) {
          showToast(err?.message || 'Failed to create project.', 'danger');
        }
      } finally {
        setSubmittingProject(false);
      }
    },
    [companyId, createProjectModal, invalidate, projectTypeId, router]
  );

  return (
    <div className="mt-3">
      <SmartTableSection
        title="Assigned Projects"
        titleIcon="solar:buildings-2-broken"
        data={projectsList}
        columns={columns}
        actions={actions}
        can={projectCan}
        company={companyId || projectTypeId}
        pagination={pagination}
        tableLoading={isLoading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search assigned projects…"
        pageSize={pageSize}
        onPageSizeChange={(size) =>
          patchUrl({
            page_size: String(size),
            page: '1',
          })
        }
        onPageChange={(p) => patchUrl({ page: String(p) })}
        onRowClick={projectRecordActions.handleView}
        emptyText="No projects assigned to this project type."
        headerActions={
          <div className="d-flex align-items-center gap-2">
            {projectCan?.create && (
              <AppButton
                variant="primary"
                size="sm"
                className="d-inline-flex align-items-center gap-1"
                onClick={createProjectModal.show}
              >
                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                <span>Create Project</span>
              </AppButton>
            )}
            <ModelHistoryButton
              show={Boolean(projectCan?.auditViewModel || projectCan?.auditView)}
              onClick={projectRecordActions.modelHistoryModal.show}
            />
          </div>
        }
      />

      <ProjectModal
        show={createProjectModal.open}
        onHide={createProjectModal.hide}
        companyId={companyId}
        initialProjectType={projectTypeId ? String(projectTypeId) : ''}
        initialProjectTypeName={projectTypeRecord?.type_name || ''}
        disableProjectType={true}
        canCreateProjectType={Boolean(projectTypeCan?.create)}
        onSubmit={handleCreateProject}
        submitting={submittingProject}
      />

      <ModuleActionModals recordActions={projectRecordActions} />
    </div>
  );
}

function ProjectTypeDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const company = searchParams.get('company');
    return {
      ...PROJECT_TYPES_DETAIL_CONFIG,
      fallbackUrl: company
        ? `/project-management/project-types?company=${encodeURIComponent(company)}`
        : '/project-management/project-types',
    };
  }, [searchParams]);

  const actions = useMemo(() => [{ key: 'edit' }, { key: 'delete' }, { key: 'history' }], []);

  return (
    <CrudDetailsPage
      config={PROJECT_TYPES_CONFIG}
      detailConfig={detailConfig}
      api={projectTypeApi}
      recordId={id}
      actions={actions}
      EditModal={ProjectTypeModal}
      afterSections={({ record }) =>
        record ? <AssignedProjectsSection projectTypeRecord={record} /> : null
      }
    />
  );
}

export default function ProjectTypeDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Project Management"
          title="Project Type Details"
          message="Loading project type details..."
        />
      }
    >
      <ProjectTypeDetailContent />
    </Suspense>
  );
}
