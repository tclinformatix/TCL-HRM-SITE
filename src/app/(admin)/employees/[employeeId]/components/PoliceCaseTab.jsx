'use client';

import React, { useState } from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { DetailsField } from '@/components/details/DetailsCard';

const PoliceCaseTab = ({ employee, onRefresh, uiPermissions = {} }) => {
    const [isEditingPolice, setIsEditingPolice] = useState(false);
    const [submittingPolice, setSubmittingPolice] = useState(false);
    const [policeError, setPoliceError] = useState('');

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
        setPoliceError('');
        setIsEditingPolice(true);
    };

    const handleCancelEditPolice = () => {
        setIsEditingPolice(false);
    };

    const handleSavePolice = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingPolice(true);
        setPoliceError('');

        try {
            const hasPoliceInfo = !!employee.police_case_information;

            // Conditional validation: min 10 chars for description if history is true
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
                body.employee_id = employee.id;
                await employeeDetailAPI.createPoliceCase(body);
            }

            showToast('Police case information updated successfully', 'success');
            setIsEditingPolice(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving police case info:', err);
            setPoliceError(err.message || 'Failed to save.');
            showToast(err.message || 'Failed to save police case information', 'danger');
        } finally {
            setSubmittingPolice(false);
        }
    };

    const renderPoliceHeaderActions = () => {
        if (!uiPermissions.canUpdate) return null;

        if (isEditingPolice) {
            return (
                <div className="d-flex gap-2">
                    <AppButton
                        variant="primary"
                        size="sm"
                        onClick={handleSavePolice}
                        disabled={submittingPolice}
                        loading={submittingPolice}
                        icon="solar:diskette-broken"
                    >
                        Save
                    </AppButton>
                    <AppButton
                        variant="light"
                        size="sm"
                        onClick={handleCancelEditPolice}
                        disabled={submittingPolice}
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
                onClick={handleStartEditPolice}
                icon="solar:pen-2-broken"
            >
                Edit
            </AppButton>
        );
    };

    const renderPoliceEditForm = () => {
        return (
            <Form onSubmit={handleSavePolice}>
                {policeError && (
                    <Alert variant="danger" className="py-2 px-3 fs-13 mb-3">
                        {policeError}
                    </Alert>
                )}
                <Row className="gy-3">
                    <Col md={12}>
                        <Form.Group className="border rounded p-3 bg-light">
                            <Form.Check
                                type="switch"
                                id="police_case_history"
                                label="Have any prior or current police case history?"
                                checked={policeForm.police_case_history}
                                onChange={(e) => setPoliceForm(prev => ({
                                    ...prev,
                                    police_case_history: e.target.checked,
                                    // Clear description if toggled off
                                    police_case_description: e.target.checked ? prev.police_case_description : ''
                                }))}
                                className="fs-13 text-dark fw-semibold"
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
                                />
                            </Form.Group>
                        </Col>
                    )}
                </Row>
            </Form>
        );
    };

    const info = employee.police_case_information || {};

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 text-muted fs-14 fw-bold text-uppercase tracking-wider">
                    Police Case Information
                </h5>
                {renderPoliceHeaderActions()}
            </div>
            <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

            {isEditingPolice ? (
                renderPoliceEditForm()
            ) : (
                employee.police_case_information ? (
                    <Row className="gy-3">
                        <Col md={6}>
                            <div className="mb-3">
                                <label className="form-label fw-semibold">Police Case History</label>
                                <p className="mb-0">
                                    <span className={`badge fs-12 px-2 py-1 select-none ${info.police_case_history ?
                                        'bg-warning text-dark' : 'bg-success text-white'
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
        </>
    );
};

export default PoliceCaseTab;
