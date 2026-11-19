'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import formatDateText from '@/utils/formatDateText';
import { resignationApi } from '../utils/resignationApi';
import { exitDateFor } from '@/utils/dhakaDate';

const INITIAL_FORM = {
    employee: '',
    resignation_reason: '',
    reason_details: '',
    notice_period_type: '',
    notice_period_days: 30,
    notice_period_start_date: new Date().toISOString().split('T')[0],
    payment_in_lieu_amount: '',
    employee_comments: '',
    resignation_letter: null,
};

const CreateResignationModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    reasonOptions = [],
    noticePeriodOptions = [],
    submitting = false,
}) => {
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [showValidationErrors, setShowValidationErrors] = useState(false);
    const [policies, setPolicies] = useState([]);

    // Fetch resignation policies when preselectedCompany changes or modal opens
    useEffect(() => {
        const fetchPolicy = async () => {
            if (!preselectedCompany) return;
            try {
                const res = await resignationApi.getUtils({
                    company_id: preselectedCompany,
                    resignation_policy: 'true',
                });
                const policyList = res?.resignation_policy?.results || (Array.isArray(res?.resignation_policy) ? res.resignation_policy : []);
                setPolicies(policyList);

                if (policyList.length > 0) {
                    setFormData((prev) => {
                        const hasValid = policyList.some((p) => String(p.id) === String(prev.notice_period_type));
                        if (hasValid) return prev;
                        const defaultPolicy = policyList[0];
                        return {
                            ...prev,
                            notice_period_type: String(defaultPolicy.id),
                            notice_period_days: defaultPolicy.notice_period_days ?? 30,
                        };
                    });
                }
            } catch (err) {
                console.error('[CreateResignationModal] Failed to fetch resignation policy:', err);
            }
        };

        if (show) {
            fetchPolicy();
        }
    }, [show, preselectedCompany]);

    // Dynamic Employee Lookup
    const {
        fields,
        handleFilterChange,
        handleClearFilters,
    } = useDependencyDropdowns(
        resignationApi.getUtils,
        {
            company: { value: preselectedCompany, queryParamKey: 'company_id' },
            employee: {
                value: formData.employee,
                dependsOn: 'company',
                apiKey: 'employee',
                queryParamKey: 'employee_id',
                responseKey: 'employees',
                searchParam: 'employee_search',
                pageParam: 'employees_page',
                label: 'Employee',
                valueKey: 'employee_id',
                labelKey: (emp) =>
                    [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ') +
                    ' (' + emp.employee_id + ')' +
                    (emp.employee_designation__title ? ` - ${emp.employee_designation__title}` : ''),
            },
        },
        { syncUrl: false }
    );

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');

    useEffect(() => {
        if (show) {
            handleClearFilters();
            const defaultPolicy = policies.length > 0 ? policies[0] : null;
            setFormData({
                ...INITIAL_FORM,
                notice_period_type: defaultPolicy ? String(defaultPolicy.id) : '',
                notice_period_days: defaultPolicy ? (defaultPolicy.notice_period_days ?? 30) : 30,
                notice_period_start_date: new Date().toISOString().split('T')[0],
            });
            setShowValidationErrors(false);
        }
    }, [show, handleClearFilters]);

    // Update notice_period_days when policies load if modal is open
    useEffect(() => {
        if (show && policies.length > 0) {
            setFormData((prev) => {
                const hasValid = policies.some((p) => String(p.id) === String(prev.notice_period_type));
                if (hasValid) return prev;
                return {
                    ...prev,
                    notice_period_type: String(policies[0].id),
                    notice_period_days: policies[0].notice_period_days ?? 30,
                };
            });
        }
    }, [policies, show]);

    const noticePolicyOptions = useMemo(() => {
        if (policies && policies.length > 0) {
            return policies.map((p) => ({
                value: String(p.id),
                label: p.notice_period_name
                    ? `${p.notice_period_name} (${p.notice_period_days ?? 30} Days)`
                    : `Policy #${p.id} (${p.notice_period_days ?? 30} Days)`,
            }));
        }
        if (noticePeriodOptions && noticePeriodOptions.length > 0) {
            return noticePeriodOptions.map((opt) => ({
                value: String(opt.value || opt.id),
                label: opt.label || opt.name || `Policy #${opt.value || opt.id}`,
            }));
        }
        return [];
    }, [policies, noticePeriodOptions]);

    const handleChange = (field, value) => {
        setFormData((prev) => {
            const next = { ...prev, [field]: value };
            if (field === 'notice_period_type') {
                const matched = policies.find((p) => String(p.id) === String(value));
                if (matched && matched.notice_period_days !== undefined && matched.notice_period_days !== null) {
                    next.notice_period_days = matched.notice_period_days;
                }
            }
            return next;
        });
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0] || null;
        setFormData((prev) => ({ ...prev, resignation_letter: file }));
    };

    const selectedPolicy = policies.find((p) => String(p.id) === String(formData.notice_period_type));
    const isPaymentInLieu = Boolean(
        formData.notice_period_type === 'payment_in_lieu' ||
        (selectedPolicy && String(selectedPolicy.notice_period_name || '').toLowerCase().includes('lieu'))
    );
    const isOtherReason = String(formData.resignation_reason || '').toLowerCase() === 'other';

    // Calculate Last Working Day
    const calculatedLastWorkingDay = useMemo(() => {
        if (!formData.notice_period_start_date) return null;
        const days = Number(formData.notice_period_days) || 0;
        const start = new Date(formData.notice_period_start_date);
        if (isNaN(start.getTime())) return null;
        start.setDate(start.getDate() + days);
        return start.toISOString().split('T')[0];
    }, [formData.notice_period_start_date, formData.notice_period_days]);

    const validationErrors = useMemo(() => {
        const errors = {};
        if (!formData.employee) errors.employee = 'Employee selection is required.';
        if (!formData.resignation_reason) errors.resignation_reason = 'Resignation reason is required.';
        if (isOtherReason && !formData.reason_details?.trim()) {
            errors.reason_details = 'Reason details are required when reason is "Other".';
        }
        if (!formData.notice_period_type) {
            errors.notice_period_type = 'Notice period policy is required.';
        }
        if (!formData.notice_period_start_date) {
            errors.notice_period_start_date = 'Notice start date is required.';
        }
        if (isPaymentInLieu && (!formData.payment_in_lieu_amount || Number(formData.payment_in_lieu_amount) <= 0)) {
            errors.payment_in_lieu_amount = 'Valid payment amount is required for payment in lieu.';
        }
        if (formData.notice_period_days < 0 || formData.notice_period_days > 365) {
            errors.notice_period_days = 'Notice period must be between 0 and 365 days.';
        }
        return errors;
    }, [formData, isPaymentInLieu, isOtherReason]);

    const isFormValid = Object.keys(validationErrors).length === 0;

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setShowValidationErrors(true);
        if (!isFormValid) return;

        const data = new FormData();
        data.append('employee', formData.employee);
        data.append('resignation_reason', formData.resignation_reason);
        if (formData.reason_details?.trim()) {
            data.append('reason_details', formData.reason_details.trim());
        }
        data.append('notice_period_type', formData.notice_period_type);
        if (formData.notice_period_days !== '') {
            data.append('notice_period_days', formData.notice_period_days);
            data.append('standard_notice_period_days', formData.notice_period_days);
            data.append('actual_notice_period_days', formData.notice_period_days);
        }
        if (formData.notice_period_start_date) {
            data.append('notice_period_start_date', formData.notice_period_start_date);
        }
        if (calculatedLastWorkingDay) {
            data.append('last_working_day', calculatedLastWorkingDay);
        }
        if (isPaymentInLieu && formData.payment_in_lieu_amount) {
            data.append('payment_in_lieu_amount', formData.payment_in_lieu_amount);
        }
        if (formData.employee_comments?.trim()) {
            data.append('employee_comments', formData.employee_comments.trim());
        }
        if (formData.resignation_letter) {
            data.append('resignation_letter', formData.resignation_letter);
        }

        onSubmit?.(data);
    };



    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Resignation Request"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={submitting ? 'Creating...' : 'Create Resignation'}
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* 1. Company Context (Read-only / Preselected) */}
                    {companies.length > 0 && (
                        <Col md={12}>
                            <CompanyFilter
                                options={companies}
                                value={preselectedCompany}
                                onChange={() => {}}
                                valueKey="id"
                                labelKey="name"
                                disabled
                            />
                        </Col>
                    )}

                    {/* 2. Employee Dropdown (Async & Searchable) */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Employee <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={employeeField?.options || []}
                                fetchOptions={employeeField?.fetchOptions}
                                value={formData.employee}
                                onChange={(e) => {
                                    handleChange('employee', e.target.value);
                                    handleFilterChange('employee_id', e.target.value);
                                }}
                                placeholder="Search & Select Employee by Name or ID..."
                                name="employee"
                                showIcon={false}
                                isInvalid={showValidationErrors && Boolean(validationErrors.employee)}
                                hasMore={employeeField?.hasMore}
                                nextUrl={employeeField?.nextUrl}
                            />
                            {showValidationErrors && validationErrors.employee && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.employee}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 3. Reason for Resignation (UniversalSearchableDropdown) */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Resignation Reason <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={reasonOptions}
                                value={formData.resignation_reason}
                                onChange={(e) => handleChange('resignation_reason', e.target.value)}
                                placeholder="Select Reason..."
                                name="resignation_reason"
                                showIcon={false}
                                isInvalid={showValidationErrors && Boolean(validationErrors.resignation_reason)}
                            />
                            {showValidationErrors && validationErrors.resignation_reason && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.resignation_reason}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 4. Notice Period Policy */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Notice Period Policy <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={noticePolicyOptions}
                                value={formData.notice_period_type}
                                onChange={(e) => handleChange('notice_period_type', e.target.value)}
                                placeholder="Select Notice Period Policy..."
                                name="notice_period_type"
                                showIcon={false}
                                isClearable={false}
                                isInvalid={showValidationErrors && Boolean(validationErrors.notice_period_type)}
                            />
                            {showValidationErrors && validationErrors.notice_period_type && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.notice_period_type}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 5. Notice Period Start Date */}
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Notice Start Date <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.notice_period_start_date}
                                onChange={(e) => handleChange('notice_period_start_date', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.notice_period_start_date)}
                            />
                            {showValidationErrors && validationErrors.notice_period_start_date && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.notice_period_start_date}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 6. Notice Period Days (Autofilled based on Policy) */}
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Notice Period (Days)</Form.Label>
                            <Form.Control
                                type="number"
                                min="0"
                                max="365"
                                value={formData.notice_period_days}
                                onChange={(e) => handleChange('notice_period_days', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.notice_period_days)}
                            />
                            {showValidationErrors && validationErrors.notice_period_days && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.notice_period_days}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 7. Calculated Last Working Day */}
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Last Working Day</Form.Label>
                            <Form.Control
                                type="text"
                                readOnly
                                disabled
                                className="bg-light text-muted font-monospace fw-medium"
                                value={calculatedLastWorkingDay ? formatDateText(calculatedLastWorkingDay) : '—'}
                            />
                        </Form.Group>
                    </Col>

                    {/* Status change date: the day after the last working day */}
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Becomes Resigned On</Form.Label>
                            <Form.Control
                                type="text"
                                readOnly
                                disabled
                                className="bg-light text-muted font-monospace fw-medium"
                                value={calculatedLastWorkingDay ? formatDateText(exitDateFor(calculatedLastWorkingDay)) : '—'}
                            />
                            <Form.Text className="text-muted fs-11">Employee becomes Resigned from this date.</Form.Text>
                        </Form.Group>
                    </Col>

                    {/* 8. Payment In Lieu Amount (conditional) */}
                    {isPaymentInLieu && (
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label className="fs-13 fw-semibold">
                                    Payment In Lieu Amount (৳) <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="number"
                                    step="0.01"
                                    placeholder="Enter payment in lieu amount..."
                                    value={formData.payment_in_lieu_amount}
                                    onChange={(e) => handleChange('payment_in_lieu_amount', e.target.value)}
                                    isInvalid={showValidationErrors && Boolean(validationErrors.payment_in_lieu_amount)}
                                    required
                                />
                                <div className="text-danger mt-1 small fw-semibold">
                                    {showValidationErrors && validationErrors.payment_in_lieu_amount}
                                </div>
                            </Form.Group>
                        </Col>
                    )}

                    {/* 9. Reason Details */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Reason Details {isOtherReason && <span className="text-danger">*</span>}
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Detailed statement or explanation for resignation..."
                                value={formData.reason_details}
                                onChange={(e) => handleChange('reason_details', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.reason_details)}
                            />
                            {showValidationErrors && validationErrors.reason_details && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.reason_details}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 10. Employee Comments */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Employee Comments</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                placeholder="Handover, transition, or general remarks..."
                                value={formData.employee_comments}
                                onChange={(e) => handleChange('employee_comments', e.target.value)}
                            />
                        </Form.Group>
                    </Col>

                    {/* 11. Resignation Letter File Attachment */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Resignation Letter (Optional)</Form.Label>
                            <Form.Control
                                type="file"
                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                onChange={handleFileChange}
                            />
                            <Form.Text className="text-muted fs-12">
                                Allowed formats: PDF, DOC, DOCX, JPG, PNG (Max: 10MB)
                            </Form.Text>
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default CreateResignationModal;
