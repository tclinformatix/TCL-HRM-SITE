'use client';

import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Form, Row, Col, Spinner } from 'react-bootstrap';
import { AppModal, UniversalMultiSelectDropdown } from '@/core';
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
                // The run detail returns the saved skips as employee objects; the modal works in ids.
                skip_loans_for_employees: (initialData.skip_loans_for_employees
                    || initialData.skip_loan_for_employees
                    || initialData.skip_loan_for_employee_list
                    || []).map((emp) => String(emp?.employee_id || emp?.id || emp)),
            });
        }
    }, [show, initialData]);

    // What the run will recover, from the calculation's own selection. Loaded once per
    // opening; toggling a switch or a skip only changes what is counted, not what is due.
    const {
        data: preview = null,
        isLoading: previewLoading,
        error: previewQueryError,
        refetch: refetchPreview,
    } = useQuery({
        queryKey: ['payroll-calculate-recovery-preview', initialData?.id],
        queryFn: () => payrollRunApi.fetchRecoveryPreview(initialData.id),
        enabled: Boolean(show && initialData?.id),
    });

    const previewError = previewQueryError ? (previewQueryError.message || 'Unknown error') : '';

    const toggleSkip = (employeeId) => {
        setConfig((prev) => {
            const id = String(employeeId);
            const current = (prev.skip_loans_for_employees || []).map(String);
            const next = current.includes(id) ? current.filter((v) => v !== id) : [...current, id];
            return { ...prev, skip_loans_for_employees: next, skip_loan_for_employee: next.length > 0 };
        });
    };

    const { data: rebateEmployees = [], isLoading: loadingRebateEmployees } = useQuery({
        queryKey: ['payroll-calculate-rebate-employees', initialData?.id],
        queryFn: async () => {
            const data = await payrollRunApi.fetchPayrollEmployees(initialData.id);
            return Object.entries(data || {}).map(([employeeId, info]) => ({
                id: String(employeeId),
                name: info.employee_full_name || '',
                subtitle: `${info.employee_designation || ''}${info.employee_department ? ` (${info.employee_department})` : ''}`,
            }));
        },
        enabled: Boolean(show && config.override_rebate_requirement && initialData?.id),
    });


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
                            <div className="d-flex align-items-center gap-2 py-3 border rounded bg-body-tertiary bg-opacity-25 px-3">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <small className="text-muted">Loading employees for rebate...</small>
                            </div>
                        ) : (
                            <UniversalMultiSelectDropdown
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
                                placeholder="Select employees to apply rebate..."
                                searchPlaceholder="Search employees..."
                                maxHeight="280px"
                                disabled={submitting}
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
                        onRetry={() => refetchPreview()}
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
