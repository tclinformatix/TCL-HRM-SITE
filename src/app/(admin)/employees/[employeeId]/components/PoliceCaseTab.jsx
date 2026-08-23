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

const PoliceCaseTab = ({ employee, onRefresh, uiPermissions: parentPermissions = {} }) => {
    const { loading: subPermissionsLoading, hasPermission: hasSubPermission } = useBulkPagePermissions({
        'employee-police-case-information': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']
    });

    const uiPermissions = {
        ...parentPermissions,
        canView: subPermissionsLoading ? true : hasSubPermission('employee-police-case-information', 'view'),
        canCreate: subPermissionsLoading ? false : hasSubPermission('employee-police-case-information', 'create'),
        canUpdate: subPermissionsLoading ? false : hasSubPermission('employee-police-case-information', 'update'),
        canDelete: subPermissionsLoading ? false : hasSubPermission('employee-police-case-information', 'delete'),
        canAuditView: subPermissionsLoading ? false : hasSubPermission('employee-police-case-information', 'audit-view'),
        canAuditViewModel: subPermissionsLoading ? false : hasSubPermission('employee-police-case-information', 'audit-view-model')
    };

    const [isEditingPolice, setIsEditingPolice] = useState(false);
    const [submittingPolice, setSubmittingPolice] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showModelHistoryModal, setShowModelHistoryModal] = useState(false);

    const [policeForm, setPoliceForm] = useState({
        police_case_history: false,
        police_case_description: ''
    });

    if (!employee) return null;

    const handleStartEditPolice = () => {
        const info = employee.police_case_information || {};
        setPoliceForm({
            police_case_history: !!info.police_case_history,
            police_case_description: info.police_case_description || ''
        });
        setIsEditingPolice(true);
    };

    const handleCancelEditPolice = () => {
        setIsEditingPolice(false);
    };

    const handleSavePolice = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingPolice(true);

        try {
            const hasPoliceInfo = !!employee.police_case_information;

            if (policeForm.police_case_history) {
                const desc = policeForm.police_case_description?.trim() || '';
                if (desc.length < 10) {
                    throw new Error('Case description is required and must be at least 10 characters long when case history is enabled.');
                }
            }

            const body = {
                police_case_history: policeForm.police_case_history,
                police_case_description: policeForm.police_case_history ? policeForm.police_case_description.trim() : ''
            };

            if (hasPoliceInfo) {
                await employeeDetailAPI.updatePoliceCase(employee.employee_id, body);
            } else {
                body.employee_id = employee.employee_id || employee.id;
                await employeeDetailAPI.createPoliceCase(body);
            }

            showToast('Police case information updated successfully', 'success');
            setIsEditingPolice(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving police case info:', err);
            showToast(err.message || 'Failed to save police case information', 'danger');
        } finally {
            setSubmittingPolice(false);
        }
    };

    const renderPoliceHeaderActions = () => {
        const hasPoliceInfo = !!employee.police_case_information;
        const canAction = hasPoliceInfo ? uiPermissions.canUpdate : uiPermissions.canCreate;
        if (!canAction) return null;

        if (isEditingPolice) {
            return (
                <div className="d-flex gap-2">
                    <AppButton
                        variant="light"
                        size="xs"
                        onClick={handleCancelEditPolice}
                        disabled={submittingPolice}
                    >
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary"
                        size="xs"
                        onClick={handleSavePolice}
                        disabled={submittingPolice}
                        loading={submittingPolice}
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
                onClick={handleStartEditPolice}
                icon={hasPoliceInfo ? "solar:pen-2-broken" : "solar:add-circle-broken"}
            >
                {hasPoliceInfo ? 'Edit Info' : 'Add Info'}
            </AppButton>
        );
    };

    const renderPoliceEditForm = () => {
        return (
            <Form onSubmit={handleSavePolice}>
                <Row className="gy-3">
                    <Col md={12}>
                        <Form.Group className="border rounded p-3 bg-light bg-opacity-50">
                            <Form.Check
                                type="switch"
                                id="police_case_history"
                                label="Have any prior or current police case history?"
                                checked={policeForm.police_case_history}
                                onChange={(e) => setPoliceForm(prev => ({
                                    ...prev,
                                    police_case_history: e.target.checked,
                                    police_case_description: e.target.checked ? prev.police_case_description : ''
                                }))}
                                className="fs-13 text-dark fw-semibold"
                                disabled={submittingPolice}
                            />
                        </Form.Group>
                    </Col>

                    {policeForm.police_case_history && (
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Case Description *</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    placeholder="Enter case details or description (minimum 10 characters)"
                                    value={policeForm.police_case_description}
                                    onChange={(e) => setPoliceForm(prev => ({ ...prev, police_case_description: e.target.value }))}
                                    required={policeForm.police_case_history}
                                    disabled={submittingPolice}
                                />
                            </Form.Group>
                        </Col>
                    )}
                </Row>
            </Form>
        );
    };

    const info = employee.police_case_information || {};

    if (!subPermissionsLoading && !uiPermissions.canView) {
        return (
            <Alert variant="danger" className="mb-0">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                You do not have permission to view police case information.
            </Alert>
        );
    }

    return (
        <Card className="shadow-none border mb-0">
            <CardBody className="p-3">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="text-primary fw-bold mb-0 fs-13 d-flex align-items-center">
                        <IconifyIcon icon="solar:shield-broken" className="me-2" />
                        Police Case Information
                    </h6>
                    <div className="d-flex gap-2 align-items-center">
                        {!isEditingPolice && uiPermissions.canAuditView && (
                            <HistoryButton
                                variant="outline-secondary"
                                size="xs"
                                onClick={() => setShowRecordHistoryModal(true)}
                                label="Police Case History"
                                type="button"
                            />
                        )}
                        {!isEditingPolice && uiPermissions.canAuditViewModel && (
                            <HistoryButton
                                variant="outline-secondary"
                                size="xs"
                                onClick={() => setShowModelHistoryModal(true)}
                                label="Audit History"
                                type="button"
                            />
                        )}
                        {renderPoliceHeaderActions()}
                    </div>
                </div>
                <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

                {isEditingPolice ? (
                    renderPoliceEditForm()
                ) : (
                    employee.police_case_information ? (
                        <Row className="gy-3">
                            <Col md={6}>
                                <div className="mb-2">
                                    <label className="form-label fw-semibold text-muted fs-12 mb-1.5">Police Case History</label>
                                    <p className="mb-0">
                                        <span className={`badge fs-11 px-2.5 py-1 select-none border d-flex align-items-center w-fit-content ${info.police_case_history ?
                                            'bg-danger bg-opacity-10 text-danger border-danger border-opacity-10' : 
                                            'bg-success bg-opacity-10 text-success border-success border-opacity-10'
                                            }`}>
                                            {info.police_case_history ? 'Yes' : 'No'}
                                        </span>
                                    </p>
                                </div>
                            </Col>
                            {info.police_case_history && (
                                <DetailsField
                                    label="Case Description"
                                    value={info.police_case_description}
                                    lg={12}
                                />
                            )}
                        </Row>
                    ) : (
                        <Alert variant="info" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            Police case information has not been provided for this employee.
                        </Alert>
                    )
                )}
            </CardBody>

            {/* Employee Police Record History Modal */}
            {showRecordHistoryModal && (
                <RecordHistoryModal
                    show={showRecordHistoryModal}
                    onHide={() => setShowRecordHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getPoliceCaseHistory(employee.employee_id)}
                    modelName="Police Case Details"
                />
            )}

            {/* Global Police Model History Modal */}
            {showModelHistoryModal && (
                <HistoryViewModal
                    show={showModelHistoryModal}
                    onHide={() => setShowModelHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getPoliceCaseModelHistory()}
                    modelName="Police Case Details"
                />
            )}
        </Card>
    );
};

export default PoliceCaseTab;
