'use client';

import React, { useState } from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { DetailsField } from '@/components/details/DetailsCard';

const MedicalHistoryTab = ({ employee, onRefresh, uiPermissions = {} }) => {
    const [isEditingMedical, setIsEditingMedical] = useState(false);
    const [submittingMedical, setSubmittingMedical] = useState(false);
    const [medicalError, setMedicalError] = useState('');

    const [medicalForm, setMedicalForm] = useState({
        asthma_history: false,
        diabetes_history: false,
        heart_disease_history: false,
        epilepsy_history: false,
        kidney_disease_history: false,
        blood_pressure_history: false,
        allergy_history: ''
    });

    if (!employee) return null;

    const conditionsList = [
        { key: 'asthma_history', label: 'Asthma' },
        { key: 'diabetes_history', label: 'Diabetes' },
        { key: 'heart_disease_history', label: 'Heart Disease' },
        { key: 'epilepsy_history', label: 'Epilepsy' },
        { key: 'kidney_disease_history', label: 'Kidney Disease' },
        { key: 'blood_pressure_history', label: 'Blood Pressure' }
    ];

    const handleStartEditMedical = () => {
        const info = employee.medical_history || {};
        setMedicalForm({
            asthma_history: !!info.asthma_history,
            diabetes_history: !!info.diabetes_history,
            heart_disease_history: !!info.heart_disease_history,
            epilepsy_history: !!info.epilepsy_history,
            kidney_disease_history: !!info.kidney_disease_history,
            blood_pressure_history: !!info.blood_pressure_history,
            allergy_history: info.allergy_history || ''
        });
        setMedicalError('');
        setIsEditingMedical(true);
    };

    const handleCancelEditMedical = () => {
        setIsEditingMedical(false);
    };

    const handleSaveMedical = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingMedical(true);
        setMedicalError('');

        try {
            const hasMedInfo = !!employee.medical_history;

            // Allergy history length validation
            if (medicalForm.allergy_history?.trim()) {
                const len = medicalForm.allergy_history.trim().length;
                if (len < 3) {
                    throw new Error('Allergy history must be at least 3 characters long if provided.');
                }
            }

            const body = {
                asthma_history: medicalForm.asthma_history,
                diabetes_history: medicalForm.diabetes_history,
                heart_disease_history: medicalForm.heart_disease_history,
                epilepsy_history: medicalForm.epilepsy_history,
                kidney_disease_history: medicalForm.kidney_disease_history,
                blood_pressure_history: medicalForm.blood_pressure_history,
                allergy_history: medicalForm.allergy_history?.trim() || ''
            };

            if (hasMedInfo) {
                await employeeDetailAPI.updateMedicalHistory(employee.employee_id, body);
            } else {
                body.employee_id = employee.id;
                await employeeDetailAPI.createMedicalHistory(body);
            }

            showToast('Medical history updated successfully', 'success');
            setIsEditingMedical(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving medical history info:', err);
            setMedicalError(err.message || 'Failed to save.');
            showToast(err.message || 'Failed to save medical history information', 'danger');
        } finally {
            setSubmittingMedical(false);
        }
    };

    const renderMedicalHeaderActions = () => {
        if (!uiPermissions.canUpdate) return null;

        if (isEditingMedical) {
            return (
                <div className="d-flex gap-2">
                    <AppButton
                        variant="primary"
                        size="sm"
                        onClick={handleSaveMedical}
                        disabled={submittingMedical}
                        loading={submittingMedical}
                        icon="solar:diskette-broken"
                    >
                        Save
                    </AppButton>
                    <AppButton
                        variant="light"
                        size="sm"
                        onClick={handleCancelEditMedical}
                        disabled={submittingMedical}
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
                onClick={handleStartEditMedical}
                icon="solar:pen-2-broken"
            >
                Edit
            </AppButton>
        );
    };

    const renderMedicalEditForm = () => {
        return (
            <Form onSubmit={handleSaveMedical}>
                {medicalError && (
                    <Alert variant="danger" className="py-2 px-3 fs-13 mb-3">
                        {medicalError}
                    </Alert>
                )}
                <Row className="gy-3">
                    <Col md={12}>
                        <div className="mb-2">
                            <Form.Label className="fw-semibold text-dark fs-13 mb-2">Medical Conditions</Form.Label>
                            <Row className="g-3 border rounded p-3 bg-light">
                                {conditionsList.map(condition => (
                                    <Col sm={6} md={4} key={condition.key}>
                                        <Form.Check
                                            type="switch"
                                            id={condition.key}
                                            label={condition.label}
                                            checked={medicalForm[condition.key]}
                                            onChange={(e) => setMedicalForm(prev => ({ ...prev, [condition.key]: e.target.checked }))}
                                            className="fs-13 text-dark fw-semibold"
                                        />
                                    </Col>
                                ))}
                            </Row>
                        </div>
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Allergy History</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Enter allergy history or details (minimum 3 characters)"
                                value={medicalForm.allergy_history}
                                onChange={(e) => setMedicalForm(prev => ({ ...prev, allergy_history: e.target.value }))}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        );
    };

    const medInfo = employee.medical_history || {};

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 text-muted fs-14 fw-bold text-uppercase tracking-wider">
                    Medical History
                </h5>
                {renderMedicalHeaderActions()}
            </div>
            <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

            {isEditingMedical ? (
                renderMedicalEditForm()
            ) : (
                employee.medical_history ? (
                    <Row className="gy-3">
                        <Col md={12}>
                            <div className="mb-3">
                                <label className="form-label fw-semibold">Medical Conditions</label>
                                <div className="d-flex flex-wrap gap-2">
                                    {conditionsList.map(condition => (
                                        <span
                                            key={condition.key}
                                            className={`badge fs-12 px-2 py-1 select-none ${medInfo[condition.key] ?
                                                'bg-warning text-dark' : 'bg-success text-white'
                                                }`}
                                        >
                                            {condition.label}: {medInfo[condition.key] ? 'Yes' : 'No'}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </Col>
                        
                        <DetailsField
                            label="Allergy History"
                            value={medInfo.allergy_history || 'No known allergies'}
                            lg={12}
                        />
                    </Row>
                ) : (
                    <Alert variant="info" className="mb-0">
                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                        Medical history has not been provided for this employee.
                    </Alert>
                )
            )}
        </>
    );
};

export default MedicalHistoryTab;
