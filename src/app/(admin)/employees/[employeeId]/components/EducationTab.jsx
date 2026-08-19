'use client';

import React, { useState } from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { showToast } from '@/utils/toast';
import { DetailsField } from '@/components/details/DetailsCard';

const EducationTab = ({ employee, onRefresh, uiPermissions = {} }) => {
    const [isEditingEducation, setIsEditingEducation] = useState(false);
    const [submittingEducation, setSubmittingEducation] = useState(false);
    const [educationError, setEducationError] = useState('');

    const [educationForm, setEducationForm] = useState({
        employee_highest_achieved_degree: 'Bachelor',
        employee_highest_achieving_institution_name: ''
    });

    const [certificateFiles, setCertificateFiles] = useState({
        employee_psc_certificate: null,
        employee_jsc_certificate: null,
        employee_ssc_certificate: null,
        employee_hsc_certificate: null,
        employee_diploma_certificate: null,
        employee_bachelor_certificate: null,
        employee_master_certificate: null,
        employee_phd_certificate: null
    });

    if (!employee) return null;

    const degreeChoices = ['PSC', 'JSC', 'SSC', 'HSC', 'Diploma', 'Bachelor', 'Master', 'PhD'];

    const certFields = [
        { key: 'employee_psc_certificate', label: 'PSC Certificate' },
        { key: 'employee_jsc_certificate', label: 'JSC Certificate' },
        { key: 'employee_ssc_certificate', label: 'SSC Certificate' },
        { key: 'employee_hsc_certificate', label: 'HSC Certificate' },
        { key: 'employee_diploma_certificate', label: 'Diploma Certificate' },
        { key: 'employee_bachelor_certificate', label: 'Bachelor Certificate' },
        { key: 'employee_master_certificate', label: 'Master Certificate' },
        { key: 'employee_phd_certificate', label: 'PhD Certificate' }
    ];

    const handleStartEditEducation = () => {
        const info = employee.educational_information || {};
        setEducationForm({
            employee_highest_achieved_degree: info.employee_highest_achieved_degree || 'Bachelor',
            employee_highest_achieving_institution_name: info.employee_highest_achieving_institution_name || ''
        });
        setCertificateFiles({
            employee_psc_certificate: null,
            employee_jsc_certificate: null,
            employee_ssc_certificate: null,
            employee_hsc_certificate: null,
            employee_diploma_certificate: null,
            employee_bachelor_certificate: null,
            employee_master_certificate: null,
            employee_phd_certificate: null
        });
        setEducationError('');
        setIsEditingEducation(true);
    };

    const handleCancelEditEducation = () => {
        setIsEditingEducation(false);
    };

    const handleFileChange = (fieldKey, file) => {
        setCertificateFiles(prev => ({
            ...prev,
            [fieldKey]: file
        }));
    };

    const handleSaveEducation = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingEducation(true);
        setEducationError('');

        try {
            const hasEduInfo = !!employee.educational_information;
            const token = secureTokenManager.getToken('access_token');
            const headers = {
                'Authorization': `Bearer ${token}`
            };

            const formData = new FormData();
            formData.append('employee_highest_achieved_degree', educationForm.employee_highest_achieved_degree);
            formData.append('employee_highest_achieving_institution_name', educationForm.employee_highest_achieving_institution_name);

            // Append certificate files
            Object.entries(certificateFiles).forEach(([key, file]) => {
                if (file) {
                    formData.append(key, file);
                }
            });

            let url = '';
            if (hasEduInfo) {
                url = `${BaseURL}/api/employee/employee/educational-information/${employee.employee_id}/update/`;
            } else {
                url = `${BaseURL}/api/employee/employee/educational-information/create/`;
                formData.append('employee_id', employee.id);
            }

            if (!educationForm.employee_highest_achieving_institution_name?.trim()) {
                throw new Error('Institution name is required.');
            }

            const method = hasEduInfo ? 'PATCH' : 'POST';
            const response = await fetch(url, {
                method,
                headers,
                body: formData
            });

            if (response.ok) {
                showToast('Educational information updated successfully', 'success');
                setIsEditingEducation(false);
                if (onRefresh) {
                    await onRefresh();
                }
            } else {
                const errData = await response.json().catch(() => ({}));
                const msg = errData.error || errData.message || errData.detail || 'Failed to update educational information';
                throw new Error(msg);
            }
        } catch (err) {
            console.error('Error saving education info:', err);
            setEducationError(err.message || 'Failed to save.');
            showToast(err.message || 'Failed to save educational information', 'danger');
        } finally {
            setSubmittingEducation(false);
        }
    };

    const getCertificateLink = (fieldKey) => {
        const info = employee.educational_information || {};
        const url = info[`${fieldKey}_url`] || info[fieldKey];
        if (url) {
            return (
                <a href={url} target="_blank" rel="noopener noreferrer" className="ms-2 small text-success text-decoration-underline">
                    View Current File
                </a>
            );
        }
        return null;
    };

    const renderEducationHeaderActions = () => {
        if (!uiPermissions.canUpdate) return null;

        if (isEditingEducation) {
            return (
                <div className="d-flex gap-2">
                    <AppButton
                        variant="primary"
                        size="sm"
                        onClick={handleSaveEducation}
                        disabled={submittingEducation}
                        loading={submittingEducation}
                        icon="solar:diskette-broken"
                    >
                        Save
                    </AppButton>
                    <AppButton
                        variant="light"
                        size="sm"
                        onClick={handleCancelEditEducation}
                        disabled={submittingEducation}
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
                onClick={handleStartEditEducation}
                icon="solar:pen-2-broken"
            >
                Edit
            </AppButton>
        );
    };

    const renderEducationEditForm = () => {
        return (
            <Form onSubmit={handleSaveEducation}>
                {educationError && (
                    <Alert variant="danger" className="py-2 px-3 fs-13 mb-3">
                        {educationError}
                    </Alert>
                )}
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Highest Degree *</Form.Label>
                            <Form.Select
                                value={educationForm.employee_highest_achieved_degree}
                                onChange={(e) => setEducationForm(prev => ({ ...prev, employee_highest_achieved_degree: e.target.value }))}
                                className="form-control"
                            >
                                {degreeChoices.map(degree => (
                                    <option key={degree} value={degree}>
                                        {degree}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Institution Name *</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Institution Name"
                                value={educationForm.employee_highest_achieving_institution_name}
                                onChange={(e) => setEducationForm(prev => ({ ...prev, employee_highest_achieving_institution_name: e.target.value }))}
                                required
                            />
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <div className="mt-3">
                            <h6 className="fw-semibold text-muted mb-2">Upload Certificates</h6>
                            <Row className="gy-2">
                                {certFields.map(cert => (
                                    <Col md={6} key={cert.key} className="mb-2">
                                        <Form.Group className="border rounded p-2 bg-light">
                                            <div className="d-flex justify-content-between align-items-center mb-1">
                                                <Form.Label className="fw-semibold text-dark fs-13 mb-0">
                                                    {cert.label}
                                                </Form.Label>
                                                {getCertificateLink(cert.key)}
                                            </div>
                                            <Form.Control
                                                type="file"
                                                size="sm"
                                                accept=".pdf,.jpg,.jpeg,.png"
                                                onChange={(e) => handleFileChange(cert.key, e.target.files[0] || null)}
                                            />
                                        </Form.Group>
                                    </Col>
                                ))}
                            </Row>
                        </div>
                    </Col>
                </Row>
            </Form>
        );
    };

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 text-muted fs-14 fw-bold text-uppercase tracking-wider">
                    Educational Information
                </h5>
                {renderEducationHeaderActions()}
            </div>
            <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

            {isEditingEducation ? (
                renderEducationEditForm()
            ) : (
                employee.educational_information ? (
                    <Row className="gy-3">
                        <DetailsField
                            label="Highest Degree"
                            value={employee.educational_information.employee_highest_achieved_degree_display || employee.educational_information.employee_highest_achieved_degree}
                            lg={6}
                        />
                        <DetailsField
                            label="Institution Name"
                            value={employee.educational_information.employee_highest_achieving_institution_name}
                            lg={6}
                        />
                        <Col md={12}>
                            <div className="mb-3">
                                <label className="form-label fw-semibold">Available Certificates</label>
                                <div className="d-flex flex-wrap gap-2">
                                    {certFields.map(cert => {
                                        const fileUrl = employee.educational_information[`${cert.key}_url`] || employee.educational_information[cert.key];
                                        if (fileUrl) {
                                            return (
                                                <a
                                                    key={cert.key}
                                                    href={fileUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="badge bg-success text-white fs-12 px-2 py-1 text-decoration-none select-none"
                                                >
                                                    <IconifyIcon icon="solar:document-broken" className="me-1" />
                                                    {cert.label}
                                                </a>
                                            );
                                        }
                                        return null;
                                    })}
                                    {!certFields.some(cert => employee.educational_information[`${cert.key}_url`] || employee.educational_information[cert.key]) && (
                                        <span className="text-muted">No certificates uploaded</span>
                                    )}
                                </div>
                            </div>
                        </Col>
                    </Row>
                ) : (
                    <Alert variant="info" className="mb-0">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                        Educational information has not been provided for this employee.
                    </Alert>
                )
            )}
        </>
    );
};

export default EducationTab;
