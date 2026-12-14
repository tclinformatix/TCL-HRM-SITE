'use client';

import { useCallback, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  CrudDetailsPage,
  CrudTabTable,
  FEATURE_KEYS,
  handleFormError,
  HistoryViewModal,
  ModelHistoryButton,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import { projectTypeApi } from '../utils/projectTypeApi';
import {
  PROJECT_TYPE_PROJECTS_TAB,
  PROJECT_TYPES_CONFIG,
} from '../config/module.config';
import { PROJECT_TYPES_DETAIL_CONFIG } from '../config/detail.config';
import { PROJECT_TYPES_FORM_CONFIG } from '../config/form.config';
import { projectApi } from '../../project/utils/projectApi';
import { useProjectTableConfig } from '../../project/hooks/useProjectTableConfig';
import ProjectModal from '../../project/modals/ProjectModal';

function AssignedProjectsSection({ projectTypeRecord }) {
  const router = useRouter();
  const modelHistoryModal = useModal();
  const [submittingProject, setSubmittingProject] = useState(false);
  const { can: projectTypeCan } = useFeaturePermissions(FEATURE_KEYS.PROJECT_TYPES, ['create']);

  const projectTypeId = projectTypeRecord?.id;
  const companyId = projectTypeRecord?.company?.id || '';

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

  const createModalProps = useMemo(
    () => ({
      companyId,
      initialProjectType: projectTypeId ? String(projectTypeId) : '',
      initialProjectTypeName: projectTypeRecord?.type_name || '',
      disableProjectType: true,
      canCreateProjectType: Boolean(projectTypeCan?.create),
      submitting: submittingProject,
    }),
    [
      companyId,
      projectTypeId,
      projectTypeRecord?.type_name,
      projectTypeCan?.create,
      submittingProject,
    ]
  );

  const handleCreateProject = useCallback(
    async (payload, crudTab, formArg) => {
      setSubmittingProject(true);
      try {
        const res = await projectApi.create({
          ...payload,
          company: companyId || payload.company,
          project_type: payload.project_type || Number(projectTypeId),
        });
        showToast('Project created successfully.', 'success');
        crudTab.createModal.hide();
        await crudTab.refetch();
        const newCode = res?.project_code || res?.data?.project_code;
        if (newCode) {
          router.push(
            `/project-management/project/${newCode}?company=${encodeURIComponent(companyId || '')}`
          );
        }
      } catch (err) {
        handleFormError(err, formArg, 'Failed to create project.');
      } finally {
        setSubmittingProject(false);
      }
    },
    [companyId, projectTypeId, router]
  );

  return (
    <div className="mt-3">
      <CrudTabTable
        config={PROJECT_TYPE_PROJECTS_TAB}
        api={projectApi}
        parentRecord={projectTypeRecord}
        columns={columns}
        CreateModal={ProjectModal}
        createModalProps={createModalProps}
        onCreateSubmit={handleCreateProject}
        headerActions={({ can }) => (
          <ModelHistoryButton
            show={Boolean(can?.auditViewModel || can?.auditView)}
            onClick={modelHistoryModal.show}
          />
        )}
        rowActions={(defaultActions) => [
          {
            key: 'view',
            label: 'Project Works',
            icon: 'solar:eye-broken',
            variant: 'primary',
            onClick: (row) =>
              router.push(
                `/project-management/project/${row.project_code}?company=${encodeURIComponent(companyId || '')}`
              ),
          },
          ...defaultActions,
        ]}
        colProps={false}
        guideId="project_types.assigned_projects"
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={() => projectApi.getModelHistory({ company_id: companyId })}
        modelName="Project"
      />
    </div>
  );
}

export default function ProjectTypeDetailPage() {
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

  return (
    <CrudDetailsPage
      config={PROJECT_TYPES_CONFIG}
      detailConfig={detailConfig}
      api={projectTypeApi}
      recordId={id}
      formConfig={PROJECT_TYPES_FORM_CONFIG}
      afterSections={({ record }) =>
        record ? <AssignedProjectsSection projectTypeRecord={record} /> : null
      }
    />
  );
}