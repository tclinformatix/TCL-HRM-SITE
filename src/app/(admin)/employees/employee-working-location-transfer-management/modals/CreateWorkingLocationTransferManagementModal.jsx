'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { workingLocationTransferManagementApi } from '../utils/workingLocationTransferManagementApi';
import { guideAnchor } from '@/guidance/anchor';

const getTodayDate = () => new Date().toISOString().split('T')[0];

const INITIAL_FORM = {
    company: '',
    employee: '',
    transferred_location: '',
    transfer_date: getTodayDate(),
    reason: '',
};

const CreateWorkingLocationTransferManagementModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [showValidationErrors, setShowValidationErrors] = useState(false);

    // Initialize company and form state on modal open
    useEffect(() => {
        if (show) {
            const initialCompany =
                preselectedCompany ||
                (companies.length > 0 ? String(companies[0].id) : '');

            setFormData({
                ...INITIAL_FORM,
                company: initialCompany,
                transfer_date: getTodayDate(),
            });
            setShowValidationErrors(false);
        }
    }, [show, preselectedCompany, companies]);

    // Dynamic Employee & Location Lookup using useDependencyDropdowns (only loads page 1, with async search/scroll)
    const {
        fields: modalFields,
        handleFilterChange: handleModalFilterChange,
    } = useDependencyDropdowns(
        workingLocationTransferManagementApi.getUtils,
        {
            company: {
                value: formData.company,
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
                    const fullName = [
                        emp.employee_first_name,
                        emp.employee_middle_name,
                        emp.employee_last_name,
                    ]
                        .filter(Boolean)
                        .join(' ');
                    const dept = emp.employee_department__name ? ` - ${emp.employee_department__name}` : '';
                    const desig = emp.employee_designation__title ? ` (${emp.employee_designation__title})` : '';
                    return `${fullName} [${emp.employee_id}]${dept}${desig}`;
                },
            },
            transferred_location: {
                value: formData.transferred_location,
                dependsOn: 'company',
                apiKey: 'location',
                queryParamKey: 'transferred_location',
                responseKey: 'locations',
                pageParam: 'locations_page',
                label: 'Transferred Location',
                valueKey: 'id',
                labelKey: (loc) => (loc.location_code ? `${loc.name} (${loc.location_code})` : loc.name),
            },
        },
        { syncUrl: false }
    );

    const employeeField = modalFields.find((f) => f.queryParamKey === 'employee_id');
    const locationField = modalFields.find((f) => f.queryParamKey === 'transferred_location');

    const handleChange = (field, value) => {
        setFormData((prev) => {
            const next = { ...prev, [field]: value };
            if (field === 'company') {
                next.employee = '';
                next.transferred_location = '';
            }
            return next;
        });
    };

    const validationErrors = useMemo(() => {
        const errors = {};
        if (!formData.company && companies.length > 0) {
            errors.company = 'Please select a company.';
        }
        if (!formData.employee) {
            errors.employee = 'Employee selection is required.';
        }
        if (!formData.transferred_location) {
            errors.transferred_location = 'Transferred location is required.';
        }
        if (!formData.transfer_date) {
            errors.transfer_date = 'Transfer effective date is required.';
        }
        if (!formData.reason?.trim()) {
            errors.reason = 'Reason for transfer is required.';
        }
        return errors;
    }, [formData, companies.length]);

    const isFormValid = Object.keys(validationErrors).length === 0;

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setShowValidationErrors(true);
        if (!isFormValid) return;

        const payload = {
            employee: formData.employee,
            transferred_location: Number(formData.transferred_location),
            transfer_date: formData.transfer_date,
            reason: formData.reason.trim(),
        };

        onSubmit?.(payload);
    };

    return (
        <AppModal
            guideId="employee-working-location-transfer-management.create"
            show={show}
            onHide={onHide}
            title="Create Working Location Transfer Request"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={submitting ? 'Creating...' : 'Create Transfer Request'}
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* 1. Company Selection */}
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={formData.company}
                            onChange={(e) => {
                                handleChange('company', e.target.value);
                                handleModalFilterChange('company_id', e.target.value);
                            }}
                            disabled={submitting}
                        />
                    </Col>

                    {/* 2. Employee Selection */}
                    {employeeField && (
                        <Col md={12} {...guideAnchor('employee-working-location-transfer-management.create.field.target_employee')}>
                            <Form.Group>
                                <Form.Label className="fs-13 fw-semibold">
                                    Target Employee <span className="text-danger">*</span>
                                </Form.Label>
                                <UniversalSearchableDropdown
                                    options={employeeField.options}
                                    fetchOptions={employeeField.fetchOptions}
                                    value={formData.employee}
                                    initialOption={employeeField.initialOption}
                                    initialLabel={employeeField.initialLabel}
                                    onChange={(e, payload) => {
                                        handleChange('employee', e.target.value);
                                        handleModalFilterChange('employee_id', e.target.value, payload);
                                    }}
                                    placeholder="Search & select employee..."
                                    name="employee"
                                    showIcon={false}
                                    isClearable={true}
                                    disabled={employeeField.disabled || !formData.company}
                                    valueKey="value"
                                    labelKey="label"
                                    hasMore={employeeField.hasMore}
                                    nextUrl={employeeField.nextUrl}
                                    isInvalid={showValidationErrors && Boolean(validationErrors.employee)}
                                />
                                {showValidationErrors && validationErrors.employee && (
                                    <div className="text-danger mt-1 small fw-semibold">
                                        {validationErrors.employee}
                                    </div>
                                )}
                            </Form.Group>
                        </Col>
                    )}

                    {/* 3. Destination Working Location */}
                    {locationField && (
                        <Col md={8} {...guideAnchor('employee-working-location-transfer-management.create.field.destination_working_location')}>
                            <Form.Group>
                                <Form.Label className="fs-13 fw-semibold">
                                    Destination Working Location <span className="text-danger">*</span>
                                </Form.Label>
                                <UniversalSearchableDropdown
                                    options={locationField.options}
                                    fetchOptions={locationField.fetchOptions}
                                    value={formData.transferred_location}
                                    initialOption={locationField.initialOption}
                                    initialLabel={locationField.initialLabel}
                                    onChange={(e, payload) => {
                                        handleChange('transferred_location', e.target.value);
                                        handleModalFilterChange('transferred_location', e.target.value, payload);
                                    }}
                                    placeholder="Select destination location..."
                                    name="transferred_location"
                                    showIcon={false}
                                    isClearable={true}
                                    disabled={locationField.disabled || !formData.company}
                                    valueKey="value"
                                    labelKey="label"
                                    hasMore={locationField.hasMore}
                                    nextUrl={locationField.nextUrl}
                                    isInvalid={showValidationErrors && Boolean(validationErrors.transferred_location)}
                                />
                                {showValidationErrors && validationErrors.transferred_location && (
                                    <div className="text-danger mt-1 small fw-semibold">
                                        {validationErrors.transferred_location}
                                    </div>
                                )}
                            </Form.Group>
                        </Col>
                    )}

                    {/* 4. Transfer Effective Date */}
                    <Col md={4} {...guideAnchor('employee-working-location-transfer-management.create.field.transfer_date')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Transfer Date <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.transfer_date}
                                onChange={(e) => handleChange('transfer_date', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.transfer_date)}
                            />
                            {showValidationErrors && validationErrors.transfer_date && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.transfer_date}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 5. Transfer Reason & Justification */}
                    <Col md={12} {...guideAnchor('employee-working-location-transfer-management.create.field.transfer_reason_justification')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Transfer Reason & Justification <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Explain the business, operational, or personal reason for this location transfer..."
                                value={formData.reason}
                                onChange={(e) => handleChange('reason', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.reason)}
                            />
                            {showValidationErrors && validationErrors.reason && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.reason}
                                </div>
                            )}
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default CreateWorkingLocationTransferManagementModal;
