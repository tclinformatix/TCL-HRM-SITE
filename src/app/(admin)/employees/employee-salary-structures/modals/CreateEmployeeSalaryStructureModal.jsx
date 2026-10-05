'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { formatCurrency } from '@/utils/numberFormatter';
import { employeeSalaryStructureApi } from '../utils/employeeSalaryStructureApi';
import { guideAnchor } from '@/guidance/anchor';

const getInitialForm = () => ({
    company: '',
    employee: '',
    salary_structure: '',
    effective_from: new Date().toISOString().split('T')[0],
    effective_to: '',
    custom_base_salary: '',
    custom_hourly_rate: '',
    is_active: true,
    remarks: '',
});

const CreateEmployeeSalaryStructureModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState(getInitialForm());
    const [selectedCompany, setSelectedCompany] = useState(preselectedCompany);
    const [validationErrors, setValidationErrors] = useState({});
    const [showValidationErrors, setShowValidationErrors] = useState(false);

    // Cascading Lookups based on Selected Company
    const {
        fields,
        handleFilterChange,
        handleClearFilters,
    } = useDependencyDropdowns(
        employeeSalaryStructureApi.getUtils,
        {
            company: { value: selectedCompany, queryParamKey: 'company_id' },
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
            salary_structure: {
                value: formData.salary_structure,
                dependsOn: 'company',
                apiKey: 'salary_structure',
                queryParamKey: 'salary_structure_id',
                responseKey: 'salary_structure',
                label: 'Salary Structure',
                valueKey: 'id',
                labelKey: (item) =>
                    item.structure_name + (item.base_salary ? ` (${formatCurrency(item.base_salary)})` : ''),
            },
        },
        { syncUrl: false }
    );

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');
    const salaryStructureField = fields.find((f) => f.queryParamKey === 'salary_structure_id');

    useEffect(() => {
        if (show) {
            setSelectedCompany(preselectedCompany);
            handleClearFilters();
            setFormData({
                ...getInitialForm(),
                company: preselectedCompany,
            });
            setValidationErrors({});
            setShowValidationErrors(false);
        }
    }, [show, preselectedCompany, handleClearFilters]);

    const handleCompanySelect = (newCompanyId) => {
        setSelectedCompany(newCompanyId);
        setFormData((prev) => ({
            ...prev,
            company: newCompanyId,
            employee: '',
            salary_structure: '',
        }));
        handleFilterChange('employee_id', '');
        handleFilterChange('salary_structure_id', '');
        if (validationErrors.company || validationErrors.employee || validationErrors.salary_structure) {
            setValidationErrors((prev) => {
                const next = { ...prev };
                delete next.company;
                delete next.employee;
                delete next.salary_structure;
                return next;
            });
        }
    };

    const handleChange = (field, value) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
        if (validationErrors[field]) {
            setValidationErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const validate = () => {
        const errors = {};
        if (!selectedCompany) {
            errors.company = 'Company is required.';
        }
        if (!formData.employee) {
            errors.employee = 'Employee is required.';
        }
        if (!formData.salary_structure) {
            errors.salary_structure = 'Salary structure is required.';
        }
        if (!formData.effective_from) {
            errors.effective_from = 'Effective from date is required.';
        }
        if (formData.effective_to && formData.effective_from) {
            if (new Date(formData.effective_to) < new Date(formData.effective_from)) {
                errors.effective_to = 'Effective to date must be on or after effective from date.';
            }
        }
        if (formData.custom_base_salary !== '' && formData.custom_base_salary !== null) {
            const num = parseFloat(formData.custom_base_salary);
            if (isNaN(num) || num < 0) {
                errors.custom_base_salary = 'Custom base salary must be a positive number.';
            }
        }
        if (formData.custom_hourly_rate !== '' && formData.custom_hourly_rate !== null) {
            const num = parseFloat(formData.custom_hourly_rate);
            if (isNaN(num) || num < 0) {
                errors.custom_hourly_rate = 'Custom hourly rate must be a positive number.';
            }
        }
        return errors;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        const errors = validate();
        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setShowValidationErrors(true);
            return;
        }

        const payload = {
            employee: formData.employee,
            salary_structure: parseInt(formData.salary_structure, 10) || formData.salary_structure,
            effective_from: formData.effective_from,
            effective_to: formData.effective_to || null,
            custom_base_salary: formData.custom_base_salary ? String(formData.custom_base_salary) : null,
            custom_hourly_rate: formData.custom_hourly_rate ? String(formData.custom_hourly_rate) : null,
            is_active: Boolean(formData.is_active),
            remarks: formData.remarks?.trim() || '',
        };

        onSubmit(payload);
    };

    return (
        <AppModal
            guideId="employee-salary-structures.create"
            show={show}
            onHide={onHide}
            title="Assign Employee Salary Structure"
            titleIcon="solar:wallet-money-broken"
            size="lg"
            submitting={submitting}
            onSubmit={handleSubmit}
            submitLabel="Assign Structure"
            closeLabel="Cancel"
        >
            <Form onSubmit={handleSubmit} noValidate>
                <Row className="g-3">
                    {/* 1. Company Selection */}
                    <Col md={6} {...guideAnchor('employee-salary-structures.create.field.company')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Company <span className="text-danger">*</span>
                            </Form.Label>
                            <CompanyFilter
                                label={null}
                                options={companies}
                                value={selectedCompany}
                                onChange={(e) => handleCompanySelect(e.target.value)}
                                valueKey="id"
                                labelKey="name"
                                placeholder="Select Company"
                                isInvalid={showValidationErrors && Boolean(validationErrors.company)}
                            />
                            {showValidationErrors && validationErrors.company && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.company}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 2. Employee Selection */}
                    <Col md={6} {...guideAnchor('employee-salary-structures.create.field.employee')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Employee <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={employeeField?.options || []}
                                fetchOptions={employeeField?.fetchOptions}
                                value={formData.employee}
                                initialOption={employeeField?.initialOption}
                                initialLabel={employeeField?.initialLabel}
                                onChange={(e, payload) => {
                                    handleChange('employee', e.target.value);
                                    handleFilterChange('employee_id', e.target.value, payload);
                                }}
                                placeholder={selectedCompany ? 'Select Employee...' : 'Select company first...'}
                                showIcon={false}
                                disabled={!selectedCompany || employeeField?.disabled}
                                valueKey="value"
                                labelKey="label"
                                hasMore={employeeField?.hasMore}
                                nextUrl={employeeField?.nextUrl}
                                isInvalid={showValidationErrors && Boolean(validationErrors.employee)}
                            />
                            {showValidationErrors && validationErrors.employee && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.employee}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 3. Salary Structure Selection */}
                    <Col md={12} {...guideAnchor('employee-salary-structures.create.field.salary_structure')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Salary Structure <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={salaryStructureField?.options || []}
                                fetchOptions={salaryStructureField?.fetchOptions}
                                value={formData.salary_structure}
                                initialOption={salaryStructureField?.initialOption}
                                initialLabel={salaryStructureField?.initialLabel}
                                onChange={(e, payload) => {
                                    handleChange('salary_structure', e.target.value);
                                    handleFilterChange('salary_structure_id', e.target.value, payload);
                                }}
                                placeholder={selectedCompany ? 'Select Salary Structure...' : 'Select company first...'}
                                showIcon={false}
                                disabled={!selectedCompany || salaryStructureField?.disabled}
                                valueKey="value"
                                labelKey="label"
                                hasMore={salaryStructureField?.hasMore}
                                nextUrl={salaryStructureField?.nextUrl}
                                isInvalid={showValidationErrors && Boolean(validationErrors.salary_structure)}
                            />
                            {showValidationErrors && validationErrors.salary_structure && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.salary_structure}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 4. Custom Base Salary (Optional) */}
                    <Col md={6} {...guideAnchor('employee-salary-structures.create.field.custom_base_salary')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Custom Base Salary <span className="text-muted fw-normal">(Optional Override)</span>
                            </Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="Leave blank to use structure default"
                                value={formData.custom_base_salary}
                                onChange={(e) => handleChange('custom_base_salary', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.custom_base_salary)}
                            />
                            {showValidationErrors && validationErrors.custom_base_salary && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.custom_base_salary}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 5. Custom Hourly Rate (Optional) */}
                    <Col md={6} {...guideAnchor('employee-salary-structures.create.field.custom_hourly_rate')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Custom Hourly Rate <span className="text-muted fw-normal">(Optional Override)</span>
                            </Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="Leave blank to use structure default"
                                value={formData.custom_hourly_rate}
                                onChange={(e) => handleChange('custom_hourly_rate', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.custom_hourly_rate)}
                            />
                            {showValidationErrors && validationErrors.custom_hourly_rate && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.custom_hourly_rate}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 6. Effective From */}
                    <Col md={6} {...guideAnchor('employee-salary-structures.create.field.effective_from')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Effective From <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.effective_from}
                                onChange={(e) => handleChange('effective_from', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.effective_from)}
                            />
                            {showValidationErrors && validationErrors.effective_from && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.effective_from}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 7. Effective To */}
                    <Col md={6} {...guideAnchor('employee-salary-structures.create.field.effective_to')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Effective To <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.effective_to}
                                onChange={(e) => handleChange('effective_to', e.target.value)}
                                min={formData.effective_from || ''}
                                isInvalid={showValidationErrors && Boolean(validationErrors.effective_to)}
                            />
                            {showValidationErrors && validationErrors.effective_to && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.effective_to}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 8. Active Status Switch */}
                    <Col md={12} {...guideAnchor('employee-salary-structures.create.field.active_assignment')}>
                        <Form.Group className="d-flex align-items-center gap-2">
                            <Form.Check
                                type="switch"
                                id="create-is-active-switch"
                                label="Active Assignment"
                                checked={Boolean(formData.is_active)}
                                onChange={(e) => handleChange('is_active', e.target.checked)}
                                className="fs-13 fw-semibold cursor-pointer"
                            />
                            <span className="text-muted fs-12">
                                (Sets this salary structure as currently active for the employee)
                            </span>
                        </Form.Group>
                    </Col>

                    {/* 9. Remarks */}
                    <Col md={12} {...guideAnchor('employee-salary-structures.create.field.remarks')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Remarks <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Enter any notes or promotion/transfer justification..."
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

export default React.memo(CreateEmployeeSalaryStructureModal);
