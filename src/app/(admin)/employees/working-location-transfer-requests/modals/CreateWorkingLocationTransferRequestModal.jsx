'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { workingLocationTransferRequestApi } from '../utils/workingLocationTransferRequestApi';
import { guideAnchor } from '@/guidance/anchor';

const getTodayDate = () => new Date().toISOString().split('T')[0];

const INITIAL_FORM = {
    company: '',
    transferred_location: '',
    transfer_date: getTodayDate(),
    reason: '',
};

const CreateWorkingLocationTransferRequestModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [locations, setLocations] = useState([]);
    const [loadingLocations, setLoadingLocations] = useState(false);
    const [showValidationErrors, setShowValidationErrors] = useState(false);

    // Initialize company and form state when modal opens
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

    // Fetch locations whenever selected company changes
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
                    setLocations(list || []);
                }
            } catch (err) {
                console.error('[CreateWorkingLocationTransferRequestModal] Failed to fetch locations:', err);
                if (!isCancelled) {
                    setLocations([]);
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
    }, [formData.company, show]);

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
            // If company changed, reset transferred location
            if (field === 'company') {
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
    }, [formData, companies.length]);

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
            guideId="employee-working-location-transfer-request.create"
            show={show}
            onHide={onHide}
            title="Create Working Location Transfer Request"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={submitting ? 'Creating...' : 'Create Request'}
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* 1. Target Company */}
                    {companies.length > 1 && (
                        <Col md={12} {...guideAnchor('employee-working-location-transfer-request.create.field.target_company')}>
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
                                {showValidationErrors && validationErrors.company && (
                                    <div className="text-danger mt-1 small fw-semibold">
                                        {validationErrors.company}
                                    </div>
                                )}
                            </Form.Group>
                        </Col>
                    )}

                    {/* 2. Destination Working Location */}
                    <Col md={8} {...guideAnchor('employee-working-location-transfer-request.create.field.destination_working_location')}>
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
                    <Col md={4} {...guideAnchor('employee-working-location-transfer-request.create.field.transfer_date')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Transfer Date <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.transfer_date}
                                onChange={(e) => handleChange('transfer_date', e.target.value)}
                                min="today"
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
                    <Col md={12} {...guideAnchor('employee-working-location-transfer-request.create.field.transfer_reason_justification')}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Transfer Reason & Justification <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Explain why you are requesting to transfer your working location (e.g., project relocation, personal grounds, site requirements)..."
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

export default CreateWorkingLocationTransferRequestModal;
