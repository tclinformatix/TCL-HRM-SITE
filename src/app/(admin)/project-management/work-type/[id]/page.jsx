'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardBody, CardHeader, Col, Row, Form, Spinner } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/PageAccessGuard';
import PageTitle from '@/components/PageTitle';
import LoadingComponent from '@/components/LoadingComponent';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import BackButton from '@/components/BackButton';
import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { useModal } from '@/hooks/useModalView';
import { workTypeApi } from '../utils/workTypeApi';
import { showToast } from '@/utils/toast';

const WorkTypeDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const workTypeId = params?.id;

    const recordHistory = useModal();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
        'work-type': ['view', 'update', 'audit-view'],
    });

    const can = useMemo(() => ({
        view:      hasPermission('work-type', 'view'),
        update:      hasPermission('work-type', 'update'),
        auditView: hasPermission('work-type', 'audit-view'),
    }), [hasPermission]);

    // ── States ─────────────────────────────────────────────────────────────────
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Edit form state
    const [formData, setFormData] = useState({
        work_type: '',
    });

    const loadDetails = useCallback(async () => {
        if (!workTypeId) return;
        setPageLoading(true);
        try {
            const data = await workTypeApi.getById(workTypeId);
            setDetails(data);

            // Initialize form data
            setFormData({
                work_type: data.work_type || '',
            });
        } catch (err) {
            showToast(err.message || 'Failed to load Work Type details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [workTypeId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    const handleBack = () => {
        const defaultCompany = details?.company?.id || searchParams.get('company') || '';
        router.push(`/project-management/work-type?company=${defaultCompany}`);
    };

    const handleFormChange = (key, value) => {
        setFormData((prev) => ({ ...prev, [key]: value }));
    };

    const handleCancelEdit = () => {
        if (details) {
            setFormData({
                work_type: details.work_type || '',
            });
        }
        setIsEditing(false);
    };

    const handleSubmitEdit = async (e) => {
        e.preventDefault();
        if (!formData.work_type.trim()) {
            showToast('Work Type name is required.', 'warning');
            return;
        }

        setSubmitting(true);
        try {
            const patchData = {
                work_type: formData.work_type.trim(),
            };

            await workTypeApi.update(workTypeId, patchData);
            showToast('Work Type updated successfully.', 'success');
            setIsEditing(false);
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update Work Type.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Project Management"
                title="Work Type Details"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
            />
        );
    }

    return (
        <PageAccessGuard featureName="work-type" requiredAction="view">
            <PageTitle subName="Project Management" title={isEditing ? 'Edit Work Type' : 'Work Type Details'} />

            <Row className="mb-3">
                <Col xl={12}>
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div className="d-flex align-items-center gap-3 flex-nowrap">
                            <BackButton onClick={handleBack} />
                            <div>
                                <h5 className="mb-0">{isEditing ? `Edit: ${details?.work_type}` : details?.work_type || 'Work Type Details'}</h5>
                                <small className="text-muted font-monospace">{details?.company?.company_name}</small>
                            </div>
                        </div>

                        <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
                            {!isEditing ? (
                                <>
                                    {can.update && (
                                        <AppButton
                                            variant="soft-warning"
                                            size="sm"
                                            className="d-inline-flex align-items-center text-nowrap"
                                            onClick={() => setIsEditing(true)}
                                        >
                                            <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                            Edit Work Type
                                        </AppButton>
                                    )}
                                    {can.auditView && (
                                        <AppButton
                                            variant="soft-secondary"
                                            size="sm"
                                            className="d-inline-flex align-items-center text-nowrap"
                                            onClick={recordHistory.show}
                                        >
                                            <IconifyIcon icon="solar:history-broken" className="fs-16" />
                                            History
                                        </AppButton>
                                    )}
                                </>
                            ) : (
                                <>
                                    <AppButton
                                        variant="primary"
                                        size="sm"
                                        className="d-inline-flex align-items-center text-nowrap gap-1"
                                        onClick={handleSubmitEdit}
                                        disabled={submitting || !formData.work_type.trim()}
                                    >
                                        {submitting ? (
                                            <Spinner animation="border" size="sm" />
                                        ) : (
                                            <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
                                        )}
                                        <span>Save Changes</span>
                                    </AppButton>
                                    <AppButton
                                        variant="light"
                                        size="sm"
                                        className="d-inline-flex align-items-center text-nowrap"
                                        onClick={handleCancelEdit}
                                        disabled={submitting}
                                    >
                                        Cancel
                                    </AppButton>
                                </>
                            )}
                        </div>
                    </div>
                </Col>
            </Row>

            <Row className="g-3">
                <Col xl={12}>
                    <Card className="h-100">
                        <CardHeader className="py-2 border-bottom">
                            <h6 className="mb-0">Work Type Specifications</h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            {!isEditing ? (
                                /* High-Density Overview/Metadata Grid */
                                <Row className="gy-3 gx-3">
                                    <Col xl={3} lg={4} sm={6}>
                                        <span className="text-muted fs-12 mb-1 d-block">Work Type Name</span>
                                        <span className="text-dark fw-semibold fs-13">{details?.work_type || '—'}</span>
                                    </Col>

                                    <Col xl={3} lg={4} sm={6}>
                                        <span className="text-muted fs-12 mb-1 d-block">Company</span>
                                        <span className="text-dark fw-semibold fs-13">{details?.company?.company_name || '—'}</span>
                                    </Col>

                                    <Col xl={3} lg={4} sm={6}>
                                        <span className="text-muted fs-12 mb-1 d-block">Company Short Name</span>
                                        <span className="text-dark fw-semibold fs-13">{details?.company?.company_short_name || '—'}</span>
                                    </Col>

                                    <Col xl={3} lg={4} sm={6}>
                                        <span className="text-muted fs-12 mb-1 d-block">Reference ID</span>
                                        <span className="text-dark fw-semibold fs-13 font-monospace">{details?.company?.reference_id || '—'}</span>
                                    </Col>

                                    <Col xl={3} lg={4} sm={6}>
                                        <span className="text-muted fs-12 mb-1 d-block">Breakdowns Count</span>
                                        <span className="text-dark fw-semibold fs-13 font-monospace">{details?.breakdowns?.length ?? 0}</span>
                                    </Col>
                                </Row>
                            ) : (
                                /* Editable Form Grid */
                                <Form onSubmit={handleSubmitEdit}>
                                    <Row className="g-3">
                                        <Col xl={4} lg={6} sm={12}>
                                            <Form.Group>
                                                <Form.Label className="text-muted fs-12 mb-1">
                                                    Work Type Name <span className="text-danger">*</span>
                                                </Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    value={formData.work_type}
                                                    onChange={(e) => handleFormChange('work_type', e.target.value)}
                                                    required
                                                />
                                            </Form.Group>
                                        </Col>

                                        <Col xl={4} lg={6} sm={12}>
                                            <Form.Group>
                                                <Form.Label className="text-muted fs-12 mb-1">Company</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    value={details?.company?.company_name || ''}
                                                    disabled
                                                    className="bg-light"
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </Form>
                            )}
                        </CardBody>
                    </Card>
                </Col>

                {/* Breakdowns section */}
                <Col xl={12}>
                    <Card className="h-100">
                        <CardHeader className="py-2 border-bottom">
                            <h6 className="mb-0">Associated Work Breakdowns</h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            <div className="table-responsive">
                                <table className="table table-centered table-nowrap mb-0 table-hover">
                                    <thead className="table-light">
                                        <tr>
                                            <th className="text-center" style={{ width: '80px' }}>Sr. No</th>
                                            <th style={{ width: '200px' }}>Code</th>
                                            <th>Name</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {details?.breakdowns && details.breakdowns.length > 0 ? (
                                            details.breakdowns.map((b, idx) => (
                                                <tr key={b.id || idx}>
                                                    <td className="text-center font-monospace">{idx + 1}</td>
                                                    <td className="font-monospace fw-semibold text-dark">{b.code || '—'}</td>
                                                    <td className="text-wrap">{b.name || '—'}</td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={3} className="text-center text-muted py-4">
                                                    No associated breakdowns found for this work type.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </CardBody>
                    </Card>
                </Col>
            </Row>

            <RecordHistoryModal
                show={recordHistory.open}
                onHide={recordHistory.hide}
                fetchData={() => workTypeApi.getHistory(workTypeId)}
                modelName={`Work Type: ${details?.work_type || ''}`}
            />
        </PageAccessGuard>
    );
};

export default WorkTypeDetailsPage;
