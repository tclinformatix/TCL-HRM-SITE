'use client';

import React, { useState } from 'react';
import { Row, Col, Alert, Form, Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { DetailsField } from '@/components/details/DetailsCard';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { useLayoutContext } from '@/context/useLayoutContext';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';

const MedicalHistoryTab = ({ employee, onRefresh, uiPermissions: parentPermissions = {} }) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const { loading: subPermissionsLoading, hasPermission: hasSubPermission } = useBulkPagePermissions({
        'employee-medical-history': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']
    });

    const uiPermissions = {
        ...parentPermissions,
        canView: subPermissionsLoading ? true : hasSubPermission('employee-medical-history', 'view'),
        canCreate: subPermissionsLoading ? false : hasSubPermission('employee-medical-history', 'create'),
        canUpdate: subPermissionsLoading ? false : hasSubPermission('employee-medical-history', 'update'),
        canDelete: subPermissionsLoading ? false : hasSubPermission('employee-medical-history', 'delete'),
        canAuditView: subPermissionsLoading ? false : hasSubPermission('employee-medical-history', 'audit-view'),
        canAuditViewModel: subPermissionsLoading ? false : hasSubPermission('employee-medical-history', 'audit-view-model')
    };

    const [isEditingMedical, setIsEditingMedical] = useState(false);
    const [submittingMedical, setSubmittingMedical] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showModelHistoryModal, setShowModelHistoryModal] = useState(false);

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
        setIsEditingMedical(true);
    };

    const handleCancelEditMedical = () => {
        setIsEditingMedical(false);
    };

    const handleSaveMedical = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingMedical(true);

        try {
            const hasMedInfo = !!employee.medical_history;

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
                body.employee_id = employee.employee_id || employee.id;
                await employeeDetailAPI.createMedicalHistory(body);
            }

            showToast('Medical history updated successfully', 'success');
            setIsEditingMedical(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving medical history info:', err);
            showToast(err.message || 'Failed to save medical history information', 'danger');
        } finally {
            setSubmittingMedical(false);
        }
    };

    const renderMedicalHeaderActions = () => {
        const hasMedInfo = !!employee.medical_history;
        const canAction = hasMedInfo ? uiPermissions.canUpdate : uiPermissions.canCreate;
        if (!canAction) return null;

        if (isEditingMedical) {
            return (
                <div className="d-flex gap-2">
                    <AppButton
                        variant="soft-danger"
                        size="xs"
                        onClick={handleCancelEditMedical}
                        disabled={submittingMedical}
                        icon="solar:close-circle-broken"
                        className="px-2.5 fw-semibold rounded-2"
                        style={{ height: '30px', fontSize: '0.78rem' }}
                    >
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary"
                        size="xs"
                        onClick={handleSaveMedical}
                        disabled={submittingMedical}
                        loading={submittingMedical}
                        icon="solar:diskette-bold"
                        className="px-3 fw-semibold rounded-2"
                        style={{
                            height: '30px',
                            fontSize: '0.78rem',
                            background: 'linear-gradient(135deg, #1e3a8a 0%, #3b5bdb 100%)',
                            borderColor: '#1e3a8a',
                            boxShadow: '0 2px 6px rgba(30, 58, 138, 0.25)'
                        }}
                    >
                        Save
                    </AppButton>
                </div>
            );
        }

        return (
            <AppButton
                variant="outline-primary"
                size="xs"
                onClick={handleStartEditMedical}
                icon={hasMedInfo ? "solar:pen-2-broken" : "solar:add-circle-broken"}
            >
                {hasMedInfo ? 'Edit Info' : 'Add Info'}
            </AppButton>
        );
    };

    const renderMedicalEditForm = () => {
        return (
            <Form onSubmit={handleSaveMedical}>
                <Row className="gy-3">
                    <Col md={12}>
                        <div className="mb-2">
                            <Form.Label className="fw-semibold text-dark fs-13 mb-2">Medical Conditions</Form.Label>
                            <Row className="g-3 border rounded p-3 bg-light bg-opacity-50">
                                {conditionsList.map(condition => (
                                    <Col sm={6} md={4} key={condition.key}>
                                        <Form.Check
                                            type="switch"
                                            id={condition.key}
                                            label={condition.label}
                                            checked={medicalForm[condition.key]}
                                            onChange={(e) => setMedicalForm(prev => ({ ...prev, [condition.key]: e.target.checked }))}
                                            className="fs-13 text-dark fw-semibold"
                                            disabled={submittingMedical}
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
                                disabled={submittingMedical}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        );
    };

    const medInfo = employee.medical_history || {};

    if (!subPermissionsLoading && !uiPermissions.canView) {
        return (
            <Alert variant="danger" className="mb-0">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                You do not have permission to view medical history.
            </Alert>
        );
    }

    return (
        <div style={{
            borderRadius: '14px',
            border: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
            borderLeft: '4px solid #e11d48',
            background: isDark ? '#1a2236' : '#ffffff',
            overflow: 'hidden',
            boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.2)' : '0 2px 12px rgba(225,29,72,0.06)'
        }}>
            {/* Section header */}
            <div style={{
                padding: '12px 18px',
                background: isDark
                    ? 'linear-gradient(90deg, #2b141d 0%, #1a2236 100%)'
                    : 'linear-gradient(90deg, #fff1f2 0%, #f8faff 100%)',
                borderBottom: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10
            }}>
                <div className="d-flex align-items-center gap-2">
                    <div style={{
                        width: 30, height: 30, borderRadius: '8px', flexShrink: 0,
                        background: 'linear-gradient(135deg, #e11d48, #f43f5e)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <IconifyIcon icon="solar:pulse-bold-duotone" style={{ fontSize: '0.9rem', color: '#fff' }} />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.82rem', color: isDark ? '#fda4af' : '#9f1239', letterSpacing: '-0.1px' }}>
                        Medical History
                    </span>
                </div>
                <div className="d-flex gap-2 align-items-center">
                    {!isEditingMedical && uiPermissions.canAuditView && (
                        <HistoryButton
                            variant="outline-secondary"
                            size="xs"
                            onClick={() => setShowRecordHistoryModal(true)}
                            label="Medical History History"
                            type="button"
                        />
                    )}
                    {!isEditingMedical && uiPermissions.canAuditViewModel && (
                        <HistoryButton
                            variant="outline-secondary"
                            size="xs"
                            onClick={() => setShowModelHistoryModal(true)}
                            label="Audit History"
                            type="button"
                        />
                    )}
                    {renderMedicalHeaderActions()}
                </div>
            </div>

            {isEditingMedical ? (
                <div className="p-3">
                    {renderMedicalEditForm()}
                </div>
            ) : (
                employee.medical_history ? (
                    <div style={{ padding: '16px 18px' }}>
                        {/* Medical Conditions grid */}
                        <div style={{ marginBottom: 16 }}>
                            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>
                                Medical Conditions
                            </div>
                            <div className="d-flex flex-wrap gap-2">
                                {conditionsList.map(condition => {
                                    const hasCondition = !!medInfo[condition.key];
                                    return (
                                        <div
                                            key={condition.key}
                                            style={{
                                                display: 'inline-flex', alignItems: 'center', gap: 6,
                                                padding: '4px 10px', borderRadius: '8px',
                                                fontSize: '0.75rem', fontWeight: 700,
                                                background: hasCondition
                                                    ? (isDark ? 'rgba(239,68,68,0.15)' : '#fee2e2')
                                                    : (isDark ? 'rgba(34,197,94,0.12)' : '#ecfdf5'),
                                                color: hasCondition ? '#ef4444' : '#10b981',
                                                border: hasCondition
                                                    ? (isDark ? '1px solid rgba(239,68,68,0.3)' : '1px solid #fecaca')
                                                    : (isDark ? '1px solid rgba(34,197,94,0.25)' : '1px solid #a7f3d0')
                                            }}
                                        >
                                            <IconifyIcon
                                                icon={hasCondition ? "solar:danger-circle-bold" : "solar:check-circle-bold"}
                                                style={{ fontSize: '0.85rem' }}
                                            />
                                            <span>{condition.label}: {hasCondition ? 'Yes' : 'No'}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Allergy History */}
                        <div style={{ borderTop: isDark ? '1px solid #2a3550' : '1px solid #f1f5f9', paddingTop: '12px' }}>
                            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                Allergy History
                            </div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#e2e8f0' : '#1e293b' }}>
                                {medInfo.allergy_history || 'No known allergies'}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div style={{ padding: '20px 18px' }}>
                        <Alert variant="info" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            Medical history has not been provided for this employee.
                        </Alert>
                    </div>
                )
            )}

            {/* Employee Medical Record History Modal */}
            {showRecordHistoryModal && (
                <RecordHistoryModal
                    show={showRecordHistoryModal}
                    onHide={() => setShowRecordHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getMedicalHistoryHistory(employee.employee_id)}
                    modelName="Medical History"
                />
            )}

            {/* Global Medical Model History Modal */}
            {showModelHistoryModal && (
                <HistoryViewModal
                    show={showModelHistoryModal}
                    onHide={() => setShowModelHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getMedicalHistoryModelHistory()}
                    modelName="Medical History"
                />
            )}
        </div>
    );
};

export default MedicalHistoryTab;
