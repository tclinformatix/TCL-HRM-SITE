'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, CardBody, CardHeader, Col, Row, Table, Badge } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import { projectTypeApi } from '../utils/projectTypeApi';
import EditProjectTypeModal from '../modals/EditProjectTypeModal';
import { showToast } from '@/utils/toast';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const ProjectTypeDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const projectTypeId = params?.id;

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, can } = useModulePermissions('project-types', [
        'view', 'update', 'delete', 'audit-view',
    ]);

    // ── States & Modals ────────────────────────────────────────────────────────
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const editModal = useModal();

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

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Project Management"
                title="Project Type Details"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
            />
        );
    }

    const projects = details?.projects || [];

    return (
        <PageAccessGuard featureName="project-types" requiredAction="view">
            <PageTitle title="Project Type Details" />

            <DetailsPageHeader
                record={{
                    ...details,
                    name: details?.type_name,
                }}
                can={can}
                api={projectTypeApi}
                modelName="Project Type"
                setIsEditing={editModal.show}
                onBack={handleBack}
                showDelete={can?.delete}
                historyFetchData={() => projectTypeApi.getHistory(projectTypeId)}
            />

            <Row className="g-3">
                <Col xl={12}>
                    <Card className="h-100">
                        <CardHeader className="py-2 border-bottom">
                            <h6 className="mb-0">Project Type Specifications</h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            <Row className="gy-3 gx-3">
                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Type Name</span>
                                    <span className="text-dark fw-semibold fs-13">{details?.type_name || '—'}</span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Company</span>
                                    <span className="text-dark fw-semibold fs-13">{details?.company?.company_name || '—'}</span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Ref. ID</span>
                                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.company?.reference_id || '—'}</span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Total Projects Assigned</span>
                                    <span className="d-flex align-items-center">
                                        <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                                            {projects.length}
                                        </Badge>
                                    </span>
                                </Col>
                            </Row>
                        </CardBody>
                    </Card>
                </Col>

                {/* Assigned Projects Section */}
                <Col xl={12}>
                    <Card>
                        <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between">
                            <h6 className="mb-0">Assigned Projects</h6>
                        </CardHeader>
                        <CardBody className="p-0">
                            {projects.length === 0 ? (
                                <div className="text-center py-5 text-muted">
                                    <IconifyIcon
                                        icon="solar:inbox-broken"
                                        style={{ fontSize: 32 }}
                                        className="d-block mx-auto mb-2 text-muted bg-opacity-10"
                                    />
                                    <small className="fs-12">No projects are assigned to this type yet.</small>
                                </div>
                            ) : (
                                <div className="table-responsive">
                                    <Table hover size="sm" className="mb-0 align-middle">
                                        <thead className="bg-light">
                                            <tr>
                                                <th style={{ width: 60 }} className="text-muted ps-3 py-2">#</th>
                                                <th className="py-2">Project Code</th>
                                                <th className="py-2">Project Name</th>
                                                <th className="text-end pe-3 py-2">Project Value</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {projects.map((p, i) => (
                                                <tr
                                                    key={p.project_code ?? i}
                                                    onClick={() => router.push(`/project-management/project/${p.project_code}`)}
                                                    style={{ cursor: 'pointer' }}
                                                >
                                                    <td className="text-muted ps-3 py-2">{i + 1}</td>
                                                    <td className="py-2">
                                                        <span className="text-info font-monospace fw-normal">{p.project_code ?? '—'}</span>
                                                    </td>
                                                    <td className="py-2 text-dark fw-medium">{p.project_name ?? '—'}</td>
                                                    <td className="text-end pe-3 py-2 fw-semibold">
                                                        {p.project_value && p.project_value !== 'None' ? (
                                                            p.project_value
                                                        ) : (
                                                            <span className="text-muted fw-normal">—</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            )}
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            <EditProjectTypeModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdateProjectType}
                projectType={details}
                submitting={submitting}
            />
        </PageAccessGuard>
    );
};

export default ProjectTypeDetailsPage;
