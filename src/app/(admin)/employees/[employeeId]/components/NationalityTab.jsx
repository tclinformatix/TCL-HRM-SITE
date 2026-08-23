'use client';

import React, { useState } from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { DetailsField } from '@/components/details/DetailsCard';

const NationalityTab = ({ employee, onRefresh, uiPermissions = {} }) => {
    const [isEditingNationality, setIsEditingNationality] = useState(false);
    const [submittingNationality, setSubmittingNationality] = useState(false);
    const [nationalityError, setNationalityError] = useState('');

    const [nationalityForm, setNationalityForm] = useState({
        employee_nationality: 'Bangladeshi',
        employee_national_id: '',
        employee_passport_number: '',
        employe_ssn: ''
    });

    const [documentFiles, setDocumentFiles] = useState({
        employee_national_id_scanned_copy: null,
        employee_passport_scanned_copy: null,
        employee_other_nationality_document: null
    });

    if (!employee) return null;

    const nationalityChoices = [
        'Bangladeshi',
        'Indian',
        'Emirati',
        'Nepali',
        'Bhutanese',
        'Sri Lankan',
        'Pakistani',
        'Afghani',
        'Other'
    ];

    const handleStartEditNationality = () => {
        const info = employee.nationality_information || {};
        setNationalityForm({
            employee_nationality: info.employee_nationality || 'Bangladeshi',
            employee_national_id: info.employee_national_id || '',
            employee_passport_number: info.employee_passport_number || '',
            employe_ssn: info.employe_ssn || ''
        });
        setDocumentFiles({
            employee_national_id_scanned_copy: null,
            employee_passport_scanned_copy: null,
            employee_other_nationality_document: null
        });
        setNationalityError('');
        setIsEditingNationality(true);
    };

    const handleCancelEditNationality = () => {
        setIsEditingNationality(false);
    };

    const handleFileChange = (fieldKey, file) => {
        setDocumentFiles(prev => ({
            ...prev,
            [fieldKey]: file
        }));
    };

    const handleSaveNationality = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingNationality(true);
        setNationalityError('');

        try {
            const hasNatInfo = !!employee.nationality_information;
            
            const hasIdent = nationalityForm.employee_national_id?.trim() ||
                             nationalityForm.employee_passport_number?.trim() ||
                             nationalityForm.employe_ssn?.trim();

            if (!hasIdent) {
                throw new Error('At least one identifier (National ID, Passport, or SSN) is required.');
            }

            // Bangladeshi National ID validation
            if (nationalityForm.employee_nationality === 'Bangladeshi' && nationalityForm.employee_national_id?.trim()) {
                const len = nationalityForm.employee_national_id.trim().length;
                if (len !== 10 && len !== 13 && len !== 17) {
                    throw new Error('Bangladeshi National ID must be 10, 13, or 17 digits long.');
                }
                if (!/^\d+$/.test(nationalityForm.employee_national_id.trim())) {
                    throw new Error('National ID must contain digits only.');
                }
            }

            // Passport validation
            if (nationalityForm.employee_passport_number?.trim()) {
                const passportRegex = /^[A-Z0-9]{6,30}$/;
                if (!passportRegex.test(nationalityForm.employee_passport_number.trim().toUpperCase())) {
                    throw new Error('Passport number must be alphanumeric (6 to 30 characters).');
                }
            }

            // Check if file is uploaded without corresponding text identifier
            if (documentFiles.employee_national_id_scanned_copy && !nationalityForm.employee_national_id?.trim()) {
                throw new Error('National ID number is required to upload a National ID scanned copy.');
            }

            if (documentFiles.employee_passport_scanned_copy && !nationalityForm.employee_passport_number?.trim()) {
                throw new Error('Passport number is required to upload a Passport scanned copy.');
            }

            const formData = new FormData();
            formData.append('employee_nationality', nationalityForm.employee_nationality);
            formData.append('employee_national_id', nationalityForm.employee_national_id || '');
            formData.append('employee_passport_number', nationalityForm.employee_passport_number?.toUpperCase() || '');
            formData.append('employe_ssn', nationalityForm.employe_ssn || '');

            // Append document files
            Object.entries(documentFiles).forEach(([key, file]) => {
                if (file) {
                    formData.append(key, file);
                }
            });

            if (hasNatInfo) {
                await employeeDetailAPI.updateNationalityDetails(employee.employee_id, formData);
            } else {
                formData.append('employee_id', employee.id);
                await employeeDetailAPI.createNationalityDetails(formData);
            }

            showToast('Nationality information updated successfully', 'success');
            setIsEditingNationality(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving nationality info:', err);
            setNationalityError(err.message || 'Failed to save.');
            showToast(err.message || 'Failed to save nationality information', 'danger');
        } finally {
            setSubmittingNationality(false);
        }
    };

    const getDocumentLink = (fieldKey) => {
        const info = employee.nationality_information || {};
        const url = info[`${fieldKey}_url`] || info[fieldKey];
        if (url) {
            return (
                <a href={url} target="_blank" rel="noopener noreferrer" className="ms-2 small text-success text-decoration-underline">
                    View Current
                </a>
            );
        }
        return null;
    };

    const renderNationalityHeaderActions = () => {
        if (!uiPermissions.canUpdate) return null;

        if (isEditingNationality) {
            return (
                <div className="d-flex gap-2">
                    <AppButton
                        variant="primary"
                        size="sm"
                        onClick={handleSaveNationality}
                        disabled={submittingNationality}
                        loading={submittingNationality}
                        icon="solar:diskette-broken"
                    >
                        Save
                    </AppButton>
                    <AppButton
                        variant="light"
                        size="sm"
                        onClick={handleCancelEditNationality}
                        disabled={submittingNationality}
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
                onClick={handleStartEditNationality}
                icon="solar:pen-2-broken"
            >
                Edit
            </AppButton>
        );
    };

    const renderNationalityEditForm = () => {
        return (
            <Form onSubmit={handleSaveNationality}>
                {nationalityError && (
                    <Alert variant="danger" className="py-2 px-3 fs-13 mb-3">
                        {nationalityError}
                    </Alert>
                )}
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Nationality *</Form.Label>
                            <UniversalSearchableDropdown
                                options={nationalityChoices.map(nat => ({ value: nat, label: nat }))}
                                value={nationalityForm.employee_nationality}
                                onChange={(e) => setNationalityForm(prev => ({ ...prev, employee_nationality: e.target.value }))}
                                valueKey="value"
                                labelKey="label"
                                placeholder="Select Nationality"
                                isClearable={false}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">National ID</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter National ID"
                                value={nationalityForm.employee_national_id}
                                onChange={(e) => setNationalityForm(prev => ({ ...prev, employee_national_id: e.target.value }))}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Passport Number</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Passport Number"
                                value={nationalityForm.employee_passport_number}
                                onChange={(e) => setNationalityForm(prev => ({ ...prev, employee_passport_number: e.target.value }))}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">SSN</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter SSN"
                                value={nationalityForm.employe_ssn}
                                onChange={(e) => setNationalityForm(prev => ({ ...prev, employe_ssn: e.target.value }))}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <div className="mt-3">
                            <h6 className="fw-semibold text-muted mb-2">Upload Nationality Documents</h6>
                            <Row className="gy-2">
                                <Col md={4} className="mb-2">
                                    <Form.Group className="border rounded p-2 bg-light">
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                            <Form.Label className="fw-semibold text-dark fs-13 mb-0">
                                                National ID Scanned Copy
                                            </Form.Label>
                                            {getDocumentLink('employee_national_id_scanned_copy')}
                                        </div>
                                        <Form.Control
                                            type="file"
                                            size="sm"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            onChange={(e) => handleFileChange('employee_national_id_scanned_copy', e.target.files[0] || null)}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={4} className="mb-2">
                                    <Form.Group className="border rounded p-2 bg-light">
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                            <Form.Label className="fw-semibold text-dark fs-13 mb-0">
                                                Passport Scanned Copy
                                            </Form.Label>
                                            {getDocumentLink('employee_passport_scanned_copy')}
                                        </div>
                                        <Form.Control
                                            type="file"
                                            size="sm"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            onChange={(e) => handleFileChange('employee_passport_scanned_copy', e.target.files[0] || null)}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={4} className="mb-2">
                                    <Form.Group className="border rounded p-2 bg-light">
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                            <Form.Label className="fw-semibold text-dark fs-13 mb-0">
                                                Other Scanned Document
                                            </Form.Label>
                                            {getDocumentLink('employee_other_nationality_document')}
                                        </div>
                                        <Form.Control
                                            type="file"
                                            size="sm"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            onChange={(e) => handleFileChange('employee_other_nationality_document', e.target.files[0] || null)}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </div>
                    </Col>
                </Row>
            </Form>
        );
    };

    const natInfo = employee.nationality_information || {};

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 text-muted fs-14 fw-bold text-uppercase tracking-wider">
                    Nationality Information
                </h5>
                {renderNationalityHeaderActions()}
            </div>
            <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

            {isEditingNationality ? (
                renderNationalityEditForm()
            ) : (
                employee.nationality_information ? (
                    <Row className="gy-3">
                        <DetailsField
                            label="Nationality"
                            value={natInfo.employee_nationality_display || natInfo.employee_nationality}
                            lg={6}
                        />
                        <DetailsField
                            label="National ID"
                            value={natInfo.employee_national_id}
                            lg={6}
                        />
                        <DetailsField
                            label="Passport Number"
                            value={natInfo.employee_passport_number}
                            lg={6}
                        />
                        <DetailsField
                            label="SSN"
                            value={natInfo.employe_ssn}
                            lg={6}
                        />
                        <Col md={12}>
                            <div className="mb-3">
                                <label className="form-label fw-semibold">Available Documents</label>
                                <div className="d-flex flex-wrap gap-2">
                                    {['employee_national_id_scanned_copy', 'employee_passport_scanned_copy', 'employee_other_nationality_document'].map(docKey => {
                                        const fileUrl = natInfo[`${docKey}_url`] || natInfo[docKey];
                                        if (fileUrl) {
                                            let label = 'Other Scanned Document';
                                            let icon = 'solar:document-broken';
                                            if (docKey === 'employee_national_id_scanned_copy') {
                                                label = 'National ID Scanned Copy';
                                                icon = 'solar:card-broken';
                                            } else if (docKey === 'employee_passport_scanned_copy') {
                                                label = 'Passport Scanned Copy';
                                                icon = 'solar:passport-broken';
                                            }

                                            return (
                                                <a
                                                    key={docKey}
                                                    href={fileUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="badge bg-success text-white fs-12 px-2 py-1 text-decoration-none select-none"
                                                >
                                                    <IconifyIcon icon={icon} className="me-1" />
                                                    {label}
                                                </a>
                                            );
                                        }
                                        return null;
                                    })}
                                    {!['employee_national_id_scanned_copy', 'employee_passport_scanned_copy', 'employee_other_nationality_document'].some(docKey => natInfo[`${docKey}_url`] || natInfo[docKey]) && (
                                        <span className="text-muted">No documents uploaded</span>
                                    )}
                                </div>
                            </div>
                        </Col>
                    </Row>
                ) : (
                    <Alert variant="info" className="mb-0">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                        Nationality information has not been provided for this employee.
                    </Alert>
                )
            )}
        </>
    );
};

export default NationalityTab;
