'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { guideAnchor } from '@/guidance/anchor';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { getCountryOptions, getCityOptions } from '../utils/companyGroupApi';
import BrandAssetUploadGrid from '../components/BrandAssetUploadGrid';

const COUNTRY_OPTIONS = getCountryOptions();

const isValidUrl = (url) => {
    if (!url) return true;
    try {
        const parsed = new URL(url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`);
        return Boolean(parsed.hostname);
    } catch {
        return false;
    }
};

const EditCompanyGroupModal = ({
    show,
    onHide,
    onSubmit,
    record,
    submitting = false,
}) => {
    const [errors, setErrors] = useState({});

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        website: '',
        founded_date: '',
        headquarters_country: '',
        headquarters_city: '',
        logo: null,
        big_logo: null,
        small_logo: null,
        favicon: null,
    });

    const [previews, setPreviews] = useState({
        logo: '',
        big_logo: '',
        small_logo: '',
        favicon: '',
    });

    const [manualCityMode, setManualCityMode] = useState(false);

    useEffect(() => {
        if (show && record) {
            setErrors({});
            setFormData({
                name: record.name || '',
                description: record.description || '',
                website: record.website || '',
                founded_date: record.founded_date || '',
                headquarters_country: record.headquarters_country || '',
                headquarters_city: record.headquarters_city || '',
                logo: null,
                big_logo: null,
                small_logo: null,
                favicon: null,
            });
            setPreviews({
                logo: record.logo_url || record.logo || '',
                big_logo: record.big_logo_url || record.big_logo || '',
                small_logo: record.small_logo_url || record.small_logo || '',
                favicon: record.favicon_url || record.favicon || '',
            });
            setManualCityMode(false);
        }
    }, [show, record]);

    const cityOptions = React.useMemo(() => {
        if (!formData.headquarters_country) return [];
        const opts = getCityOptions(formData.headquarters_country);
        if (formData.headquarters_city && !opts.some((o) => o.value.toLowerCase() === formData.headquarters_city.toLowerCase())) {
            return [{ value: formData.headquarters_city, label: formData.headquarters_city }, ...opts];
        }
        return opts;
    }, [formData.headquarters_country, formData.headquarters_city]);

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
            headquarters_country: countryCode,
            headquarters_city: '',
        }));
        setManualCityMode(false);
    };

    const handleFileChange = (field, file) => {
        setFormData((prev) => ({ ...prev, [field]: file }));
        const url = URL.createObjectURL(file);
        setPreviews((prev) => ({ ...prev, [field]: url }));
    };

    const handleRemoveFile = (field) => {
        setFormData((prev) => ({ ...prev, [field]: null }));
        if (previews[field] && previews[field].startsWith('blob:')) {
            URL.revokeObjectURL(previews[field]);
        }
        setPreviews((prev) => ({ ...prev, [field]: '' }));
    };

    const validate = () => {
        const newErrors = {};
        if (!formData.name?.trim()) {
            newErrors.name = 'Company Group Name is required.';
        }
        if (formData.website?.trim() && !isValidUrl(formData.website.trim())) {
            newErrors.website = 'Please enter a valid website URL.';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!validate() || !record?.id) return;

        onSubmit(record?.id, formData);
    };

    return (
        <AppModal
            guideId="company-group/detail.edit"
            show={show}
            onHide={onHide}
            title="Edit Company Group"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
        >
            <Row className="g-3">
                {/* General Information */}
                <Col md={12} {...guideAnchor('company-group/detail.edit.field.name')}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-semibold text-dark">
                            Company Group Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.name}
                            onChange={(e) => handleChange('name', e.target.value)}
                            placeholder="e.g. TCL Group, Apex Holdings"
                            isInvalid={Boolean(errors.name)}
                        />
                        {errors.name && (
                            <Form.Control.Feedback type="invalid">
                                {errors.name}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                </Col>

                <Col md={6} {...guideAnchor('company-group/detail.edit.field.website')}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-semibold text-dark">Website</Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.website}
                            onChange={(e) => handleChange('website', e.target.value)}
                            placeholder="https://example.com"
                            isInvalid={Boolean(errors.website)}
                        />
                        {errors.website && (
                            <Form.Control.Feedback type="invalid">
                                {errors.website}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                </Col>

                <Col md={6} {...guideAnchor('company-group/detail.edit.field.founded_date')}>
                    <UniversalDatePicker
                        label="Founded Date"
                        value={formData.founded_date}
                        onChange={(e) => handleChange('founded_date', e.target.value)}
                        placeholder="Select Founded Date"
                    />
                </Col>

                <Col md={6} {...guideAnchor('company-group/detail.edit.field.headquarters_country')}>
                    <UniversalSearchableDropdown
                        label="Headquarters Country"
                        options={COUNTRY_OPTIONS}
                        value={formData.headquarters_country}
                        onChange={(e) => handleCountryChange(e.target.value)}
                        placeholder="Select Country"
                    />
                </Col>

                <Col md={6} {...guideAnchor('company-group/detail.edit.field.headquarters_city')}>
                    {cityOptions.length > 0 && !manualCityMode ? (
                        <div className="position-relative">
                            <UniversalSearchableDropdown
                                label="Headquarters City"
                                options={cityOptions}
                                value={formData.headquarters_city}
                                onChange={(e) => handleChange('headquarters_city', e.target.value)}
                                placeholder="Select or Search City"
                                isClearable={true}
                            />
                            <button
                                type="button"
                                className="btn btn-link p-0 position-absolute end-0 top-0 text-muted fs-11 text-decoration-none"
                                style={{ zIndex: 2 }}
                                onClick={() => setManualCityMode(true)}
                            >
                                Type manually
                            </button>
                        </div>
                    ) : (
                        <Form.Group>
                            <div className="d-flex justify-content-between align-items-center mb-1">
                                <Form.Label className="fs-12 fw-semibold text-dark mb-0">Headquarters City</Form.Label>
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
                                value={formData.headquarters_city}
                                onChange={(e) => handleChange('headquarters_city', e.target.value)}
                                placeholder={formData.headquarters_country ? "e.g. Dhaka, London, New York" : "Select country first or type city"}
                            />
                        </Form.Group>
                    )}
                </Col>

                <Col md={12} {...guideAnchor('company-group/detail.edit.field.description')}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-semibold text-dark">Description</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            value={formData.description}
                            onChange={(e) => handleChange('description', e.target.value)}
                            placeholder="Brief description of the company group and its operations..."
                        />
                    </Form.Group>
                </Col>

                {/* Brand & Logo Assets Grid */}
                <Col md={12} {...guideAnchor('company-group/detail.edit.field.brand_assets')}>
                    <BrandAssetUploadGrid
                        previews={previews}
                        onFileChange={handleFileChange}
                        onRemoveFile={handleRemoveFile}
                    />
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditCompanyGroupModal;
