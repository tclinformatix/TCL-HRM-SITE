'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Form, Card, Alert, Collapse } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { todayDhaka, inclusiveDayCount } from '@/utils/dhakaDate';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import FileAttachmentList, { FilePreviewModal } from '@/components/ui/FileAttachmentList';
import LeaveBalanceBreakdown from '@/components/leave/LeaveBalanceBreakdown';
import LeaveRequestPreview from '@/components/leave/LeaveRequestPreview';
import { useLeaveRequestPreview } from '@/hooks/useLeaveRequestPreview';
import { useDependencyDropdowns } from '@/hooks/useDependencyDropdowns';
import { leaveManagementApi } from '../utils/leaveManagementApi';
import { guideAnchor } from '@/guidance/anchor';

const CreateLeaveModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
    formErrors = {},
}) => {
    const [formData, setFormData] = useState({
        company: preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''),
        employee: '',
        leave_policy: '',
        leave_start_date: '',
        leave_end_date: '',
        leave_reason: '',
    });

    const [documents, setDocuments] = useState([]);
    const [previewDoc, setPreviewDoc] = useState(null);
    const [eligiblePolicies, setEligiblePolicies] = useState([]);
    const [loadingPolicies, setLoadingPolicies] = useState(false);
    const [showTerms, setShowTerms] = useState(false);

    // Cascading Dropdown Schema for modal
    const dropdownFieldsConfig = useMemo(
        () => ({
            company: {
                value: formData.company || preselectedCompany,
                queryParamKey: 'company_id',
            },
            employee: {
                dependsOn: 'company',
                apiKey: 'employee',
                responseKey: 'employees',
                queryParamKey: 'employee_id',
                pageParam: 'employees_page',
                searchParam: 'employee_search',
                label: 'Employee',
                valueKey: 'employee_id',
                labelKey: (emp) => {
                    const nameParts = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                        .filter(Boolean)
                        .join(' ');
                    return `${nameParts || emp.employee_id} (${emp.employee_id})${
                        emp.employee_designation__title ? ` - ${emp.employee_designation__title}` : ''
                    }`;
                },
            },
        }),
        [formData.company, preselectedCompany]
    );

    const { fields = [] } = useDependencyDropdowns(leaveManagementApi.getUtils, dropdownFieldsConfig, {
        syncUrl: false,
    });

    const employeeField = fields.find((f) => f.name === 'employee' || f.queryParamKey === 'employee_id');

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
            setShowTerms(false);
        }
    }, [show, preselectedCompany, companies]);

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

    // Balance figures for what is currently selected: the policy's own breakdown
    // until both dates exist, then the per-year preview for that exact range.
    const {
        breakdown,
        preview,
        loading: loadingBreakdown,
        hasZeroUsable,
        canSubmit: previewAllowsSubmit,
        leaveDays: previewLeaveDays,
    } = useLeaveRequestPreview({
        show,
        api: leaveManagementApi,
        policyId: formData.leave_policy,
        employeeId: formData.employee,
        startDate: formData.leave_start_date,
        endDate: formData.leave_end_date,
        companyId: formData.company || preselectedCompany,
        requiresEmployee: true,
    });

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

    // Working days from the server once a range exists; a calendar diff until then.
    const calculatedDays = useMemo(() => {
        if (previewLeaveDays !== null) return previewLeaveDays;
        if (!formData.leave_start_date || !formData.leave_end_date) return 0;
        return inclusiveDayCount(formData.leave_start_date, formData.leave_end_date);
    }, [previewLeaveDays, formData.leave_start_date, formData.leave_end_date]);

    // Server verdict, covering every year a cross-year request touches.
    const isExceedingUsable = !previewAllowsSubmit;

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
            hasZeroUsable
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
        (formData.leave_start_date &&
            formData.leave_end_date &&
            formData.leave_end_date < formData.leave_start_date);

    return (
        <>
            <AppModal
                show={show && !previewDoc}
                onHide={onHide}
                title="Create Leave Request"
            guideId="employee-leave-management.create"
            size="lg"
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
                <Col {...guideAnchor('employee-leave-management.create.field.employee')} md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Employee <span className="text-danger">*</span>
                        </Form.Label>
                        <UniversalSearchableDropdown
                            options={employeeField?.options || []}
                            fetchOptions={employeeField?.fetchOptions}
                            hasMore={employeeField?.hasMore}
                            loading={employeeField?.loading}
                            value={formData.employee}
                            valueKey="employee_id"
                            labelKey={(emp) => {
                                if (!emp) return '';
                                const nameParts = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                                    .filter(Boolean)
                                    .join(' ');
                                return `${nameParts || emp.employee_id} (${emp.employee_id})${
                                    emp.employee_designation__title ? ` - ${emp.employee_designation__title}` : ''
                                }`;
                            }}
                            onChange={(e) => {
                                const val = e?.target ? e.target.value : e;
                                setFormData((prev) => ({
                                    ...prev,
                                    employee: val,
                                    leave_policy: '',
                                    leave_start_date: '',
                                    leave_end_date: '',
                                }));
                                setDocuments([]);
                            }}
                            placeholder="Search & Select Employee"
                            disabled={!formData.company || employeeField?.disabled || submitting}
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
                <Col {...guideAnchor('employee-leave-management.create.field.leave_policy')} md={12}>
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
                    <Col {...guideAnchor('employee-leave-management.create.field.preview')} md={12}>
                        <Card className="border bg-light mb-0 shadow-none">
                            <Card.Body className="p-3">
                                {/* Balance for the dates chosen, per year they fall in */}
                                {preview ? (
                                    <LeaveRequestPreview
                                        preview={preview}
                                        loading={loadingBreakdown}
                                        loadingText="Checking the employee's leave balance for these dates..."
                                        subjectLabel="This employee"
                                    />
                                ) : (
                                    <LeaveBalanceBreakdown
                                        breakdown={breakdown}
                                        loading={loadingBreakdown}
                                        loadingText="Fetching employee leave balance breakdown..."
                                    />
                                )}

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
                <Col {...guideAnchor('employee-leave-management.create.field.leave_start_date')} md={6}>
                    <UniversalDatePicker
                        label="Start Date"
                        required
                        value={formData.leave_start_date}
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
                <Col {...guideAnchor('employee-leave-management.create.field.leave_end_date')} md={6}>
                    <UniversalDatePicker
                        label="End Date"
                        required
                        value={formData.leave_end_date}
                        min={formData.leave_start_date || undefined}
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

                {/* Calculated Duration Indicator. The per-year ledger above already
                    explains any shortfall, including which year is short. */}
                {calculatedDays > 0 && (
                    <Col {...guideAnchor('employee-leave-management.create.field.duration')} md={12}>
                        <div
                            className={`d-flex align-items-center justify-content-between p-2 px-3 rounded border ${isExceedingUsable
                                ? 'bg-danger-subtle border-danger-subtle text-danger'
                                : 'bg-primary-subtle border-primary-subtle text-primary'
                                }`}
                        >
                            <span className="fs-13 fw-medium d-flex align-items-center gap-2">
                                <IconifyIcon
                                    icon={isExceedingUsable ? 'solar:danger-triangle-bold' : 'solar:calendar-broken'}
                                    className="fs-16"
                                />
                                {isExceedingUsable ? 'Requested duration cannot be booked' : 'Requested duration'}
                                {previewLeaveDays !== null && (
                                    <span className="fs-12 ms-1 opacity-75">(working days)</span>
                                )}
                            </span>
                            <span className="fs-14 fw-bold">
                                {calculatedDays} {calculatedDays === 1 ? 'Day' : 'Days'}
                            </span>
                        </div>
                    </Col>
                )}

                {/* Reason Textarea */}
                <Col {...guideAnchor('employee-leave-management.create.field.leave_reason')} md={12}>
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
                    <Col {...guideAnchor('employee-leave-management.create.field.documents')} md={12}>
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
                                <FileAttachmentList
                                    files={documents}
                                    onRemove={handleRemoveFile}
                                    onPreview={setPreviewDoc}
                                    className="mt-2"
                                />
                            )}
                        </Form.Group>
                    </Col>
                )}
            </Row>
        </AppModal>

        <FilePreviewModal
            show={!!previewDoc}
            file={previewDoc}
            onHide={() => setPreviewDoc(null)}
        />
    </>
    );
};

export default CreateLeaveModal;
