'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Form, Alert, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { formatCurrency } from '@/utils/numberFormatter';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { hrEncashmentApi } from '../utils/hrEncashmentApi';
import { guideAnchor } from '@/guidance/anchor';

const CreateHREncashmentModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [selectedCompany, setSelectedCompany] = useState(
        preselectedCompany || (companies[0]?.id ? String(companies[0].id) : '')
    );
    const [selectedEmployee, setSelectedEmployee] = useState('');
    const [formData, setFormData] = useState({
        number_of_days_requested: 1,
        employee_comments: '',
    });

    const [encashable, setEncashable] = useState(null);
    const [encashableLoading, setEncashableLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        if (show) {
            const comp = preselectedCompany || (companies[0]?.id ? String(companies[0].id) : '');
            setSelectedCompany(comp);
            setSelectedEmployee('');
            setFormData({
                number_of_days_requested: 1,
                employee_comments: '',
            });
            setEncashable(null);
            setErrorMsg('');
        }
    }, [show, preselectedCompany, companies]);

    // Setup cascading dependency dropdown for employee selection
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: selectedCompany,
                queryParamKey: 'company_id',
            },
            employee: {
                value: selectedEmployee,
                dependsOn: 'company',
                apiKey: 'employee',
                queryParamKey: 'employee_id',
                responseKey: 'employees',
                searchParam: 'employee_search',
                pageParam: 'employees_page',
                label: 'Employee',
                valueKey: 'employee_id',
                labelKey: (emp) => {
                    const nameParts = [
                        emp.employee_first_name,
                        emp.employee_middle_name,
                        emp.employee_last_name,
                    ].filter(Boolean);
                    const name = nameParts.length ? nameParts.join(' ') : emp.employee_id;
                    return `${name} (${emp.employee_id})`;
                },
            },
        }),
        [selectedCompany, selectedEmployee]
    );

    const { fields } = useDependencyDropdowns(
        hrEncashmentApi.getUtils,
        dropdownConfig,
        { syncUrl: false }
    );

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');

    // Fetch employee's encashable metrics whenever selectedEmployee changes
    const loadEmployeeEncashable = useCallback(
        async (empId, compId) => {
            const activeCompany = compId || selectedCompany;
            if (!activeCompany || !empId) {
                setEncashable(null);
                return;
            }
            setEncashableLoading(true);
            setErrorMsg('');
            try {
                const res = await hrEncashmentApi.getEncashable({
                    company_id: activeCompany,
                    employee_id: empId,
                });
                const enc = res?.encashable || null;
                setEncashable(enc);

                if (enc) {
                    const max = enc.max_encashable_days ?? 0;
                    const canEncash =
                        enc.can_encash !== false &&
                        !enc.open_request_id &&
                        (enc.requests_remaining === undefined || enc.requests_remaining > 0) &&
                        max > 0;
                    setFormData((prev) => ({
                        ...prev,
                        number_of_days_requested: canEncash ? 1 : 0,
                    }));
                }
            } catch (err) {
                console.error('[CreateHREncashmentModal] Failed to fetch encashable metrics:', err);
                setEncashable(null);
            } finally {
                setEncashableLoading(false);
            }
        },
        [selectedCompany]
    );

    const handleEmployeeChange = (e) => {
        const empId = e?.target?.value || '';
        setSelectedEmployee(empId);
        setErrorMsg('');
        loadEmployeeEncashable(empId, selectedCompany);
    };

    const maxDays = encashable?.max_encashable_days ?? 0;
    const salaryPerDay = encashable?.salary_per_day ?? 0;

    const policyErrorMsg = useMemo(() => {
        if (!encashable) return '';
        if (encashable.open_request_id) {
            return `Employee already has an active encashment request in progress (#${encashable.open_request_id}).`;
        }
        if (encashable.requests_remaining !== undefined && encashable.requests_remaining <= 0) {
            return 'Employee has reached the maximum allowed encashment requests for this year.';
        }
        if (encashable.can_encash === false) {
            return encashable.reasons && encashable.reasons.length > 0
                ? encashable.reasons.join(' ')
                : 'Employee is not eligible for leave encashment under current policy.';
        }
        if (maxDays <= 0) {
            return 'Not enough earned leave balance to encash under the company policy.';
        }
        return '';
    }, [encashable, maxDays]);

    const isIneligible = Boolean(encashable && policyErrorMsg);

    const estimatedAmount = useMemo(() => {
        if (isIneligible) return 0;
        const days = Number(formData.number_of_days_requested) || 0;
        return days * salaryPerDay;
    }, [isIneligible, formData.number_of_days_requested, salaryPerDay]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setErrorMsg('');

        if (!selectedEmployee) {
            setErrorMsg('Please select an employee.');
            return;
        }

        if (isIneligible) {
            setErrorMsg(policyErrorMsg || 'Employee is not eligible for leave encashment.');
            return;
        }

        const days = Number(formData.number_of_days_requested);
        if (!days || days <= 0) {
            setErrorMsg('Please specify a valid number of days (at least 1).');
            return;
        }

        if (maxDays > 0 && days > maxDays) {
            setErrorMsg(`Requested days cannot exceed the maximum encashable limit (${maxDays} days).`);
            return;
        }

        onSubmit({
            employee: selectedEmployee,
            number_of_days_requested: days,
            employee_comments: formData.employee_comments.trim(),
        });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Employee Encashment Request"
            guideId="hr-encashment.create"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Request"
            submitting={submitting}
            submitDisabled={
                submitting ||
                !selectedEmployee ||
                encashableLoading ||
                isIneligible ||
                !formData.number_of_days_requested ||
                Number(formData.number_of_days_requested) <= 0 ||
                (maxDays > 0 && Number(formData.number_of_days_requested) > maxDays)
            }
        >
            <Row className="g-3">
                {/* 1. Company Selection */}
                {companies.length > 0 && (
                    <Col md={6}>
                        <CompanyFilter
                            options={companies}
                            value={selectedCompany}
                            onChange={(e) => {
                                setSelectedCompany(e.target.value);
                                setSelectedEmployee('');
                                setEncashable(null);
                                setErrorMsg('');
                            }}
                            valueKey="id"
                            labelKey="name"
                            disabled={Boolean(preselectedCompany)}
                            placeholder="Select Company"
                        />
                    </Col>
                )}

                {/* 2. Employee Selection */}
                <Col {...guideAnchor('hr-encashment.create.field.employee')} md={companies.length > 0 ? 6 : 12}>
                    <UniversalSearchableDropdown
                        label="Select Employee"
                        options={employeeField?.options || []}
                        fetchOptions={employeeField?.fetchOptions}
                        value={selectedEmployee}
                        onChange={handleEmployeeChange}
                        placeholder={selectedCompany ? 'Search employee by name or ID...' : 'Select company first'}
                        disabled={employeeField?.disabled || !selectedCompany || encashableLoading}
                        required
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                        hasMore={employeeField?.hasMore}
                        nextUrl={employeeField?.nextUrl}
                        loading={employeeField?.loading}
                    />
                </Col>

                {/* Encashable Loading State */}
                {encashableLoading && (
                    <Col xs={12}>
                        <div className="p-3 rounded-2 bg-light border text-center text-muted fs-12">
                            <Spinner animation="border" size="sm" className="me-2" />
                            Calculating employee earned leave balance and encashment eligibility...
                        </div>
                    </Col>
                )}

                {/* Encashable Policy & Balance Info */}
                {!encashableLoading && encashable && (
                    <Col {...guideAnchor('hr-encashment.create.field.policy_summary')} xs={12}>
                        <div className="p-3 rounded-2 bg-light border">
                            <div className="d-flex align-items-center justify-content-between mb-2">
                                <span className="fs-12 fw-semibold text-muted text-uppercase">
                                    Employee Encashment Policy & Balances ({encashable.year})
                                </span>
                                {encashable.can_encash ? (
                                    <span className="badge bg-success-subtle text-success border border-success-subtle fs-11">
                                        Eligible
                                    </span>
                                ) : (
                                    <span className="badge bg-warning-subtle text-warning border border-warning-subtle fs-11">
                                        Policy Restricted
                                    </span>
                                )}
                            </div>

                            <Row className="g-2 text-center text-sm-start">
                                <Col xs={6} sm={3}>
                                    <span className="text-muted fs-11 d-block">Earned Leave Balance</span>
                                    <strong className="fs-13 font-monospace">{encashable.usable_balance ?? 0} Days</strong>
                                </Col>
                                <Col xs={6} sm={3}>
                                    <span className="text-muted fs-11 d-block">Max Encashable</span>
                                    <strong className="fs-13 font-monospace text-primary">{encashable.max_encashable_days ?? 0} Days</strong>
                                </Col>
                                <Col xs={6} sm={3}>
                                    <span className="text-muted fs-11 d-block">Daily Rate</span>
                                    <strong className="fs-13 font-monospace">{formatCurrency(salaryPerDay)}</strong>
                                </Col>
                                <Col xs={6} sm={3}>
                                    <span className="text-muted fs-11 d-block">Requests Left</span>
                                    <strong className="fs-13 font-monospace">
                                        {encashable.requests_remaining ?? 0} / {encashable.requests_allowed_per_year ?? 2}
                                    </strong>
                                </Col>
                            </Row>

                            {!encashable.can_encash && encashable.reasons?.length > 0 && (
                                <div className="mt-2 pt-2 border-top fs-11 text-warning-emphasis">
                                    <div className="fw-semibold mb-1">Notice:</div>
                                    <ul className="mb-0 ps-3">
                                        {encashable.reasons.map((r, i) => (
                                            <li key={i}>{r}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </Col>
                )}

                {/* Error Banner */}
                {(policyErrorMsg || errorMsg) && (
                    <Col xs={12}>
                        <Alert variant="danger" className="py-2 px-3 fs-12 mb-0">
                            {policyErrorMsg || errorMsg}
                        </Alert>
                    </Col>
                )}

                {/* 3. Number of Days Requested */}
                <Col {...guideAnchor('hr-encashment.create.field.number_of_days_requested')} md={6}>
                    <Form.Group>
                        <div className="d-flex align-items-center justify-content-between mb-1">
                            <Form.Label className="fs-13 fw-semibold mb-0">
                                Number of Days Requested <span className="text-danger">*</span>
                            </Form.Label>
                            {!isIneligible && maxDays > 0 && (
                                <span
                                    className="badge fs-11 px-2 py-1 fw-bold"
                                    style={
                                        Number(formData.number_of_days_requested) > maxDays
                                            ? { backgroundColor: '#dc2626', color: '#ffffff' }
                                            : { backgroundColor: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', border: '1px solid rgba(59, 130, 246, 0.3)' }
                                    }
                                >
                                    Max Allowed: {maxDays} {maxDays === 1 ? 'day' : 'days'}
                                </span>
                            )}
                        </div>
                        <Form.Control
                            type="number"
                            min="1"
                            max={maxDays > 0 ? maxDays : 0}
                            step="1"
                            isInvalid={Boolean(
                                !isIneligible && (
                                    (maxDays > 0 && Number(formData.number_of_days_requested) > maxDays) ||
                                    (formData.number_of_days_requested && Number(formData.number_of_days_requested) <= 0)
                                )
                            )}
                            value={isIneligible ? 0 : formData.number_of_days_requested}
                            onChange={(e) => {
                                setErrorMsg('');
                                setFormData((prev) => ({
                                    ...prev,
                                    number_of_days_requested: e.target.value,
                                }));
                            }}
                            disabled={!selectedEmployee || encashableLoading || isIneligible}
                            required
                        />

                        {isIneligible ? (
                            <div
                                className="mt-1 p-1 px-2 rounded-2 d-flex align-items-center gap-1 fs-11"
                                style={{
                                    backgroundColor: 'rgba(239, 68, 68, 0.12)',
                                    color: '#f87171',
                                    border: '1px solid rgba(239, 68, 68, 0.25)',
                                }}
                            >
                                <IconifyIcon icon="solar:forbidden-circle-bold" className="flex-shrink-0" width={14} height={14} />
                                <span>Employee cannot request leave encashment under policy limits.</span>
                            </div>
                        ) : maxDays > 0 && Number(formData.number_of_days_requested) > maxDays ? (
                            <div
                                className="mt-1 p-2 rounded-2 d-flex align-items-center gap-1 fs-12 fw-semibold"
                                style={{
                                    backgroundColor: 'rgba(239, 68, 68, 0.15)',
                                    color: '#f87171',
                                    border: '1px solid rgba(239, 68, 68, 0.35)',
                                }}
                            >
                                <IconifyIcon icon="solar:danger-triangle-bold" className="flex-shrink-0" width={16} height={16} />
                                <span>
                                    Limit exceeded! You can only request up to <strong>{maxDays} {maxDays === 1 ? 'day' : 'days'}</strong>.
                                </span>
                            </div>
                        ) : maxDays > 0 ? (
                            <div
                                className="mt-1 p-1 px-2 rounded-2 d-flex align-items-center gap-1 fs-11"
                                style={{
                                    backgroundColor: 'rgba(56, 189, 248, 0.12)',
                                    color: '#38bdf8',
                                    border: '1px solid rgba(56, 189, 248, 0.25)',
                                }}
                            >
                                <IconifyIcon icon="solar:info-circle-bold" className="flex-shrink-0" width={14} height={14} />
                                <span>
                                    Policy limit: You can request up to <strong>{maxDays} {maxDays === 1 ? 'day(s)' : 'days'}</strong> based on current balance.
                                </span>
                            </div>
                        ) : (
                            <Form.Text className="text-muted fs-11">
                                Enter the number of earned leave days to encash.
                            </Form.Text>
                        )}
                    </Form.Group>
                </Col>

                {/* 4. Estimated Encashment Amount */}
                <Col {...guideAnchor('hr-encashment.create.field.payout')} md={6}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-semibold">
                            Estimated Encashment Payout
                        </Form.Label>
                        <div
                            className="p-2 border rounded-2 bg-light d-flex align-items-center justify-content-between"
                            style={{ minHeight: '38px' }}
                        >
                            <span className="text-muted fs-12">Estimated Total:</span>
                            <span className="fw-bold font-monospace text-success fs-14">
                                {formatCurrency(estimatedAmount)}
                            </span>
                        </div>
                        <Form.Text className="text-muted fs-11">
                            Valued at {formatCurrency(salaryPerDay)} / day. Subject to signatory approval and payroll processing.
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* 5. Remarks & Comments */}
                <Col {...guideAnchor('hr-encashment.create.field.employee_comments')} xs={12}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-semibold">
                            Remarks / Comments
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder={
                                isIneligible
                                    ? 'Encashment request is locked due to policy ineligibility.'
                                    : 'Add notes or administrative comments regarding this encashment request...'
                            }
                            value={formData.employee_comments}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    employee_comments: e.target.value,
                                }))
                            }
                            disabled={!selectedEmployee || encashableLoading || isIneligible}
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateHREncashmentModal;
