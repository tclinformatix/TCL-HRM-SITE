'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Card } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { guideAnchor } from '@/guidance/anchor';

const EditEmployeeBenefitModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    allowanceTypeOptions = [],
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        allowance_type: '',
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
                allowance_type: String(record.allowance_type || record.allowance_type_details?.id || ''),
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

        if (!formData.allowance_type || !formData.amount || !formData.effective_from) {
            return;
        }

        const payload = {
            allowance_type: Number(formData.allowance_type),
            amount: Number(formData.amount),
            effective_from: formData.effective_from,
            effective_to: formData.effective_to ? formData.effective_to : null,
            is_active: Boolean(formData.is_active),
            remarks: formData.remarks?.trim() || '',
        };

        onSubmit(record.id, payload);
    };

    const isSubmitDisabled =
        !formData.allowance_type ||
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
            guideId="employee-allowances.edit"
            show={show}
            onHide={onHide}
            title="Edit Employee Benefit"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Update Benefit"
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
                                            Beneficiary Employee
                                        </div>
                                        <div className="fw-semibold text-dark fs-14">
                                            {employeeName}
                                        </div>
                                        <div className="text-muted fs-12 font-monospace">
                                            ID: {employeeId}
                                        </div>
                                    </div>
                                    <div className="text-sm-end">
                                        {employeeDetails.department && (
                                            <div className="text-muted fs-12">
                                                Dept: <span className="text-dark fw-medium">{employeeDetails.department}</span>
                                            </div>
                                        )}
                                        {employeeDetails.designation && (
                                            <div className="text-muted fs-12">
                                                Designation: <span className="text-dark fw-medium">{employeeDetails.designation}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>

                    {/* 1. Allowance Type */}
                    <Col md={6} {...guideAnchor('employee-allowances.edit.field.benefit_allowance_type')}>
                        <UniversalSearchableDropdown
                            label="Benefit / Allowance Type"
                            required
                            placeholder="Select benefit type..."
                            options={allowanceTypeOptions}
                            value={formData.allowance_type}
                            onChange={(e) => handleChange('allowance_type', e.target.value)}
                            showIcon={false}
                            isInvalid={validated && !formData.allowance_type}
                        />
                        {validated && !formData.allowance_type && (
                            <div className="text-danger fs-12 mt-1">Please select an allowance type.</div>
                        )}
                    </Col>

                    {/* 2. Amount */}
                    <Col md={6} {...guideAnchor('employee-allowances.edit.field.amount')}>
                        <Form.Group>
                            <Form.Label className="fw-medium">
                                Amount <span className="text-danger">*</span>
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
                                Please enter a valid positive amount.
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* 3. Effective From */}
                    <Col md={6} {...guideAnchor('employee-allowances.edit.field.effective_from')}>
                        <Form.Group>
                            <Form.Label className="fw-medium">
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
                                Effective from date is required.
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* 4. Effective To */}
                    <Col md={6} {...guideAnchor('employee-allowances.edit.field.effective_to')}>
                        <Form.Group>
                            <Form.Label className="fw-medium">Effective To</Form.Label>
                            <Form.Control
                                type="date"
                                value={formData.effective_to}
                                min={formData.effective_from || undefined}
                                onChange={(e) => handleChange('effective_to', e.target.value)}
                            />
                            <Form.Text className="text-muted fs-11">
                                Leave blank for ongoing / open-ended benefit.
                            </Form.Text>
                        </Form.Group>
                    </Col>

                    {/* 5. Active Status */}
                    <Col md={12} {...guideAnchor('employee-allowances.edit.field.is_active')}>
                        <Form.Group className="d-flex align-items-center gap-2">
                            <Form.Check
                                type="switch"
                                id="edit-benefit-is-active"
                                label="Is Active"
                                checked={formData.is_active}
                                onChange={(e) => handleChange('is_active', e.target.checked)}
                            />
                        </Form.Group>
                    </Col>

                    {/* 6. Remarks */}
                    <Col md={12} {...guideAnchor('employee-allowances.edit.field.remarks')}>
                        <Form.Group>
                            <Form.Label className="fw-medium">Remarks</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                placeholder="Additional notes or remarks..."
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

export default EditEmployeeBenefitModal;
