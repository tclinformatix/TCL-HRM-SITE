'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardBody, CardHeader, Col, Row, Form } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { useModulePermissions } from '@/hooks/useModulePermissions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import { workBreakdownApi } from '../utils/workBreakdownApi';
import { showToast } from '@/utils/toast';

const WorkBreakdownDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const workBreakdownId = params?.id;

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, can } = useModulePermissions('work-breakdown', [
        'view', 'update', 'delete', 'audit-view',
    ]);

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
        setFormData((prev) => ({
 ...prev,
[key]: value 
}));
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
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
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
        return workTypes.map(w => ({
 value: w.id,
label: w.work_type 
}));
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
            <PageTitle title={isEditing ? 'Edit Work Breakdown' : 'Work Breakdown Details'} />

            <DetailsPageHeader
                record={{
                    ...details,
                    name: details?.name,
                }}
                can={can}
                api={workBreakdownApi}
                modelName="Work Breakdown"
                isEditing={isEditing}
                setIsEditing={setIsEditing}
                onSubmitEdit={handleSubmitEdit}
                onCancelEdit={handleCancelEdit}
                onBack={handleBack}
                showDelete={can?.delete}
                historyFetchData={() => workBreakdownApi.getHistory(workBreakdownId)}
                submitting={submitting}
                saveDisabled={!formData.name.trim() || !formData.work_type}
            />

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
        </PageAccessGuard>
    );
};

export default WorkBreakdownDetailsPage;
