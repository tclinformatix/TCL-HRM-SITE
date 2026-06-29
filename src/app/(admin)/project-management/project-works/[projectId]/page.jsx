'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import PageTitle from '@/components/ui/PageTitle';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import ProjectModal from '../../project/components/ProjectModal';
import { projectApi } from '../../project/utils/projectApi';
import { showToast } from '@/utils/toast';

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
    const [error, setError] = useState('');

    const [companies, setCompanies] = useState([]);
    const [showProjectModal, setShowProjectModal] = useState(false);
    const [modalError, setModalError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // ── Alert ─────────────────────────────────────────────────────────────────
    const showAlert = useCallback((message, type) => {
        showToast(message, type);
    }, []);

    // ── Tab title ─────────────────────────────────────────────────────────────
    useEffect(() => {
        const name = data?.project_name ?? projectId;
        document.title = `Works - ${name} - NEXORA`;
        return () => { document.title = 'NEXORA'; };
    }, [data?.project_name, projectId]);

    // ── Fetch ─────────────────────────────────────────────────────────────────
    const fetchData = useCallback(async () => {
        if (!projectId) return;
        setLoading(true); setError('');
        try {
            const data = await projectApi.getById(projectId)
            setData(data);
        } catch (err) {
            setError(err.message || 'Failed to load project data.');
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        fetchData();
        (async () => {
            try {
                const utils = await projectApi.getUtils({});
                setCompanies(utils.companies || []);
            } catch { /* silently ignore */ }
        })();
    }, [fetchData]);

    const handleSaveProject = async (formData) => {
        setSubmitting(true); setModalError('');
        try {
            await projectApi.update(data.project_code, formData);
            setShowProjectModal(false);
            await fetchData();
            showAlert('Project updated successfully.', 'success');
        } catch (err) {
            setModalError(err.message || 'Failed to update project.');
        } finally {
            setSubmitting(false);
        }
    };

    // ── Derived ───────────────────────────────────────────────────────────────
    const breakdown = data?.statistics?.status_breakdown ?? {};
    const total = data?.statistics?.total_works ?? 0;
    const done = (breakdown.completed ?? 0) + (breakdown.closed ?? 0);
    const progress = total > 0 ? Math.round((done / total) * 100) : 0;

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (permissionsLoading || projectPermissionsLoading) {
        return <LoadingComponent subName="Project Management" title="Project Details" message="Checking Permissions…" />;
    }

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="project-works" requiredAction="view">
            <>
                <PageTitle title="Project Details" />

                {error && (
                    <Row><Col xl={12}>
                        <Alert variant="danger">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{error}
                        </Alert>
                    </Col></Row>
                )}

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
                            showHistory={canProject?.auditViewModel}
                            historyFetchData={() => projectApi.getHistory(data?.project_code)}
                            setIsEditing={(val) => {
                                if (val) {
                                    setModalError('');
                                    setShowProjectModal(true);
                                }
                            }}
                        />

                        <Row>
                            <Col xl={12}>
                                <ProjectInfoSection data={data} />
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

                        <ProjectModal
                            show={showProjectModal}
                            mode="edit"
                            project={data}
                            onHide={() => { setShowProjectModal(false); setModalError(''); }}
                            onSave={handleSaveProject}
                            submitting={submitting}
                            error={modalError}
                            companies={companies}
                            preselectedCompany={data?.project_type?.company?.id}
                            utilsLoading={false}
                        />
                    </>
                )}
            </>
        </PageAccessGuard>
    );
};

export default ProjectWorksPage;