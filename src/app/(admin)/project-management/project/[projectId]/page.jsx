'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Col, Row } from 'react-bootstrap';
import PageTitle from '@/components/ui/PageTitle';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import { projectApi } from '../utils/projectApi';
import { showToast } from '@/utils/toast';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useModal } from '@/hooks/useModalView';
import ProjectEditModal from '../components/ProjectEditModal';

import ProjectInfoSection from './components/ProjectInfoSection';
import WorksSection from './components/WorksSection';
import StatisticsSection from './components/StatisticsSection';

const ProjectWorksPage = () => {
    const { projectId } = useParams();
    const router = useRouter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, can: canProjectWorks } = useModulePermissions('project-works', [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    ]);

    const { loading: projectPermissionsLoading, can: canProject } = useModulePermissions('project', [
        'view', 'update', 'delete', 'audit-view', 'audit-view-model',
    ]);

    const { loading: signatoryPermissionsLoading, can: canSignatory } = useModulePermissions('project-signatory', [
        'view',
    ]);

    const uiPermissions = useMemo(() => ({
        canCreate: canProjectWorks?.create,
        canUpdate: canProjectWorks?.update,
        canDelete: canProjectWorks?.delete,
        canAuditView: canProjectWorks?.auditView,
        canAuditViewModel: canProjectWorks?.auditViewModel,
    }), [canProjectWorks]);

    // ── Data ──────────────────────────────────────────────────────────────────
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    const [submitting, setSubmitting] = useState(false);
    const editModal = useModal();

    // ── Alert ─────────────────────────────────────────────────────────────────
    const showAlert = useCallback((message, type) => {
        showToast(message, type);
    }, []);

    // ── Tab title ─────────────────────────────────────────────────────────────
    useEffect(() => {
        const name = data?.project_name ?? projectId;
        document.title = `Project Details - ${name} - NEXORA`;
        return () => { document.title = 'NEXORA'; };
    }, [data?.project_name, projectId]);

    // ── Fetch ─────────────────────────────────────────────────────────────────
    const fetchData = useCallback(async () => {
        if (!projectId) return;
        setLoading(true);
        try {
            const data = await projectApi.getById(projectId)
            setData(data);
        } catch (err) {
            showAlert(err.message || 'Failed to load project data.', 'danger');
        } finally {
            setLoading(false);
        }
    }, [projectId, showAlert]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleUpdateProject = useCallback(async (projectCode, payload) => {
        setSubmitting(true);
        try {
            await projectApi.update(projectCode, payload);
            showAlert('Project updated successfully.', 'success');
            editModal.hide();
            await fetchData();
        } catch (err) {
            showAlert(err.message || 'Failed to update project.', 'danger');
        } finally {
            setSubmitting(false);
        }
    }, [fetchData, showAlert, editModal]);

    // ── Derived ───────────────────────────────────────────────────────────────
    const breakdown = data?.statistics?.status_breakdown ?? {};
    const total = data?.statistics?.total_works ?? 0;
    const done = (breakdown.completed ?? 0) + (breakdown.closed ?? 0);
    const progress = total > 0 ? Math.round((done / total) * 100) : 0;

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (permissionsLoading || projectPermissionsLoading || signatoryPermissionsLoading) {
        return <LoadingComponent subName="Project Management" title="Project Details" message="Checking Permissions…" />;
    }

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="project-works" requiredAction="view">
            <>
                <PageTitle title="Project Details" />



                {loading && (
                    <LoadingComponent subName="Project Management" title="Project Details" message="Loading…" />
                )}

                {data && !loading && (
                    <>
                        <DetailsPageHeader
                            record={{
                                ...data,
                                name: data?.project_name,
                                code: data?.project_code,
                            }}
                            can={canProject}
                            canUpdate={canProject?.update}
                            api={projectApi}
                            modelName="Project"
                            onBack={() => router.push('/project-management/project')}
                            showDelete={canProject?.delete}
                            showHistory={canProject?.auditView}
                            historyFetchData={() => projectApi.getHistory(data?.project_code)}
                            setIsEditing={editModal.show}
                            extraActions={
                                canSignatory?.view && (
                                    <AppButton
                                        variant="soft-info"
                                        size="sm"
                                        className="d-inline-flex align-items-center text-nowrap gap-1"
                                        onClick={() => router.push(`/project-management/project-signatory?company=${data?.project_type?.company?.id}&project=${data?.project_code}`)}
                                    >
                                        <IconifyIcon icon="solar:user-speak-broken" />
                                        <span>Project Signatory</span>
                                    </AppButton>
                                )
                            }
                        />

                        <Row>
                            <Col xl={12}>
                                <ProjectInfoSection
                                    data={data}
                                    isEditing={false}
                                />
                                <WorksSection
                                    uiPermissions={uiPermissions}
                                    projectCode={data.project_code}
                                    projectName={data.project_name}
                                    companyId={data?.project_type?.company?.id}
                                    showAlert={showAlert}
                                />
                                <StatisticsSection
                                    breakdown={breakdown}
                                    total={total}
                                    done={done}
                                    progress={progress}
                                />
                            </Col>
                        </Row>

                        {editModal.open && (
                            <ProjectEditModal
                                show={editModal.open}
                                onHide={editModal.hide}
                                onSave={handleUpdateProject}
                                submitting={submitting}
                                project={data}
                            />
                        )}
                    </>
                )}
            </>
        </PageAccessGuard>
    );
};

export default ProjectWorksPage;