'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { employeeInvestmentManagementApi } from '../utils/employeeInvestmentManagementApi';

const getInitialForm = () => ({
    company: '',
    employee: '',
    fiscal_year: String(new Date().getFullYear()),
    investment_type: '',
    investment_amount: '',
    investment_date: new Date().toISOString().split('T')[0],
    maturity_date: '',
    investment_description: '',
    investment_document: null,
});

const CreateEmployeeInvestmentManagementModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    investmentTypeOptions = [],
    fiscalYearOptions = [],
    submitting = false,
}) => {
    const [formData, setFormData] = useState(getInitialForm());
    const [selectedCompany, setSelectedCompany] = useState(preselectedCompany);
    const [validationErrors, setValidationErrors] = useState({});
    const [showValidationErrors, setShowValidationErrors] = useState(false);

    // Cascading Employee Lookup based on Selected Company
    const {
        fields,
        handleFilterChange,
        handleClearFilters,
    } = useDependencyDropdowns(
        employeeInvestmentManagementApi.getUtils,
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
        },
        { syncUrl: false }
    );

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');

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
        }));
        handleFilterChange('employee_id', '');
        if (validationErrors.company || validationErrors.employee) {
            setValidationErrors((prev) => {
                const next = { ...prev };
                delete next.company;
                delete next.employee;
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

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 10 * 1024 * 1024) {
                setValidationErrors((prev) => ({
                    ...prev,
                    investment_document: 'Document file size must be less than 10MB.',
                }));
                return;
            }
            setValidationErrors((prev) => {
                const next = { ...prev };
                delete next.investment_document;
                return next;
            });
            setFormData((prev) => ({ ...prev, investment_document: file }));
        } else {
            setFormData((prev) => ({ ...prev, investment_document: null }));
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
        if (!formData.fiscal_year) {
            errors.fiscal_year = 'Fiscal year is required.';
        }
        if (!formData.investment_type) {
            errors.investment_type = 'Investment type is required.';
        }
        const amount = parseFloat(formData.investment_amount);
        if (!formData.investment_amount || isNaN(amount) || amount <= 0) {
            errors.investment_amount = 'Investment amount must be greater than 0.';
        } else if (amount > 99999999.99) {
            errors.investment_amount = 'Investment amount cannot exceed 99,999,999.99.';
        }

        if (!formData.investment_date) {
            errors.investment_date = 'Investment date is required.';
        } else {
            const invDate = new Date(formData.investment_date);
            const today = new Date();
            today.setHours(23, 59, 59, 999);
            if (invDate > today) {
                errors.investment_date = 'Investment date cannot be in the future.';
            }
            if (formData.fiscal_year) {
                const invYear = invDate.getFullYear();
                const fYear = parseInt(formData.fiscal_year, 10);
                if (!isNaN(fYear) && invYear !== fYear && invYear !== fYear + 1) {
                    errors.investment_date = `Investment date must fall in fiscal year ${fYear} or ${fYear + 1}.`;
                }
            }
        }

        if (formData.maturity_date) {
            if (formData.investment_date && formData.maturity_date <= formData.investment_date) {
                errors.maturity_date = 'Maturity date must be after investment date.';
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

        const payload = new FormData();
        payload.append('employee', formData.employee);
        payload.append('fiscal_year', formData.fiscal_year);
        payload.append('investment_type', formData.investment_type);
        payload.append('investment_amount', String(formData.investment_amount));
        payload.append('investment_date', formData.investment_date);

        if (formData.maturity_date) {
            payload.append('maturity_date', formData.maturity_date);
        }
        if (formData.investment_description?.trim()) {
            payload.append('investment_description', formData.investment_description.trim());
        }
        if (formData.investment_document instanceof File) {
            payload.append('investment_document', formData.investment_document);
        }

        onSubmit(payload);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Employee Investment"
            titleIcon="solar:wallet-money-broken"
            size="lg"
            submitting={submitting}
            onSubmit={handleSubmit}
            submitLabel="Save Investment"
            closeLabel="Cancel"
        >
            <Form onSubmit={handleSubmit} noValidate>
                <Row className="g-3">
                    {/* 1. Company Selection */}
                    <Col md={6}>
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
                    <Col md={6}>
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

                    {/* 3. Fiscal Year */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Fiscal Year <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={fiscalYearOptions}
                                value={formData.fiscal_year}
                                onChange={(e) => handleChange('fiscal_year', e.target.value)}
                                placeholder="Select Fiscal Year..."
                                showIcon={false}
                                valueKey="value"
                                labelKey="label"
                                isInvalid={showValidationErrors && Boolean(validationErrors.fiscal_year)}
                            />
                            {showValidationErrors && validationErrors.fiscal_year && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.fiscal_year}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 4. Investment Type */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Investment Type <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={investmentTypeOptions}
                                value={formData.investment_type}
                                onChange={(e) => handleChange('investment_type', e.target.value)}
                                placeholder="Select Investment Type..."
                                showIcon={false}
                                valueKey="value"
                                labelKey="label"
                                isInvalid={showValidationErrors && Boolean(validationErrors.investment_type)}
                            />
                            {showValidationErrors && validationErrors.investment_type && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.investment_type}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 5. Investment Date */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Investment Date <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.investment_date}
                                onChange={(e) => handleChange('investment_date', e.target.value)}
                                max="today"
                                isInvalid={showValidationErrors && Boolean(validationErrors.investment_date)}
                            />
                            {showValidationErrors && validationErrors.investment_date && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.investment_date}
                                </div>
                            )}
                            <Form.Text className="text-muted fs-11">
                                Must be in fiscal year {formData.fiscal_year || 'selected'} or {parseInt(formData.fiscal_year, 10) ? parseInt(formData.fiscal_year, 10) + 1 : 'next'}.
                            </Form.Text>
                        </Form.Group>
                    </Col>

                    {/* 6. Maturity Date (Optional) */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Maturity Date <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.maturity_date}
                                onChange={(e) => handleChange('maturity_date', e.target.value)}
                                min={formData.investment_date || ''}
                                isInvalid={showValidationErrors && Boolean(validationErrors.maturity_date)}
                            />
                            {showValidationErrors && validationErrors.maturity_date && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.maturity_date}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 7. Investment Amount */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Investment Amount <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0.01"
                                max="99999999.99"
                                placeholder="0.00"
                                value={formData.investment_amount}
                                onChange={(e) => handleChange('investment_amount', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.investment_amount)}
                            />
                            {showValidationErrors && validationErrors.investment_amount && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.investment_amount}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 8. Supporting Document (Optional) */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Supporting Document <span className="text-muted fw-normal">(Optional, max 10MB)</span>
                            </Form.Label>
                            <Form.Control
                                type="file"
                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                onChange={handleFileChange}
                                isInvalid={showValidationErrors && Boolean(validationErrors.investment_document)}
                            />
                            {showValidationErrors && validationErrors.investment_document && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.investment_document}
                                </div>
                            )}
                            <Form.Text className="text-muted fs-11">
                                Accepted formats: PDF, DOC, DOCX, JPG, PNG (Max 10MB)
                            </Form.Text>
                        </Form.Group>
                    </Col>

                    {/* 9. Description (Optional) */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Investment Description <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Enter any additional details about this investment..."
                                value={formData.investment_description}
                                onChange={(e) => handleChange('investment_description', e.target.value)}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default React.memo(CreateEmployeeInvestmentManagementModal);
