'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Form, Card, Alert, Collapse } from 'react-bootstrap';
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
        company: preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''),
        employee: '',
        leave_policy: '',
        leave_start_date: '',
        leave_end_date: '',
        leave_reason: '',
    });

    const [documents, setDocuments] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [initialLoading, setInitialLoading] = useState(false);
    const [eligiblePolicies, setEligiblePolicies] = useState([]);
    const [loadingPolicies, setLoadingPolicies] = useState(false);
    const [breakdown, setBreakdown] = useState(null);
    const [loadingBreakdown, setLoadingBreakdown] = useState(false);
    const [showTerms, setShowTerms] = useState(false);

    // Reset when modal opens or hides
    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''),
                employee: '',
                leave_policy: '',
                leave_start_date: '',
                leave_end_date: '',
                leave_reason: '',
            });
            setDocuments([]);
            setEligiblePolicies([]);
            setBreakdown(null);
            setShowTerms(false);
            setInitialLoading(true);
        } else {
            setInitialLoading(false);
        }
    }, [show, preselectedCompany, companies]);

    // Fetch employee options
    const fetchEmployees = useCallback(async (search = '', page = 1) => {
        const comp = formData.company || preselectedCompany;
        if (!comp) {
            setEmployees([]);
            setInitialLoading(false);
            return;
        }
        setLoadingEmployees(true);
        try {
            const res = await leaveManagementApi.getUtils({
                company_id: comp,
                employee: 'true',
                employee_search: search || undefined,
                employees_page: page,
            });
            const results = res?.employees?.results || res?.employees || [];
            setEmployees(Array.isArray(results) ? results : []);
        } catch (err) {
            console.error('Failed to load employees:', err);
            setEmployees([]);
        } finally {
            setLoadingEmployees(false);
            setInitialLoading(false);
        }
    }, [formData.company, preselectedCompany]);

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
            setBreakdown(null);
        }
    }, [show, formData.employee, formData.company, preselectedCompany, fetchEligiblePolicies]);

    // Fetch leave policy breakdown when policy and employee are selected
    const fetchBreakdown = useCallback(async (policyId, employeeId, companyId) => {
        if (!policyId || !employeeId) {
            setBreakdown(null);
            return;
        }
        setLoadingBreakdown(true);
        try {
            const res = await leaveManagementApi.getLeavePolicyBreakdown({
                leave_policy_id: policyId,
                employee_id: employeeId,
                company_id: companyId || undefined,
            });
            setBreakdown(res || null);
        } catch (err) {
            console.error('Failed to load leave policy breakdown:', err);
            setBreakdown(null);
        } finally {
            setLoadingBreakdown(false);
        }
    }, []);

    useEffect(() => {
        if (show && formData.leave_policy && formData.employee) {
            fetchBreakdown(
                formData.leave_policy,
                formData.employee,
                formData.company || preselectedCompany
            );
        } else {
            setBreakdown(null);
        }
    }, [show, formData.leave_policy, formData.employee, formData.company, preselectedCompany, fetchBreakdown]);

    // Options for employee dropdown
    const employeeOptions = useMemo(() => {
        return employees.map((emp) => {
            const nameParts = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                .filter(Boolean)
                .join(' ');
            return {
                value: emp.employee_id,
                label: `${nameParts || emp.employee_id} (${emp.employee_id})${
                    emp.employee_designation__title ? ` - ${emp.employee_designation__title}` : ''
                }`,
                ...emp,
            };
        });
    }, [employees]);

    // Options for leave policy dropdown
    const policyOptions = useMemo(() => {
        return eligiblePolicies.map((p) => ({
            value: String(p.id),
            label: p.leave_type,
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

    // Usable balance validation calculations
    const usableDays = breakdown?.usable_leave_days;
    const hasUsableLimit = typeof usableDays === 'number';
    const isExceedingUsable = hasUsableLimit && calculatedDays > usableDays;
    const hasZeroUsable = hasUsableLimit && usableDays <= 0;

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
            isExceedingUsable ||
            hasZeroUsable ||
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
        isExceedingUsable ||
        hasZeroUsable ||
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
            loading={initialLoading || (show && employees.length === 0 && loadingEmployees)}
            loadingMessage="Loading employees..."
            onSubmit={handleFormSubmit}
            submitLabel="Create Leave Request"
            submitIcon="solar:plain-2-broken"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                {/* Company Context */}
                {companies.length > 0 && (
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={formData.company}
                            disabled={true}
                            valueKey="id"
                            labelKey="name"
                        />
                    </Col>
                )}

                {/* Employee Selection */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Employee <span className="text-danger">*</span>
                        </Form.Label>
                        <UniversalSearchableDropdown
                            options={employeeOptions}
                            value={formData.employee}
                            onChange={(e) => {
                                const val = e.target.value;
                                setFormData((prev) => ({
                                    ...prev,
                                    employee: val,
                                    leave_policy: '',
                                    leave_start_date: '',
                                    leave_end_date: '',
                                }));
                                setDocuments([]);
                                setBreakdown(null);
                            }}
                            placeholder={loadingEmployees ? 'Loading employees...' : 'Search & Select Employee'}
                            disabled={loadingEmployees}
                            showIcon={false}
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

                {/* Leave Policy Selection */}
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

                {/* Policy Details & Balance Breakdown Preview */}
                {selectedPolicy && (
                    <Col md={12}>
                        <Card className="border bg-light mb-0 shadow-none">
                            <Card.Body className="p-3">
                                {/* Leave Balance Breakdown Grid */}
                                {loadingBreakdown ? (
                                    <div className="d-flex align-items-center gap-2 py-2 text-muted fs-12">
                                        <span className="spinner-border spinner-border-sm" role="status" />
                                        <span>Fetching employee leave balance breakdown...</span>
                                    </div>
                                ) : breakdown ? (
                                    <Row className="g-2">
                                        <Col xs={12} sm={4}>
                                            <div className="p-2 rounded bg-white border text-center">
                                                <div className="text-muted fs-11 text-uppercase fw-semibold">Current Balance</div>
                                                <div className="fs-15 fw-bold text-primary mt-0.5">
                                                    {breakdown.current_leave_balance ?? '—'} <span className="fs-11 fw-normal text-muted">Days</span>
                                                </div>
                                            </div>
                                        </Col>
                                        <Col xs={12} sm={4}>
                                            <div className="p-2 rounded bg-white border text-center">
                                                <div className="text-muted fs-11 text-uppercase fw-semibold">Pending Approval</div>
                                                <div className="fs-15 fw-bold text-warning mt-0.5">
                                                    {breakdown.pending_leave_days ?? '0'} <span className="fs-11 fw-normal text-muted">Days</span>
                                                </div>
                                            </div>
                                        </Col>
                                        <Col xs={12} sm={4}>
                                            <div className={`p-2 rounded border text-center ${breakdown.usable_leave_days > 0 ? 'bg-success-subtle border-success-subtle text-success' : 'bg-danger-subtle border-danger-subtle text-danger'}`}>
                                                <div className="fs-11 text-uppercase fw-bold">Usable Balance</div>
                                                <div className="fs-15 fw-bold mt-0.5">
                                                    {breakdown.usable_leave_days ?? '0'} <span className="fs-11 fw-normal">Days</span>
                                                </div>
                                            </div>
                                        </Col>
                                    </Row>
                                ) : null}

                                {/* Optional Policy Terms Toggle */}
                                {selectedPolicy.terms_and_conditions && (
                                    <div className="d-flex justify-content-end mt-2 pt-1">
                                        <button
                                            type="button"
                                            className="btn btn-link btn-sm p-0 text-primary text-decoration-none d-flex align-items-center gap-1 fs-12 fw-medium"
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
                                    </div>
                                )}

                                {hasZeroUsable && !loadingBreakdown && (
                                    <Alert variant="danger" className="py-2 px-3 mt-2 mb-0 fs-12 border-0 bg-danger-subtle text-danger d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0" />
                                        <span>
                                            This employee currently has <strong>0 usable leave days</strong> available for this leave policy ({breakdown.pending_leave_days || 0} days are pending approval).
                                        </span>
                                    </Alert>
                                )}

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
                        disabled={!formData.leave_policy || loadingBreakdown || hasZeroUsable}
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
                        disabled={!formData.leave_policy || !formData.leave_start_date || loadingBreakdown || hasZeroUsable}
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
                        {isExceedingUsable ? (
                            <div className="p-3 rounded bg-danger-subtle border border-danger-subtle text-danger">
                                <div className="d-flex align-items-center justify-content-between">
                                    <span className="fs-13 fw-semibold d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:danger-triangle-bold" className="fs-16" />
                                        Requested Duration Exceeds Usable Balance:
                                    </span>
                                    <span className="fs-14 fw-bold">
                                        {calculatedDays} {calculatedDays === 1 ? 'Day' : 'Days'}
                                    </span>
                                </div>
                                <div className="fs-12 mt-1">
                                    The employee can request at most <strong>{usableDays} {usableDays === 1 ? 'day' : 'days'}</strong> for this leave type ({breakdown?.pending_leave_days || 0} days currently pending approval).
                                </div>
                            </div>
                        ) : (
                            <div className="d-flex align-items-center justify-content-between p-2 px-3 rounded bg-primary-subtle border border-primary-subtle text-primary">
                                <span className="fs-13 fw-medium d-flex align-items-center gap-2">
                                    <IconifyIcon icon="solar:calendar-broken" className="fs-16" />
                                    Requested Duration:
                                    {hasUsableLimit && (
                                        <span className="text-muted fs-12 ms-1">
                                            (Remaining after request: {usableDays - calculatedDays} {usableDays - calculatedDays === 1 ? 'day' : 'days'})
                                        </span>
                                    )}
                                </span>
                                <span className="fs-14 fw-bold">
                                    {calculatedDays} {calculatedDays === 1 ? 'Day' : 'Days'}
                                </span>
                            </div>
                        )}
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
                            disabled={!formData.leave_policy || loadingBreakdown || hasZeroUsable}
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

                {/* Document Upload if allowed by policy */}
                {selectedPolicy?.allow_document_upload && (
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold d-flex align-items-center justify-content-between">
                                <span>Attach Supporting Documents</span>
                                <small className="text-muted">PDF, PNG, JPG, DOC (Max 5MB)</small>
                            </Form.Label>
                            <Form.Control
                                type="file"
                                multiple
                                disabled={!formData.leave_policy || loadingBreakdown || hasZeroUsable}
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
