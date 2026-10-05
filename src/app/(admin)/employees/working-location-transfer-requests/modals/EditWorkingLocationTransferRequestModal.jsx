'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { workingLocationTransferRequestApi } from '../utils/workingLocationTransferRequestApi';
import { guideAnchor } from '@/guidance/anchor';

const EditWorkingLocationTransferRequestModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    companies = [],
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        company: '',
        transferred_location: '',
        transfer_date: '',
        reason: '',
    });
    const [locations, setLocations] = useState([]);
    const [loadingLocations, setLoadingLocations] = useState(false);
    const [showValidationErrors, setShowValidationErrors] = useState(false);

    // Initialize data from record when modal opens
    useEffect(() => {
        if (show && record) {
            const initialCompany =
                companies.length > 0 ? String(companies[0].id) : '';

            const initialLocation = record.transferred_location
                ? String(record.transferred_location)
                : record.transferred_location_details?.id
                ? String(record.transferred_location_details.id)
                : '';

            setFormData({
                company: initialCompany,
                transferred_location: initialLocation,
                transfer_date: record.transfer_date || '',
                reason: record.reason || '',
            });
            setShowValidationErrors(false);
        }
    }, [show, record, companies]);

    // Fetch locations when company changes or modal opens
    useEffect(() => {
        let isCancelled = false;

        const fetchLocations = async () => {
            if (!formData.company) {
                setLocations([]);
                return;
            }
            setLoadingLocations(true);
            try {
                const list = await workingLocationTransferRequestApi.getAllLocations(formData.company);
                if (!isCancelled) {
                    // Ensure the currently selected location from record is in the list even if inactive
                    let mergedList = [...(list || [])];
                    if (
                        record?.transferred_location_details &&
                        !mergedList.some((l) => l.id === record.transferred_location_details.id)
                    ) {
                        mergedList.push(record.transferred_location_details);
                    }
                    setLocations(mergedList);
                }
            } catch (err) {
                console.error('[EditWorkingLocationTransferRequestModal] Failed to fetch locations:', err);
                if (!isCancelled) {
                    if (record?.transferred_location_details) {
                        setLocations([record.transferred_location_details]);
                    } else {
                        setLocations([]);
                    }
                }
            } finally {
                if (!isCancelled) {
                    setLoadingLocations(false);
                }
            }
        };

        if (show && formData.company) {
            fetchLocations();
        }

        return () => {
            isCancelled = true;
        };
    }, [formData.company, show, record]);

    const companyOptions = useMemo(
        () =>
            companies.map((c) => ({
                value: String(c.id),
                label: c.short_name ? `${c.name} (${c.short_name})` : c.name,
            })),
        [companies]
    );

    const locationOptions = useMemo(
        () =>
            locations.map((loc) => ({
                value: String(loc.id),
                label: loc.location_code ? `${loc.name} (${loc.location_code})` : loc.name,
            })),
        [locations]
    );

    const handleChange = (field, value) => {
        setFormData((prev) => {
            const next = { ...prev, [field]: value };
            if (field === 'company') {
                next.transferred_location = '';
            }
            return next;
        });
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
            guideId="employee-working-location-transfer-request.edit"
            show={show}
            onHide={onHide}
            title="Edit Working Location Transfer Request"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={submitting ? 'Saving...' : 'Save Changes'}
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Current Location Info (Read-only banner) */}
                    {record?.current_location_details && (
                        <Col md={12}>
                            <div className="p-2 border rounded bg-light d-flex align-items-center justify-content-between">
                                <span className="fs-12 text-muted fw-semibold">Current Location:</span>
                                <span className="fs-12 fw-medium text-dark font-monospace">
                                    {record.current_location_details.name} (
                                    {record.current_location_details.location_code})
                                </span>
                            </div>
                        </Col>
                    )}

                    {/* 1. Target Company */}
                    {companies.length > 1 && (
                        <Col md={12} {...guideAnchor('employee-working-location-transfer-request.edit.field.target_company')}>
                            <Form.Group>
                                <Form.Label className="fs-13 fw-semibold">
                                    Target Company <span className="text-danger">*</span>
                                </Form.Label>
                                <UniversalSearchableDropdown
                                    options={companyOptions}
                                    value={formData.company}
                                    onChange={(e) => handleChange('company', e.target.value)}
                                    placeholder="Select Company..."
                                    name="company"
                                    showIcon={false}
                                    isClearable={false}
                                    isInvalid={showValidationErrors && Boolean(validationErrors.company)}
                                />
                            </Form.Group>
                        </Col>
                    )}

                    {/* 2. Destination Working Location */}
                    <Col md={8} {...guideAnchor('employee-working-location-transfer-request.edit.field.destination_working_location')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold d-flex justify-content-between align-items-center">
                                <span>
                                    Destination Working Location <span className="text-danger">*</span>
                                </span>
                                {loadingLocations && (
                                    <span className="text-muted fs-11 d-flex align-items-center gap-1">
                                        <Spinner animation="border" size="sm" />
                                        Loading locations...
                                    </span>
                                )}
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={locationOptions}
                                value={formData.transferred_location}
                                onChange={(e) => handleChange('transferred_location', e.target.value)}
                                placeholder={loadingLocations ? 'Loading locations...' : 'Select Target Location...'}
                                name="transferred_location"
                                showIcon={false}
                                isClearable={true}
                                disabled={loadingLocations}
                                isInvalid={showValidationErrors && Boolean(validationErrors.transferred_location)}
                            />
                            {showValidationErrors && validationErrors.transferred_location && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.transferred_location}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 3. Transfer Effective Date */}
                    <Col md={4} {...guideAnchor('employee-working-location-transfer-request.edit.field.transfer_date')}>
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

                    {/* 4. Reason for Transfer */}
                    <Col md={12} {...guideAnchor('employee-working-location-transfer-request.edit.field.transfer_reason_justification')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Transfer Reason & Justification <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Explain why you are requesting to transfer your working location..."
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

export default EditWorkingLocationTransferRequestModal;
