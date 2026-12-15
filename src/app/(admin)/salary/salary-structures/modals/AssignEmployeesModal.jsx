'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
    CrudModal,
    IconifyIcon,
    RHFDatePicker,
    RHFMultiSelectDropdown,
    RHFNumberInput,
    RHFTextarea,
    formatCurrency,
    showToast,
    todayDhaka,
    zodResolver,
} from '@/core';
import { salaryStructureApi } from '../utils/salaryStructureApi';

const assignEmployeesSchema = z.object({
    employees: z.array(z.string()).min(1, 'Please select at least one employee to assign.'),
    effective_from: z.string().min(1, 'Effective from date is required.'),
    effective_to: z.string().optional().default(''),
    custom_salary: z.union([z.number(), z.string()]).optional().default(''),
    remarks: z.string().max(300).optional().default(''),
});

const AssignEmployeesModal = ({
    show,
    onHide,
    structureId,
    structureName = '',
    companyId,
    salaryType = 'BASE_SALARY',
    defaultRate = '',
    alreadyAssignedEmployeeIds = [],
    onSuccess,
}) => {
    const isHourly = salaryType === 'HOURLY';

    const defaultValues = useMemo(
        () => ({
            employees: [],
            effective_from: todayDhaka(),
            effective_to: '',
            custom_salary: '',
            remarks: '',
        }),
        []
    );

    const form = useForm({
        resolver: zodResolver(assignEmployeesSchema),
        defaultValues,
    });

    const {
        reset,
        control,
        formState: { isSubmitting },
    } = form;

    const selectedEmployeeIds = useWatch({ control, name: 'employees' }) || [];

    useEffect(() => {
        if (show) {
            reset({
                ...defaultValues,
                effective_from: todayDhaka(),
            });
        }
    }, [show, reset, defaultValues]);

    const handleFormSubmit = async (values) => {
        const customRate = String(values.custom_salary ?? '').trim();
        try {
            const payload = {
                employees: values.employees,
                effective_from: values.effective_from,
                effective_to: values.effective_to || null,
                custom_base_salary: !isHourly && customRate ? customRate : null,
                custom_hourly_rate: isHourly && customRate ? customRate : null,
                remarks: (values.remarks || '').trim(),
            };

            const res = await salaryStructureApi.assignEmployees(structureId, payload);
            showToast(
                res?.message ||
                    `Assigned ${values.employees.length} employee(s) to ${structureName || 'salary structure'}`,
                'success'
            );
            onSuccess?.(res);
            onHide();
        } catch (err) {
            showToast(err.message || 'Failed to assign employees.', 'danger');
        }
    };

    return (
        <CrudModal
            show={show}
            onHide={onHide}
            title="Assign Employees to Salary Structure"
            size="lg"
            form={form}
            onSubmit={handleFormSubmit}
            submitLabel={`Assign ${selectedEmployeeIds.length} Employee${selectedEmployeeIds.length !== 1 ? 's' : ''}`}
            submitIcon="solar:user-plus-broken"
            submitVariant="primary"
            submitting={isSubmitting}
            submitDisabled={!structureId || selectedEmployeeIds.length === 0 || isSubmitting}
        >
            <div className="text-center mb-3">
                <div
                    className="avatar-lg rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center"
                    style={{ width: '56px', height: '56px', backgroundColor: 'rgba(59, 130, 246, 0.1)' }}
                >
                    <IconifyIcon
                        icon="solar:user-plus-broken"
                        className="text-primary"
                        style={{ fontSize: '32px' }}
                    />
                </div>
                <h5 className="fs-15 mb-1">Assign Employees</h5>
                <p className="text-muted fs-12 mb-0">
                    Salary Structure:{' '}
                    <strong className="text-body-emphasis">{structureName || `#${structureId}`}</strong>
                    {defaultRate && (
                        <span className="ms-2 badge bg-body-tertiary text-body border font-monospace">
                            Default {isHourly ? 'Rate' : 'Base'}: {formatCurrency(defaultRate)}
                        </span>
                    )}
                </p>
            </div>

            <Row className="g-3">
                {/* Employee Selection via RHFMultiSelectDropdown */}
                <Col md={12}>
                    <RHFMultiSelectDropdown
                        name="employees"
                        type="employee"
                        utilsApi={salaryStructureApi.getUtils}
                        companyId={companyId}
                        formatOption={(opt) => ({
                            ...opt,
                            pills: alreadyAssignedEmployeeIds.includes(String(opt.id))
                                ? [{ text: 'Already Assigned', variant: 'warning' }]
                                : undefined,
                        })}
                        maxHeight="260px"
                    />
                </Col>

                {/* Effective Dates */}
                <Col md={6}>
                    <RHFDatePicker
                        name="effective_from"
                        label="Effective From"
                        size="sm"
                        required
                    />
                </Col>

                <Col md={6}>
                    <RHFDatePicker
                        name="effective_to"
                        label="Effective To (Optional)"
                        size="sm"
                    />
                </Col>

                {/* Optional Custom Compensation Rate */}
                <Col md={12}>
                    <RHFNumberInput
                        name="custom_salary"
                        label={
                            <span className="d-flex justify-content-between w-100">
                                <span>
                                    Custom {isHourly ? 'Hourly Rate' : 'Base Salary'}{' '}
                                    <span className="text-muted fw-normal">(Optional Override)</span>
                                </span>
                                {defaultRate && (
                                    <span className="text-muted fs-11 font-monospace ms-2">
                                        Default: {formatCurrency(defaultRate)}
                                    </span>
                                )}
                            </span>
                        }
                        step="0.01"
                        size="sm"
                        placeholder={
                            defaultRate
                                ? `Leave blank to use default (${defaultRate})`
                                : 'Leave blank to use structure default'
                        }
                        helperText="If specified, this compensation rate overrides the structure default for all assigned employees."
                    />
                </Col>

                {/* Remarks */}
                <Col md={12}>
                    <RHFTextarea
                        name="remarks"
                        label="Remarks (Optional)"
                        rows={2}
                        size="sm"
                        placeholder="Add optional assignment notes or authorization remarks..."
                        maxLength={300}
                    />
                </Col>
            </Row>
        </CrudModal>
    );
};

export default React.memo(AssignEmployeesModal);
