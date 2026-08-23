'use client';

import React, { useState } from 'react';
import { Row, Col, Alert, Form, Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { DetailsField } from '@/components/details/DetailsCard';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { employeeApi } from '../../employee-list/utils/employeeApi';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';
import { useBulkPagePermissions } from '@/hooks/usePermissions';

const ExperienceTab = ({ employee, onRefresh, uiPermissions: parentPermissions = {} }) => {
    const { loading: subPermissionsLoading, hasPermission: hasSubPermission } = useBulkPagePermissions({
        'employee-work-experience': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']
    });

    const uiPermissions = {
        ...parentPermissions,
        canView: subPermissionsLoading ? true : hasSubPermission('employee-work-experience', 'view'),
        canCreate: subPermissionsLoading ? false : hasSubPermission('employee-work-experience', 'create'),
        canUpdate: subPermissionsLoading ? false : hasSubPermission('employee-work-experience', 'update'),
        canDelete: subPermissionsLoading ? false : hasSubPermission('employee-work-experience', 'delete'),
        canAuditView: subPermissionsLoading ? false : hasSubPermission('employee-work-experience', 'audit-view'),
        canAuditViewModel: subPermissionsLoading ? false : hasSubPermission('employee-work-experience', 'audit-view-model')
    };

    const [isEditingExperience, setIsEditingExperience] = useState(false);
    const [submittingExperience, setSubmittingExperience] = useState(false);

    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showModelHistoryModal, setShowModelHistoryModal] = useState(false);

    const [experienceForm, setExperienceForm] = useState({
        employee_previous_organization_name: '',
        employee_previous_organization_designation: '',
        employee_previous_organization_joining_date: '',
        employee_previous_organization_leaving_date: ''
    });

    const [certificateFile, setCertificateFile] = useState(null);

    if (!employee) return null;

    const exp = employee.work_experience || {};
    const orgName = exp.employee_previous_organization_name || exp.Employee_Previous_Organization_Name || '';
    const designation = exp.employee_previous_organization_designation || exp.employee_previous_organization_designation || '';
    const joiningDate = exp.employee_previous_organization_joining_date || exp.employee_previous_organization_joining_date || '';
    const leavingDate = exp.employee_previous_organization_leaving_date || exp.employee_previous_organization_leaving_date || '';
    const experienceCertificate = exp.employee_previous_organization_experience_certificate;
    const experienceCertificateUrl = exp.employee_previous_organization_experience_certificate_url;

    const formatDate = (dateString) => {
        if (!dateString) return 'Not Provided';
        return new Date(dateString).toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    };

    const handleStartEditExperience = () => {
        setExperienceForm({
            employee_previous_organization_name: orgName,
            employee_previous_organization_designation: designation,
            employee_previous_organization_joining_date: joiningDate ? joiningDate.substring(0, 10) : '',
            employee_previous_organization_leaving_date: leavingDate ? leavingDate.substring(0, 10) : ''
        });
        setCertificateFile(null);
        setIsEditingExperience(true);
    };

    const handleCancelEditExperience = () => {
        setIsEditingExperience(false);
    };

    const handleSaveExperience = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingExperience(true);

        try {
            const hasExpInfo = !!employee.work_experience;

            const hasAnyField = experienceForm.employee_previous_organization_designation?.trim() ||
                               experienceForm.employee_previous_organization_joining_date ||
                               experienceForm.employee_previous_organization_leaving_date ||
                               certificateFile;

            if (hasAnyField && !experienceForm.employee_previous_organization_name?.trim()) {
                throw new Error('Organization name is required if designation, dates, or certificates are set.');
            }

            const formData = new FormData();
            formData.append('employee_previous_organization_name', experienceForm.employee_previous_organization_name);
            formData.append('employee_previous_organization_designation', experienceForm.employee_previous_organization_designation);
            formData.append('employee_previous_organization_joining_date', experienceForm.employee_previous_organization_joining_date || '');
            formData.append('employee_previous_organization_leaving_date', experienceForm.employee_previous_organization_leaving_date || '');

            if (certificateFile) {
                formData.append('employee_previous_organization_experience_certificate', certificateFile);
            }

            if (hasExpInfo) {
                await employeeDetailAPI.updateWorkExperience(employee.employee_id, formData);
            } else {
                formData.append('employee_id', employee.employee_id);
                await employeeDetailAPI.createWorkExperience(formData);
            }

            showToast('Work experience updated successfully', 'success');
            setIsEditingExperience(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving experience info:', err);
            showToast(err.message || 'Failed to save work experience', 'danger');
        } finally {
            setSubmittingExperience(false);
        }
    };

    const getCertificateLink = () => {
        const url = experienceCertificateUrl || experienceCertificate;
        if (url) {
            return (
                <a href={url} target="_blank" rel="noopener noreferrer" className="ms-2 small text-success text-decoration-underline fw-medium">
                    View Current
                </a>
            );
        }
        return null;
    };

    const renderExperienceHeaderActions = () => {
        return (
            <div className="d-flex gap-2 align-items-center">
                {!isEditingExperience && uiPermissions.canAuditView && (
                    <HistoryButton
                        variant="outline-secondary"
                        size="xs"
                        onClick={() => setShowRecordHistoryModal(true)}
                        label="Work Experience History"
                        type="button"
                    />
                )}
                {!isEditingExperience && uiPermissions.canAuditViewModel && (
                    <HistoryButton
                        variant="outline-secondary"
                        size="xs"
                        onClick={() => setShowModelHistoryModal(true)}
                        label="Audit History"
                        type="button"
                    />
                )}
                {isEditingExperience ? (
                    <div className="d-flex gap-2">
                        <AppButton
                            variant="light"
                            size="xs"
                            onClick={handleCancelEditExperience}
                            disabled={submittingExperience}
                        >
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            size="xs"
                            onClick={handleSaveExperience}
                            disabled={submittingExperience}
                            loading={submittingExperience}
                            icon="solar:diskette-broken"
                        >
                            Save
                        </AppButton>
                    </div>
                ) : (
                    (() => {
                        const hasExpInfo = !!employee.work_experience;
                        const canAction = hasExpInfo ? uiPermissions.canUpdate : uiPermissions.canCreate;
                        return canAction && (
                            <AppButton
                                variant="outline-primary"
                                size="xs"
                                onClick={handleStartEditExperience}
                                icon={hasExpInfo ? "solar:pen-2-broken" : "solar:add-circle-broken"}
                            >
                                {hasExpInfo ? 'Edit Info' : 'Add Info'}
                            </AppButton>
                        );
                    })()
                )}
            </div>
        );
    };

    const renderExperienceEditForm = () => {
        return (
            <Form onSubmit={handleSaveExperience}>
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Previous Organization Name</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Organization Name"
                                value={experienceForm.employee_previous_organization_name}
                                onChange={(e) => setExperienceForm(prev => ({ ...prev, employee_previous_organization_name: e.target.value }))}
                                disabled={submittingExperience}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Previous Designation</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Designation"
                                value={experienceForm.employee_previous_organization_designation}
                                onChange={(e) => setExperienceForm(prev => ({ ...prev, employee_previous_organization_designation: e.target.value }))}
                                disabled={submittingExperience}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Joining Date</Form.Label>
                            <UniversalDatePicker
                                value={experienceForm.employee_previous_organization_joining_date}
                                onChange={(e) => setExperienceForm(prev => ({ ...prev, employee_previous_organization_joining_date: e.target.value }))}
                                disabled={submittingExperience}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Leaving Date</Form.Label>
                            <UniversalDatePicker
                                value={experienceForm.employee_previous_organization_leaving_date}
                                onChange={(e) => setExperienceForm(prev => ({ ...prev, employee_previous_organization_leaving_date: e.target.value }))}
                                disabled={submittingExperience}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <div className="border rounded p-2 bg-light bg-opacity-50">
                            <div className="d-flex justify-content-between align-items-center mb-1">
                                <Form.Label className="fw-semibold text-dark fs-13 mb-0">
                                    Experience Certificate
                                </Form.Label>
                                {getCertificateLink()}
                            </div>
                            <Form.Control
                                type="file"
                                size="sm"
                                accept=".pdf,.jpg,.jpeg,.png"
                                onChange={(e) => setCertificateFile(e.target.files[0] || null)}
                                disabled={submittingExperience}
                            />
                        </div>
                    </Col>
                </Row>
            </Form>
        );
    };

    if (!subPermissionsLoading && !uiPermissions.canView) {
        return (
            <Alert variant="danger" className="mb-0">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                You do not have permission to view work experience details.
            </Alert>
        );
    }

    return (
        <Card className="shadow-none border mb-0">
            <CardBody className="p-3">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="text-primary fw-bold mb-0 fs-13 d-flex align-items-center">
                        <IconifyIcon icon="solar:case-round-minimalistic-broken" className="me-2" />
                        Work Experience
                    </h6>
                    {renderExperienceHeaderActions()}
                </div>
                <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

                {isEditingExperience ? (
                    renderExperienceEditForm()
                ) : (
                    employee.work_experience ? (
                        <Row className="gy-3">
                            <DetailsField
                                label="Previous Organization"
                                value={orgName}
                                lg={6}
                            />
                            <DetailsField
                                label="Previous Designation"
                                value={designation}
                                lg={6}
                            />
                            <DetailsField
                                label="Joining Date"
                                value={joiningDate ? formatDate(joiningDate) : ''}
                                lg={6}
                            />
                            <DetailsField
                                label="Leaving Date"
                                value={leavingDate ? formatDate(leavingDate) : ''}
                                lg={6}
                            />
                            <Col md={12}>
                                <div className="mb-2">
                                    <label className="form-label fw-semibold text-muted fs-12 mb-1.5">Experience Certificate</label>
                                    <div className="d-flex flex-wrap gap-2">
                                        {experienceCertificateUrl || experienceCertificate ? (
                                            <a
                                                href={experienceCertificateUrl || experienceCertificate}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-15 fs-11 px-2.5 py-1 text-decoration-none select-none d-flex align-items-center"
                                            >
                                                <IconifyIcon icon="solar:document-broken" className="me-1.5" />
                                                Available
                                            </a>
                                        ) : (
                                            <span className="text-muted fs-12 small">Not Available</span>
                                        )}
                                    </div>
                                </div>
                            </Col>
                        </Row>
                    ) : (
                        <Alert variant="info" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            Work experience information has not been provided for this employee.
                        </Alert>
                    )
                )}
            </CardBody>
            {/* Experience Record History Modal */}
            {showRecordHistoryModal && (
                <RecordHistoryModal
                    show={showRecordHistoryModal}
                    onHide={() => setShowRecordHistoryModal(false)}
                    fetchData={() => employeeApi.getWorkExperienceInfoHistory(employee.employee_id)}
                    modelName="Work Experience"
                />
            )}

            {/* Global Experience History Modal */}
            {showModelHistoryModal && (
                <HistoryViewModal
                    show={showModelHistoryModal}
                    onHide={() => setShowModelHistoryModal(false)}
                    fetchData={() => employeeApi.getWorkExperienceInfoHistory()}
                    modelName="Employee"
                />
            )}
        </Card>
    );
};

export default ExperienceTab;
