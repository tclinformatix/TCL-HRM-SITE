'use client';

import React from 'react';
import { Row, Col, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const MedicalHistoryTab = ({ employee }) => {
    if (!employee) return null;

    return (
        <>
            {employee.medical_history ? (
                <Row>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Medical Conditions</label>
                            <div className="d-flex flex-wrap gap-2 mb-3">
                                {[
                                    { key: 'asthma_history', label: 'Asthma' },
                                    { key: 'diabetes_history', label: 'Diabetes' },
                                    { key: 'heart_disease_history', label: 'Heart Disease' },
                                    { key: 'epilepsy_history', label: 'Epilepsy' },
                                    { key: 'kidney_disease_history', label: 'Kidney Disease' },
                                    { key: 'blood_pressure_history', label: 'Blood Pressure' }
                                ].map(condition => (
                                    <span
                                        key={condition.key}
                                        className={`badge fs-12 px-2 py-1 ${employee.medical_history[condition.key] ?
                                            'bg-warning text-dark' : 'bg-success text-white'
                                            }`}
                                    >
                                        {condition.label}: {employee.medical_history[condition.key] ? 'Yes' : 'No'}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </Col>
                    <Col md={12}>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Allergy History</label>
                            <p className="mb-0">{employee.medical_history.allergy_history || 'No known allergies'}</p>
                        </div>
                    </Col>
                </Row>
            ) : (
                <Alert variant="info">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Medical history has not been provided for this employee.
                </Alert>
            )}
        </>
    );
};

export default MedicalHistoryTab;
