'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Card, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { showToast } from '@/utils/toast';
import { leavePolicyApi } from '../utils/leavePolicyApi';

const INITIAL_FORM_STATE = {
    leave_type: '',
    leave_days_per_year: 0,
    max_carry_forward_days: 0,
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
            setFormData({
                leave_type: data.leave_type || '',
                leave_days_per_year: data.leave_days_per_year ?? 0,
                max_carry_forward_days: data.max_carry_forward_days ?? 0,
                is_paid: Boolean(data.is_paid),
                terms_and_conditions: data.terms_and_conditions || '',
                include_holidays: Boolean(data.include_holidays),
                is_department_lead_first_signatory: Boolean(data.is_department_lead_first_signatory),
                is_line_manager_first_signatory: Boolean(data.is_line_manager_first_signatory),
                skip_line_manager_if_in_signatory: Boolean(data.skip_line_manager_if_in_signatory),
                skip_department_lead_if_in_signatory: Boolean(data.skip_department_lead_if_in_signatory),

                include_earned_leave: Boolean(data.include_earned_leave),
                employee_eligibilty: data.employee_eligibilty ?? '',
                encashment_requests_per_year: data.encashment_requests_per_year ?? 2,
                number_of_days: data.number_of_days ?? '',
                leave_earned_for_number_of_days: data.leave_earned_for_number_of_days ?? '',
                encashment_policy: data.encashment_policy ?? '10.00',
                max_earned_leave_balance: data.max_earned_leave_balance ?? '',

                is_special_leave: Boolean(data.is_special_leave),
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

            // Mutual exclusivity: Cannot set both earned leave and special leave together
            if (name === 'include_earned_leave' && finalValue) {
                next.is_special_leave = false;
            } else if (name === 'is_special_leave' && finalValue) {
                next.include_earned_leave = false;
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

        const payload = {
            leave_type: formData.leave_type.trim(),
            leave_days_per_year: Number(formData.leave_days_per_year) || 0,
            max_carry_forward_days: Number(formData.max_carry_forward_days) || 0,
            is_paid: Boolean(formData.is_paid),
            terms_and_conditions: formData.terms_and_conditions || '',
            include_holidays: Boolean(formData.include_holidays),
            is_department_lead_first_signatory: Boolean(formData.is_department_lead_first_signatory),
            is_line_manager_first_signatory: Boolean(formData.is_line_manager_first_signatory),
            skip_line_manager_if_in_signatory: Boolean(formData.skip_line_manager_if_in_signatory),
            skip_department_lead_if_in_signatory: Boolean(formData.skip_department_lead_if_in_signatory),

            include_earned_leave: Boolean(formData.include_earned_leave),
            employee_eligibilty: formData.include_earned_leave && formData.employee_eligibilty !== ''
                ? Number(formData.employee_eligibilty)
                : null,
            encashment_requests_per_year: formData.include_earned_leave && formData.encashment_requests_per_year !== ''
                ? Number(formData.encashment_requests_per_year)
                : null,
            number_of_days: formData.include_earned_leave && formData.number_of_days !== ''
                ? Number(formData.number_of_days)
                : null,
            leave_earned_for_number_of_days: formData.include_earned_leave && formData.leave_earned_for_number_of_days !== ''
                ? Number(formData.leave_earned_for_number_of_days)
                : null,
            encashment_policy: formData.include_earned_leave ? String(formData.encashment_policy || '10.00') : '',
            max_earned_leave_balance: formData.include_earned_leave && formData.max_earned_leave_balance !== ''
                ? Number(formData.max_earned_leave_balance)
                : null,

            is_special_leave: Boolean(formData.is_special_leave),
            allow_document_upload: Boolean(formData.allow_document_upload),
            allow_previous_date: Boolean(formData.allow_previous_date),
            is_active: Boolean(formData.is_active),
        };

        onSubmit(recordId, payload);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Edit Leave Policy: ${formData.leave_type || record?.leave_type || ''}`}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={!formData.leave_type.trim() || loadingDetail}
        >
            {loadingDetail ? (
                <div className="d-flex flex-column align-items-center justify-content-center py-5 text-center">
                    <Spinner animation="border" variant="primary" style={{ width: '2.5rem', height: '2.5rem' }} />
                    <span className="text-muted fw-medium mt-3 fs-14">Loading policy details...</span>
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
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={3}>
                                    <Form.Group>
                                        <Form.Label className="fs-13 fw-semibold">Max Carry Forward</Form.Label>
                                        <Form.Control
                                            type="number"
                                            min="0"
                                            name="max_carry_forward_days"
                                            value={formData.max_carry_forward_days}
                                            onChange={handleChange}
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
                                        className="fs-13 fw-medium pt-1"
                                    />
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    {/* 2. Application & Approval Rules Card */}
                    <Card className="border shadow-none mb-0">
                        <Card.Header className="py-2 px-3 bg-light border-bottom">
                            <span className="fw-semibold fs-13 text-dark d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:shield-check-broken" className="fs-16 text-primary me-1" />
                                Application & Signatory Rules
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

                                <Col md={12}>
                                    <div className="border-top pt-3">
                                        <div className="text-muted fs-12 fw-semibold text-uppercase mb-2">Signatory Hierarchy Preferences</div>
                                        <Row className="g-2">
                                            <Col sm={6} md={6}>
                                                <Form.Check
                                                    type="switch"
                                                    id="edit-is-dept-lead-first"
                                                    name="is_department_lead_first_signatory"
                                                    label="Dept Lead is First Signatory"
                                                    checked={formData.is_department_lead_first_signatory}
                                                    onChange={handleChange}
                                                    className="fs-13 fw-medium"
                                                />
                                            </Col>
                                            <Col sm={6} md={6}>
                                                <Form.Check
                                                    type="switch"
                                                    id="edit-is-line-manager-first"
                                                    name="is_line_manager_first_signatory"
                                                    label="Line Manager is First Signatory"
                                                    checked={formData.is_line_manager_first_signatory}
                                                    onChange={handleChange}
                                                    className="fs-13 fw-medium"
                                                />
                                            </Col>
                                            <Col sm={6} md={6}>
                                                <Form.Check
                                                    type="switch"
                                                    id="edit-skip-line-manager"
                                                    name="skip_line_manager_if_in_signatory"
                                                    label="Skip Line Manager if in Signatories"
                                                    checked={formData.skip_line_manager_if_in_signatory}
                                                    onChange={handleChange}
                                                    className="fs-13 fw-medium text-muted"
                                                />
                                            </Col>
                                            <Col sm={6} md={6}>
                                                <Form.Check
                                                    type="switch"
                                                    id="edit-skip-dept-lead"
                                                    name="skip_department_lead_if_in_signatory"
                                                    label="Skip Dept Lead if in Signatories"
                                                    checked={formData.skip_department_lead_if_in_signatory}
                                                    onChange={handleChange}
                                                    className="fs-13 fw-medium text-muted"
                                                />
                                            </Col>
                                        </Row>
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    {/* 3. Earned Leave & Encashment Settings Card */}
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
                                            <Form.Label className="fs-13 fw-semibold">Encashment Policy</Form.Label>
                                            <Form.Control
                                                type="text"
                                                name="encashment_policy"
                                                value={formData.encashment_policy}
                                                onChange={handleChange}
                                                placeholder="e.g. 10.00"
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col sm={6} md={6}>
                                        <Form.Group>
                                            <Form.Label className="fs-13 fw-semibold">Working Days for Accrual</Form.Label>
                                            <Form.Control
                                                type="number"
                                                min="0"
                                                name="number_of_days"
                                                value={formData.number_of_days}
                                                onChange={handleChange}
                                                placeholder="e.g. 18 or 22"
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col sm={6} md={6}>
                                        <Form.Group>
                                            <Form.Label className="fs-13 fw-semibold">Days Earned for Accrual</Form.Label>
                                            <Form.Control
                                                type="number"
                                                min="0"
                                                name="leave_earned_for_number_of_days"
                                                value={formData.leave_earned_for_number_of_days}
                                                onChange={handleChange}
                                                placeholder="e.g. 1"
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </Card.Body>
                        )}
                    </Card>

                    {/* 4. Terms and Conditions Card */}
                    <Card className="border shadow-none mb-0">
                        <Card.Header className="py-2 px-3 bg-light border-bottom">
                            <span className="fw-semibold fs-13 text-dark d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:notes-broken" className="fs-16 text-secondary me-1" />
                                Terms & Conditions (Optional)
                            </span>
                        </Card.Header>
                        <Card.Body className="p-3">
                            <Form.Group>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="terms_and_conditions"
                                    value={formData.terms_and_conditions}
                                    onChange={handleChange}
                                    placeholder="Enter specific policy terms, conditions, or guidelines..."
                                />
                            </Form.Group>
                        </Card.Body>
                    </Card>
                </div>
            )}
        </AppModal>
    );
};

export default EditLeavePolicyModal;
