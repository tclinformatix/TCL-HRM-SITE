'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import StatusBadge from '@/components/ui/StatusBadge';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';
import { salaryIncrementManagementApi } from '../utils/salaryIncrementManagementApi';
import {
    DESIGNATION_DROPDOWN_CONFIG,
    SALARY_STRUCTURE_DROPDOWN_CONFIG,
    LOCATION_DROPDOWN_CONFIG,
    DEPARTMENT_DROPDOWN_CONFIG,
} from '../utils/dropdownConfigs';

const EditSalaryIncrementModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    companyId = '',
    submitting = false,
}) => {
    const effectiveCompanyId = companyId || record?.company_id || record?.company || '1';

    const [formData, setFormData] = useState({
        final_amount: '',
        increment_percentage: '',
        final_designation: '',
        final_salary_structure: '',
        final_working_location: '',
        final_department: '',
        effective_from: '',
        remarks: '',
    });

    const today = useMemo(() => new Date().toISOString().split('T')[0], []);

    useEffect(() => {
        if (show && record) {
            const base = parseFloat(record?.current_salary || 0);
            const pct = record.increment_percentage ? parseFloat(record.increment_percentage) : 0;
            const computedFinal =
                base > 0 && pct > 0
                    ? (base * (1 + pct / 100)).toFixed(2)
                    : record?.final_salary
                    ? String(parseFloat(record.final_salary))
                    : '';

            setFormData({
                final_amount: computedFinal,
                increment_percentage: record.increment_percentage ? String(record.increment_percentage) : '',
                final_designation: record.final_designation ? String(record.final_designation) : (record.final_designation_details?.id ? String(record.final_designation_details.id) : ''),
                final_salary_structure: record.final_salary_structure ? String(record.final_salary_structure) : (record.final_salary_structure_details?.id ? String(record.final_salary_structure_details.id) : ''),
                final_working_location: record.final_working_location ? String(record.final_working_location) : (record.final_working_location_details?.id ? String(record.final_working_location_details.id) : ''),
                final_department: record.final_department ? String(record.final_department) : (record.final_department_details?.id ? String(record.final_department_details.id) : ''),
                effective_from: record.effective_from || '',
                remarks: record.remarks || '',
            });
        }
    }, [show, record]);

    // Cascading dropdowns via useDependencyDropdowns
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: effectiveCompanyId,
                queryParamKey: 'company_id',
            },
            designation: {
                ...DESIGNATION_DROPDOWN_CONFIG,
                value: formData.final_designation,
                dependsOn: 'company',
            },
            salary_structure: {
                ...SALARY_STRUCTURE_DROPDOWN_CONFIG,
                value: formData.final_salary_structure,
                dependsOn: 'company',
            },
            location: {
                ...LOCATION_DROPDOWN_CONFIG,
                value: formData.final_working_location,
                dependsOn: 'company',
                queryParamKey: 'location_id',
            },
            department: {
                ...DEPARTMENT_DROPDOWN_CONFIG,
                value: formData.final_department,
                dependsOn: 'company',
                optionalDependsOn: 'location',
                queryParamKey: 'department_id',
            },
        }),
        [effectiveCompanyId, formData.final_designation, formData.final_salary_structure, formData.final_working_location, formData.final_department]
    );

    const {
        fields,
        handleFilterChange,
    } = useDependencyDropdowns(salaryIncrementManagementApi.getUtils, dropdownConfig, {
        syncUrl: false,
    });

    const designationField = fields.find((f) => f.apiKey === 'designation' || f.queryParamKey === 'final_designation');
    const salaryStructureField = fields.find((f) => f.apiKey === 'salary_structure' || f.queryParamKey === 'final_salary_structure');
    const locationField = fields.find((f) => f.apiKey === 'location' || f.queryParamKey === 'location_id' || f.queryParamKey === 'final_working_location');
    const departmentField = fields.find((f) => f.apiKey === 'department' || f.queryParamKey === 'department_id' || f.queryParamKey === 'final_department');

    const baseSalary = useMemo(() => {
        return parseFloat(record?.current_salary || 0);
    }, [record?.current_salary]);

    const handleFinalAmountChange = (val) => {
        const parsed = parseFloat(val);
        const base = baseSalary;
        let pct = '';
        if (base > 0 && !isNaN(parsed) && parsed > base) {
            pct = (((parsed - base) / base) * 100).toFixed(2);
        }
        setFormData((prev) => ({
            ...prev,
            final_amount: val,
            increment_percentage: pct,
        }));
    };

    const finalAmountError = useMemo(() => {
        if (!formData.final_amount) return '';
        const parsed = parseFloat(formData.final_amount);
        if (isNaN(parsed) || parsed <= 0) {
            return 'Please enter a valid final amount greater than 0.';
        }
        if (baseSalary > 0 && parsed <= baseSalary) {
            return `Final amount must be greater than current salary (${formatCurrency(baseSalary)}) for an increment.`;
        }
        return '';
    }, [formData.final_amount, baseSalary]);

    // Live calculation based on current salary and increment %
    const calculation = useMemo(() => {
        const base = baseSalary;
        const parsedFinal = parseFloat(formData.final_amount);
        const pct = parseFloat(formData.increment_percentage);

        if (isNaN(parsedFinal) || parsedFinal <= base || isNaN(pct) || pct <= 0 || base <= 0) {
            return {
                baseSalary: base,
                incrementAmount: 0,
                finalSalary: base,
                isValidPct: false,
            };
        }

        const incAmount = parsedFinal - base;
        return {
            baseSalary: base,
            incrementAmount: incAmount,
            finalSalary: parsedFinal,
            isValidPct: true,
        };
    }, [baseSalary, formData.final_amount, formData.increment_percentage]);

    const validate = () => {
        if (!formData.final_amount || parseFloat(formData.final_amount) <= 0) {
            showToast('Please enter a valid final amount', 'warning');
            return false;
        }
        if (baseSalary > 0 && parseFloat(formData.final_amount) <= baseSalary) {
            showToast(`Final amount must be greater than current salary (${formatCurrency(baseSalary)})`, 'warning');
            return false;
        }
        if (!formData.increment_percentage || isNaN(formData.increment_percentage) || Number(formData.increment_percentage) <= 0) {
            showToast('Please enter a final amount that results in an increment', 'warning');
            return false;
        }
        if (!formData.final_designation) {
            showToast('Please select a designation', 'warning');
            return false;
        }
        if (!formData.final_salary_structure) {
            showToast('Please select a salary structure', 'warning');
            return false;
        }
        if (!formData.final_working_location) {
            showToast('Please select a working location', 'warning');
            return false;
        }
        if (!formData.final_department) {
            showToast('Please select a department', 'warning');
            return false;
        }
        if (!formData.effective_from) {
            showToast('Please select an effective start date', 'warning');
            return false;
        }
        return true;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!validate()) return;

        onSubmit({
            increment_percentage: String(parseFloat(formData.increment_percentage).toFixed(2)),
            final_designation: Number(formData.final_designation),
            final_salary_structure: Number(formData.final_salary_structure),
            final_working_location: Number(formData.final_working_location),
            final_department: Number(formData.final_department),
            effective_from: formData.effective_from,
            remarks: formData.remarks || '',
        });
    };

    const emp = record?.employee_details || {};

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Salary Increment Request"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Row className="g-3">
                {/* 1. Fixed Employee Profile Header */}
                <Col md={12}>
                    <div className="p-3 border rounded-2 bg-light-subtle">
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2 pb-2 border-bottom">
                            <div className="d-flex align-items-center gap-2">
                                <IconifyIcon
                                    icon="solar:user-circle-bold"
                                    className="text-primary fs-22"
                                />
                                <div>
                                    <span className="fw-semibold text-dark fs-14 d-block">
                                        {emp.employee_full_name || emp.name || 'Employee'}
                                    </span>
                                    <span className="text-muted fs-11 font-monospace">
                                        ID: {emp.employee_id || '—'}
                                    </span>
                                </div>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                                <StatusBadge value={emp.employee_status || 'Active'} />
                                <StatusBadge value={record?.status_display || record?.status || 'Draft'} />
                            </div>
                        </div>

                        {/* Live Increment Metric Bar */}
                        <div className="p-2 border rounded bg-body d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <div>
                                <span className="text-muted fs-11 d-block">Current Salary</span>
                                <span className="fw-bold text-dark fs-13 font-monospace">
                                    {formatCurrency(calculation.baseSalary)}
                                </span>
                            </div>
                            <div className="text-center">
                                <span className="text-muted fs-11 d-block">Increment Percentage</span>
                                <Badge bg="primary" className="badge-soft-primary fs-12 fw-semibold px-2">
                                    {formData.increment_percentage ? `+${formData.increment_percentage}%` : '0.00%'}
                                </Badge>
                            </div>
                            <div className="text-center">
                                <span className="text-muted fs-11 d-block">Increment Amount</span>
                                <span className="fw-semibold text-primary fs-13 font-monospace">
                                    +{formatCurrency(calculation.incrementAmount)}
                                </span>
                            </div>
                            <div className="text-end">
                                <span className="text-muted fs-11 d-block">Final Proposed Salary</span>
                                <span className="fw-bold text-success fs-14 font-monospace">
                                    {formatCurrency(calculation.finalSalary)}
                                </span>
                            </div>
                        </div>
                    </div>
                </Col>

                {/* 2. Final Amount & Increment Percentage */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-medium">
                            Final Amount (৳) <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="number"
                            step="0.01"
                            min="0.01"
                            placeholder={
                                baseSalary > 0
                                    ? `e.g. ${baseSalary + 5000}`
                                    : 'Enter final amount'
                            }
                            value={formData.final_amount}
                            onChange={(e) => handleFinalAmountChange(e.target.value)}
                            disabled={submitting}
                            required
                            isInvalid={Boolean(finalAmountError)}
                        />
                        {finalAmountError && (
                            <Form.Control.Feedback type="invalid" className="fs-12">
                                {finalAmountError}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                </Col>

                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-medium">
                            Increment Percentage (%) <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.increment_percentage ? `${formData.increment_percentage}%` : ''}
                            placeholder="0.00%"
                            disabled
                            className="bg-light font-monospace fw-semibold"
                        />
                        <Form.Text className="text-muted fs-11">
                            Calculated automatically from final amount
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* 3. Proposed Designation Dropdown */}
                <Col md={6}>
                    {designationField && (
                        <UniversalSearchableDropdown
                            label={designationField.label}
                            required
                            options={designationField.options}
                            fetchOptions={designationField.fetchOptions}
                            value={formData.final_designation}
                            initialOption={
                                record?.final_designation_details
                                    ? {
                                          value: String(record.final_designation_details.id),
                                          label: record.final_designation_details.title,
                                      }
                                    : null
                            }
                            onChange={(e) => {
                                const val = e?.target?.value ?? e;
                                setFormData((prev) => ({ ...prev, final_designation: val }));
                                handleFilterChange('final_designation', val);
                            }}
                            placeholder="Select Proposed Designation..."
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                            hasMore={designationField.hasMore}
                            nextUrl={designationField.nextUrl}
                        />
                    )}
                </Col>

                {/* 4. Proposed Salary Structure Dropdown */}
                <Col md={6}>
                    {salaryStructureField && (
                        <UniversalSearchableDropdown
                            label={salaryStructureField.label}
                            required
                            options={salaryStructureField.options}
                            fetchOptions={salaryStructureField.fetchOptions}
                            value={formData.final_salary_structure}
                            initialOption={
                                record?.final_salary_structure_details
                                    ? {
                                          value: String(record.final_salary_structure_details.id),
                                          label: record.final_salary_structure_details.structure_name,
                                      }
                                    : null
                            }
                            onChange={(e) => {
                                const val = e?.target?.value ?? e;
                                setFormData((prev) => ({ ...prev, final_salary_structure: val }));
                                handleFilterChange('final_salary_structure', val);
                            }}
                            placeholder="Select Proposed Structure..."
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                            hasMore={salaryStructureField.hasMore}
                            nextUrl={salaryStructureField.nextUrl}
                        />
                    )}
                </Col>

                {/* 5. Proposed Location Dropdown */}
                <Col md={6}>
                    {locationField && (
                        <UniversalSearchableDropdown
                            label={locationField.label}
                            required
                            options={locationField.options}
                            fetchOptions={locationField.fetchOptions}
                            value={formData.final_working_location}
                            initialOption={
                                record?.final_working_location_details
                                    ? {
                                          value: String(record.final_working_location_details.id),
                                          label: record.final_working_location_details.name,
                                      }
                                    : null
                            }
                            onChange={(e) => {
                                const val = e?.target?.value ?? e;
                                setFormData((prev) => ({ ...prev, final_working_location: val, final_department: '' }));
                                handleFilterChange('final_working_location', val);
                            }}
                            placeholder="Select Proposed Location..."
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                            hasMore={locationField.hasMore}
                            nextUrl={locationField.nextUrl}
                        />
                    )}
                </Col>

                {/* 6. Proposed Department Dropdown */}
                <Col md={6}>
                    {departmentField && (
                        <UniversalSearchableDropdown
                            label={departmentField.label}
                            required
                            options={departmentField.options}
                            fetchOptions={departmentField.fetchOptions}
                            value={formData.final_department}
                            initialOption={
                                record?.final_department_details
                                    ? {
                                          value: String(record.final_department_details.id),
                                          label: record.final_department_details.name,
                                      }
                                    : null
                            }
                            onChange={(e) => {
                                const val = e?.target?.value ?? e;
                                setFormData((prev) => ({ ...prev, final_department: val }));
                                handleFilterChange('final_department', val);
                            }}
                            placeholder="Select Proposed Department..."
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                            hasMore={departmentField.hasMore}
                            nextUrl={departmentField.nextUrl}
                        />
                    )}
                </Col>

                {/* 7. Effective From Date Picker */}
                <Col md={12}>
                    <UniversalDatePicker
                        label="Effective From"
                        required
                        min={today}
                        value={formData.effective_from}
                        onChange={(e) =>
                            setFormData((prev) => ({ ...prev, effective_from: e.target.value }))
                        }
                    />
                </Col>

                {/* 8. Remarks */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label>Remarks</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={2}
                            placeholder="Add any relevant remarks or appraisal notes..."
                            value={formData.remarks}
                            onChange={(e) =>
                                setFormData((prev) => ({ ...prev, remarks: e.target.value }))
                            }
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditSalaryIncrementModal;
