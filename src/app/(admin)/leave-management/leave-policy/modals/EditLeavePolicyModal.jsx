'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Card, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { showToast } from '@/utils/toast';
import { leavePolicyApi } from '../utils/leavePolicyApi';
import ApprovalWorkflowConfig from '../components/ApprovalWorkflowConfig';

const INITIAL_FORM_STATE = {
    leave_type: '',
    leave_days_per_year: 0,
    max_carry_forward_percentage: 0,
    is_paid: true,
    terms_and_conditions: '',
    include_holidays: false,
    is_department_lead_first_signatory: false,
    is_line_manager_first_signatory: false,
    skip_line_manager_if_in_signatory: false,
    skip_department_lead_if_in_signatory: false,

    include_earned_leave: false,
    employee_eligibilty: '',
    encashment_requests_per_year: 2,
    number_of_days: '',
    leave_earned_for_number_of_days: '',
    encashment_policy: '10.00',
    max_earned_leave_balance: '',

    is_special_leave: false,
    allow_document_upload: false,
    allow_previous_date: false,
    is_active: true,
};

const EditLeavePolicyModal = ({
    show,
    onHide,
    onSubmit,
    record,
    submitting = false,
    formErrors = {},
}) => {
    const [formData, setFormData] = useState(INITIAL_FORM_STATE);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [validated, setValidated] = useState(false);

    const recordId = record?.id || record?.pk;

    useEffect(() => {
        const populateData = (data) => {
            const isEarned = Boolean(data.include_earned_leave);
            const isSpecial = Boolean(data.is_special_leave);

            setFormData({
                leave_type: data.leave_type || '',
                leave_days_per_year: isEarned ? 0 : (data.leave_days_per_year ?? 0),
                max_carry_forward_percentage: isSpecial ? 0 : (data.max_carry_forward_percentage ?? 0),
                is_paid: Boolean(data.is_paid),
                terms_and_conditions: data.terms_and_conditions || '',
                include_holidays: Boolean(data.include_holidays),
                is_department_lead_first_signatory: Boolean(data.is_department_lead_first_signatory),
                is_line_manager_first_signatory: Boolean(data.is_line_manager_first_signatory),
                skip_line_manager_if_in_signatory: Boolean(data.skip_line_manager_if_in_signatory),
                skip_department_lead_if_in_signatory: Boolean(data.skip_department_lead_if_in_signatory),

                include_earned_leave: isEarned,
                employee_eligibilty: data.employee_eligibilty ?? '',
                encashment_requests_per_year: data.encashment_requests_per_year ?? 2,
                number_of_days: data.number_of_days ?? '',
                leave_earned_for_number_of_days: data.leave_earned_for_number_of_days ?? '',
                encashment_policy: data.encashment_policy ?? '10.00',
                max_earned_leave_balance: data.max_earned_leave_balance ?? '',

                is_special_leave: isSpecial,
                allow_document_upload: Boolean(data.allow_document_upload),
                allow_previous_date: Boolean(data.allow_previous_date),
                is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
            });
        };

        if (show && recordId) {
            setValidated(false);
            if (record.is_department_lead_first_signatory !== undefined) {
                populateData(record);
            } else {
                setLoadingDetail(true);
                leavePolicyApi
                    .getById(recordId)
                    .then((data) => {
                        populateData(data);
                    })
                    .catch((err) => {
                        console.error('Failed to fetch policy details for editing:', err);
                        populateData(record);
                    })
                    .finally(() => {
                        setLoadingDetail(false);
                    });
            }
        }
    }, [show, recordId, record]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        const finalValue = type === 'checkbox' ? checked : value;

        setFormData((prev) => {
            const next = {
                ...prev,
                [name]: finalValue,
            };

            // Rule 1: Enabling Earned Leave disables & zeros out Days Per Year and disables Special Leave (Carry Forward (%) stays editable)
            if (name === 'include_earned_leave') {
                next.include_earned_leave = checked;
                if (checked) {
                    next.leave_days_per_year = 0;
                    next.is_special_leave = false;
                } else {
                    next.employee_eligibilty = '';
                    next.encashment_requests_per_year = 2;
                    next.number_of_days = '';
                    next.leave_earned_for_number_of_days = '';
                    next.encashment_policy = '10.00';
                    next.max_earned_leave_balance = '';
                }
            } else if (name === 'is_special_leave') {
                // Rule 2: Enabling Special Leave disables & zeros out Carry Forward (%), and disables Earned Leave
                next.is_special_leave = checked;
                if (checked) {
                    next.max_carry_forward_percentage = 0;
                    next.include_earned_leave = false;
                    next.employee_eligibilty = '';
                    next.encashment_requests_per_year = 2;
                    next.number_of_days = '';
                    next.leave_earned_for_number_of_days = '';
                    next.encashment_policy = '10.00';
                    next.max_earned_leave_balance = '';
                }
            }

            return next;
        });
    };

    const handleSubmit = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setValidated(true);

        if (!formData.leave_type.trim()) {
            return;
        }

        if (formData.include_earned_leave && formData.is_special_leave) {
            showToast('Cannot set both earned leave and special leave together.', 'danger');
            return;
        }

        const carryPercentage = Number(formData.max_carry_forward_percentage) || 0;
        if (!formData.is_special_leave && (carryPercentage < 0 || carryPercentage > 100)) {
            showToast('Carry forward must be a percentage between 0 and 100.', 'danger');
            return;
        }

        // Validate max_earned_leave_balance if specified
        if (formData.include_earned_leave && formData.max_earned_leave_balance !== '' && Number(formData.max_earned_leave_balance) === 0) {
            showToast('Max earned leave balance cannot be 0. Leave empty for no limit or enter a positive number.', 'danger');
            return;
        }

        const payload = {
            leave_type: formData.leave_type.trim(),
            leave_days_per_year: formData.include_earned_leave ? 0 : (Number(formData.leave_days_per_year) || 0),
            max_carry_forward_percentage: formData.is_special_leave ? 0 : carryPercentage,
            is_paid: Boolean(formData.is_paid),
            terms_and_conditions: formData.terms_and_conditions || '',
            include_holidays: Boolean(formData.include_holidays),
            is_department_lead_first_signatory: Boolean(formData.is_department_lead_first_signatory),
            is_line_manager_first_signatory: Boolean(formData.is_line_manager_first_signatory),
            skip_line_manager_if_in_signatory: Boolean(formData.skip_line_manager_if_in_signatory),
            skip_department_lead_if_in_signatory: Boolean(formData.skip_department_lead_if_in_signatory),
            include_earned_leave: Boolean(formData.include_earned_leave),
            is_special_leave: Boolean(formData.is_special_leave),
            allow_document_upload: Boolean(formData.allow_document_upload),
            allow_previous_date: Boolean(formData.allow_previous_date),
            is_active: Boolean(formData.is_active),
        };

        if (formData.include_earned_leave) {
            if (formData.employee_eligibilty !== '') {
                payload.employee_eligibilty = Number(formData.employee_eligibilty);
            }
            if (formData.encashment_requests_per_year !== '') {
                payload.encashment_requests_per_year = Number(formData.encashment_requests_per_year);
            }
            if (formData.number_of_days !== '') {
                payload.number_of_days = Number(formData.number_of_days);
            }
            if (formData.leave_earned_for_number_of_days !== '') {
                payload.leave_earned_for_number_of_days = Number(formData.leave_earned_for_number_of_days);
            }
            if (formData.encashment_policy) {
                payload.encashment_policy = String(formData.encashment_policy);
            }
            if (formData.max_earned_leave_balance !== '') {
                payload.max_earned_leave_balance = Number(formData.max_earned_leave_balance);
            }
        }

        onSubmit(payload);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Leave Policy"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Update Policy"
            submitting={submitting}
            submitDisabled={!formData.leave_type.trim()}
        >
            {loadingDetail ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <p className="mt-2 text-muted fs-13">Loading policy details...</p>
                </div>
            ) : (
                <div className="d-flex flex-column gap-3">
                    {/* 1. Basic Information Card */}
                    <Card className="border shadow-none mb-0">
                        <Card.Header className="py-2 px-3 bg-light border-bottom">
                            <span className="fw-semibold fs-13 text-dark d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:document-text-broken" className="fs-16 text-primary me-1" />
                                Basic Information
                            </span>
                        </Card.Header>
                        <Card.Body className="p-3">
                            <Row className="g-3">
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label className="fs-13 fw-semibold">
                                            Leave Type Name <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="leave_type"
                                            value={formData.leave_type}
                                            onChange={handleChange}
                                            placeholder="e.g. Annual Leave, Casual Leave"
                                            required
                                            isInvalid={validated && !formData.leave_type.trim()}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            Leave type is required.
                                        </Form.Control.Feedback>
                                        {formErrors.leave_type && (
                                            <div className="text-danger mt-1 small">
                                                {Array.isArray(formErrors.leave_type) ? formErrors.leave_type[0] : formErrors.leave_type}
                                            </div>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label className="fs-13 fw-semibold">Days Per Year</Form.Label>
                                        <Form.Control
                                            type="number"
                                            min="0"
                                            name="leave_days_per_year"
                                            value={formData.leave_days_per_year}
                                            onChange={handleChange}
                                            disabled={Boolean(formData.include_earned_leave)}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label className="fs-13 fw-semibold">Carry Forward (%)</Form.Label>
                                        <Form.Control
                                            type="number"
                                            min="0"
                                            max="100"
                                            name="max_carry_forward_percentage"
                                            value={formData.max_carry_forward_percentage}
                                            onChange={handleChange}
                                            disabled={Boolean(formData.is_special_leave)}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col sm={6} md={3}>
                                    <Form.Check
                                        type="switch"
                                        id="edit-is-paid"
                                        name="is_paid"
                                        label="Paid Leave"
                                        checked={formData.is_paid}
                                        onChange={handleChange}
                                        className="fs-13 fw-medium pt-1"
                                    />
                                </Col>

                                <Col sm={6} md={3}>
                                    <Form.Check
                                        type="switch"
                                        id="edit-is-active"
                                        name="is_active"
                                        label="Active Policy"
                                        checked={formData.is_active}
                                        onChange={handleChange}
                                        className="fs-13 fw-medium pt-1"
                                    />
                                </Col>

                                <Col sm={6} md={3}>
                                    <Form.Check
                                        type="switch"
                                        id="edit-is-special-leave"
                                        name="is_special_leave"
                                        label="Special Leave"
                                        checked={formData.is_special_leave}
                                        onChange={handleChange}
                                        disabled={Boolean(formData.include_earned_leave)}
                                        className="fs-13 fw-medium pt-1"
                                    />
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    {/* 2. Application Rules Card */}
                    <Card className="border shadow-none mb-0">
                        <Card.Header className="py-2 px-3 bg-light border-bottom">
                            <span className="fw-semibold fs-13 text-dark d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:settings-minimalistic-broken" className="fs-16 text-primary me-1" />
                                Application Rules
                            </span>
                        </Card.Header>
                        <Card.Body className="p-3">
                            <Row className="g-3">
                                <Col sm={6} md={4}>
                                    <Form.Check
                                        type="switch"
                                        id="edit-include-holidays"
                                        name="include_holidays"
                                        label="Include Holidays & Weekends"
                                        checked={formData.include_holidays}
                                        onChange={handleChange}
                                        className="fs-13 fw-medium"
                                    />
                                </Col>

                                <Col sm={6} md={4}>
                                    <Form.Check
                                        type="switch"
                                        id="edit-allow-document-upload"
                                        name="allow_document_upload"
                                        label="Allow Document Upload"
                                        checked={formData.allow_document_upload}
                                        onChange={handleChange}
                                        className="fs-13 fw-medium"
                                    />
                                </Col>

                                <Col sm={6} md={4}>
                                    <Form.Check
                                        type="switch"
                                        id="edit-allow-previous-date"
                                        name="allow_previous_date"
                                        label="Allow Backdated Requests"
                                        checked={formData.allow_previous_date}
                                        onChange={handleChange}
                                        className="fs-13 fw-medium"
                                    />
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    {/* 3. Terms and Conditions */}
                    <Card className="border shadow-none mb-0">
                        <Card.Header className="py-2 px-3 bg-light border-bottom">
                            <span className="fw-semibold fs-13 text-dark d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:notes-broken" className="fs-16 text-primary me-1" />
                                Terms & Conditions
                            </span>
                        </Card.Header>
                        <Card.Body className="p-3">
                            <Form.Control
                                as="textarea"
                                rows={3}
                                name="terms_and_conditions"
                                value={formData.terms_and_conditions}
                                onChange={handleChange}
                                placeholder="Enter any policy terms, conditions, or special instructions..."
                            />
                        </Card.Body>
                    </Card>

                    {/* 4. Earned Leave & Encashment Settings Card */}
                    <Card className="border shadow-none mb-0">
                        <Card.Header className="py-2 px-3 bg-light border-bottom d-flex align-items-center justify-content-between">
                            <span className="fw-semibold fs-13 text-dark d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:money-bag-broken" className="fs-16 text-success me-1" />
                                Earned Leave & Encashment Settings
                            </span>
                            <Form.Check
                                type="switch"
                                id="edit-include-earned-leave"
                                name="include_earned_leave"
                                label="Enable Earned Leave"
                                checked={formData.include_earned_leave}
                                onChange={handleChange}
                                disabled={Boolean(formData.is_special_leave)}
                                className="fs-13 fw-semibold mb-0"
                            />
                        </Card.Header>
                        {formData.include_earned_leave && (
                            <Card.Body className="p-3 bg-light bg-opacity-25">
                                <Row className="g-3">
                                    <Col sm={6} md={3}>
                                        <Form.Group>
                                            <Form.Label className="fs-13 fw-semibold">Eligibility (Months)</Form.Label>
                                            <Form.Control
                                                type="number"
                                                min="0"
                                                name="employee_eligibilty"
                                                value={formData.employee_eligibilty}
                                                onChange={handleChange}
                                                placeholder="e.g. 6"
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col sm={6} md={3}>
                                        <Form.Group>
                                            <Form.Label className="fs-13 fw-semibold">Max Balance (Days)</Form.Label>
                                            <Form.Control
                                                type="number"
                                                min="0"
                                                name="max_earned_leave_balance"
                                                value={formData.max_earned_leave_balance}
                                                onChange={handleChange}
                                                placeholder="e.g. 40"
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col sm={6} md={3}>
                                        <Form.Group>
                                            <Form.Label className="fs-13 fw-semibold">Encashments / Year</Form.Label>
                                            <Form.Control
                                                type="number"
                                                min="0"
                                                name="encashment_requests_per_year"
                                                value={formData.encashment_requests_per_year}
                                                onChange={handleChange}
                                                placeholder="e.g. 2"
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col sm={6} md={3}>
                                        <Form.Group>
                                            <Form.Label className="fs-13 fw-semibold">Encashment Policy (%)</Form.Label>
                                            <Form.Control
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                max="100"
                                                name="encashment_policy"
                                                value={formData.encashment_policy}
                                                onChange={handleChange}
                                                placeholder="e.g. 10.00"
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col sm={6} md={6}>
                                        <Form.Group>
                                            <Form.Label className="fs-13 fw-semibold">Work Days Required</Form.Label>
                                            <Form.Control
                                                type="number"
                                                min="0"
                                                name="number_of_days"
                                                value={formData.number_of_days}
                                                onChange={handleChange}
                                                placeholder="e.g. 18"
                                            />
                                            <Form.Text className="text-muted fs-11">
                                                Days of active work required to earn leave days
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                    <Col sm={6} md={6}>
                                        <Form.Group>
                                            <Form.Label className="fs-13 fw-semibold">Leave Days Earned</Form.Label>
                                            <Form.Control
                                                type="number"
                                                min="0"
                                                name="leave_earned_for_number_of_days"
                                                value={formData.leave_earned_for_number_of_days}
                                                onChange={handleChange}
                                                placeholder="e.g. 1"
                                            />
                                            <Form.Text className="text-muted fs-11">
                                                Leave days granted per work days cycle completed
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </Card.Body>
                        )}
                    </Card>

                    {/* 5. Approval Workflow Configuration */}
                    <ApprovalWorkflowConfig formData={formData} onChange={handleChange} />
                </div>
            )}
        </AppModal>
    );
};

export default EditLeavePolicyModal;
