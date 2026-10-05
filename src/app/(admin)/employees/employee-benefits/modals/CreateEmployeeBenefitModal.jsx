'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { employeeBenefitApi } from '../utils/employeeBenefitApi';
import { guideAnchor } from '@/guidance/anchor';

const INITIAL_FORM = {
    employee: '',
    allowance_type: '',
    amount: '',
    effective_from: new Date().toISOString().split('T')[0],
    effective_to: '',
    is_active: true,
    remarks: '',
};

const CreateEmployeeBenefitModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    allowanceTypeOptions = [],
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
            const res = await employeeBenefitApi.getUtils({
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
            console.error('[CreateEmployeeBenefitModal] Failed to load employees:', err);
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
                const res = await employeeBenefitApi.getUtils({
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
                return { options: [], hasMore: false, nextUrl: null };
            }
        },
        [preselectedCompany]
    );

    const [localAllowanceOptions, setLocalAllowanceOptions] = useState([]);

    // Fetch allowance types for the specific company
    const loadAllowanceTypes = useCallback(async (companyId) => {
        if (!companyId) {
            setLocalAllowanceOptions([]);
            return;
        }
        try {
            const res = await employeeBenefitApi.getUtils({
                allowance_type: 'true',
                company_id: companyId,
            });
            const rawList =
                res?.allowance_type?.results ||
                (Array.isArray(res?.allowance_type) ? res.allowance_type : []);
            const opts = rawList.map((item) => ({
                value: String(item.id),
                label: `${item.allowance_name} (${item.allowance_code})`,
            }));
            setLocalAllowanceOptions(opts);
        } catch (err) {
            console.error('[CreateEmployeeBenefitModal] Failed to load allowance types:', err);
            setLocalAllowanceOptions([]);
        }
    }, []);

    useEffect(() => {
        if (show) {
            setFormData({
                ...INITIAL_FORM,
                effective_from: new Date().toISOString().split('T')[0],
            });
            setValidated(false);
            if (preselectedCompany) {
                loadEmployees(preselectedCompany);
                if (!allowanceTypeOptions || allowanceTypeOptions.length === 0) {
                    loadAllowanceTypes(preselectedCompany);
                }
            }
        }
    }, [show, preselectedCompany, loadEmployees, loadAllowanceTypes, allowanceTypeOptions]);

    const resolvedAllowanceOptions =
        allowanceTypeOptions && allowanceTypeOptions.length > 0
            ? allowanceTypeOptions
            : localAllowanceOptions;

    const handleChange = (field, value) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setValidated(true);

        if (!formData.employee || !formData.allowance_type || !formData.amount || !formData.effective_from) {
            return;
        }

        const payload = {
            employee: formData.employee,
            allowance_type: Number(formData.allowance_type),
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
        !formData.allowance_type ||
        !formData.amount ||
        !formData.effective_from ||
        submitting;

    return (
        <AppModal
            guideId="employee-allowances.create"
            show={show}
            onHide={onHide}
            title="Create Employee Benefit"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Benefit"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Form noValidate onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* 1. Company Filter (preselected, read-only) */}
                    {companies.length > 0 && (
                        <Col md={12}>
                            <CompanyFilter
                                options={companies}
                                value={preselectedCompany}
                                onChange={() => {}}
                                disabled
                                placeholder="Selected Company"
                            />
                        </Col>
                    )}

                    {/* 2. Employee Lookup */}
                    <Col md={12} {...guideAnchor('employee-allowances.create.field.employee')}>
                        <UniversalSearchableDropdown
                            label="Employee"
                            required
                            placeholder={employeesLoading ? 'Loading employees...' : 'Search and select employee...'}
                            options={employeeOptions}
                            value={formData.employee}
                            fetchOptions={fetchEmployeeOptions}
                            hasMore={hasMoreEmployees}
                            nextUrl={nextEmployeeUrl}
                            onChange={(e) => handleChange('employee', e.target.value)}
                            showIcon={false}
                            disabled={!preselectedCompany}
                            isInvalid={validated && !formData.employee}
                        />
                        {validated && !formData.employee && (
                            <div className="text-danger fs-12 mt-1">Please select an employee.</div>
                        )}
                    </Col>

                    {/* 3. Allowance Type */}
                    <Col md={6} {...guideAnchor('employee-allowances.create.field.benefit_allowance_type')}>
                        <UniversalSearchableDropdown
                            label="Benefit / Allowance Type"
                            required
                            placeholder="Select benefit type..."
                            options={resolvedAllowanceOptions}
                            value={formData.allowance_type}
                            onChange={(e) => handleChange('allowance_type', e.target.value)}
                            showIcon={false}
                            isInvalid={validated && !formData.allowance_type}
                        />
                        {validated && !formData.allowance_type && (
                            <div className="text-danger fs-12 mt-1">Please select an allowance type.</div>
                        )}
                    </Col>

                    {/* 4. Amount */}
                    <Col md={6} {...guideAnchor('employee-allowances.create.field.amount')}>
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

                    {/* 5. Effective From */}
                    <Col md={6} {...guideAnchor('employee-allowances.create.field.effective_from')}>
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

                    {/* 6. Effective To */}
                    <Col md={6} {...guideAnchor('employee-allowances.create.field.effective_to')}>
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

                    {/* 7. Active Status */}
                    <Col md={12} {...guideAnchor('employee-allowances.create.field.is_active')}>
                        <Form.Group className="d-flex align-items-center gap-2">
                            <Form.Check
                                type="switch"
                                id="create-benefit-is-active"
                                label="Is Active"
                                checked={formData.is_active}
                                onChange={(e) => handleChange('is_active', e.target.checked)}
                            />
                        </Form.Group>
                    </Col>

                    {/* 8. Remarks */}
                    <Col md={12} {...guideAnchor('employee-allowances.create.field.remarks')}>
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

export default CreateEmployeeBenefitModal;
