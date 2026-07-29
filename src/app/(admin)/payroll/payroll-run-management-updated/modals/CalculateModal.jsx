'use client';

import React, { useState, useEffect } from 'react';
import { Form, Row, Col, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { payrollRunApi } from '../utils/payrollRunApi';

export const CalculateModal = ({ show, onHide, onSubmit, initialData, submitting }) => {
    const [config, setConfig] = useState({
        include_overtime: true,
        include_bonuses: true,
        include_loans: true,
        include_advances: true,
        allowance_taxable: false,
        overtime_taxable: false,
        bonus_taxable: false,
        override_rebate_requirement: true,
        apply_rebate_for_employees: [],
        skip_loan_for_employee: false,
        skip_loans_for_employees: [],
    });

    const [loanEmployees, setLoanEmployees] = useState([]);
    const [loadingLoanEmployees, setLoadingLoanEmployees] = useState(false);
    const [rebateEmployees, setRebateEmployees] = useState([]);
    const [loadingRebateEmployees, setLoadingRebateEmployees] = useState(false);

    useEffect(() => {
        if (show && initialData) {
            const initialRebateIds = Array.isArray(initialData.apply_rebate_for_employees)
                ? initialData.apply_rebate_for_employees.map(emp => String(emp.employee_id || emp.id || emp))
                : [];

            setConfig({
                include_overtime: initialData.include_overtime ?? true,
                include_bonuses: initialData.include_bonuses ?? true,
                include_loans: initialData.include_loans ?? true,
                include_advances: initialData.include_advances ?? true,
                allowance_taxable: initialData.allowance_taxable ?? false,
                overtime_taxable: initialData.overtime_taxable ?? false,
                bonus_taxable: initialData.bonus_taxable ?? false,
                override_rebate_requirement: initialData.override_rebate_requirement ?? true,
                apply_rebate_for_employees: initialRebateIds,
                skip_loan_for_employee: initialData.skip_loan_for_employee ?? false,
                skip_loans_for_employees: initialData.skip_loans_for_employees || initialData.skip_loan_for_employee_list || initialData.skip_loans_for_employees || [],
            });
        }
    }, [show, initialData]);

    useEffect(() => {
        if (config.skip_loan_for_employee && loanEmployees.length === 0) {
            setLoadingLoanEmployees(true);
            payrollRunApi.fetchEmployeesDueLoan()
                .then(data => {
                    const list = Object.entries(data || {}).map(([key, info]) => ({
                        id: String(info.emloyee_id || info.employee_id || ''),
                        name: info.employee_full_name || '',
                        subtitle: `${info.employee_designation_name || ''}${info.employee_department_name ? ` (${info.employee_department_name})` : ''
                            }`,
                    }));
                    setLoanEmployees(list);
                })
                .catch(err => {
                    console.error('Failed to load employees with loans', err);
                })
                .finally(() => {
                    setLoadingLoanEmployees(false);
                });
        }

        if (!config.skip_loan_for_employee) {
            setConfig(prev => ({ ...prev, skip_loans_for_employees: [] }));
        }
    }, [config.skip_loan_for_employee]);

    useEffect(() => {
        if (show && config.override_rebate_requirement && initialData) {
            setLoadingRebateEmployees(true);
            const company_id = initialData.company_id || initialData.company;
            const pay_period_id = initialData.pay_period_id || initialData.pay_period;
            const rawLocations = initialData.location_ids || initialData.locations || initialData.location;
            let location_ids = [];
            if (Array.isArray(rawLocations)) {
                location_ids = rawLocations.map(loc => typeof loc === 'object' && loc !== null ? loc.id : loc);
            } else if (rawLocations) {
                location_ids = [rawLocations];
            }

            payrollRunApi.verify({ company_id, location_ids, pay_period_id })
                .then(res => {
                    const list = (res?.included_employees || []).map(emp => ({
                        id: String(emp.employee_id || emp.id || ''),
                        name: emp.employee_full_name || emp.name || '',
                        subtitle: `${emp.designation || ''}${emp.department ? ` (${emp.department})` : ''}`,
                    }));
                    setRebateEmployees(list);
                })
                .catch(err => {
                    console.error('Failed to load verify/rebate employees', err);
                })
                .finally(() => {
                    setLoadingRebateEmployees(false);
                });
        }
    }, [show, config.override_rebate_requirement, initialData]);

    useEffect(() => {
        if (!config.override_rebate_requirement) {
            setConfig(prev => ({ ...prev, apply_rebate_for_employees: [] }));
        }
    }, [config.override_rebate_requirement]);

    const handleChange = (field, checked) => {
        setConfig((prev) => ({ ...prev, [field]: checked }));
    };

    const handleFormSubmit = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        onSubmit(config);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Configure Payroll Calculation"
            onSubmit={handleFormSubmit}
            submitLabel="Run Calculation"
            submitting={submitting}
            size="lg"
        >
            <Row className="g-3">
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="include_overtime"
                            checked={config.include_overtime}
                            onChange={(e) => handleChange('include_overtime', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="include_overtime" className="mb-0 fw-medium">Include Overtime</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="include_bonuses"
                            checked={config.include_bonuses}
                            onChange={(e) => handleChange('include_bonuses', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="include_bonuses" className="mb-0 fw-medium">Include Bonuses</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="include_loans"
                            checked={config.include_loans}
                            onChange={(e) => handleChange('include_loans', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="include_loans" className="mb-0 fw-medium">Include Loans</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="include_advances"
                            checked={config.include_advances}
                            onChange={(e) => handleChange('include_advances', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="include_advances" className="mb-0 fw-medium">Include Advances</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="allowance_taxable"
                            checked={config.allowance_taxable}
                            onChange={(e) => handleChange('allowance_taxable', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="allowance_taxable" className="mb-0 fw-medium">Allowance Taxable</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="overtime_taxable"
                            checked={config.overtime_taxable}
                            onChange={(e) => handleChange('overtime_taxable', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="overtime_taxable" className="mb-0 fw-medium">Overtime Taxable</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="bonus_taxable"
                            checked={config.bonus_taxable}
                            onChange={(e) => handleChange('bonus_taxable', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="bonus_taxable" className="mb-0 fw-medium">Bonus Taxable</Form.Label>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="override_rebate_requirement"
                            checked={config.override_rebate_requirement}
                            onChange={(e) => handleChange('override_rebate_requirement', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="override_rebate_requirement" className="mb-0 fw-medium">Override Rebate</Form.Label>
                    </Form.Group>
                </Col>
                {config.override_rebate_requirement && (
                    <Col md={12} className="mt-2">
                        {loadingRebateEmployees ? (
                            <div className="d-flex align-items-center gap-2 py-3 border rounded bg-light bg-opacity-25 px-3">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <small className="text-muted">Loading employees for rebate...</small>
                            </div>
                        ) : (
                            <SearchableCheckboxList
                                label="Select Employees to Apply Rebate"
                                items={rebateEmployees}
                                selectedIds={config.apply_rebate_for_employees?.map(String) || []}
                                onToggle={(id) => {
                                    setConfig((prev) => {
                                        const idStr = String(id);
                                        const current = prev.apply_rebate_for_employees || [];
                                        const exists = current.map(String).includes(idStr);
                                        return {
                                            ...prev,
                                            apply_rebate_for_employees: exists
                                                ? current.filter((val) => String(val) !== idStr)
                                                : [...current, idStr]
                                        };
                                    });
                                }}
                                onSelectAll={(ids, select) => {
                                    setConfig((prev) => {
                                        const current = prev.apply_rebate_for_employees || [];
                                        if (select) {
                                            return {
                                                ...prev,
                                                apply_rebate_for_employees: Array.from(new Set([...current.map(String), ...ids.map(String)]))
                                            };
                                        } else {
                                            return {
                                                ...prev,
                                                apply_rebate_for_employees: current.filter((val) => !ids.map(String).includes(String(val)))
                                            };
                                        }
                                    });
                                }}
                                placeholder="Search employees..."
                                maxHeight="280px"
                                disabled={submitting}
                                showIdBadge={true}
                                emptyText="No employees found for verification."
                            />
                        )}
                    </Col>
                )}
                <Col md={12}>
                    <Form.Group className="d-flex align-items-center gap-2">
                        <Form.Check
                            type="checkbox"
                            id="skip_loan_for_employee"
                            checked={config.skip_loan_for_employee}
                            onChange={(e) => handleChange('skip_loan_for_employee', e.target.checked)}
                            disabled={submitting}
                        />
                        <Form.Label htmlFor="skip_loan_for_employee" className="mb-0 fw-medium">Skip Loan for Employee</Form.Label>
                    </Form.Group>
                </Col>
                {config.skip_loan_for_employee && (
                    <Col md={12} className="mt-2">
                        {loadingLoanEmployees ? (
                            <div className="d-flex align-items-center gap-2 py-3 border rounded bg-light bg-opacity-25 px-3">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <small className="text-muted">Loading employees with due loans...</small>
                            </div>
                        ) : (
                            <SearchableCheckboxList
                                label="Select Employees to Skip Loan Deductions"
                                items={loanEmployees}
                                selectedIds={config.skip_loans_for_employees?.map(String) || []}
                                onToggle={(id) => {
                                    setConfig((prev) => {
                                        const idStr = String(id);
                                        const current = prev.skip_loans_for_employees || [];
                                        const exists = current.map(String).includes(idStr);
                                        return {
                                            ...prev,
                                            skip_loans_for_employees: exists
                                                ? current.filter((val) => String(val) !== idStr)
                                                : [...current, idStr]
                                        };
                                    });
                                }}
                                onSelectAll={(ids, select) => {
                                    setConfig((prev) => {
                                        const current = prev.skip_loans_for_employees || [];
                                        if (select) {
                                            return {
                                                ...prev,
                                                skip_loans_for_employees: Array.from(new Set([...current.map(String), ...ids.map(String)]))
                                            };
                                        } else {
                                            return {
                                                ...prev,
                                                skip_loans_for_employees: current.filter((val) => !ids.map(String).includes(String(val)))
                                            };
                                        }
                                    });
                                }}
                                placeholder="Search employees..."
                                maxHeight="280px"
                                disabled={submitting}
                                showIdBadge={true}
                                emptyText="No employees found with due/active loans."
                            />
                        )}
                    </Col>
                )}
            </Row>
        </AppModal>
    );
};
