'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Form, Card, Badge, Collapse } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { leaveManagementApi } from '../utils/leaveManagementApi';

const CreateLeaveModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
    formErrors = {},
}) => {
    const today = new Date().toISOString().split('T')[0];

    const [formData, setFormData] = useState({
        company: '',
        employee: '',
        leave_policy: '',
        leave_start_date: '',
        leave_end_date: '',
        leave_reason: '',
    });

    const [documents, setDocuments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [employeesLoading, setEmployeesLoading] = useState(false);
    const [eligiblePolicies, setEligiblePolicies] = useState([]);
    const [loadingPolicies, setLoadingPolicies] = useState(false);
    const [showTerms, setShowTerms] = useState(false);

    // Reset state on modal open/close
    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || '',
                employee: '',
                leave_policy: '',
                leave_start_date: '',
                leave_end_date: '',
                leave_reason: '',
            });
            setDocuments([]);
            setEligiblePolicies([]);
            setShowTerms(false);
        }
    }, [show, preselectedCompany]);

    // Initial Employee options loader when company changes
    const fetchEmployees = useCallback(async (search = '', page = 1, nextUrl = null) => {
        const companyId = formData.company || preselectedCompany;
        if (!companyId) return { results: [], next: null };

        setEmployeesLoading(true);
        try {
            let res;
            if (nextUrl) {
                const urlObj = new URL(nextUrl, typeof window !== 'undefined' ? window.location.origin : undefined);
                const params = {};
                urlObj.searchParams.forEach((val, k) => {
                    params[k] = val;
                });
                res = await leaveManagementApi.getUtils(params);
            } else {
                res = await leaveManagementApi.getUtils({
                    employee: 'true',
                    company_id: companyId,
                    employee_search: search || undefined,
                    employees_page: page,
                });
            }

            const rawList = res?.employees?.results || res?.employees || [];
            const mapped = rawList.map((emp) => {
                const nameParts = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ');
                const label = `${nameParts || emp.employee_id} (${emp.employee_id}) - ${emp.employee_designation__title || 'Staff'}`;
                return {
                    value: emp.employee_id,
                    label,
                    raw: emp,
                };
            });

            if (page === 1 && !nextUrl) {
                setEmployees(mapped);
            } else {
                setEmployees((prev) => {
                    const existingVals = new Set(prev.map((e) => e.value));
                    return [...prev, ...mapped.filter((m) => !existingVals.has(m.value))];
                });
            }

            return {
                results: mapped,
                next: res?.employees?.next || null,
            };
        } catch (err) {
            console.error('Failed to fetch employees:', err);
            return { results: [], next: null };
        } finally {
            setEmployeesLoading(false);
        }
    }, [formData.company, preselectedCompany]);

    // Auto-fetch employees on open
    useEffect(() => {
        if (show && (formData.company || preselectedCompany)) {
            fetchEmployees('', 1);
        }
    }, [show, formData.company, preselectedCompany, fetchEmployees]);

    // Fetch eligible leave policies when employee changes
    const fetchEligiblePolicies = useCallback(async (employeeId, companyId) => {
        if (!employeeId) {
            setEligiblePolicies([]);
            return;
        }
        setLoadingPolicies(true);
        try {
            const res = await leaveManagementApi.getEligibleLeavePolicies({
                company_id: companyId || undefined,
                employee_id: employeeId,
            });
            const policyResults = res?.leave?.results || res?.leave || [];
            setEligiblePolicies(Array.isArray(policyResults) ? policyResults : []);
        } catch (err) {
            console.error('Failed to load eligible leave policies:', err);
            setEligiblePolicies([]);
        } finally {
            setLoadingPolicies(false);
        }
    }, []);

    useEffect(() => {
        if (show && formData.employee) {
            fetchEligiblePolicies(formData.employee, formData.company || preselectedCompany);
        } else {
            setEligiblePolicies([]);
        }
    }, [show, formData.employee, formData.company, preselectedCompany, fetchEligiblePolicies]);

    // Options for leave policy dropdown
    const policyOptions = useMemo(() => {
        return eligiblePolicies.map((p) => ({
            value: String(p.id),
            label: `${p.leave_type} (${p.leave_days_per_year ?? 0} Days/Year)`,
            ...p,
        }));
    }, [eligiblePolicies]);

    // Selected policy object
    const selectedPolicy = useMemo(() => {
        if (!formData.leave_policy) return null;
        return eligiblePolicies.find((p) => String(p.id) === String(formData.leave_policy)) || null;
    }, [eligiblePolicies, formData.leave_policy]);

    // Calculate duration in days
    const calculatedDays = useMemo(() => {
        if (!formData.leave_start_date || !formData.leave_end_date) return 0;
        const start = new Date(formData.leave_start_date);
        const end = new Date(formData.leave_end_date);
        if (end < start) return 0;
        const diffTime = Math.abs(end - start);
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    }, [formData.leave_start_date, formData.leave_end_date]);

    // Validate past dates constraint
    const isPastDateInvalid =
        !selectedPolicy?.allow_previous_date &&
        formData.leave_start_date &&
        formData.leave_start_date < today;

    // Handle file attachments
    const handleFileChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            const newFiles = Array.from(e.target.files);
            setDocuments((prev) => [...prev, ...newFiles]);
        }
    };

    const handleRemoveFile = (index) => {
        setDocuments((prev) => prev.filter((_, i) => i !== index));
    };

    const handleFormSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        if (
            !formData.employee ||
            !formData.leave_policy ||
            !formData.leave_start_date ||
            !formData.leave_end_date ||
            !formData.leave_reason.trim() ||
            isPastDateInvalid
        ) {
            return;
        }

        if (selectedPolicy?.allow_document_upload && documents.length > 0) {
            const payload = new FormData();
            payload.append('employee', formData.employee);
            payload.append('leave_policy', formData.leave_policy);
            payload.append('leave_start_date', formData.leave_start_date);
            payload.append('leave_end_date', formData.leave_end_date);
            payload.append('leave_reason', formData.leave_reason);
            documents.forEach((file) => {
                payload.append('documents', file);
            });
            onSubmit(payload);
        } else {
            const payload = {
                employee: formData.employee,
                leave_policy: Number(formData.leave_policy),
                leave_start_date: formData.leave_start_date,
                leave_end_date: formData.leave_end_date,
                leave_reason: formData.leave_reason,
                documents: [],
            };
            onSubmit(payload);
        }
    };

    const isSubmitDisabled =
        submitting ||
        !formData.employee ||
        !formData.leave_policy ||
        !formData.leave_start_date ||
        !formData.leave_end_date ||
        !formData.leave_reason.trim() ||
        isPastDateInvalid ||
        (formData.leave_start_date &&
            formData.leave_end_date &&
            formData.leave_end_date < formData.leave_start_date);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Leave Request"
            size="lg"
            onSubmit={handleFormSubmit}
            submitLabel="Create Leave Request"
            submitIcon="solar:plain-2-broken"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                {/* Company Selector */}
                {companies.length > 0 && (
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={formData.company}
                            onChange={(e) => {
                                const newCompany = e.target.value;
                                setFormData((prev) => ({
                                    ...prev,
                                    company: newCompany,
                                    employee: '',
                                    leave_policy: '',
                                }));
                                setEligiblePolicies([]);
                            }}
                            valueKey="id"
                            labelKey="name"
                        />
                    </Col>
                )}

                {/* Employee Selector */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Employee <span className="text-danger">*</span>
                        </Form.Label>
                        <UniversalSearchableDropdown
                            options={employees}
                            fetchOptions={fetchEmployees}
                            value={formData.employee}
                            onChange={(e) => {
                                const selectedEmpId = e.target.value;
                                setFormData((prev) => ({
                                    ...prev,
                                    employee: selectedEmpId,
                                    leave_policy: '',
                                    leave_start_date: '',
                                    leave_end_date: '',
                                }));
                                setDocuments([]);
                            }}
                            placeholder={employeesLoading ? 'Loading employees...' : 'Select Employee'}
                            disabled={!formData.company || employeesLoading}
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                            isInvalid={!!formErrors.employee}
                        />
                        {formErrors.employee && (
                            <div className="text-danger mt-1 small fw-semibold">
                                {Array.isArray(formErrors.employee)
                                    ? formErrors.employee.join(', ')
                                    : formErrors.employee}
                            </div>
                        )}
                    </Form.Group>
                </Col>

                {/* Eligible Leave Policy Selector */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Eligible Leave Policy <span className="text-danger">*</span>
                        </Form.Label>
                        <UniversalSearchableDropdown
                            options={policyOptions}
                            value={formData.leave_policy}
                            onChange={(e) => {
                                const val = e.target.value;
                                setFormData((prev) => ({
                                    ...prev,
                                    leave_policy: val,
                                    leave_start_date: '',
                                    leave_end_date: '',
                                }));
                                setDocuments([]);
                            }}
                            placeholder={
                                !formData.employee
                                    ? 'Select an employee first'
                                    : loadingPolicies
                                    ? 'Loading eligible policies...'
                                    : 'Select Eligible Leave Policy'
                            }
                            disabled={!formData.employee || loadingPolicies}
                            showIcon={false}
                            isInvalid={!!formErrors.leave_policy}
                        />
                        {formErrors.leave_policy && (
                            <div className="text-danger mt-1 small fw-semibold">
                                {Array.isArray(formErrors.leave_policy)
                                    ? formErrors.leave_policy.join(', ')
                                    : formErrors.leave_policy}
                            </div>
                        )}
                    </Form.Group>
                </Col>

                {/* Policy Rules & Terms Card */}
                {selectedPolicy && (
                    <Col md={12}>
                        <Card className="border bg-light mb-0 shadow-none">
                            <Card.Body className="p-3">
                                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                                    <div className="d-flex align-items-center gap-2 flex-wrap">
                                        <Badge bg="info-subtle" text="info" className="border border-info-subtle px-2 py-1 fs-12">
                                            {selectedPolicy.leave_days_per_year ?? 0} Days / Year Quota
                                        </Badge>

                                        {selectedPolicy.allow_document_upload && (
                                            <Badge bg="warning-subtle" text="warning" className="border border-warning-subtle px-2 py-1 fs-12">
                                                Document Required
                                            </Badge>
                                        )}

                                        <Badge
                                            bg={selectedPolicy.allow_previous_date ? 'success-subtle' : 'secondary-subtle'}
                                            text={selectedPolicy.allow_previous_date ? 'success' : 'secondary'}
                                            className="border px-2 py-1 fs-12"
                                        >
                                            {selectedPolicy.allow_previous_date ? 'Past Dates Allowed' : 'No Past Dates'}
                                        </Badge>
                                    </div>

                                    {selectedPolicy.terms_and_conditions && (
                                        <button
                                            type="button"
                                            className="btn btn-link btn-sm p-0 text-primary text-decoration-none d-flex align-items-center gap-1 ms-auto fs-12 fw-medium"
                                            onClick={() => setShowTerms((prev) => !prev)}
                                        >
                                            <IconifyIcon
                                                icon="solar:alt-arrow-down-broken"
                                                className="fs-14"
                                                style={{
                                                    transform: showTerms ? 'rotate(180deg)' : 'rotate(0deg)',
                                                    transition: 'transform 0.25s ease',
                                                }}
                                            />
                                            {showTerms ? 'Hide Policy Terms' : 'View Policy Terms'}
                                        </button>
                                    )}
                                </div>

                                <Collapse in={showTerms}>
                                    <div>
                                        {selectedPolicy.terms_and_conditions && (
                                            <div className="mt-2 pt-2 border-top fs-12 text-muted" style={{ whiteSpace: 'pre-line' }}>
                                                {selectedPolicy.terms_and_conditions}
                                            </div>
                                        )}
                                    </div>
                                </Collapse>
                            </Card.Body>
                        </Card>
                    </Col>
                )}

                {/* Start Date */}
                <Col md={6}>
                    <UniversalDatePicker
                        label="Start Date"
                        required
                        value={formData.leave_start_date}
                        min={selectedPolicy?.allow_previous_date ? undefined : today}
                        disabled={!formData.leave_policy}
                        onChange={(e) => {
                            const newStart = e.target.value;
                            setFormData((prev) => ({
                                ...prev,
                                leave_start_date: newStart,
                                leave_end_date:
                                    prev.leave_end_date && prev.leave_end_date < newStart
                                        ? newStart
                                        : prev.leave_end_date,
                            }));
                        }}
                        isInvalid={!!formErrors.leave_start_date}
                    />
                    {formErrors.leave_start_date && (
                        <div className="text-danger mt-1 small fw-semibold">
                            {Array.isArray(formErrors.leave_start_date)
                                ? formErrors.leave_start_date.join(', ')
                                : formErrors.leave_start_date}
                        </div>
                    )}
                </Col>

                {/* End Date */}
                <Col md={6}>
                    <UniversalDatePicker
                        label="End Date"
                        required
                        value={formData.leave_end_date}
                        min={formData.leave_start_date || (selectedPolicy?.allow_previous_date ? undefined : today)}
                        disabled={!formData.leave_policy || !formData.leave_start_date}
                        onChange={(e) => setFormData((prev) => ({ ...prev, leave_end_date: e.target.value }))}
                        isInvalid={!!formErrors.leave_end_date}
                    />
                    {formErrors.leave_end_date && (
                        <div className="text-danger mt-1 small fw-semibold">
                            {Array.isArray(formErrors.leave_end_date)
                                ? formErrors.leave_end_date.join(', ')
                                : formErrors.leave_end_date}
                        </div>
                    )}
                </Col>

                {/* Calculated Duration Indicator */}
                {calculatedDays > 0 && (
                    <Col md={12}>
                        <div className="d-flex align-items-center justify-content-between p-2 px-3 rounded bg-primary-subtle border border-primary-subtle text-primary">
                            <span className="fs-13 fw-medium d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:calendar-broken" className="fs-16" />
                                Requested Duration:
                            </span>
                            <span className="fs-14 fw-bold">
                                {calculatedDays} {calculatedDays === 1 ? 'Day' : 'Days'}
                            </span>
                        </div>
                    </Col>
                )}

                {/* Reason Textarea */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Reason for Leave <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder={!formData.leave_policy ? "Select a leave policy first..." : "Provide clear justification for this leave request..."}
                            value={formData.leave_reason}
                            disabled={!formData.leave_policy}
                            onChange={(e) => setFormData((prev) => ({ ...prev, leave_reason: e.target.value }))}
                            isInvalid={!!formErrors.leave_reason}
                            required
                        />
                        {formErrors.leave_reason && (
                            <Form.Control.Feedback type="invalid">
                                {Array.isArray(formErrors.leave_reason)
                                    ? formErrors.leave_reason.join(', ')
                                    : formErrors.leave_reason}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                </Col>

                {/* Document Upload if allowed */}
                {selectedPolicy?.allow_document_upload && (
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold d-flex align-items-center justify-content-between">
                                <span>Supporting Documents</span>
                                <small className="text-muted">PDF, PNG, JPG, DOC (Max 5MB)</small>
                            </Form.Label>
                            <Form.Control
                                type="file"
                                multiple
                                disabled={!formData.leave_policy}
                                onChange={handleFileChange}
                                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                            />

                            {documents.length > 0 && (
                                <div className="mt-2 d-flex flex-column gap-1">
                                    {documents.map((file, idx) => (
                                        <div
                                            key={idx}
                                            className="d-flex align-items-center justify-content-between p-2 rounded bg-light border fs-12"
                                        >
                                            <span className="text-truncate me-2 d-flex align-items-center gap-2">
                                                <IconifyIcon icon="solar:document-text-broken" className="fs-16 text-primary flex-shrink-0" />
                                                {file.name} ({(file.size / 1024).toFixed(1)} KB)
                                            </span>
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-link text-danger p-0 border-0"
                                                onClick={() => handleRemoveFile(idx)}
                                                title="Remove file"
                                            >
                                                <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Form.Group>
                    </Col>
                )}
            </Row>
        </AppModal>
    );
};

export default CreateLeaveModal;
