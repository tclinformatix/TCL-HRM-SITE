'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { useDependencyDropdowns } from '@/hooks/useDependencyDropdowns';
import { leaveBalanceApi } from '../utils/leaveBalanceApi';
import { guideAnchor } from '@/guidance/anchor';

const CreateLeaveBalanceModal = ({
    show,
    onHide,
    onSubmit,
    companies: initialCompanies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const currentYear = new Date().getFullYear();
    const [companies, setCompanies] = useState(initialCompanies || []);
    const [selectedCompany, setSelectedCompany] = useState(preselectedCompany || '');
    const [formData, setFormData] = useState({
        employee: '',
        leave_policy: '',
        year: String(currentYear),
        total_used_days: '0',
        carry_forward_balance: '0',
    });
    const [errors, setErrors] = useState({});

    // 1. Cascading Dropdowns Schema
    const dropdownFieldsConfig = useMemo(
        () => ({
            company: {
                value: selectedCompany,
                queryParamKey: 'company_id',
            },
            policy: {
                dependsOn: 'company',
                apiKey: 'leave',
                responseKey: 'leave',
                queryParamKey: 'policy_id',
                label: 'Leave Policy',
                valueKey: 'id',
                labelKey: 'leave_type',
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
                labelKey: (item) => {
                    const fullName = [
                        item.employee_first_name,
                        item.employee_middle_name,
                        item.employee_last_name,
                    ]
                        .filter(Boolean)
                        .join(' ') || item.name || item.employee_id;
                    const dept = item.employee_department__name || item.department;
                    return dept
                        ? `${fullName} (${item.employee_id}) - ${dept}`
                        : `${fullName} (${item.employee_id})`;
                },
            },
        }),
        [selectedCompany]
    );

    const {
        fields = [],
    } = useDependencyDropdowns(leaveBalanceApi.getUtils, dropdownFieldsConfig, {
        syncUrl: false,
    });

    const policyField = fields.find((f) => f.name === 'policy' || f.queryParamKey === 'policy_id');
    const employeeField = fields.find((f) => f.name === 'employee' || f.queryParamKey === 'employee_id');

    // Reset when modal opens
    useEffect(() => {
        if (show) {
            const loadCompanies = async () => {
                if (initialCompanies && initialCompanies.length > 0) {
                    setCompanies(initialCompanies);
                    const comp = preselectedCompany || (initialCompanies[0]?.id ? String(initialCompanies[0].id) : '');
                    setSelectedCompany(comp);
                } else {
                    try {
                        const res = await leaveBalanceApi.getUtils({ static: 'true' });
                        const list = res?.companies || [];
                        setCompanies(list);
                        const comp = preselectedCompany || (list[0]?.id ? String(list[0].id) : '');
                        setSelectedCompany(comp);
                    } catch (err) {
                        console.error('Failed to load static companies for create modal:', err);
                    }
                }
            };

            loadCompanies();
            setFormData({
                employee: '',
                leave_policy: '',
                year: String(currentYear),
                total_used_days: '0',
                carry_forward_balance: '0',
            });
            setErrors({});
        }
    }, [show, initialCompanies, preselectedCompany, currentYear]);

    const handleCompanyChange = (e) => {
        const newComp = e.target.value;
        setSelectedCompany(newComp);
        setFormData({
            employee: '',
            leave_policy: '',
            year: String(currentYear),
            total_used_days: '0',
            carry_forward_balance: '0',
        });
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        const newErrors = {};
        if (!selectedCompany) newErrors.company = 'Company is required';
        if (!formData.employee) newErrors.employee = 'Employee is required';
        if (!formData.leave_policy) newErrors.leave_policy = 'Leave Policy is required';
        if (!formData.year) newErrors.year = 'Year is required';

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        const payload = {
            company: Number(selectedCompany),
            employee: formData.employee,
            leave_policy: Number(formData.leave_policy),
            year: Number(formData.year),
            total_used_days: Number(formData.total_used_days || 0),
            carry_forward_balance: Number(formData.carry_forward_balance || 0),
        };

        onSubmit(payload);
    };

    const isSubmitDisabled =
        !selectedCompany ||
        !formData.employee ||
        !formData.leave_policy ||
        !formData.year ||
        submitting;

    const yearOptions = useMemo(() => {
        const years = [];
        for (let y = currentYear + 1; y >= currentYear - 4; y--) {
            years.push({ value: String(y), label: String(y) });
        }
        return years;
    }, [currentYear]);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Leave Balance"
            guideId="leave-balance.create"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Balance"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                {/* 1. Company Selector */}
                {companies.length > 0 && (
                    <Col {...guideAnchor('leave-balance.create.field.company')} md={12}>
                        <CompanyFilter
                            options={companies}
                            value={selectedCompany}
                            onChange={handleCompanyChange}
                            valueKey="id"
                            labelKey="name"
                            required
                            disabled={Boolean(preselectedCompany) || submitting}
                        />
                        {errors.company && (
                            <div className="text-danger fs-12 mt-1">{errors.company}</div>
                        )}
                    </Col>
                )}

                {/* 2. Employee */}
                <Col {...guideAnchor('leave-balance.create.field.employee')} md={6}>
                    <Form.Group>
                        <UniversalSearchableDropdown
                            label="Employee"
                            options={employeeField?.options || []}
                            value={formData.employee}
                            onChange={(e) => {
                                setFormData((prev) => ({ ...prev, employee: e.target.value }));
                                if (errors.employee) {
                                    setErrors((prev) => ({ ...prev, employee: null }));
                                }
                            }}
                            placeholder="Select Employee"
                            required
                            disabled={!selectedCompany || employeeField?.disabled || submitting}
                            loading={employeeField?.loading}
                            fetchOptions={employeeField?.fetchOptions}
                            hasMore={employeeField?.hasMore}
                        />
                        {errors.employee && (
                            <div className="text-danger fs-12 mt-1">{errors.employee}</div>
                        )}
                    </Form.Group>
                </Col>

                {/* 3. Leave Policy */}
                <Col {...guideAnchor('leave-balance.create.field.leave_policy')} md={6}>
                    <Form.Group>
                        <UniversalSearchableDropdown
                            label="Leave Policy"
                            options={policyField?.options || []}
                            value={formData.leave_policy}
                            onChange={(e) => {
                                setFormData((prev) => ({ ...prev, leave_policy: e.target.value }));
                                if (errors.leave_policy) {
                                    setErrors((prev) => ({ ...prev, leave_policy: null }));
                                }
                            }}
                            placeholder="Select Leave Policy"
                            required
                            disabled={!selectedCompany || policyField?.disabled || submitting}
                            loading={policyField?.loading}
                            fetchOptions={policyField?.fetchOptions}
                            hasMore={policyField?.hasMore}
                        />
                        {errors.leave_policy && (
                            <div className="text-danger fs-12 mt-1">{errors.leave_policy}</div>
                        )}
                    </Form.Group>
                </Col>

                {/* 4. Year */}
                <Col {...guideAnchor('leave-balance.create.field.year')} md={4}>
                    <Form.Group>
                        <UniversalSearchableDropdown
                            label="Year"
                            options={yearOptions}
                            value={formData.year}
                            onChange={(e) =>
                                setFormData((prev) => ({ ...prev, year: e.target.value }))
                            }
                            placeholder="Select Year"
                            required
                            disabled={submitting}
                        />
                        {errors.year && (
                            <div className="text-danger fs-12 mt-1">{errors.year}</div>
                        )}
                    </Form.Group>
                </Col>

                {/* 5. Total Used Days */}
                <Col {...guideAnchor('leave-balance.create.field.total_used_days')} md={4}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-medium text-dark">
                            Total Used Days
                        </Form.Label>
                        <Form.Control
                            type="number"
                            min="0"
                            step="0.5"
                            value={formData.total_used_days}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    total_used_days: e.target.value,
                                }))
                            }
                            disabled={submitting}
                        />
                    </Form.Group>
                </Col>

                {/* 6. Carry Forward Balance */}
                <Col {...guideAnchor('leave-balance.create.field.carry_forward_balance')} md={4}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-medium text-dark">
                            Carry Forward Balance (Days)
                        </Form.Label>
                        <Form.Control
                            type="number"
                            min="0"
                            step="0.5"
                            value={formData.carry_forward_balance}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    carry_forward_balance: e.target.value,
                                }))
                            }
                            disabled={submitting}
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateLeaveBalanceModal;
