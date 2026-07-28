'use client';

import React, { useState, useEffect } from 'react';
import { Form, Row, Col } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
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
        skip_loan_for_employee: false,
        skip_loans_for_employees: [],
    });

    const [loanEmployees, setLoanEmployees] = useState([]);
    const [loadingLoanEmployees, setLoadingLoanEmployees] = useState(false);

    useEffect(() => {
        if (show && initialData) {
            setConfig({
                include_overtime: initialData.include_overtime ?? true,
                include_bonuses: initialData.include_bonuses ?? true,
                include_loans: initialData.include_loans ?? true,
                include_advances: initialData.include_advances ?? true,
                allowance_taxable: initialData.allowance_taxable ?? false,
                overtime_taxable: initialData.overtime_taxable ?? false,
                bonus_taxable: initialData.bonus_taxable ?? false,
                override_rebate_requirement: initialData.override_rebate_requirement ?? true,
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
                        id: info.emloyee_id || info.employee_id,
                        name: info.employee_full_name,
                        designation: info.employee_designation_name,
                        department: info.employee_department_name,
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
                        <Form.Label htmlFor="override_rebate_requirement" className="mb-0 fw-medium">Override Rebate Req.</Form.Label>
                    </Form.Group>
                </Col>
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
                        <Form.Label className="fs-12 fw-semibold text-muted mb-1">
                            Select Employees to Skip Loan Deductions
                        </Form.Label>
                        {loadingLoanEmployees ? (
                            <div className="text-center py-2 fs-12 text-muted">
                                Loading employees with due loans...
                            </div>
                        ) : loanEmployees.length > 0 ? (
                            <div className="border rounded overflow-auto p-2 bg-light bg-opacity-25" style={{ maxHeight: '180px' }}>
                                {loanEmployees.map((emp) => {
                                    const isChecked = config.skip_loans_for_employees?.includes(emp.id) ?? false;
                                    return (
                                        <div key={emp.id} className="d-flex align-items-center py-1 px-2 border-bottom border-light fs-13">
                                            <Form.Check
                                                type="checkbox"
                                                id={`skip-loan-${emp.id}`}
                                                label={
                                                    <span className="ms-1">
                                                        <strong className="font-monospace text-dark">{emp.id}</strong> - {emp.name} <span className="text-muted fs-11">({emp.designation})</span>
                                                    </span>
                                                }
                                                checked={isChecked}
                                                disabled={submitting}
                                                onChange={(e) => {
                                                    const updatedList = e.target.checked
                                                        ? [...(config.skip_loans_for_employees || []), emp.id]
                                                        : (config.skip_loans_for_employees || []).filter(id => id !== emp.id);
                                                    setConfig(prev => ({
                                                        ...prev,
                                                        skip_loans_for_employees: updatedList
                                                    }));
                                                }}
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-center py-2 fs-12 text-muted border rounded bg-light bg-opacity-10">
                                No employees found with due/active loans.
                            </div>
                        )}
                    </Col>
                )}
            </Row>
        </AppModal>
    );
};
