'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { employeeSalaryIncrementRequestApi } from '../utils/employeeSalaryIncrementRequestApi';
import {
    DESIGNATION_DROPDOWN_CONFIG,
    SALARY_STRUCTURE_DROPDOWN_CONFIG,
    LOCATION_DROPDOWN_CONFIG,
    DEPARTMENT_DROPDOWN_CONFIG,
} from '@/utils/dropdownConfigs';
import { formatCurrency } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

const EditSalaryIncrementRequestModal = ({
    show,
    onHide,
    onSubmit,
    record,
    companyId = '',
    submitting = false,
}) => {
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

    const activeCompanyId = companyId || record?.company || record?.company_id || 1;

    // Prepopulate form state from record
    useEffect(() => {
        if (show && record) {
            const base = parseFloat(record?.current_salary || 0);
            const pct = record.increment_percentage !== undefined && record.increment_percentage !== null
                ? parseFloat(record.increment_percentage)
                : 0;
            const computedFinal =
                base > 0 && pct > 0
                    ? (base * (1 + pct / 100)).toFixed(2)
                    : record?.final_salary
                    ? String(parseFloat(record.final_salary))
                    : '';

            setFormData({
                final_amount: computedFinal,
                increment_percentage: record.increment_percentage !== undefined && record.increment_percentage !== null
                    ? String(record.increment_percentage)
                    : '',
                final_designation: record.final_designation ? String(record.final_designation) : '',
                final_salary_structure: record.final_salary_structure ? String(record.final_salary_structure) : '',
                final_working_location: record.final_working_location ? String(record.final_working_location) : '',
                final_department: record.final_department ? String(record.final_department) : '',
                effective_from: record.effective_from || '',
                remarks: record.remarks || '',
            });
        }
    }, [show, record]);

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

    // Live Calculation of Increment & Final Salary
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

    // Cascading dropdown configuration using shared dropdown configs
    const dropdownConfig = useMemo(
        () => ({
            company: {
                value: activeCompanyId,
                queryParamKey: 'company_id',
            },
            designation: {
                ...DESIGNATION_DROPDOWN_CONFIG,
                label: 'Proposed Designation',
                value: formData.final_designation,
                dependsOn: 'company',
            },
            salary_structure: {
                ...SALARY_STRUCTURE_DROPDOWN_CONFIG,
                label: 'Proposed Salary Structure',
                value: formData.final_salary_structure,
                dependsOn: 'company',
            },
            location: {
                ...LOCATION_DROPDOWN_CONFIG,
                label: 'Proposed Working Location',
                value: formData.final_working_location,
                dependsOn: 'company',
                queryParamKey: 'location_id',
            },
            department: {
                ...DEPARTMENT_DROPDOWN_CONFIG,
                label: 'Proposed Department',
                value: formData.final_department,
                dependsOn: 'company',
                optionalDependsOn: 'location',
                queryParamKey: 'department_id',
            },
        }),
        [
            activeCompanyId,
            formData.final_designation,
            formData.final_salary_structure,
            formData.final_working_location,
            formData.final_department,
        ]
    );

    const { fields } = useDependencyDropdowns(
        employeeSalaryIncrementRequestApi.getUtils,
        dropdownConfig,
        { syncUrl: false }
    );

    const designationField = fields.find((f) => f.apiKey === 'designation');
    const salaryStructureField = fields.find((f) => f.apiKey === 'salary_structure');
    const locationField = fields.find((f) => f.apiKey === 'location');
    const departmentField = fields.find((f) => f.apiKey === 'department');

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
        if (!formData.effective_from) {
            showToast('Please select an effective start date', 'warning');
            return false;
        }
        if (!formData.final_designation) {
            showToast('Please select a proposed designation', 'warning');
            return false;
        }
        if (!formData.final_salary_structure) {
            showToast('Please select a proposed salary structure', 'warning');
            return false;
        }
        if (!formData.final_working_location) {
            showToast('Please select a proposed working location', 'warning');
            return false;
        }
        if (!formData.final_department) {
            showToast('Please select a proposed department', 'warning');
            return false;
        }
        return true;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!validate()) return;

        onSubmit(record?.id, {
            increment_percentage: String(parseFloat(formData.increment_percentage).toFixed(2)),
            final_designation: Number(formData.final_designation),
            final_salary_structure: Number(formData.final_salary_structure),
            final_working_location: Number(formData.final_working_location),
            final_department: Number(formData.final_department),
            effective_from: formData.effective_from,
            remarks: formData.remarks || '',
        });
    };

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
                {/* 1. Base Salary & Current Information */}
                <Col md={12}>
                    <div className="p-3 border rounded-2 bg-light-subtle d-flex align-items-center justify-content-between flex-wrap gap-2">
                        <div>
                            <span className="text-muted fs-11 text-uppercase fw-semibold d-block">
                                Current Base Salary
                            </span>
                            <span className="fw-semibold text-primary font-monospace fs-15">
                                {formatCurrency(record?.current_salary)}
                            </span>
                        </div>
                        <div className="text-end">
                            <span className="text-muted fs-11 text-uppercase fw-semibold d-block">
                                Reference Status
                            </span>
                            <span className="badge bg-secondary-subtle text-secondary fs-12">
                                {record?.status_display || record?.status || 'Draft'}
                            </span>
                        </div>
                    </div>
                </Col>

                {/* 2. Final Amount & Increment Percentage Inputs */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fw-semibold fs-12">
                            Final Amount (৳) <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="number"
                            step="0.01"
                            min="0.01"
                            placeholder={
                                baseSalary > 0
                                    ? `e.g. ${baseSalary + 1000}`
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
                        <Form.Label className="fw-semibold fs-12">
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

                {/* 3. Live Salary Increment Preview Card */}
                {calculation.isValidPct && calculation.baseSalary > 0 && (
                    <Col md={12}>
                        <div className="p-2 px-3 border border-success-subtle rounded-2 bg-success-subtle bg-opacity-25 d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <div className="d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:calculator-minimalistic-broken" className="text-success fs-20" />
                                <span className="fs-12 text-dark">
                                    Projected Increment: <strong>+{formatCurrency(calculation.incrementAmount)}</strong>
                                </span>
                            </div>
                            <div className="fs-13">
                                Projected Final Salary:{' '}
                                <strong className="text-success font-monospace fs-14">
                                    {formatCurrency(calculation.finalSalary)}
                                </strong>
                            </div>
                        </div>
                    </Col>
                )}

                {/* 4. Proposed Designation & Salary Structure */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Proposed Designation"
                        required
                        options={designationField?.options || []}
                        fetchOptions={designationField?.fetchOptions}
                        initialOption={
                            record?.final_designation_details
                                ? {
                                      value: String(record.final_designation_details.id),
                                      label: record.final_designation_details.title,
                                  }
                                : null
                        }
                        value={formData.final_designation}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            setFormData((prev) => ({ ...prev, final_designation: val }));
                        }}
                        placeholder="Search & select designation..."
                        showIcon={false}
                        disabled={designationField?.disabled || !activeCompanyId}
                        hasMore={designationField?.hasMore}
                        nextUrl={designationField?.nextUrl}
                    />
                </Col>
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Proposed Salary Structure"
                        required
                        options={salaryStructureField?.options || []}
                        fetchOptions={salaryStructureField?.fetchOptions}
                        initialOption={
                            record?.final_salary_structure_details
                                ? {
                                      value: String(record.final_salary_structure_details.id),
                                      label: record.final_salary_structure_details.structure_name,
                                  }
                                : null
                        }
                        value={formData.final_salary_structure}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            setFormData((prev) => ({ ...prev, final_salary_structure: val }));
                        }}
                        placeholder="Search & select structure..."
                        showIcon={false}
                        disabled={salaryStructureField?.disabled || !activeCompanyId}
                        hasMore={salaryStructureField?.hasMore}
                        nextUrl={salaryStructureField?.nextUrl}
                    />
                </Col>

                {/* 5. Proposed Location & Department */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Proposed Working Location"
                        required
                        options={locationField?.options || []}
                        fetchOptions={locationField?.fetchOptions}
                        initialOption={
                            record?.final_working_location_details
                                ? {
                                      value: String(record.final_working_location_details.id),
                                      label: record.final_working_location_details.name,
                                  }
                                : null
                        }
                        value={formData.final_working_location}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            setFormData((prev) => ({
                                ...prev,
                                final_working_location: val,
                                final_department: '',
                            }));
                        }}
                        placeholder="Search & select location..."
                        showIcon={false}
                        disabled={locationField?.disabled || !activeCompanyId}
                        hasMore={locationField?.hasMore}
                        nextUrl={locationField?.nextUrl}
                    />
                </Col>
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Proposed Department"
                        required
                        options={departmentField?.options || []}
                        fetchOptions={departmentField?.fetchOptions}
                        initialOption={
                            record?.final_department_details
                                ? {
                                      value: String(record.final_department_details.id),
                                      label: record.final_department_details.name,
                                  }
                                : null
                        }
                        value={formData.final_department}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            setFormData((prev) => ({ ...prev, final_department: val }));
                        }}
                        placeholder="Search & select department..."
                        showIcon={false}
                        disabled={departmentField?.disabled || !activeCompanyId}
                        hasMore={departmentField?.hasMore}
                        nextUrl={departmentField?.nextUrl}
                    />
                </Col>

                {/* 6. Effective From */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold fs-12">
                            Effective From <span className="text-danger">*</span>
                        </Form.Label>
                        <UniversalDatePicker
                            name="effective_from"
                            value={formData.effective_from}
                            min="today"
                            onChange={(e) => {
                                const val = e?.target ? e.target.value : e;
                                setFormData((prev) => ({
                                    ...prev,
                                    effective_from: val,
                                }));
                            }}
                            required
                        />
                    </Form.Group>
                </Col>

                {/* 7. Remarks */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold fs-12">Remarks / Rationale</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder="Provide any justification or notes regarding this increment request..."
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

export default React.memo(EditSalaryIncrementRequestModal);
