'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Form, Row, Col, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { payrollRunApi } from '../utils/payrollRunApi';
import RecoveryPreviewPanel from '../components/RecoveryPreviewPanel';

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

    const [preview, setPreview] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState('');
    const [rebateEmployees, setRebateEmployees] = useState([]);
    const [loadingRebateEmployees, setLoadingRebateEmployees] = useState(false);

    useEffect(() => {
        if (show && initialData) {
            const initialRebateIds = Array.isArray(initialData.apply_rebate_for_employees)
                ? initialData.apply_rebate_for_employees.map(emp => String(emp.employee_id || emp.id || emp))
                : [];
            // The run detail returns these as `skip_loan_for_employees`, a list of
            // { employee_id, name }; the checkbox list works in employee_id strings.
            const initialSkipLoanIds = Array.isArray(initialData.skip_loan_for_employees)
                ? initialData.skip_loan_for_employees.map(emp => String(emp.employee_id || emp.id || emp))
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
                // The run detail returns the saved skips as employee objects; the modal works in ids.
                skip_loans_for_employees: (initialData.skip_loans_for_employees
                    || initialData.skip_loan_for_employees
                    || initialData.skip_loan_for_employee_list
                    || []).map((emp) => String(emp?.employee_id || emp?.id || emp)),
            });
            setRebateEmployees([]);
        }
    }, [show, initialData]);

    // What the run will recover, from the calculation's own selection. Loaded once per
    // opening; toggling a switch or a skip only changes what is counted, not what is due.
    const loadPreview = useCallback(() => {
        if (!initialData?.id) return;
        setPreviewLoading(true);
        setPreviewError('');
        payrollRunApi.fetchRecoveryPreview(initialData.id)
            .then(setPreview)
            .catch((err) => setPreviewError(err.message || 'Unknown error'))
            .finally(() => setPreviewLoading(false));
    }, [initialData?.id]);

    useEffect(() => {
        const companyId = initialData?.company || initialData?.company_id;
        if (config.skip_loan_for_employee && loanEmployees.length === 0 && companyId) {
            setLoadingLoanEmployees(true);
            payrollRunApi.fetchEmployeesDueLoan(companyId, initialData?.id)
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
    }, [config.skip_loan_for_employee, initialData]);

    useEffect(() => {
        if (show && config.override_rebate_requirement && initialData?.id && rebateEmployees.length === 0) {
            setLoadingRebateEmployees(true);
            payrollRunApi.fetchPayrollEmployees(initialData.id)
                .then(data => {
                    const list = Object.entries(data || {}).map(([employeeId, info]) => ({
                        id: String(employeeId),
                        name: info.employee_full_name || '',
                        subtitle: `${info.employee_designation || ''}${info.employee_department ? ` (${info.employee_department})` : ''}`,
                    }));
                    setRebateEmployees(list);
                })
                .catch(err => {
                    console.error('Failed to load employees for rebate', err);
                })
                .finally(() => {
                    setLoadingRebateEmployees(false);
                });
        }
    }, [show, config.override_rebate_requirement, initialData?.id, rebateEmployees.length]);


    useEffect(() => {
        if (!config.override_rebate_requirement) {
            setConfig(prev => ({ ...prev, apply_rebate_for_employees: [] }));
        }
    }, [config.override_rebate_requirement]);

    const handleChange = (field, checked) => {
        setConfig((prev) => ({
            ...prev,
            [field]: checked,
            // Unticking "Skip Loan for Employee" drops the picks. Done here, on the user's
            // action, rather than in an effect: the effect also ran when the modal opened,
            // before the saved flag landed, and wiped the run's saved skip list.
            ...(field === 'skip_loan_for_employee' && !checked ? { skip_loans_for_employees: [] } : {}),
        }));
    };

    const handleFormSubmit = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        const skips = config.include_loans ? (config.skip_loans_for_employees || []) : [];
        onSubmit({ ...config, skip_loans_for_employees: skips, skip_loan_for_employee: skips.length > 0 });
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
                    <Form.Check
                        type="checkbox"
                        id="include_overtime"
                        label="Include Overtime"
                        className="fw-medium"
                        checked={config.include_overtime}
                        onChange={(e) => handleChange('include_overtime', e.target.checked)}
                        disabled={submitting}
                    />
                </Col>
                <Col md={6}>
                    <Form.Check
                        type="checkbox"
                        id="include_bonuses"
                        label="Include Bonuses"
                        className="fw-medium"
                        checked={config.include_bonuses}
                        onChange={(e) => handleChange('include_bonuses', e.target.checked)}
                        disabled={submitting}
                    />
                </Col>
                <Col md={6}>
                    <Form.Check
                        type="checkbox"
                        id="allowance_taxable"
                        label="Allowance Taxable"
                        className="fw-medium"
                        checked={config.allowance_taxable}
                        onChange={(e) => handleChange('allowance_taxable', e.target.checked)}
                        disabled={submitting}
                    />
                </Col>
                <Col md={6}>
                    <Form.Check
                        type="checkbox"
                        id="overtime_taxable"
                        label="Overtime Taxable"
                        className="fw-medium"
                        checked={config.overtime_taxable}
                        onChange={(e) => handleChange('overtime_taxable', e.target.checked)}
                        disabled={submitting}
                    />
                </Col>
                <Col md={6}>
                    <Form.Check
                        type="checkbox"
                        id="bonus_taxable"
                        label="Bonus Taxable"
                        className="fw-medium"
                        checked={config.bonus_taxable}
                        onChange={(e) => handleChange('bonus_taxable', e.target.checked)}
                        disabled={submitting}
                    />
                </Col>
                <Col md={6}>
                    <Form.Check
                        type="checkbox"
                        id="override_rebate_requirement"
                        label="Override Rebate"
                        className="fw-medium"
                        checked={config.override_rebate_requirement}
                        onChange={(e) => handleChange('override_rebate_requirement', e.target.checked)}
                        disabled={submitting}
                    />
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
                    <RecoveryPreviewPanel
                        preview={preview}
                        loading={previewLoading}
                        error={previewError}
                        onRetry={loadPreview}
                        includeLoans={config.include_loans}
                        includeAdvances={config.include_advances}
                        onToggleLoans={(v) => handleChange('include_loans', v)}
                        onToggleAdvances={(v) => handleChange('include_advances', v)}
                        skippedIds={config.skip_loans_for_employees || []}
                        onToggleSkip={toggleSkip}
                        disabled={submitting}
                    />
                </Col>
            </Row>
        </AppModal>
    );
};
