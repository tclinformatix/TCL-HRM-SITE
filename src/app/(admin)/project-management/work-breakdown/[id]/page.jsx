'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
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

    const buildHierarchyPath = (node) => {
        if (!node) return [];
        const path = [];
        let current = node;
        while (current && current.id) {
            path.unshift({
                id: current.id,
                name: current.name,
                code: current.code,
            });
            current = current.parent;
        }
        return path;
    };

    const hierarchyPath = useMemo(() => buildHierarchyPath(details?.hierarchy_tree), [details?.hierarchy_tree]);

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
                            {hierarchyPath.length > 0 ? (
                                <div className="position-relative">
                                    {hierarchyPath.map((item, index) => {
                                        const isLast = index === hierarchyPath.length - 1;
                                        return (
                                            <div
                                                key={item.id}
                                                className="d-flex align-items-start my-3 position-relative"
                                                style={{ paddingLeft: `${index * 24}px` }}
                                            >
                                                {index > 0 && (
                                                    <div
                                                        className="position-absolute border-start border-bottom"
                                                        style={{
                                                            left: `${(index - 1) * 24 + 10}px`,
                                                            top: '-14px',
                                                            width: '14px',
                                                            height: '28px',
                                                            borderStyle: 'dashed',
                                                            borderColor: '#cbd5e1',
                                                        }}
                                                    />
                                                )}
                                                <div className="d-flex align-items-center">
                                                    <IconifyIcon
                                                        icon={isLast ? 'solar:document-bold-duotone' : 'solar:folder-bold-duotone'}
                                                        className={`me-2 ${isLast ? 'text-primary' : 'text-warning'}`}
                                                        style={{ fontSize: '1.25rem' }}
                                                    />
                                                    <div className="d-flex flex-column">
                                                        <span
                                                            className={`fs-13 ${isLast ? 'fw-bold text-dark' : 'text-primary text-hover-underline fw-semibold'}`}
                                                            style={{ cursor: isLast ? 'default' : 'pointer' }}
                                                            onClick={() => {
                                                                if (!isLast) {
                                                                    const defaultCompany = details?.work_type?.company?.id || '';
                                                                    router.push(`/project-management/work-breakdown/${item.id}?company=${defaultCompany}`);
                                                                }
                                                            }}
                                                        >
                                                            {item.name}
                                                        </span>
                                                        <small className="text-muted font-monospace fs-11" style={{ marginTop: '-2px' }}>
                                                            {item.code}
                                                        </small>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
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
