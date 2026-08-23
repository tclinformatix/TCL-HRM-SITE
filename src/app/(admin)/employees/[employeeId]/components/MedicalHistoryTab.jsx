'use client';

import React, { useState } from 'react';
import { Row, Col, Alert, Form, Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { DetailsField } from '@/components/details/DetailsCard';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';

const MedicalHistoryTab = ({ employee, onRefresh, uiPermissions: parentPermissions = {} }) => {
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
                        variant="light"
                        size="xs"
                        onClick={handleCancelEditMedical}
                        disabled={submittingMedical}
                    >
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary"
                        size="xs"
                        onClick={handleSaveMedical}
                        disabled={submittingMedical}
                        loading={submittingMedical}
                        icon="solar:diskette-broken"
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
        <Card className="shadow-none border mb-0">
            <CardBody className="p-3">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="text-primary fw-bold mb-0 fs-13 d-flex align-items-center">
                        <IconifyIcon icon="solar:pulse-broken" className="me-2" />
                        Medical History
                    </h6>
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
                <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

                {isEditingMedical ? (
                    renderMedicalEditForm()
                ) : (
                    employee.medical_history ? (
                        <Row className="gy-3">
                            <Col md={12}>
                                <div className="mb-2">
                                    <label className="form-label fw-semibold text-muted fs-12 mb-1.5">Medical Conditions</label>
                                    <div className="d-flex flex-wrap gap-2">
                                        {conditionsList.map(condition => (
                                            <span
                                                key={condition.key}
                                                className={`badge fs-11 px-2.5 py-1 select-none border d-flex align-items-center ${medInfo[condition.key] ?
                                                    'bg-danger bg-opacity-10 text-danger border-danger border-opacity-10' : 
                                                    'bg-success bg-opacity-10 text-success border-success border-opacity-10'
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
            </CardBody>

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
        </Card>
    );
};

export default MedicalHistoryTab;
