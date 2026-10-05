'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { workingLocationTransferManagementApi } from '../utils/workingLocationTransferManagementApi';
import { guideAnchor } from '@/guidance/anchor';

const EditWorkingLocationTransferManagementModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    companyId = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        transferred_location: '',
        transfer_date: '',
        reason: '',
    });
    const [showValidationErrors, setShowValidationErrors] = useState(false);

    // Initialize from record
    useEffect(() => {
        if (show && record) {
            const initialLocation = record.transferred_location
                ? String(record.transferred_location)
                : record.transferred_location_details?.id
                ? String(record.transferred_location_details.id)
                : '';

            setFormData({
                transferred_location: initialLocation,
                transfer_date: record.transfer_date || '',
                reason: record.reason || '',
            });
            setShowValidationErrors(false);
        }
    }, [show, record]);

    // Dynamic Location Lookup using useDependencyDropdowns
    const {
        fields: modalFields,
        handleFilterChange: handleModalFilterChange,
    } = useDependencyDropdowns(
        workingLocationTransferManagementApi.getUtils,
        {
            company: {
                value: companyId,
                queryParamKey: 'company_id',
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

    const locationField = modalFields.find((f) => f.queryParamKey === 'transferred_location');

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const validationErrors = useMemo(() => {
        const errors = {};
        if (!formData.transferred_location) {
            errors.transferred_location = 'Destination working location is required.';
        }
        if (!formData.transfer_date) {
            errors.transfer_date = 'Transfer effective date is required.';
        }
        if (!formData.reason?.trim()) {
            errors.reason = 'Reason for transfer is required.';
        }
        return errors;
    }, [formData]);

    const isFormValid = Object.keys(validationErrors).length === 0;

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setShowValidationErrors(true);
        if (!isFormValid) return;

        const payload = {
            transferred_location: Number(formData.transferred_location),
            transfer_date: formData.transfer_date,
            reason: formData.reason.trim(),
        };

        onSubmit?.(payload);
    };

    return (
        <AppModal
            guideId="employee-working-location-transfer-management.edit"
            show={show}
            onHide={onHide}
            title="Edit Working Location Transfer"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={submitting ? 'Saving...' : 'Save Changes'}
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Read-Only Context: Employee & Current Location Banner */}
                    <Col md={12}>
                        <div className="p-2 border rounded bg-light d-flex flex-column gap-1">
                            <div className="d-flex justify-content-between align-items-center">
                                <span className="fs-12 text-muted fw-semibold">Employee:</span>
                                <span className="fs-12 fw-medium text-dark font-monospace">
                                    {record?.employee_details?.employee_full_name} ({record?.employee_details?.employee_id})
                                </span>
                            </div>
                            {record?.current_location_details && (
                                <div className="d-flex justify-content-between align-items-center">
                                    <span className="fs-12 text-muted fw-semibold">Current Location:</span>
                                    <span className="fs-12 fw-medium text-dark font-monospace">
                                        {record.current_location_details.name} ({record.current_location_details.location_code})
                                    </span>
                                </div>
                            )}
                        </div>
                    </Col>

                    {/* 1. Destination Working Location */}
                    {locationField && (
                        <Col md={8} {...guideAnchor('employee-working-location-transfer-management.edit.field.destination_working_location')}>
                            <Form.Group>
                                <Form.Label className="fs-13 fw-semibold">
                                    Destination Working Location <span className="text-danger">*</span>
                                </Form.Label>
                                <UniversalSearchableDropdown
                                    options={locationField.options}
                                    fetchOptions={locationField.fetchOptions}
                                    value={formData.transferred_location}
                                    initialOption={locationField.initialOption}
                                    initialLabel={
                                        locationField.initialLabel ||
                                        (record?.transferred_location_details
                                            ? `${record.transferred_location_details.name} (${record.transferred_location_details.location_code})`
                                            : null)
                                    }
                                    onChange={(e, payload) => {
                                        handleChange('transferred_location', e.target.value);
                                        handleModalFilterChange('transferred_location', e.target.value, payload);
                                    }}
                                    placeholder="Select Target Location..."
                                    name="transferred_location"
                                    showIcon={false}
                                    isClearable={true}
                                    disabled={locationField.disabled || !companyId}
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

                    {/* 2. Transfer Effective Date */}
                    <Col md={4} {...guideAnchor('employee-working-location-transfer-management.edit.field.transfer_date')}>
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

                    {/* 3. Reason for Transfer */}
                    <Col md={12} {...guideAnchor('employee-working-location-transfer-management.edit.field.transfer_reason_justification')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Transfer Reason & Justification <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Explain why you are modifying this transfer request..."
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

export default EditWorkingLocationTransferManagementModal;
