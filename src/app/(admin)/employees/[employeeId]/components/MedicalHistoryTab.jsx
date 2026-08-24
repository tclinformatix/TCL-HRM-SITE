'use client';

import React, { useState } from 'react';
import { Row, Col, Alert, Form, Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import CardEditActions from '@/components/ui/CardEditActions';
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
        { key: 'asthma_history', label: 'Asthma', icon: 'solar:wind-bold-duotone', desc: 'Respiratory & breathing condition' },
        { key: 'diabetes_history', label: 'Diabetes', icon: 'solar:test-tube-bold-duotone', desc: 'Blood glucose regulation condition' },
        { key: 'heart_disease_history', label: 'Heart Disease', icon: 'solar:heart-pulse-bold-duotone', desc: 'Cardiovascular history' },
        { key: 'epilepsy_history', label: 'Epilepsy', icon: 'solar:bolt-bold-duotone', desc: 'Neurological / seizure condition' },
        { key: 'kidney_disease_history', label: 'Kidney Disease', icon: 'solar:medical-kit-bold-duotone', desc: 'Renal condition or disease' },
        { key: 'blood_pressure_history', label: 'Blood Pressure', icon: 'solar:pulse-2-bold-duotone', desc: 'Hypertension or blood pressure' }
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
        return (
            <CardEditActions
                isEditing={isEditingMedical}
                onEdit={handleStartEditMedical}
                onCancel={handleCancelEditMedical}
                onSave={handleSaveMedical}
                submitting={submittingMedical}
                canUpdate={uiPermissions.canUpdate}
                canCreate={uiPermissions.canCreate}
                hasData={!!employee.medical_history}
                editLabel="Edit Info"
                addLabel="Add Info"
            />
        );
    };

    const reportedCount = conditionsList.filter(c => medicalForm[c.key]).length;

    const renderMedicalEditForm = () => {
        return (
            <Form onSubmit={handleSaveMedical}>
                <div className="d-flex flex-column" style={{ gap: '20px' }}>
                    <div>
                        {/* Section Header & Subtitle */}
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                            <div>
                                <span style={{
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    color: isDark ? '#94a3b8' : '#64748b',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.6px'
                                }}>
                                    Medical Conditions
                                </span>
                                <p className="mb-0 mt-0.5" style={{ fontSize: '0.78rem', color: isDark ? '#94a3b8' : '#64748b' }}>
                                    Click any condition card to toggle its reported status
                                </p>
                            </div>
                            <span style={{
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                padding: '4px 12px',
                                borderRadius: '20px',
                                background: reportedCount > 0
                                    ? (isDark ? 'rgba(244, 63, 94, 0.18)' : '#ffe4e6')
                                    : (isDark ? 'rgba(148, 163, 184, 0.12)' : '#f1f5f9'),
                                color: reportedCount > 0 ? '#f43f5e' : (isDark ? '#94a3b8' : '#64748b'),
                                border: reportedCount > 0
                                    ? '1px solid rgba(244, 63, 94, 0.3)'
                                    : (isDark ? '1px solid #334155' : '1px solid #e2e8f0')
                            }}>
                                {reportedCount} {reportedCount === 1 ? 'Condition' : 'Conditions'} Reported
                            </span>
                        </div>

                        {/* Interactive Condition Cards Grid - 2 Column Layout with Generous Spacing */}
                        <Row className="g-3">
                            {conditionsList.map(condition => {
                                const isChecked = !!medicalForm[condition.key];

                                return (
                                    <Col xs={12} md={6} key={condition.key}>
                                        <div
                                            role="button"
                                            tabIndex={0}
                                            onClick={() => !submittingMedical && setMedicalForm(prev => ({ ...prev, [condition.key]: !prev[condition.key] }))}
                                            onKeyDown={(e) => {
                                                if (e.key === ' ' || e.key === 'Enter') {
                                                    e.preventDefault();
                                                    if (!submittingMedical) setMedicalForm(prev => ({ ...prev, [condition.key]: !prev[condition.key] }));
                                                }
                                            }}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                padding: '14px 18px',
                                                borderRadius: '12px',
                                                border: isChecked
                                                    ? (isDark ? '1.5px solid #f43f5e' : '1.5px solid #f43f5e')
                                                    : (isDark ? '1px solid #2a3550' : '1px solid #e2e8f0'),
                                                background: isChecked
                                                    ? (isDark ? 'rgba(244, 63, 94, 0.12)' : '#fff1f2')
                                                    : (isDark ? '#141c2e' : '#ffffff'),
                                                boxShadow: isChecked
                                                    ? (isDark ? '0 0 12px rgba(244, 63, 94, 0.18)' : '0 2px 10px rgba(244, 63, 94, 0.12)')
                                                    : '0 1px 3px rgba(0,0,0,0.02)',
                                                cursor: submittingMedical ? 'not-allowed' : 'pointer',
                                                transition: 'all 0.2s ease',
                                                userSelect: 'none'
                                            }}
                                        >
                                            <div className="d-flex align-items-center" style={{ gap: '14px', minWidth: 0 }}>
                                                <div style={{
                                                    width: 38,
                                                    height: 38,
                                                    borderRadius: '10px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    background: isChecked
                                                        ? 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)'
                                                        : (isDark ? 'rgba(148, 163, 184, 0.1)' : '#f1f5f9'),
                                                    color: isChecked
                                                        ? '#ffffff'
                                                        : (isDark ? '#94a3b8' : '#64748b'),
                                                    boxShadow: isChecked ? '0 2px 8px rgba(244, 63, 94, 0.3)' : 'none',
                                                    transition: 'all 0.2s ease',
                                                    flexShrink: 0
                                                }}>
                                                    <IconifyIcon icon={condition.icon} style={{ fontSize: '1.25rem' }} />
                                                </div>
                                                <div style={{ minWidth: 0 }}>
                                                    <div style={{
                                                        fontWeight: 700,
                                                        fontSize: '0.88rem',
                                                        color: isChecked
                                                            ? (isDark ? '#fda4af' : '#be123c')
                                                            : (isDark ? '#f8fafc' : '#1e293b'),
                                                        lineHeight: 1.3
                                                    }}>
                                                        {condition.label}
                                                    </div>
                                                    <div style={{
                                                        fontSize: '0.72rem',
                                                        color: isChecked
                                                            ? (isDark ? '#fb7185' : '#e11d48')
                                                            : (isDark ? '#94a3b8' : '#64748b'),
                                                        fontWeight: 500,
                                                        marginTop: '2px'
                                                    }}>
                                                        {condition.desc}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Clean Toggle Switch */}
                                            <div className="d-flex align-items-center ms-3 flex-shrink-0" style={{ gap: '10px' }}>
                                                <span style={{
                                                    fontSize: '0.7rem',
                                                    fontWeight: 700,
                                                    letterSpacing: '0.04em',
                                                    color: isChecked
                                                        ? (isDark ? '#fda4af' : '#e11d48')
                                                        : (isDark ? '#94a3b8' : '#64748b')
                                                }}>
                                                    {isChecked ? 'Yes' : 'No'}
                                                </span>
                                                <div style={{
                                                    width: 36,
                                                    height: 20,
                                                    borderRadius: 20,
                                                    background: isChecked ? '#f43f5e' : (isDark ? '#334155' : '#cbd5e1'),
                                                    position: 'relative',
                                                    transition: 'background-color 0.2s ease',
                                                    flexShrink: 0
                                                }}>
                                                    <div style={{
                                                        width: 14,
                                                        height: 14,
                                                        borderRadius: '50%',
                                                        background: '#ffffff',
                                                        position: 'absolute',
                                                        top: 3,
                                                        left: isChecked ? 19 : 3,
                                                        transition: 'left 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                                                        boxShadow: '0 1px 3px rgba(0,0,0,0.25)'
                                                    }} />
                                                </div>
                                            </div>
                                        </div>
                                    </Col>
                                );
                            })}
                        </Row>
                    </div>

                    {/* Allergy History Textarea */}
                    <div style={{ borderTop: isDark ? '1px solid #2a3550' : '1px solid #f1f5f9', paddingTop: '16px' }}>
                        <Form.Group>
                            <div className="d-flex align-items-center justify-content-between mb-2">
                                <Form.Label style={{
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    color: isDark ? '#94a3b8' : '#64748b',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.6px',
                                    marginBottom: 0
                                }}>
                                    Allergy History
                                </Form.Label>
                                <span style={{ fontSize: '0.72rem', color: isDark ? '#94a3b8' : '#64748b' }}>
                                    Optional (minimum 3 characters if provided)
                                </span>
                            </div>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Describe any known drug, food, or environmental allergies..."
                                value={medicalForm.allergy_history}
                                onChange={(e) => setMedicalForm(prev => ({ ...prev, allergy_history: e.target.value }))}
                                disabled={submittingMedical}
                                style={{
                                    borderRadius: '10px',
                                    fontSize: '0.85rem',
                                    padding: '12px 14px',
                                    lineHeight: 1.5
                                }}
                            />
                        </Form.Group>
                    </div>
                </div>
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
                <div className="d-flex flex-wrap gap-2 align-items-center">
                    {!isEditingMedical && uiPermissions.canAuditView && (
                        <HistoryButton
                            variant="outline-secondary"
                            size="xs"
                            onClick={() => setShowRecordHistoryModal(true)}
                            label="Medical History"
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
                            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>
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
                            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                Allergy History
                            </div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#f8fafc' : '#1e293b' }}>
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
