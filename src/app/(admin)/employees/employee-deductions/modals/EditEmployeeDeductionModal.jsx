'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Card } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { guideAnchor } from '@/guidance/anchor';

const EditEmployeeDeductionModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    deductionTypeOptions = [],
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        deduction_type: '',
        amount: '',
        effective_from: '',
        effective_to: '',
        is_active: true,
        remarks: '',
    });
    const [validated, setValidated] = useState(false);

    useEffect(() => {
        if (show && record) {
            setFormData({
                deduction_type: String(record.deduction_type || record.deduction_type_details?.id || ''),
                amount: record.amount || '',
                effective_from: record.effective_from || '',
                effective_to: record.effective_to || '',
                is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
                remarks: record.remarks || '',
            });
            setValidated(false);
        }
    }, [show, record]);

    const handleChange = (field, value) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setValidated(true);

        if (!formData.deduction_type || !formData.amount || !formData.effective_from) {
            return;
        }

        const payload = {
            employee: record?.employee || record?.employee_details?.employee_id || undefined,
            deduction_type: Number(formData.deduction_type),
            amount: Number(formData.amount),
            effective_from: formData.effective_from,
            effective_to: formData.effective_to ? formData.effective_to : null,
            is_active: Boolean(formData.is_active),
            remarks: formData.remarks?.trim() || '',
        };

        onSubmit(record.id, payload);
    };

    const isSubmitDisabled =
        !formData.deduction_type ||
        !formData.amount ||
        !formData.effective_from ||
        submitting;

    const employeeDetails = record?.employee_details || {};
    const employeeName =
        employeeDetails.employee_full_name || record?.employee_full_name || '—';
    const employeeId =
        employeeDetails.employee_id || record?.employee_code || record?.employee || '—';

    return (
        <AppModal
            guideId="employee-deductions.edit"
            show={show}
            onHide={onHide}
            title="Edit Employee Deduction"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Update Deduction"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Form noValidate onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Read-Only Employee Profile Banner */}
                    <Col md={12}>
                        <Card className="border bg-light mb-1">
                            <Card.Body className="p-3">
                                <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
                                    <div>
                                        <div className="text-muted fs-11 text-uppercase fw-semibold">
                                            Employee
                                        </div>
                                        <div className="fw-semibold text-dark fs-14">
                                            {employeeName}
                                        </div>
                                        <div className="text-muted fs-12 font-monospace">
                                            ID: {employeeId}
                                        </div>
                                    </div>
                                    <div className="text-sm-end">
                                        <div className="text-muted fs-11 text-uppercase fw-semibold">
                                            Organization Unit
                                        </div>
                                        <div className="fs-12 text-secondary">
                                            {employeeDetails.department || '—'} • {employeeDetails.designation || '—'}
                                        </div>
                                    </div>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>

                    {/* 1. Deduction Type Dropdown */}
                    <Col md={6} {...guideAnchor('employee-deductions.edit.field.deduction_type')}>
                        <UniversalSearchableDropdown
                            label="Deduction Type"
                            required
                            options={deductionTypeOptions}
                            value={formData.deduction_type}
                            onChange={(e) => handleChange('deduction_type', e.target.value)}
                            placeholder="Select deduction type"
                            isInvalid={validated && !formData.deduction_type}
                            feedback="Deduction type is required."
                        />
                    </Col>

                    {/* 2. Amount */}
                    <Col md={6} {...guideAnchor('employee-deductions.edit.field.amount')}>
                        <Form.Group controlId="edit-deduction-amount">
                            <Form.Label className="fs-13 fw-semibold">
                                Deduction Amount <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="0.00"
                                value={formData.amount}
                                onChange={(e) => handleChange('amount', e.target.value)}
                                isInvalid={validated && (!formData.amount || Number(formData.amount) <= 0)}
                                required
                            />
                            <Form.Control.Feedback type="invalid">
                                Valid deduction amount is required.
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* 3. Effective Dates */}
                    <Col md={6} {...guideAnchor('employee-deductions.edit.field.effective_from')}>
                        <Form.Group controlId="edit-deduction-effective-from">
                            <Form.Label className="fs-13 fw-semibold">
                                Effective From <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="date"
                                value={formData.effective_from}
                                onChange={(e) => handleChange('effective_from', e.target.value)}
                                isInvalid={validated && !formData.effective_from}
                                required
                            />
                            <Form.Control.Feedback type="invalid">
                                Effective start date is required.
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    <Col md={6} {...guideAnchor('employee-deductions.edit.field.effective_to')}>
                        <Form.Group controlId="edit-deduction-effective-to">
                            <Form.Label className="fs-13 fw-semibold text-muted">
                                Effective To (Optional)
                            </Form.Label>
                            <Form.Control
                                type="date"
                                value={formData.effective_to}
                                min={formData.effective_from || undefined}
                                onChange={(e) => handleChange('effective_to', e.target.value)}
                            />
                        </Form.Group>
                    </Col>

                    {/* 4. Active Status Switch */}
                    <Col md={12} {...guideAnchor('employee-deductions.edit.field.is_active')}>
                        <Form.Group className="d-flex align-items-center gap-2">
                            <Form.Check
                                type="switch"
                                id="edit-deduction-is-active"
                                label="Active Status"
                                checked={formData.is_active}
                                onChange={(e) => handleChange('is_active', e.target.checked)}
                            />
                        </Form.Group>
                    </Col>

                    {/* 5. Remarks */}
                    <Col md={12} {...guideAnchor('employee-deductions.edit.field.remarks')}>
                        <Form.Group controlId="edit-deduction-remarks">
                            <Form.Label className="fs-13 fw-semibold text-muted">
                                Remarks (Optional)
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Update remarks, payroll notes, or authorization references..."
                                value={formData.remarks}
                                onChange={(e) => handleChange('remarks', e.target.value)}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default EditEmployeeDeductionModal;
