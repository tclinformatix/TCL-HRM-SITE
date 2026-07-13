'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, CardBody, CardHeader, Col, Row, Form } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import { workTypeApi } from '../utils/workTypeApi';
import { showToast } from '@/utils/toast';

const WorkTypeDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const workTypeId = params?.id;

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, can } = useModulePermissions('work-type', [
        'view', 'update', 'delete','audit-view',
    ]);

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
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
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
            <PageTitle title={isEditing ? 'Edit Work Type' : 'Work Type Details'} />

            <DetailsPageHeader
                record={{
                    ...details,
                    name: details?.work_type,
                }}
                can={can}
                api={workTypeApi}
                modelName="Work Type"
                isEditing={isEditing}
                setIsEditing={setIsEditing}
                onSubmitEdit={handleSubmitEdit}
                onCancelEdit={handleCancelEdit}
                onBack={handleBack}
                showDelete={can?.delete}
                historyFetchData={() => workTypeApi.getHistory(workTypeId)}
                submitting={submitting}
                saveDisabled={!formData.work_type.trim()}
            />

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
                                                <tr
                                                    key={b.id || idx}
                                                    role="button"
                                                    style={{ cursor: 'pointer' }}
                                                    onClick={() => b.id && router.push(`/project-management/work-breakdown/${b.id}?company=${details?.company?.id || ''}`)}
                                                >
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
        </PageAccessGuard>
    );
};

export default WorkTypeDetailsPage;
