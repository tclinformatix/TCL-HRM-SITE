'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { employeeDeductionApi } from '../utils/employeeDeductionApi';
import { guideAnchor } from '@/guidance/anchor';

const INITIAL_FORM = {
    employee: '',
    deduction_type: '',
    amount: '',
    effective_from: new Date().toISOString().split('T')[0],
    effective_to: '',
    is_active: true,
    remarks: '',
};

const CreateEmployeeDeductionModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    deductionTypeOptions = [],
    submitting = false,
}) => {
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [validated, setValidated] = useState(false);
    const [employeeOptions, setEmployeeOptions] = useState([]);
    const [employeesLoading, setEmployeesLoading] = useState(false);
    const [hasMoreEmployees, setHasMoreEmployees] = useState(false);
    const [nextEmployeeUrl, setNextEmployeeUrl] = useState(null);

    // Fetch initial employees when company is selected
    const loadEmployees = useCallback(async (companyId) => {
        if (!companyId) {
            setEmployeeOptions([]);
            return;
        }
        setEmployeesLoading(true);
        try {
            const res = await employeeDeductionApi.getUtils({
                employee: 'true',
                company_id: companyId,
                employees_page: 1,
            });
            const raw = res?.employees?.results || [];
            const opts = raw.map((emp) => {
                const name = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                    .filter(Boolean)
                    .join(' ');
                const meta = [emp.employee_designation__title, emp.employee_department__name]
                    .filter(Boolean)
                    .join(' • ');
                return {
                    value: emp.employee_id,
                    label: `${name} (${emp.employee_id})${meta ? ' — ' + meta : ''}`,
                    raw: emp,
                };
            });
            setEmployeeOptions(opts);
            setHasMoreEmployees(Boolean(res?.employees?.next));
            setNextEmployeeUrl(res?.employees?.next || null);
        } catch (err) {
            console.error('[CreateEmployeeDeductionModal] Failed to load employees:', err);
            setEmployeeOptions([]);
        } finally {
            setEmployeesLoading(false);
        }
    }, []);

    // Async employee searching / infinite pagination
    const fetchEmployeeOptions = useCallback(
        async ({ search = '', page = 1 } = {}) => {
            if (!preselectedCompany) return { options: [], hasMore: false, nextUrl: null };
            try {
                const res = await employeeDeductionApi.getUtils({
                    employee: 'true',
                    company_id: preselectedCompany,
                    employees_page: page,
                    search: search || undefined,
                });
                const raw = res?.employees?.results || [];
                const opts = raw.map((emp) => {
                    const name = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                        .filter(Boolean)
                        .join(' ');
                    const meta = [emp.employee_designation__title, emp.employee_department__name]
                        .filter(Boolean)
                        .join(' • ');
                    return {
                        value: emp.employee_id,
                        label: `${name} (${emp.employee_id})${meta ? ' — ' + meta : ''}`,
                        raw: emp,
                    };
                });
                return {
                    options: opts,
                    hasMore: Boolean(res?.employees?.next),
                    nextUrl: res?.employees?.next || null,
                };
            } catch (err) {
                console.error('[CreateEmployeeDeductionModal] Error fetching employees:', err);
                return { options: [], hasMore: false, nextUrl: null };
            }
        },
        [preselectedCompany]
    );

    useEffect(() => {
        if (show) {
            setFormData(INITIAL_FORM);
            setValidated(false);
            if (preselectedCompany) {
                loadEmployees(preselectedCompany);
            }
        }
    }, [show, preselectedCompany, loadEmployees]);

    const handleChange = (field, value) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setValidated(true);

        if (!formData.employee || !formData.deduction_type || !formData.amount || !formData.effective_from) {
            return;
        }

        const payload = {
            employee: formData.employee,
            deduction_type: Number(formData.deduction_type),
            amount: Number(formData.amount),
            effective_from: formData.effective_from,
            effective_to: formData.effective_to ? formData.effective_to : null,
            is_active: Boolean(formData.is_active),
            remarks: formData.remarks?.trim() || '',
        };

        onSubmit(payload);
    };

    const isSubmitDisabled =
        !formData.employee ||
        !formData.deduction_type ||
        !formData.amount ||
        !formData.effective_from ||
        submitting;

    return (
        <AppModal
            guideId="employee-deductions.create"
            show={show}
            onHide={onHide}
            title="Assign Employee Deduction"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Assign Deduction"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Form noValidate onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Read-Only Preselected Company Display */}
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={preselectedCompany}
                            valueKey="id"
                            labelKey="name"
                            disabled
                            placeholder="Selected Company"
                        />
                    </Col>

                    {/* 1. Select Beneficiary Employee */}
                    <Col md={6} {...guideAnchor('employee-deductions.create.field.employee')}>
                        <UniversalSearchableDropdown
                            label="Employee"
                            required
                            options={employeeOptions}
                            value={formData.employee}
                            onChange={(e) => handleChange('employee', e.target.value)}
                            placeholder={employeesLoading ? 'Loading employees...' : 'Search & select employee'}
                            disabled={!preselectedCompany || employeesLoading}
                            isInvalid={validated && !formData.employee}
                            feedback="Employee selection is required."
                            fetchOptions={fetchEmployeeOptions}
                            hasMore={hasMoreEmployees}
                            nextUrl={nextEmployeeUrl}
                        />
                    </Col>

                    {/* 2. Select Deduction Type */}
                    <Col md={6} {...guideAnchor('employee-deductions.create.field.deduction_type')}>
                        <UniversalSearchableDropdown
                            label="Deduction Type"
                            required
                            options={deductionTypeOptions}
                            value={formData.deduction_type}
                            onChange={(e) => handleChange('deduction_type', e.target.value)}
                            placeholder="Select deduction type"
                            disabled={!preselectedCompany}
                            isInvalid={validated && !formData.deduction_type}
                            feedback="Deduction type is required."
                        />
                    </Col>

                    {/* 3. Deduction Amount */}
                    <Col md={6} {...guideAnchor('employee-deductions.create.field.amount')}>
                        <Form.Group controlId="create-deduction-amount">
                            <Form.Label className="fs-13 fw-semibold">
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
                                Valid deduction amount is required.
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* 4. Effective Dates */}
                    <Col md={3} {...guideAnchor('employee-deductions.create.field.effective_from')}>
                        <Form.Group controlId="create-deduction-effective-from">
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

                    <Col md={3} {...guideAnchor('employee-deductions.create.field.effective_to')}>
                        <Form.Group controlId="create-deduction-effective-to">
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

                    {/* 5. Active Status Switch */}
                    <Col md={12} {...guideAnchor('employee-deductions.create.field.is_active')}>
                        <Form.Group className="d-flex align-items-center gap-2">
                            <Form.Check
                                type="switch"
                                id="create-deduction-is-active"
                                label="Active Status (Enable immediately)"
                                checked={formData.is_active}
                                onChange={(e) => handleChange('is_active', e.target.checked)}
                            />
                        </Form.Group>
                    </Col>

                    {/* 6. Remarks */}
                    <Col md={12} {...guideAnchor('employee-deductions.create.field.remarks')}>
                        <Form.Group controlId="create-deduction-remarks">
                            <Form.Label className="fs-13 fw-semibold text-muted">
                                Remarks (Optional)
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Add notes, deduction authorization or remarks..."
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

export default CreateEmployeeDeductionModal;
