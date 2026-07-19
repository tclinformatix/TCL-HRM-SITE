'use client';

import { useCallback, useEffect, useState } from 'react';
import { Badge, Col, Row } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useUrlFilter from '@/hooks/useUrlFilter';
import useDebounceSearchSync from '@/hooks/useDebounceSearchSync';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import SmartTableSection from '@/components/table/SmartTableSection';
import AppButton from '@/components/ui/AppButton';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { projectTypeApi } from '../utils/projectTypeApi';
import EditProjectTypeModal from '../modals/EditProjectTypeModal';
import { projectApi } from '@/app/(admin)/project-management/project/utils/projectApi';
import { useProjectTableConfig } from '@/app/(admin)/project-management/project/hooks/useProjectTableConfig';
import ProjectCreateModal from '@/app/(admin)/project-management/project/components/ProjectCreateModal';
import { showToast } from '@/utils/toast';

const ProjectTypeDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();
    const projectTypeId = params?.id;

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, can: canProjectType } = useModulePermissions('project-types', [
        'view', 'update', 'delete', 'audit-view',
    ]);
    const { can: canProject } = useModulePermissions('project');

    // ── URL Search & Pagination Parameters ─────────────────────────────────────
    const page = searchParams.get('page') || '1';
    const pageSize = searchParams.get('page_size') || '10';
    const urlSearch = searchParams.get('search') || '';

    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useDebounceSearchSync(searchText, patchUrl);

    // ── States & Modals ────────────────────────────────────────────────────────
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [submittingProject, setSubmittingProject] = useState(false);
    const editModal = useModal();
    const createProjectModal = useModal();

    const loadDetails = useCallback(async () => {
        if (!projectTypeId) return;
        setPageLoading(true);
        try {
            const data = await projectTypeApi.getById(projectTypeId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load Project Type details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [projectTypeId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    // ── Projects List Fetching ────────────────────────────────────────────────
    const companyId = details?.company?.id;

    const {
        dataList: projectsList,
        pagination: projectPagination,
        loading: projectLoading,
        fetchList: fetchProjects,
    } = useFetchList(projectApi.get, {
        companyId,
        page: Number(page),
        pageSize: Number(pageSize),
        filters: {
            projectType: projectTypeId,
            search: urlSearch,
        },
        passAsObject: true,
        autoFetch: !pageLoading && !!companyId && !!projectTypeId,
        errorMessage: 'Failed to fetch projects.',
    });

    // ── Record Actions for Project Table Rows ──────────────────────────────────
    const projectRecordActions = useRecordActions({
        modelName: 'Project',
        basePath: '/project-management/project',
        selectedCompany: companyId,
        deleteApiFn: projectApi.delete,
        historyApiFn: projectApi.getHistory,
        modelHistoryApiFn: projectApi.getHistory,
        recordLabel: (row) => row?.project_name || 'Project',
        onDeleteSuccess: () => {
            fetchProjects();
        },
    });

    const handleWorksClick = (row) => {
        const compId = row?.company?.id || row?.company || companyId;
        const projectCode = row?.project_code;
        router.push(`/project-management/project-works?company_id=${compId}&project=${projectCode}`);
    };

    const { columns: projectColumns, actions: projectTableActions } = useProjectTableConfig({
        onView: (row) => router.push(`/project-management/project/${row.project_code}`),
        onDelete: projectRecordActions.deleteConfirmModal.show,
        onHistory: projectRecordActions.recordHistoryModal.show,
        onWorksClick: handleWorksClick,
    });

    const handleBack = () => {
        const defaultCompany = details?.company?.id || searchParams.get('company') || '';
        router.push(`/project-management/project-types?company=${defaultCompany}`);
    };

    const handleUpdateProjectType = async (payload) => {
        setSubmitting(true);
        try {
            await projectTypeApi.update(projectTypeId, payload);
            showToast('Project Type updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update Project Type.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleCreateProject = async (payload) => {
        setSubmittingProject(true);
        try {
            const res = await projectApi.create({
                ...payload,
                company: companyId || payload.company,
                project_type: payload.project_type || projectTypeId,
            });
            showToast('Project created successfully.', 'success');
            createProjectModal.hide();
            const newCode = res?.project_code || res?.data?.project_code;
            if (newCode) {
                router.push(`/project-management/project/${newCode}`);
            } else {
                fetchProjects();
            }
        } catch (err) {
            showToast(err.message || 'Failed to create project.', 'danger');
        } finally {
            setSubmittingProject(false);
        }
    };

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Project Management"
                title="Project Type Details"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
            />
        );
    }

    const headerActions = (
        <div className="d-flex align-items-center gap-2">
            {canProject?.create && (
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
                show={canProject?.auditViewModel || canProject?.auditView}
                onClick={projectRecordActions.modelHistoryModal.show}
            />
        </div>
    );

    return (
        <PageAccessGuard featureName="project-types" requiredAction="view">
            <PageTitle title="Project Type Details" />

            <DetailsPageHeader
                record={{
                    ...details,
                    name: details?.type_name,
                }}
                can={canProjectType}
                api={projectTypeApi}
                modelName="Project Type"
                setIsEditing={editModal.show}
                onBack={handleBack}
                showDelete={canProjectType?.delete}
                historyFetchData={() => projectTypeApi.getHistory(projectTypeId)}
            />

            <Row className="g-3">
                <Col xl={12}>
                    <DetailsCard title="Project Type Specifications">
                        <DetailsField label="Type Name" value={details?.type_name} />
                        <DetailsField label="Company" value={details?.company?.company_name} />
                        <DetailsField label="Total Projects Assigned">
                            <span className="d-flex align-items-center">
                                <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                                    {projectPagination?.totalRecords ?? details?.projects?.length ?? 0}
                                </Badge>
                            </span>
                        </DetailsField>
                    </DetailsCard>
                </Col>

                {/* Assigned Projects SmartTable Section */}
                <Col xl={12}>
                    <SmartTableSection
                        data={projectsList}
                        columns={projectColumns}
                        actions={projectTableActions}
                        can={canProject}
                        title="Assigned Projects"
                        company={companyId || projectTypeId}
                        searchPlaceholder="Search projects..."
                        pagination={projectPagination}
                        tableLoading={projectLoading}
                        searchText={searchText}
                        onSearchChange={setSearchText}
                        pageSize={Number(pageSize)}
                        onPageSizeChange={(size) => patchUrl({
                            page_size: String(size),
                            page: '1',
                        })}
                        onPageChange={(p) => patchUrl({ page: String(p) })}
                        onRowClick={(row) => router.push(`/project-management/project/${row.project_code}`)}
                        headerActions={headerActions}
                        emptyText="No projects assigned to this project type."
                    />
                </Col>
            </Row>

            {/* Modals */}
            <EditProjectTypeModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdateProjectType}
                projectType={details}
                submitting={submitting}
            />

            <ProjectCreateModal
                show={createProjectModal.open}
                onHide={createProjectModal.hide}
                onSave={handleCreateProject}
                companyId={companyId || ''}
                initialProjectType={projectTypeId ? String(projectTypeId) : ''}
                initialProjectTypeName={details?.type_name || ''}
                disableProjectType={true}
                canCreateProjectType={canProjectType?.create}
                submitting={submittingProject}
            />

            <ModuleActionModals recordActions={projectRecordActions} />
        </PageAccessGuard>
    );
};

export default ProjectTypeDetailsPage;
