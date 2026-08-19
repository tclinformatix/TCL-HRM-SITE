'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { showToast } from '@/utils/toast';
import { DetailsField } from '@/components/details/DetailsCard';

const PersonalInfoTab = ({ employee, onRefresh, uiPermissions = {} }) => {
    const [isEditingPersonal, setIsEditingPersonal] = useState(false);
    const [submittingPersonal, setSubmittingPersonal] = useState(false);
    const [personalError, setPersonalError] = useState('');
    const [personalUtils, setPersonalUtils] = useState(null);
    const [loadingUtils, setLoadingUtils] = useState(false);

    const [personalForm, setPersonalForm] = useState({
        employee_gender: 'male',
        employee_date_of_birth: '',
        employee_fathers_name: '',
        employee_mothers_name: '',
        employee_religion: 'Islam',
        employee_marital_status: 'Single',
        employee_spouse_name: '',
        employee_blood_group: ''
    });

    useEffect(() => {
        if (isEditingPersonal && !personalUtils && !loadingUtils) {
            (async () => {
                setLoadingUtils(true);
                try {
                    const token = secureTokenManager.getToken('access_token');
                    const headers = {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    };
                    const res = await fetch(`${BaseURL}/api/employee/employee/personal-information/utils/?static=true`, { headers });
                    if (res.ok) {
                        const data = await res.json();
                        setPersonalUtils(data || {});
                    }
                } catch (err) {
                    console.error('[PersonalInfoTab] Failed to fetch utils:', err);
                } finally {
                    setLoadingUtils(false);
                }
            })();
        }
    }, [isEditingPersonal, personalUtils, loadingUtils]);

    const formatDate = (dateString) => {
        if (!dateString) return 'Not Provided';
        return new Date(dateString).toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    };

    const getOptions = (choices) => {
        return Object.entries(choices || {}).map(([key, val]) => ({
            value: key,
            label: val
        }));
    };

    const handleStartEditPersonal = () => {
        const info = employee.personal_information || {};
        setPersonalForm({
            employee_gender: info.employee_gender || 'male',
            employee_date_of_birth: info.employee_date_of_birth || '',
            employee_fathers_name: info.employee_fathers_name || '',
            employee_mothers_name: info.employee_mothers_name || '',
            employee_religion: info.employee_religion || 'Islam',
            employee_marital_status: info.employee_marital_status || 'Single',
            employee_spouse_name: info.employee_spouse_name || '',
            employee_blood_group: info.employee_blood_group || ''
        });
        setPersonalError('');
        setIsEditingPersonal(true);
    };

    const handleCancelEditPersonal = () => {
        setIsEditingPersonal(false);
    };

    const handleSavePersonal = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingPersonal(true);
        setPersonalError('');

        try {
            const hasPersonalInfo = !!employee.personal_information;
            const token = secureTokenManager.getToken('access_token');
            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            };

            let url = '';
            let method = '';
            let body = { ...personalForm };

            if (hasPersonalInfo) {
                url = `${BaseURL}/api/employee/employee/personal-information/${employee.employee_id}/update/`;
                method = 'PATCH';
            } else {
                url = `${BaseURL}/api/employee/employee/personal-information/create/`;
                method = 'POST';
                body.employee_id = employee.id;
            }

            if (personalForm.employee_marital_status === 'Married' && !personalForm.employee_spouse_name?.trim()) {
                throw new Error('Spouse name is required when marital status is Married.');
            }

            const response = await fetch(url, {
                method,
                headers,
                body: JSON.stringify(body)
            });

            if (response.ok) {
                showToast('Personal information updated successfully', 'success');
                setIsEditingPersonal(false);
                if (onRefresh) {
                    await onRefresh();
                }
            } else {
                const errData = await response.json().catch(() => ({}));
                const msg = errData.error || errData.message || errData.detail || 'Failed to update personal information';
                throw new Error(msg);
            }
        } catch (err) {
            console.error('Error saving personal info:', err);
            setPersonalError(err.message || 'Failed to save.');
            showToast(err.message || 'Failed to save personal information', 'danger');
        } finally {
            setSubmittingPersonal(false);
        }
    };

    const renderPersonalHeaderActions = () => {
        if (!uiPermissions.canUpdate) return null;

        if (isEditingPersonal) {
            return (
                <div className="d-flex gap-2">
                    <AppButton
                        variant="primary"
                        size="sm"
                        onClick={handleSavePersonal}
                        disabled={submittingPersonal}
                        loading={submittingPersonal}
                        icon="solar:diskette-broken"
                    >
                        Save
                    </AppButton>
                    <AppButton
                        variant="light"
                        size="sm"
                        onClick={handleCancelEditPersonal}
                        disabled={submittingPersonal}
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
                onClick={handleStartEditPersonal}
                icon="solar:pen-2-broken"
            >
                Edit
            </AppButton>
        );
    };

    const renderPersonalEditForm = () => {
        if (loadingUtils && !personalUtils) {
            return (
                <div className="text-center py-4">
                    <div className="spinner-border spinner-border-sm text-primary me-2" />
                    Loading choices...
                </div>
            );
        }

        const {
            gender_choice_list = {},
            marital_choice = {},
            religion_choice = {},
            blood_group_choice = {}
        } = personalUtils || {};

        const genderOptions = getOptions(gender_choice_list);
        const maritalOptions = getOptions(marital_choice);
        const religionOptions = getOptions(religion_choice);
        const bloodGroupOptions = getOptions(blood_group_choice);

        return (
            <Form onSubmit={handleSavePersonal}>
                {personalError && (
                    <Alert variant="danger" className="py-2 px-3 fs-13 mb-3">
                        {personalError}
                    </Alert>
                )}
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Gender *</Form.Label>
                            <UniversalSearchableDropdown
                                options={genderOptions}
                                valueKey="value"
                                labelKey="label"
                                value={personalForm.employee_gender}
                                onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_gender: e.target.value }))}
                                placeholder="Select Gender"
                                name="employee_gender"
                                isClearable={false}
                            />
                        </Form.Group>
                    </Col>
                    
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Date of Birth *</Form.Label>
                            <Form.Control
                                type="date"
                                value={personalForm.employee_date_of_birth}
                                onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_date_of_birth: e.target.value }))}
                                required
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Father&apos;s Name *</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Father's Name"
                                value={personalForm.employee_fathers_name}
                                onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_fathers_name: e.target.value }))}
                                required
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Mother&apos;s Name *</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Mother's Name"
                                value={personalForm.employee_mothers_name}
                                onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_mothers_name: e.target.value }))}
                                required
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Religion *</Form.Label>
                            <UniversalSearchableDropdown
                                options={religionOptions}
                                valueKey="value"
                                labelKey="label"
                                value={personalForm.employee_religion}
                                onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_religion: e.target.value }))}
                                placeholder="Select Religion"
                                name="employee_religion"
                                isClearable={false}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Marital Status *</Form.Label>
                            <UniversalSearchableDropdown
                                options={maritalOptions}
                                valueKey="value"
                                labelKey="label"
                                value={personalForm.employee_marital_status}
                                onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_marital_status: e.target.value }))}
                                placeholder="Select Marital Status"
                                name="employee_marital_status"
                                isClearable={false}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Spouse Name {personalForm.employee_marital_status === 'Married' && '*'}</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Spouse Name"
                                value={personalForm.employee_spouse_name}
                                onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_spouse_name: e.target.value }))}
                                required={personalForm.employee_marital_status === 'Married'}
                                disabled={personalForm.employee_marital_status !== 'Married'}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Blood Group</Form.Label>
                            <UniversalSearchableDropdown
                                options={bloodGroupOptions}
                                valueKey="value"
                                labelKey="label"
                                value={personalForm.employee_blood_group}
                                onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_blood_group: e.target.value }))}
                                placeholder="Select Blood Group"
                                name="employee_blood_group"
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
                    Personal Information
                </h5>
                {renderPersonalHeaderActions()}
            </div>
            <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

            {isEditingPersonal ? (
                renderPersonalEditForm()
            ) : (
                employee.personal_information ? (
                    <Row className="gy-3">
                        <DetailsField
                            label="Gender"
                            value={employee.personal_information.employee_gender_display || employee.personal_information.employee_gender}
                            lg={6}
                        />
                        <DetailsField
                            label="Date of Birth"
                            value={employee.personal_information.employee_date_of_birth ? formatDate(employee.personal_information.employee_date_of_birth) : ''}
                            lg={6}
                        />
                        <DetailsField
                            label="Father's Name"
                            value={employee.personal_information.employee_fathers_name}
                            lg={6}
                        />
                        <DetailsField
                            label="Mother's Name"
                            value={employee.personal_information.employee_mothers_name}
                            lg={6}
                        />
                        <DetailsField
                            label="Marital Status"
                            value={employee.personal_information.employee_marital_status_display || employee.personal_information.employee_marital_status}
                            lg={6}
                        />
                        <DetailsField
                            label="Spouse Name"
                            value={employee.personal_information.employee_marital_status === 'Married' ? employee.personal_information.employee_spouse_name : 'Not Applicable'}
                            lg={6}
                        />
                        <DetailsField
                            label="Blood Group"
                            lg={6}
                        >
                            {employee.personal_information.employee_blood_group ? (
                                <span className="badge bg-danger text-white fs-12 px-2 py-1 select-none">
                                    {employee.personal_information.employee_blood_group}
                                </span>
                            ) : (
                                <span>—</span>
                            )}
                        </DetailsField>
                        <DetailsField
                            label="Religion"
                            value={employee.personal_information.employee_religion_display || employee.personal_information.employee_religion}
                            lg={6}
                        />
                    </Row>
                ) : (
                    <Alert variant="info" className="mb-0">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                        Personal information has not been provided for this employee.
                    </Alert>
                )
            )}
        </>
    );
};

export default PersonalInfoTab;
