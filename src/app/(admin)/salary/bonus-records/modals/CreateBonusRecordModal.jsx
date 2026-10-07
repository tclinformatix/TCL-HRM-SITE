'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, InputGroup, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { bonusRecordsApi } from '../utils/bonusRecordsApi';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import BonusBreakdownCard from '../components/BonusBreakdownCard';

const INITIAL_FORM_STATE = {
    company: '',
    employee: '',
    bonus_type: '',
    pay_period: '',
    bonus_amount: '',
    bonus_date: new Date().toISOString().split('T')[0],
    remarks: '',
};

export default function CreateBonusRecordModal({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) {
    const [formData, setFormData] = useState(INITIAL_FORM_STATE);
    const [validated, setValidated] = useState(false);
    const [clientErrors, setClientErrors] = useState({});

    // Auto-calc bonus amount state
    const [calculatingAmount, setCalculatingAmount] = useState(false);
    const [breakdown, setBreakdown] = useState(null);

    // Selected company resolver
    const activeCompany = formData.company || preselectedCompany;

    // Declarative dependency dropdowns with server-side pagination & searching
    const {
        fields,
        handleFilterChange,
        handleClearFilters,
    } = useDependencyDropdowns(
        bonusRecordsApi.getUtils,
        {
            company: {
                value: activeCompany,
                queryParamKey: 'company_id',
            },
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
                labelKey: (emp) => {
                    const fullName = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                        .filter(Boolean)
                        .join(' ');
                    return `${emp.employee_id} - ${fullName}`;
                },
            },
            bonus_type: {
                value: formData.bonus_type,
                dependsOn: 'company',
                apiKey: 'bonus_type',
                queryParamKey: 'bonus_type_id',
                responseKey: 'bonus_type',
                searchParam: 'bonus_type_search',
                pageParam: 'bonus_types_page',
                label: 'Bonus Type',
                valueKey: 'id',
                labelKey: (item) => `${item.bonus_name} (${item.bonus_code})`,
            },
            pay_period: {
                value: formData.pay_period,
                dependsOn: 'company',
                apiKey: 'pay_period',
                queryParamKey: 'pay_period_id',
                responseKey: 'payperiods',
                searchParam: 'pay_period_search',
                pageParam: 'payperiods_page',
                label: 'Pay Period',
                valueKey: 'id',
                labelKey: 'period_name',
            },
        },
        { syncUrl: false }
    );

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');
    const bonusTypeField = fields.find((f) => f.queryParamKey === 'bonus_type_id');
    const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');

    // Reset when modal opens
    useEffect(() => {
        if (show) {
            handleClearFilters();
            const initialCompany = preselectedCompany || (companies[0]?.id ? String(companies[0].id) : '');
            setFormData({
                ...INITIAL_FORM_STATE,
                company: initialCompany,
                bonus_date: new Date().toISOString().split('T')[0],
            });
            setValidated(false);
            setClientErrors({});
            setBreakdown(null);
        }
    }, [show, preselectedCompany, companies, handleClearFilters]);

    // Helper to safely extract scalar value whether UniversalSearchableDropdown emits an event object { target: { value } } or raw value
    const extractValue = (val) => {
        if (val && typeof val === 'object' && val.target !== undefined) {
            return val.target.value;
        }
        if (val && typeof val === 'object' && val.value !== undefined) {
            return val.value;
        }
        return val;
    };

    // Handle field updates
    const handleChange = (field, rawValue) => {
        const value = extractValue(rawValue);
        setFormData((prev) => {
            const next = { ...prev, [field]: value };

            if (field === 'company') {
                next.employee = '';
                next.bonus_type = '';
                next.pay_period = '';
                next.bonus_amount = '';
                setBreakdown(null);
                handleFilterChange('employee_id', '');
                handleFilterChange('bonus_type_id', '');
                handleFilterChange('pay_period_id', '');
            } else if (field === 'employee') {
                handleFilterChange('employee_id', value);
            } else if (field === 'bonus_type') {
                handleFilterChange('bonus_type_id', value);
            } else if (field === 'pay_period') {
                handleFilterChange('pay_period_id', value);
            }

            return next;
        });

        if (clientErrors[field]) {
            setClientErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    // Auto-calculate bonus amount when both employee and bonus_type are selected
    useEffect(() => {
        let isMounted = true;
        const triggerBonusCalc = async () => {
            if (!formData.employee || !formData.bonus_type) {
                setBreakdown(null);
                return;
            }

            setCalculatingAmount(true);
            try {
                const res = await bonusRecordsApi.fetchBonusAmount(formData.employee, formData.bonus_type);
                if (!isMounted) return;

                setBreakdown(res || null);
                if (res && res.calculated_amount !== undefined && res.calculated_amount !== null) {
                    const calcAmount = String(res.calculated_amount);
                    setFormData((prev) => ({
                        ...prev,
                        bonus_amount: calcAmount,
                    }));
                } else {
                    // Fallback to bonus type's default amount if available
                    const selectedBt = (bonusTypeField?.options || []).find((b) => b.value === String(formData.bonus_type));
                    if (selectedBt?.default_amount) {
                        const fallbackAmt = String(selectedBt.default_amount);
                        setFormData((prev) => ({
                            ...prev,
                            bonus_amount: fallbackAmt,
                        }));
                    }
                }
            } catch (err) {
                if (isMounted) setBreakdown(null);
                console.warn('Failed to calculate bonus amount:', err);
            } finally {
                if (isMounted) setCalculatingAmount(false);
            }
        };

        triggerBonusCalc();

        return () => {
            isMounted = false;
        };
    }, [formData.employee, formData.bonus_type, bonusTypeField?.options]);

    const validateForm = () => {
        const errors = {};

        if (!activeCompany) {
            errors.company = 'Company is required.';
        }
        if (!formData.employee) {
            errors.employee = 'Employee is required.';
        }
        if (!formData.bonus_type) {
            errors.bonus_type = 'Bonus Type is required.';
        }
        if (!formData.pay_period) {
            errors.pay_period = 'Pay Period is required.';
        }
        if (!formData.bonus_amount || isNaN(Number(formData.bonus_amount)) || Number(formData.bonus_amount) < 0) {
            errors.bonus_amount = 'Please enter a valid bonus amount (>= 0).';
        }
        if (!formData.bonus_date) {
            errors.bonus_date = 'Bonus Date is required.';
        }

        setClientErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setValidated(true);

        if (!validateForm()) {
            return;
        }

        onSubmit({
            company: activeCompany,
            employee: formData.employee,
            bonus_type: Number(formData.bonus_type),
            pay_period: Number(formData.pay_period),
            bonus_amount: formData.bonus_amount,
            bonus_date: formData.bonus_date,
            remarks: formData.remarks?.trim() || '',
        });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Bonus Record"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Bonus Record"
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Form noValidate validated={validated} onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* 1. Company Selection */}
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={activeCompany}
                            onChange={(e) => handleChange('company', e.target.value)}
                            disabled={Boolean(preselectedCompany)}
                            required
                        />
                        {clientErrors.company && (
                            <div className="text-danger fs-12 mt-1">{clientErrors.company}</div>
                        )}
                    </Col>

                    {/* 2. Employee Selection */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold text-dark">
                                Employee <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={employeeField?.options || []}
                                fetchOptions={employeeField?.fetchOptions}
                                hasMore={employeeField?.hasMore}
                                nextUrl={employeeField?.nextUrl}
                                value={formData.employee}
                                onChange={(val) => handleChange('employee', val)}
                                placeholder={
                                    !activeCompany
                                        ? 'Select Company first'
                                        : 'Search and select employee...'
                                }
                                disabled={!activeCompany}
                                isClearable={true}
                                showIcon={false}
                                isInvalid={Boolean(clientErrors.employee)}
                            />
                            {clientErrors.employee && (
                                <div className="text-danger fs-12 mt-1">{clientErrors.employee}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 3. Bonus Type */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold text-dark">
                                Bonus Type <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={bonusTypeField?.options || []}
                                fetchOptions={bonusTypeField?.fetchOptions}
                                hasMore={bonusTypeField?.hasMore}
                                nextUrl={bonusTypeField?.nextUrl}
                                value={formData.bonus_type}
                                onChange={(val) => handleChange('bonus_type', val)}
                                placeholder={
                                    !activeCompany
                                        ? 'Select Company first'
                                        : 'Select bonus type...'
                                }
                                disabled={!activeCompany}
                                isClearable={true}
                                showIcon={false}
                                isInvalid={Boolean(clientErrors.bonus_type)}
                            />
                            {clientErrors.bonus_type && (
                                <div className="text-danger fs-12 mt-1">{clientErrors.bonus_type}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 4. Pay Period */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold text-dark">
                                Pay Period <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={payPeriodField?.options || []}
                                fetchOptions={payPeriodField?.fetchOptions}
                                hasMore={payPeriodField?.hasMore}
                                nextUrl={payPeriodField?.nextUrl}
                                value={formData.pay_period}
                                onChange={(val) => handleChange('pay_period', val)}
                                placeholder={
                                    !activeCompany
                                        ? 'Select Company first'
                                        : 'Select pay period...'
                                }
                                disabled={!activeCompany}
                                isClearable={true}
                                showIcon={false}
                                isInvalid={Boolean(clientErrors.pay_period)}
                            />
                            {clientErrors.pay_period && (
                                <div className="text-danger fs-12 mt-1">{clientErrors.pay_period}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 5. Bonus Amount */}
                    <Col md={6}>
                        <Form.Group>
                            <div className="d-flex align-items-center justify-content-between mb-1">
                                <Form.Label className="fs-13 fw-semibold text-dark mb-0">
                                    Bonus Amount <span className="text-danger">*</span>
                                </Form.Label>
                                {calculatingAmount && (
                                    <span className="text-muted fs-11 d-inline-flex align-items-center gap-1">
                                        <Spinner animation="border" size="sm" style={{ width: 10, height: 10 }} />
                                        Calculating...
                                    </span>
                                )}
                            </div>
                            <InputGroup>
                                <InputGroup.Text className="bg-light text-muted fw-bold">৳</InputGroup.Text>
                                <Form.Control
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    placeholder="0.00"
                                    value={formData.bonus_amount}
                                    onChange={(e) => handleChange('bonus_amount', e.target.value)}
                                    isInvalid={Boolean(clientErrors.bonus_amount)}
                                    className="font-monospace fw-semibold"
                                    required
                                />
                                {clientErrors.bonus_amount && (
                                    <Form.Control.Feedback type="invalid">
                                        {clientErrors.bonus_amount}
                                    </Form.Control.Feedback>
                                )}
                            </InputGroup>
                        </Form.Group>
                    </Col>

                    {/* 6. Bonus Date */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold text-dark mb-1">
                                Bonus Date <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.bonus_date}
                                onChange={(e) => handleChange('bonus_date', e.target.value)}
                                required
                            />
                            {clientErrors.bonus_date && (
                                <div className="text-danger fs-12 mt-1">{clientErrors.bonus_date}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* Bonus Breakdown */}
                    {(calculatingAmount || breakdown) && (
                        <Col md={12}>
                            <BonusBreakdownCard
                                data={breakdown}
                                loading={calculatingAmount}
                                enteredAmount={formData.bonus_amount}
                                onUseAmount={(amount) => handleChange('bonus_amount', amount)}
                            />
                        </Col>
                    )}

                    {/* 7. Remarks */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold text-dark">
                                Remarks / Notes <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                value={formData.remarks}
                                onChange={(e) => handleChange('remarks', e.target.value)}
                                placeholder="Add any special remarks, justifications, or notes..."
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
}
