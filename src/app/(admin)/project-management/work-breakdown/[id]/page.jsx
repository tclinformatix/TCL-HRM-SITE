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
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { useModal } from '@/hooks/useModalView';
import { workBreakdownApi } from '../utils/workBreakdownApi';
import { showToast } from '@/utils/toast';

const WorkBreakdownDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const workBreakdownId = params?.id;

    const recordHistory = useModal();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
        'work-breakdown': ['view', 'update', 'audit-view'],
    });

    const can = useMemo(() => ({
        view:      hasPermission('work-breakdown', 'view'),
        update:    hasPermission('work-breakdown', 'update'),
        auditView: hasPermission('work-breakdown', 'audit-view'),
    }), [hasPermission]);

    // ── States ─────────────────────────────────────────────────────────────────
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Edit dropdown options
    const [workTypes, setWorkTypes] = useState([]);

    // Edit form state
    const [formData, setFormData] = useState({
        name: '',
        work_type: '',
    });

    const loadDropdownOptions = useCallback(async (companyId) => {
        if (!companyId) return;
        try {
            const utils = await workBreakdownApi.getUtils(companyId);
            setWorkTypes(Array.isArray(utils?.work_types) ? utils.work_types : []);
        } catch (err) {
            showToast(err.message || 'Failed to load options.', 'danger');
        }
    }, []);

    const loadDetails = useCallback(async () => {
        if (!workBreakdownId) return;
        setPageLoading(true);
        try {
            const data = await workBreakdownApi.getById(workBreakdownId);
            setDetails(data);

            // Initialize form data
            setFormData({
                name: data.name || '',
                work_type: data.work_type?.id || '',
            });

            const companyId = data.work_type?.company?.id || searchParams.get('company');
            if (companyId) {
                await loadDropdownOptions(companyId);
            }
        } catch (err) {
            showToast(err.message || 'Failed to load Work Breakdown details.', 'danger');
        } finally {
            setPageLoading(false);
        }
    }, [workBreakdownId, searchParams, loadDropdownOptions]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    const handleBack = () => {
        const defaultCompany = details?.work_type?.company?.id || searchParams.get('company') || '';
        router.push(`/project-management/work-breakdown?company=${defaultCompany}`);
    };

    const handleFormChange = (key, value) => {
        setFormData((prev) => ({ ...prev, [key]: value }));
    };

    const handleCancelEdit = () => {
        if (details) {
            setFormData({
                name: details.name || '',
                work_type: details.work_type?.id || '',
            });
        }
        setIsEditing(false);
    };

    const handleSubmitEdit = async (e) => {
        e.preventDefault();
        if (!formData.name.trim() || !formData.work_type) {
            showToast('Name and Work Type are required.', 'warning');
            return;
        }

        setSubmitting(true);
        try {
            const patchData = {
                name: formData.name.trim(),
                work_type: Number(formData.work_type),
            };

            await workBreakdownApi.update(workBreakdownId, patchData);
            showToast('Work Breakdown updated successfully.', 'success');
            setIsEditing(false);
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update Work Breakdown.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const workTypeOptions = useMemo(() => {
        return workTypes.map(w => ({ value: w.id, label: w.work_type }));
    }, [workTypes]);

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
            <PageTitle subName="Project Management" title={isEditing ? 'Edit Work Breakdown' : 'Work Breakdown Details'} />

            <Row className="mb-3">
                <Col xl={12}>
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div className="d-flex align-items-center gap-3 flex-nowrap">
                            <BackButton onClick={handleBack} />
                            <div>
                                <h5 className="mb-0">{isEditing ? `Edit: ${details?.name}` : details?.name || 'Work Breakdown Details'}</h5>
                                <small className="text-muted font-monospace">{details?.work_type?.company?.company_name}</small>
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
                                            Edit Work Breakdown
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
                                        disabled={submitting || !formData.name.trim() || !formData.work_type}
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
                            <h6 className="mb-0">Work Breakdown Specifications</h6>
                        </CardHeader>
                        <CardBody className="p-3">
                            {!isEditing ? (
                                /* High-Density Overview/Metadata Grid */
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
                                        <span className="text-muted fs-12 mb-1 d-block">Company Name</span>
                                        <span className="text-dark fw-semibold fs-13">{details?.work_type?.company?.company_name || '—'}</span>
                                    </Col>

                                    <Col xl={3} lg={4} sm={6}>
                                        <span className="text-muted fs-12 mb-1 d-block">Reference ID</span>
                                        <span className="text-dark fw-semibold fs-13 font-monospace">{details?.work_type?.company?.reference_id || '—'}</span>
                                    </Col>
                                </Row>
                            ) : (
                                /* Editable Form Grid */
                                <Form onSubmit={handleSubmitEdit}>
                                    <Row className="g-3">
                                        <Col xl={4} lg={6} sm={12}>
                                            <Form.Group>
                                                <Form.Label className="text-muted fs-12 mb-1">
                                                    Work Breakdown Name <span className="text-danger">*</span>
                                                </Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    value={formData.name}
                                                    onChange={(e) => handleFormChange('name', e.target.value)}
                                                    required
                                                />
                                            </Form.Group>
                                        </Col>

                                        <Col xl={4} lg={6} sm={12}>
                                            <UniversalSearchableDropdown
                                                label="Work Type"
                                                required
                                                options={workTypeOptions}
                                                value={formData.work_type}
                                                onChange={(e) => handleFormChange('work_type', e.target.value)}
                                                placeholder="Select Work Type"
                                                showIcon={false}
                                            />
                                        </Col>

                                        <Col xl={4} lg={6} sm={12}>
                                            <Form.Group>
                                                <Form.Label className="text-muted fs-12 mb-1">Company</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    value={details?.work_type?.company?.company_name || ''}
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
            </Row>

            <RecordHistoryModal
                show={recordHistory.open}
                onHide={recordHistory.hide}
                fetchData={() => workBreakdownApi.getHistory(workBreakdownId)}
                modelName={`Work Breakdown: ${details?.name || ''}`}
            />
        </PageAccessGuard>
    );
};

export default WorkBreakdownDetailsPage;
