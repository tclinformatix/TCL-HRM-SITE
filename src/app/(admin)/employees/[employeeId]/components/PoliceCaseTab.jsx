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

const PoliceCaseTab = ({ employee, onRefresh, uiPermissions: parentPermissions = {} }) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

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
                        variant="soft-danger"
                        size="xs"
                        onClick={handleCancelEditPolice}
                        disabled={submittingPolice}
                        icon="solar:close-circle-broken"
                        className="px-2.5 fw-semibold rounded-2"
                        style={{ height: '30px', fontSize: '0.78rem' }}
                    >
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary"
                        size="xs"
                        onClick={handleSavePolice}
                        disabled={submittingPolice}
                        loading={submittingPolice}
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
        <div style={{
            borderRadius: '14px',
            border: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
            borderLeft: '4px solid #d97706',
            background: isDark ? '#1a2236' : '#ffffff',
            overflow: 'hidden',
            boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.2)' : '0 2px 12px rgba(217,119,6,0.06)'
        }}>
            {/* Section header */}
            <div style={{
                padding: '12px 18px',
                background: isDark
                    ? 'linear-gradient(90deg, #2b1f11 0%, #1a2236 100%)'
                    : 'linear-gradient(90deg, #fffbeb 0%, #f8faff 100%)',
                borderBottom: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10
            }}>
                <div className="d-flex align-items-center gap-2">
                    <div style={{
                        width: 30, height: 30, borderRadius: '8px', flexShrink: 0,
                        background: 'linear-gradient(135deg, #d97706, #f59e0b)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <IconifyIcon icon="solar:shield-bold-duotone" style={{ fontSize: '0.9rem', color: '#fff' }} />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.82rem', color: isDark ? '#fcd34d' : '#92400e', letterSpacing: '-0.1px' }}>
                        Police Case Information
                    </span>
                </div>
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

            {isEditingPolice ? (
                <div className="p-3">
                    {renderPoliceEditForm()}
                </div>
            ) : (
                employee.police_case_information ? (
                    <div style={{ padding: '16px 18px' }}>
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                            gap: '16px 20px'
                        }}>
                            <div>
                                <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                    Police Case History
                                </div>
                                <span style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 6,
                                    padding: '4px 10px', borderRadius: '8px',
                                    fontSize: '0.75rem', fontWeight: 700,
                                    background: info.police_case_history
                                        ? (isDark ? 'rgba(239,68,68,0.15)' : '#fee2e2')
                                        : (isDark ? 'rgba(34,197,94,0.12)' : '#ecfdf5'),
                                    color: info.police_case_history ? '#ef4444' : '#10b981',
                                    border: info.police_case_history
                                        ? (isDark ? '1px solid rgba(239,68,68,0.3)' : '1px solid #fecaca')
                                        : (isDark ? '1px solid rgba(34,197,94,0.25)' : '1px solid #a7f3d0')
                                }}>
                                    <IconifyIcon
                                        icon={info.police_case_history ? "solar:danger-circle-bold" : "solar:check-circle-bold"}
                                        style={{ fontSize: '0.85rem' }}
                                    />
                                    <span>{info.police_case_history ? 'Yes, Case Record Exists' : 'No Record (Clean)'}</span>
                                </span>
                            </div>

                            {info.police_case_history && (
                                <div style={{ gridColumn: 'span 2' }}>
                                    <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                        Case Description
                                    </div>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#e2e8f0' : '#1e293b' }}>
                                        {info.police_case_description || '—'}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div style={{ padding: '20px 18px' }}>
                        <Alert variant="info" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            Police case information has not been provided for this employee.
                        </Alert>
                    </div>
                )
            )}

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
        </div>
    );
};

export default PoliceCaseTab;
