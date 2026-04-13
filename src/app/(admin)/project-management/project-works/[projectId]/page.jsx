'use client';

import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import IconifyIcon      from '@/components/wrappers/IconifyIcon';
import PageTitle        from '@/components/PageTitle';
import PageAccessGuard  from '@/components/PageAccessGuard';
import LoadingComponent from '@/components/LoadingComponent';
import { usePagePermissions } from '@/hooks/usePermissions';
import { erpStore }           from '@/store/erpStore';
import { projectManagementApi } from '@/store/modules/erp/projectManagementEndpoints';

import ProjectInfoSection from './components/ProjectInfoSection';
import WorksSection       from './components/WorksSection';
import StatisticsSection  from './components/StatisticsSection';

const ProjectWorksPage = () => {
    const { projectId } = useParams();
    const router        = useRouter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, hasPermission, isSuperUser } =
        usePagePermissions('project-works', [
            'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
        ]);

    const uiPermissions = useMemo(() => ({
        canCreate:         hasPermission('create'),
        canUpdate:         hasPermission('update'),
        canDelete:         hasPermission('delete'),
        canAuditView:      hasPermission('audit-view'),
        canAuditViewModel: hasPermission('audit-view-model'),
    }), [hasPermission, isSuperUser]); // eslint-disable-line react-hooks/exhaustive-deps

    const { loading: projectPermissionsLoading, hasPermission: projectHasPermission, isSuperUser: projectIsSuperUser } =
        usePagePermissions('project', ['view', 'update']);

    const canProject = useMemo(() => ({
        view:   projectHasPermission('view'),
        update: projectHasPermission('update'),
    }), [projectHasPermission, projectIsSuperUser]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Data ──────────────────────────────────────────────────────────────────
    const [data,    setData]    = useState(null);
    const [loading, setLoading] = useState(true);
    const [error,   setError]   = useState('');

    // ── Alert ─────────────────────────────────────────────────────────────────
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const showAlert = useCallback((message, type) => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert(a => ({ ...a, show: false })), 5000);
    }, []);

    const [companyData, setCompanyData] = useState();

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
            const data = await erpStore.dispatch(
                projectManagementApi.endpoints.getProjectById.initiate(projectId),
            ).unwrap();
            setData(data);
            setCompanyData(data?.project_type?.company)
        } catch (err) {
            setError(err.message || 'Failed to load project data.');
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    useEffect(() => { fetchData(); }, [fetchData]);

    // ── Derived ───────────────────────────────────────────────────────────────
    const breakdown = data?.statistics?.status_breakdown ?? {};
    const total     = data?.statistics?.total_works      ?? 0;
    const done      = (breakdown.completed ?? 0) + (breakdown.closed ?? 0);
    const progress  = total > 0 ? Math.round((done / total) * 100) : 0;

    // ── Guard ─────────────────────────────────────────────────────────────────
    if (permissionsLoading || projectPermissionsLoading) {
        return <LoadingComponent subName="Project Management" title="Project Works" message="Checking Permissions…" />;
    }

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="project-works" requiredAction="view">
            <>
                <PageTitle subName="Project Management" title="Project Works" />

                {alert.show && (
                    <Row><Col xl={12}>
                        <Alert variant={alert.type} dismissible onClose={() => setAlert(a => ({ ...a, show: false }))}>
                            {alert.message}
                        </Alert>
                    </Col></Row>
                )}

                {error && (
                    <Row><Col xl={12}>
                        <Alert variant="danger">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{error}
                        </Alert>
                    </Col></Row>
                )}

                {loading && (
                    <LoadingComponent subName="Project Management" title="Project Works" message="Loading…" />
                )}

                {data && !loading && (
                    <Row>
                        <Col xl={12}>
                            <ProjectInfoSection
                                data={data}
                                canUpdate={canProject.update}
                                router={router}
                                onRefresh={() => {
                                    fetchData();
                                    showAlert('Project updated successfully.', 'success');
                                }}
                            />
                            <WorksSection
                                //works={works}
                                uiPermissions={uiPermissions}
                                projectCode={data.project_code}
                                companyId={companyData.id}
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
                )}
            </>
        </PageAccessGuard>
    );
};

export default ProjectWorksPage;