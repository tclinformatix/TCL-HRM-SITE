'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import { workBreakdownApi } from '../utils/workBreakdownApi';
import EditWorkBreakdownModal from '../modals/EditWorkBreakdownModal';
import { showToast } from '@/utils/toast';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const WorkBreakdownDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const workBreakdownId = params?.id;

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, can } = useModulePermissions('work-breakdown', [
        'view', 'update', 'delete', 'audit-view',
    ]);

    // ── States & Modals ────────────────────────────────────────────────────────
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const editModal = useModal();

    const loadDetails = useCallback(async () => {
        if (!workBreakdownId) return;
        setPageLoading(true);
        try {
            const data = await workBreakdownApi.getById(workBreakdownId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load Work Breakdown details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [workBreakdownId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    const renderTreeNode = useCallback((node, level = 0) => {
        if (!node) return null;
        const isCurrent = node.id === Number(workBreakdownId);
        const hasChildren = node.children && node.children.length > 0;

        return (
            <div key={node.id} className="position-relative">
                <div className="d-flex align-items-stretch my-1">
                    {/* Vertical guide lines */}
                    {Array.from({ length: level }).map((_, i) => (
                        <div
                            key={i}
                            style={{
                                width: '20px',
                                alignSelf: 'stretch',
                                borderRight: '1px dashed #dee2e6',
                                marginRight: '10px',
                            }}
                        />
                    ))}

                    <div
                        className={`d-flex align-items-center py-2 px-3 flex-grow-1 tree-node-row ${isCurrent ? 'bg-soft-primary border-start border-3 border-primary' : ''}`}
                        style={{
                            cursor: isCurrent ? 'default' : 'pointer',
                        }}
                        onClick={() => {
                            if (!isCurrent) {
                                const defaultCompany = details?.work_type?.company?.id || '';
                                router.push(`/project-management/work-breakdown/${node.id}?company=${defaultCompany}`);
                            }
                        }}
                    >
                        <IconifyIcon
                            icon={isCurrent ? 'solar:document-bold-duotone' : hasChildren ? 'solar:folder-bold-duotone' : 'solar:document-bold-duotone'}
                            className={`me-2 ${isCurrent ? 'text-primary' : hasChildren ? 'text-warning' : 'text-secondary'}`}
                            style={{ fontSize: '1.25rem' }}
                        />
                        <div className="d-flex flex-column flex-grow-1">
                            <span className={`fs-14 ${isCurrent ? 'fw-bold text-primary' : 'fw-medium text-dark'}`}>
                                {node.name}
                            </span>
                            <small className="text-muted font-monospace fs-11" style={{ marginTop: '-2px' }}>
                                {node.code}
                            </small>
                        </div>
                        {isCurrent && (
                            <span className="badge bg-primary rounded-pill px-2 py-1 fs-10 text-uppercase fw-semibold ms-2">
                                Current
                            </span>
                        )}
                    </div>
                </div>
                {hasChildren && node.children.map((child) => renderTreeNode(child, level + 1))}
            </div>
        );
    }, [details, router, workBreakdownId]);

    const handleBack = () => {
        const defaultCompany = details?.work_type?.company?.id || searchParams.get('company') || '';
        router.push(`/project-management/work-breakdown?company=${defaultCompany}`);
    };

    const handleUpdateWorkBreakdown = async (payload) => {
        setSubmitting(true);
        try {
            await workBreakdownApi.update(workBreakdownId, payload);
            showToast('Work Breakdown updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update Work Breakdown.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Project Management"
                title="Work Breakdown Details"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
            />
        );
    }

    return (
        <PageAccessGuard featureName="work-breakdown" requiredAction="view">
            <PageTitle title="Work Breakdown Details" />

            <DetailsPageHeader
                record={{
                    ...details,
                    name: details?.name,
                }}
                can={can}
                api={workBreakdownApi}
                modelName="Work Breakdown"
                setIsEditing={editModal.show}
                onBack={handleBack}
                showDelete={can?.delete}
                historyFetchData={() => workBreakdownApi.getHistory(workBreakdownId)}
            />

            <Row className="g-3">
                <Col xl={12}>
                    <Card className="h-100">
                        <CardHeader className="py-2 border-bottom">
                            <h6 className="mb-0">Work Breakdown Specifications</h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            <Row className="gy-3 gx-3">
                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Work Breakdown Code</span>
                                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.code || '—'}</span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Work Breakdown Name</span>
                                    <span className="text-dark fw-semibold fs-13">{details?.name || '—'}</span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Work Type</span>
                                    <span className="text-dark fw-semibold fs-13">{details?.work_type?.work_type || '—'}</span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Project</span>
                                    <div className="d-flex flex-column">
                                        <span className="text-dark fw-semibold fs-13">
                                            {details?.project?.project_name || details?.project_name || '—'}
                                        </span>
                                        {(details?.project?.project_code || details?.project_code) && (
                                            <small className="text-muted font-monospace fs-12">
                                                {details?.project?.project_code || details?.project_code}
                                            </small>
                                        )}
                                    </div>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Company Name</span>
                                    <span className="text-dark fw-semibold fs-13">{details?.work_type?.company?.company_name || '—'}</span>
                                </Col>

                                <Col xl={3} lg={4} sm={6}>
                                    <span className="text-muted fs-12 mb-1 d-block">Reference ID</span>
                                    <span className="text-dark fw-semibold fs-13 font-monospace">{details?.work_type?.company?.reference_id || '—'}</span>
                                </Col>
                            </Row>
                        </CardBody>
                    </Card>
                </Col>

                <Col xl={12}>
                    <Card className="h-100">
                        <CardHeader className="py-2 border-bottom">
                            <h6 className="mb-0">Work Breakdown Hierarchy</h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            {details?.hierarchy_tree ? (
                                <div className="position-relative">
                                    {renderTreeNode(details.hierarchy_tree)}
                                </div>
                            ) : (
                                <div className="text-center py-4 text-muted fs-13">
                                    No Hierarchy Available
                                </div>
                            )}
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            {editModal.open && (
                <EditWorkBreakdownModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleUpdateWorkBreakdown}
                    workBreakdown={details}
                    submitting={submitting}
                />
            )}
        </PageAccessGuard>
    );
};

export default WorkBreakdownDetailsPage;
