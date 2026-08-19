'use client';

import React, { useState } from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { showToast } from '@/utils/toast';
import { DetailsField } from '@/components/details/DetailsCard';

const ExperienceTab = ({ employee, onRefresh, uiPermissions = {} }) => {
    const [isEditingExperience, setIsEditingExperience] = useState(false);
    const [submittingExperience, setSubmittingExperience] = useState(false);
    const [experienceError, setExperienceError] = useState('');

    const [experienceForm, setExperienceForm] = useState({
        employee_previous_organization_name: '',
        employee_previous_organization_designation: '',
        employee_previous_organization_joining_date: '',
        employee_previous_organization_leaving_date: ''
    });

    const [certificateFile, setCertificateFile] = useState(null);

    if (!employee) return null;

    const exp = employee.work_experience || {};
    // Check both lowercase and PascalCase keys for backward compatibility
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
            employee_previous_organization_joining_date: joiningDate,
            employee_previous_organization_leaving_date: leavingDate
        });
        setCertificateFile(null);
        setExperienceError('');
        setIsEditingExperience(true);
    };

    const handleCancelEditExperience = () => {
        setIsEditingExperience(false);
    };

    const handleSaveExperience = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingExperience(true);
        setExperienceError('');

        try {
            const hasExpInfo = !!employee.work_experience;
            const token = secureTokenManager.getToken('access_token');
            const headers = {
                'Authorization': `Bearer ${token}`
            };

            const formData = new FormData();
            
            // Acme Corp name validation check
            const hasAnyField = experienceForm.employee_previous_organization_designation?.trim() ||
                               experienceForm.employee_previous_organization_joining_date ||
                               experienceForm.employee_previous_organization_leaving_date ||
                               certificateFile;

            if (hasAnyField && !experienceForm.employee_previous_organization_name?.trim()) {
                throw new Error('Organization name is required if designation, dates, or certificates are set.');
            }

            formData.append('employee_previous_organization_name', experienceForm.employee_previous_organization_name);
            formData.append('employee_previous_organization_designation', experienceForm.employee_previous_organization_designation);
            formData.append('employee_previous_organization_joining_date', experienceForm.employee_previous_organization_joining_date);
            formData.append('employee_previous_organization_leaving_date', experienceForm.employee_previous_organization_leaving_date);

            if (certificateFile) {
                formData.append('employee_previous_organization_experience_certificate', certificateFile);
            }

            let url = '';
            if (hasExpInfo) {
                url = `${BaseURL}/api/employee/employee/work-experience-information/${employee.employee_id}/update/`;
            } else {
                url = `${BaseURL}/api/employee/employee/work-experience-information/create/`;
                formData.append('employee_id', employee.employee_id); // API doc shows TCL10105 which is employee_id alphanumeric
            }

            const method = hasExpInfo ? 'PATCH' : 'POST';
            const response = await fetch(url, {
                method,
                headers,
                body: formData
            });

            if (response.ok) {
                showToast('Work experience updated successfully', 'success');
                setIsEditingExperience(false);
                if (onRefresh) {
                    await onRefresh();
                }
            } else {
                const errData = await response.json().catch(() => ({}));
                const msg = errData.error || errData.message || errData.detail || 'Failed to update work experience';
                throw new Error(msg);
            }
        } catch (err) {
            console.error('Error saving experience info:', err);
            setExperienceError(err.message || 'Failed to save.');
            showToast(err.message || 'Failed to save work experience', 'danger');
        } finally {
            setSubmittingExperience(false);
        }
    };

    const getCertificateLink = () => {
        const url = experienceCertificateUrl || experienceCertificate;
        if (url) {
            return (
                <a href={url} target="_blank" rel="noopener noreferrer" className="ms-2 small text-success text-decoration-underline">
                    View Current File
                </a>
            );
        }
        return null;
    };

    const renderExperienceHeaderActions = () => {
        if (!uiPermissions.canUpdate) return null;

        if (isEditingExperience) {
            return (
                <div className="d-flex gap-2">
                    <AppButton
                        variant="primary"
                        size="sm"
                        onClick={handleSaveExperience}
                        disabled={submittingExperience}
                        loading={submittingExperience}
                        icon="solar:diskette-broken"
                    >
                        Save
                    </AppButton>
                    <AppButton
                        variant="light"
                        size="sm"
                        onClick={handleCancelEditExperience}
                        disabled={submittingExperience}
                    >
                        Cancel
                    </AppButton>
                </div>
            );
        }

        return (
            <AppButton
                variant="soft-warning"
                size="sm"
                onClick={handleStartEditExperience}
                icon="solar:pen-2-broken"
            >
                Edit
            </AppButton>
        );
    };

    const renderExperienceEditForm = () => {
        return (
            <Form onSubmit={handleSaveExperience}>
                {experienceError && (
                    <Alert variant="danger" className="py-2 px-3 fs-13 mb-3">
                        {experienceError}
                    </Alert>
                )}
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Previous Organization Name</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Organization Name"
                                value={experienceForm.employee_previous_organization_name}
                                onChange={(e) => setExperienceForm(prev => ({ ...prev, employee_previous_organization_name: e.target.value }))}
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
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Joining Date</Form.Label>
                            <Form.Control
                                type="date"
                                value={experienceForm.employee_previous_organization_joining_date}
                                onChange={(e) => setExperienceForm(prev => ({ ...prev, employee_previous_organization_joining_date: e.target.value }))}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Leaving Date</Form.Label>
                            <Form.Control
                                type="date"
                                value={experienceForm.employee_previous_organization_leaving_date}
                                onChange={(e) => setExperienceForm(prev => ({ ...prev, employee_previous_organization_leaving_date: e.target.value }))}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <Form.Group className="border rounded p-2 bg-light">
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
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        );
    };

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 text-muted fs-14 fw-bold text-uppercase tracking-wider">
                    Work Experience
                </h5>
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
                        <DetailsField
                            label="Experience Certificate"
                            lg={12}
                        >
                            {experienceCertificateUrl || experienceCertificate ? (
                                <a
                                    href={experienceCertificateUrl || experienceCertificate}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="badge bg-success text-white fs-12 px-2 py-1 text-decoration-none select-none"
                                >
                                    <IconifyIcon icon="solar:document-broken" className="me-1" />
                                    Available
                                </a>
                            ) : (
                                <span className="text-muted">Not Available</span>
                            )}
                        </DetailsField>
                    </Row>
                ) : (
                    <Alert variant="info" className="mb-0">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                        Work experience information has not been provided for this employee.
                    </Alert>
                )
            )}
        </>
    );
};

export default ExperienceTab;
