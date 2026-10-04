'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Tab, Tabs } from 'react-bootstrap';
import { guideAnchor } from '@/guidance/anchor';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { getCountryOptions, getCityOptions } from '../utils/companyLocationApi';

import { showToast } from '@/utils/toast';

const COUNTRY_OPTIONS = getCountryOptions();

const isValidEmail = (email) => {
    if (!email) return true;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const isValidPhone = (phone) => {
    if (!phone) return true;
    return /^[+0-9\s\-().]{6,25}$/.test(phone.trim());
};

const EditCompanyLocationModal = ({
    show,
    onHide,
    onSubmit,
    record,
    companies = [],
    locationTypeOptions = [],
    submitting = false,
}) => {
    const [activeTab, setActiveTab] = useState('general');
    const [errors, setErrors] = useState({});

    const [formData, setFormData] = useState({
        company: '',
        name: '',
        short_name: '',
        location_type: '',
        location_id_prefix: '',
        opening_date: '',
        is_active: true,

        // Address & Contact
        country: '',
        city: '',
        address_line1: '',
        address_line2: '',
        state_province: '',
        postal_code: '',
        phone: '',
        email: '',
    });

    const [manualCityMode, setManualCityMode] = useState(false);

    const companyDropdownOptions = useMemo(() => {
        return companies.map((c) => ({
            value: c.id,
            label: c.name || c.company_name,
        }));
    }, [companies]);

    useEffect(() => {
        if (show && record) {
            setActiveTab('general');
            setErrors({});
            setFormData({
                company: record.company ? String(record.company) : (companies[0]?.id ? String(companies[0].id) : ''),
                name: record.name || '',
                short_name: record.short_name || '',
                location_type: record.location_type || locationTypeOptions[0]?.value || 'HQ',
                location_id_prefix: record.location_id_prefix || '',
                opening_date: record.opening_date || '',
                is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,

                country: record.country || '',
                city: record.city || '',
                address_line1: record.address_line1 || '',
                address_line2: record.address_line2 || '',
                state_province: record.state_province || '',
                postal_code: record.postal_code || '',
                phone: record.phone || '',
                email: record.email || '',
            });
            setManualCityMode(false);
        }
    }, [show, record, companies, locationTypeOptions]);

    const cityOptions = useMemo(() => {
        if (!formData.country) return [];
        const opts = getCityOptions(formData.country);
        if (formData.city && !opts.some((o) => o.value.toLowerCase() === formData.city.toLowerCase())) {
            return [{ value: formData.city, label: formData.city }, ...opts];
        }
        return opts;
    }, [formData.country, formData.city]);

    const handleChange = (key, value) => {
        setFormData((prev) => ({
            ...prev,
            [key]: value,
        }));
        if (errors[key]) {
            setErrors((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
        }
    };

    const handleCountryChange = (countryCode) => {
        setFormData((prev) => ({
            ...prev,
            country: countryCode,
            city: '',
        }));
        setManualCityMode(false);
        if (errors.country) {
            setErrors((prev) => {
                const next = { ...prev };
                delete next.country;
                return next;
            });
        }
    };

    const validate = () => {
        const newErrors = {};

        // General Information Validation
        if (!formData.company) {
            newErrors.company = 'Company selection is required.';
        }
        if (!formData.name?.trim()) {
            newErrors.name = 'Location Name is required.';
        } else if (formData.name.trim().length < 2) {
            newErrors.name = 'Location Name must be at least 2 characters.';
        }
        if (!formData.location_type) {
            newErrors.location_type = 'Location Type is required.';
        }

        if (formData.location_id_prefix === '' || formData.location_id_prefix === null || formData.location_id_prefix === undefined || !String(formData.location_id_prefix).trim()) {
            newErrors.location_id_prefix = 'Location ID prefix is required.';
        } else {
            const num = Number(formData.location_id_prefix);
            if (!/^\d+$/.test(String(formData.location_id_prefix).trim()) || num <= 0 || !Number.isInteger(num)) {
                newErrors.location_id_prefix = 'Location ID prefix must be a positive integer.';
            }
        }

        // Address & Contact Validation
        if (!formData.country) {
            newErrors.country = 'Country selection is required.';
        }
        if (!formData.city?.trim()) {
            newErrors.city = 'City is required.';
        }
        if (!formData.address_line1?.trim()) {
            newErrors.address_line1 = 'Address Line 1 is required.';
        }
        if (formData.email?.trim() && !isValidEmail(formData.email.trim())) {
            newErrors.email = 'Please enter a valid email address.';
        }
        if (formData.phone?.trim() && !isValidPhone(formData.phone.trim())) {
            newErrors.phone = 'Please enter a valid phone number format (e.g. +880 1700-000000).';
        }

        setErrors(newErrors);

        if (Object.keys(newErrors).length > 0) {
            if (newErrors.company || newErrors.name || newErrors.location_type || newErrors.location_id_prefix) {
                setActiveTab('general');
            } else {
                setActiveTab('address');
            }
            showToast('Please fix the validation errors before submitting.', 'warning');
            return false;
        }

        return true;
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!validate() || !record?.id) return;

        const payload = {
            ...formData,
            company: Number(formData.company) || formData.company,
            name: formData.name.trim(),
            short_name: formData.short_name?.trim() || '',
            location_id_prefix: formData.location_id_prefix !== '' && formData.location_id_prefix !== null
                ? Number(formData.location_id_prefix)
                : null,
            address_line1: formData.address_line1.trim(),
            address_line2: formData.address_line2?.trim() || '',
            city: formData.city.trim(),
            state_province: formData.state_province?.trim() || '',
            postal_code: formData.postal_code?.trim() || '',
            phone: formData.phone?.trim() || '',
            email: formData.email?.trim() || '',
            opening_date: formData.opening_date || null,
            is_active: Boolean(formData.is_active),
        };

        onSubmit(record.id, payload);
    };

    return (
        <AppModal
            guideId="company-location/detail.edit"
            show={show}
            onHide={onHide}
            title="Edit Company Location"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
        >
            <Tabs
                activeKey={activeTab}
                onSelect={(k) => setActiveTab(k || 'general')}
                className="mb-3 nav-tabs-custom"
            >
                {/* 1. General Information */}
                <Tab eventKey="general" title={<span {...guideAnchor('company-location/detail.edit.tab.general')}>General Information</span>}>
                    <Row className="g-3">
                        <Col md={12} {...guideAnchor('company-location/detail.edit.field.company')}>
                            <UniversalSearchableDropdown
                                label="Affiliated Company"
                                options={companyDropdownOptions}
                                value={formData.company}
                                onChange={(e) => handleChange('company', e.target.value)}
                                placeholder="Select Company"
                                required={true}
                                isInvalid={Boolean(errors.company)}
                            />
                            {errors.company && (
                                <div className="text-danger fs-11 mt-1">{errors.company}</div>
                            )}
                        </Col>

                        <Col md={6} {...guideAnchor('company-location/detail.edit.field.name')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">
                                    Location Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => handleChange('name', e.target.value)}
                                    placeholder="e.g. Corporate Headquarters, Site Office #4"
                                    isInvalid={Boolean(errors.name)}
                                />
                                {errors.name && (
                                    <Form.Control.Feedback type="invalid">
                                        {errors.name}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>

                        <Col md={6} {...guideAnchor('company-location/detail.edit.field.short_name')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Short Name</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.short_name}
                                    maxLength={10}
                                    onChange={(e) => handleChange('short_name', e.target.value)}
                                    placeholder="e.g. HQ, SITE-04"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6} {...guideAnchor('company-location/detail.edit.field.location_type')}>
                            <UniversalSearchableDropdown
                                label="Location Type"
                                options={locationTypeOptions}
                                value={formData.location_type}
                                onChange={(e) => handleChange('location_type', e.target.value)}
                                placeholder="Select Location Type"
                                required={true}
                                isInvalid={Boolean(errors.location_type)}
                            />
                            {errors.location_type && (
                                <div className="text-danger fs-11 mt-1">{errors.location_type}</div>
                            )}
                        </Col>

                        <Col md={6} {...guideAnchor('company-location/detail.edit.field.location_id_prefix')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">
                                    Location ID Prefix <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={formData.location_id_prefix}
                                    onChange={(e) => handleChange('location_id_prefix', e.target.value)}
                                    placeholder="e.g. 101, 1"
                                    isInvalid={Boolean(errors.location_id_prefix)}
                                />
                                {errors.location_id_prefix ? (
                                    <Form.Control.Feedback type="invalid">
                                        {errors.location_id_prefix}
                                    </Form.Control.Feedback>
                                ) : (
                                    <Form.Text className="text-muted fs-11">
                                        Positive integer prefix for location employee IDs.
                                    </Form.Text>
                                )}
                            </Form.Group>
                        </Col>

                        <Col md={6} {...guideAnchor('company-location/detail.edit.field.opening_date')}>
                            <UniversalDatePicker
                                label="Opening Date"
                                value={formData.opening_date}
                                onChange={(e) => handleChange('opening_date', e.target.value)}
                                placeholder="Select Opening Date"
                            />
                        </Col>

                        <Col md={6} className="d-flex align-items-center pt-3" {...guideAnchor('company-location/detail.edit.field.is_active')}>
                            <Form.Group className="mb-0">
                                <Form.Check
                                    type="switch"
                                    id="edit-location-is-active"
                                    label={<span className="fs-12 fw-semibold text-dark">Active Location</span>}
                                    checked={Boolean(formData.is_active)}
                                    onChange={(e) => handleChange('is_active', e.target.checked)}
                                />
                                <Form.Text className="text-muted fs-11">
                                    Flag whether this location is operational.
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    </Row>
                </Tab>

                {/* 2. Address & Contact */}
                <Tab eventKey="address" title={<span {...guideAnchor('company-location/detail.edit.tab.address')}>Address & Contact</span>}>
                    <Row className="g-3">
                        <Col md={6} {...guideAnchor('company-location/detail.edit.field.country')}>
                            <UniversalSearchableDropdown
                                label="Country"
                                options={COUNTRY_OPTIONS}
                                value={formData.country}
                                onChange={(e) => handleCountryChange(e.target.value)}
                                placeholder="Select Country"
                                required={true}
                                isInvalid={Boolean(errors.country)}
                            />
                            {errors.country && (
                                <div className="text-danger fs-11 mt-1">{errors.country}</div>
                            )}
                        </Col>

                        <Col md={6} {...guideAnchor('company-location/detail.edit.field.city')}>
                            {cityOptions.length > 0 && !manualCityMode ? (
                                <div className="position-relative">
                                    <UniversalSearchableDropdown
                                        label="City"
                                        options={cityOptions}
                                        value={formData.city}
                                        onChange={(e) => handleChange('city', e.target.value)}
                                        placeholder="Select or Search City"
                                        isClearable={true}
                                        required={true}
                                        isInvalid={Boolean(errors.city)}
                                    />
                                    <button
                                        type="button"
                                        className="btn btn-link p-0 position-absolute end-0 top-0 text-muted fs-11 text-decoration-none"
                                        style={{ zIndex: 2 }}
                                        onClick={() => setManualCityMode(true)}
                                    >
                                        Type manually
                                    </button>
                                    {errors.city && (
                                        <div className="text-danger fs-11 mt-1">{errors.city}</div>
                                    )}
                                </div>
                            ) : (
                                <Form.Group>
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <Form.Label className="fs-12 fw-semibold text-dark mb-0">
                                            City <span className="text-danger">*</span>
                                        </Form.Label>
                                        {cityOptions.length > 0 && (
                                            <button
                                                type="button"
                                                className="btn btn-link p-0 text-primary fs-11 text-decoration-none"
                                                onClick={() => setManualCityMode(false)}
                                            >
                                                Select from list
                                            </button>
                                        )}
                                    </div>
                                    <Form.Control
                                        type="text"
                                        value={formData.city}
                                        onChange={(e) => handleChange('city', e.target.value)}
                                        placeholder={formData.country ? "e.g. Dhaka, London" : "Select country first or type city"}
                                        isInvalid={Boolean(errors.city)}
                                    />
                                    {errors.city && (
                                        <Form.Control.Feedback type="invalid">
                                            {errors.city}
                                        </Form.Control.Feedback>
                                    )}
                                </Form.Group>
                            )}
                        </Col>

                        <Col md={12} {...guideAnchor('company-location/detail.edit.field.address_line1')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">
                                    Address Line 1 <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.address_line1}
                                    onChange={(e) => handleChange('address_line1', e.target.value)}
                                    placeholder="Street address, building name, floor"
                                    isInvalid={Boolean(errors.address_line1)}
                                />
                                {errors.address_line1 && (
                                    <Form.Control.Feedback type="invalid">
                                        {errors.address_line1}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>

                        <Col md={12} {...guideAnchor('company-location/detail.edit.field.address_line2')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Address Line 2</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.address_line2}
                                    onChange={(e) => handleChange('address_line2', e.target.value)}
                                    placeholder="Suite, unit, area, landmark (optional)"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6} {...guideAnchor('company-location/detail.edit.field.state_province')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">State / Province</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.state_province}
                                    onChange={(e) => handleChange('state_province', e.target.value)}
                                    placeholder="e.g. Dhaka Division"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6} {...guideAnchor('company-location/detail.edit.field.postal_code')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Postal Code</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.postal_code}
                                    onChange={(e) => handleChange('postal_code', e.target.value)}
                                    placeholder="e.g. 1212"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6} {...guideAnchor('company-location/detail.edit.field.phone')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Phone Number</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.phone}
                                    onChange={(e) => handleChange('phone', e.target.value)}
                                    placeholder="+880 1700-000000"
                                    isInvalid={Boolean(errors.phone)}
                                />
                                {errors.phone && (
                                    <Form.Control.Feedback type="invalid">
                                        {errors.phone}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>

                        <Col md={6} {...guideAnchor('company-location/detail.edit.field.email')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Email Address</Form.Label>
                                <Form.Control
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => handleChange('email', e.target.value)}
                                    placeholder="location@example.com"
                                    isInvalid={Boolean(errors.email)}
                                />
                                {errors.email && (
                                    <Form.Control.Feedback type="invalid">
                                        {errors.email}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>
                    </Row>
                </Tab>
            </Tabs>
        </AppModal>
    );
};

export default EditCompanyLocationModal;
