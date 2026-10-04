'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Tab, Tabs } from 'react-bootstrap';
import { guideAnchor } from '@/guidance/anchor';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { getCountryOptions, getCityOptions } from '../utils/companyApi';
import CompanyBrandAssetGrid from '../components/CompanyBrandAssetGrid';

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

const isValidEmail = (email) => {
    if (!email) return true;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const EditCompanyModal = ({
    show,
    onHide,
    onSubmit,
    record,
    companyTypeOptions = [],
    statusOptions = [],
    companyGroupOptions = [],
    industryOptions = [],
    submitting = false,
}) => {
    const [activeTab, setActiveTab] = useState('general');
    const [errors, setErrors] = useState({});

    const [formData, setFormData] = useState({
        name: '',
        legal_name: '',
        trading_name: '',
        short_name: '',
        employee_id_prefix: '',
        company_type: '',
        registration_number: '',
        tax_id: '',
        company_group: '',
        is_parent_company: false,
        status: 'ACTIVE',
        founded_date: '',
        industries: [],

        // Contact & Address
        email: '',
        phone: '',
        website: '',
        address_line1: '',
        address_line2: '',
        country: '',
        city: '',
        state_province: '',
        postal_code: '',

        // Statements
        tag_line: '',
        description: '',
        mission_statement: '',
        vision_statement: '',

        // Files
        logo: null,
        big_logo: null,
        small_logo: null,
        monochrome_logo: null,
        favicon: null,
    });

    const [previews, setPreviews] = useState({
        logo: '',
        big_logo: '',
        small_logo: '',
        monochrome_logo: '',
        favicon: '',
    });

    const [manualCityMode, setManualCityMode] = useState(false);

    useEffect(() => {
        if (show && record) {
            setActiveTab('general');
            setErrors({});
            const indIds = Array.isArray(record.industries)
                ? record.industries.map((item) => (typeof item === 'object' ? item.id : Number(item))).filter(Boolean)
                : [];

            setFormData({
                name: record.name || '',
                legal_name: record.legal_name || '',
                trading_name: record.trading_name || '',
                short_name: record.short_name || '',
                employee_id_prefix: record.employee_id_prefix || '',
                company_type: record.company_type || '',
                registration_number: record.registration_number || '',
                tax_id: record.tax_id || '',
                company_group: record.company_group || '',
                is_parent_company: Boolean(record.is_parent_company),
                status: record.status || 'ACTIVE',
                founded_date: record.founded_date || '',
                industries: indIds,

                email: record.email || '',
                phone: record.phone || '',
                website: record.website || '',
                address_line1: record.address_line1 || '',
                address_line2: record.address_line2 || '',
                country: record.country || '',
                city: record.city || '',
                state_province: record.state_province || '',
                postal_code: record.postal_code || '',

                tag_line: record.tag_line || '',
                description: record.description || '',
                mission_statement: record.mission_statement || '',
                vision_statement: record.vision_statement || '',

                logo: null,
                big_logo: null,
                small_logo: null,
                monochrome_logo: null,
                favicon: null,
            });

            setPreviews({
                logo: record.logo_url || record.logo || '',
                big_logo: record.big_logo_url || record.big_logo || '',
                small_logo: record.small_logo_url || record.small_logo || '',
                monochrome_logo: record.monochrome_logo_url || record.monochrome_logo || '',
                favicon: record.favicon_url || record.favicon || '',
            });
            setManualCityMode(false);
        }
    }, [show, record]);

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

    const handleIndustryToggle = (industryId) => {
        const idNum = Number(industryId);
        setFormData((prev) => {
            const current = Array.isArray(prev.industries) ? prev.industries : [];
            const exists = current.includes(idNum);
            return {
                ...prev,
                industries: exists ? current.filter((id) => id !== idNum) : [...current, idNum],
            };
        });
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

        // General validation
        if (!formData.name?.trim()) {
            newErrors.name = 'Company Name is required.';
        }
        if (!formData.company_type) {
            newErrors.company_type = 'Company Type is required.';
        }

        // Contact & Location validation
        if (formData.email?.trim() && !isValidEmail(formData.email.trim())) {
            newErrors.email = 'Please enter a valid email address.';
        }
        if (formData.website?.trim() && !isValidUrl(formData.website.trim())) {
            newErrors.website = 'Please enter a valid website URL.';
        }

        setErrors(newErrors);

        if (Object.keys(newErrors).length > 0) {
            if (newErrors.name || newErrors.company_type) {
                setActiveTab('general');
            } else if (newErrors.email || newErrors.website) {
                setActiveTab('contact');
            }
            return false;
        }

        return true;
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!validate() || !record?.id) return;

        onSubmit(record.id, formData);
    };

    return (
        <AppModal
            guideId="company/detail.edit"
            show={show}
            onHide={onHide}
            title="Edit Company"
            size="xl"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
        >
            <Tabs
                activeKey={activeTab}
                onSelect={(k) => setActiveTab(k || 'general')}
                className="mb-3 nav-tabs-custom"
            >
                {/* 1. General & Legal Information */}
                <Tab eventKey="general" title={<span {...guideAnchor('company/detail.edit.tab.general')}>General & Legal</span>}>
                    <Row className="g-3">
                        <Col md={6} {...guideAnchor('company/detail.edit.field.name')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">
                                    Company Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => handleChange('name', e.target.value)}
                                    placeholder="e.g. Tanvir Constructions Limited"
                                    isInvalid={Boolean(errors.name)}
                                />
                                {errors.name && (
                                    <Form.Control.Feedback type="invalid">
                                        {errors.name}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>

                        <Col md={6} {...guideAnchor('company/detail.edit.field.legal_name')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Legal Name</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.legal_name}
                                    onChange={(e) => handleChange('legal_name', e.target.value)}
                                    placeholder="Official registered entity name"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4} {...guideAnchor('company/detail.edit.field.trading_name')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Trading Name</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.trading_name}
                                    onChange={(e) => handleChange('trading_name', e.target.value)}
                                    placeholder="Doing business as"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4} {...guideAnchor('company/detail.edit.field.short_name')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Short Name</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.short_name}
                                    onChange={(e) => handleChange('short_name', e.target.value)}
                                    placeholder="e.g. TCL"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4} {...guideAnchor('company/detail.edit.field.employee_id_prefix')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Employee ID Prefix</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.employee_id_prefix}
                                    onChange={(e) => handleChange('employee_id_prefix', e.target.value)}
                                    placeholder="e.g. TCL-"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4} {...guideAnchor('company/detail.edit.field.company_type')}>
                            <UniversalSearchableDropdown
                                label="Company Type"
                                options={companyTypeOptions}
                                value={formData.company_type}
                                onChange={(e) => handleChange('company_type', e.target.value)}
                                placeholder="Select Company Type"
                                required={true}
                                isInvalid={Boolean(errors.company_type)}
                            />
                            {errors.company_type && (
                                <div className="text-danger fs-11 mt-1">{errors.company_type}</div>
                            )}
                        </Col>

                        <Col md={4} {...guideAnchor('company/detail.edit.field.company_group')}>
                            <UniversalSearchableDropdown
                                label="Company Group"
                                options={companyGroupOptions}
                                value={formData.company_group}
                                onChange={(e) => handleChange('company_group', e.target.value)}
                                placeholder="Select Company Group (Optional)"
                                isClearable={true}
                            />
                        </Col>

                        <Col md={4} {...guideAnchor('company/detail.edit.field.status')}>
                            <UniversalSearchableDropdown
                                label="Status"
                                options={statusOptions}
                                value={formData.status}
                                onChange={(e) => handleChange('status', e.target.value)}
                                placeholder="Select Status"
                            />
                        </Col>

                        <Col md={4} {...guideAnchor('company/detail.edit.field.registration_number')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Registration Number</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.registration_number}
                                    onChange={(e) => handleChange('registration_number', e.target.value)}
                                    placeholder="Company registration no."
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4} {...guideAnchor('company/detail.edit.field.tax_id')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Tax ID / TIN / BIN</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.tax_id}
                                    onChange={(e) => handleChange('tax_id', e.target.value)}
                                    placeholder="Tax identification number"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4} {...guideAnchor('company/detail.edit.field.founded_date')}>
                            <UniversalDatePicker
                                label="Founded Date"
                                value={formData.founded_date}
                                onChange={(e) => handleChange('founded_date', e.target.value)}
                                placeholder="Select Founded Date"
                            />
                        </Col>

                        <Col md={12} {...guideAnchor('company/detail.edit.field.is_parent_company')}>
                            <Form.Group className="mb-2">
                                <Form.Check
                                    type="switch"
                                    id="edit-is-parent-company"
                                    label={<span className="fs-12 fw-semibold text-dark">Is Parent / Holding Company</span>}
                                    checked={Boolean(formData.is_parent_company)}
                                    onChange={(e) => handleChange('is_parent_company', e.target.checked)}
                                />
                                <Form.Text className="text-muted fs-11">
                                    Flag whether this entity serves as the principal parent organization.
                                </Form.Text>
                            </Form.Group>
                        </Col>

                        {/* Industries Multi-Select */}
                        <Col md={6} {...guideAnchor('company/detail.edit.field.industries')}>
                            <SearchableCheckboxList
                                label="Associated Industries"
                                items={industryOptions.map((ind) => ({
                                    id: ind.value,
                                    name: ind.label,
                                }))}
                                selectedIds={formData.industries.map(String)}
                                onToggle={(id) => handleIndustryToggle(id)}
                                onSelectAll={(ids, select) => {
                                    setFormData((prev) => {
                                        const idsNum = ids.map(Number);
                                        const current = Array.isArray(prev.industries) ? prev.industries : [];
                                        if (select) {
                                            const combined = Array.from(new Set([...current, ...idsNum]));
                                            return { ...prev, industries: combined };
                                        } else {
                                            return { ...prev, industries: current.filter((idVal) => !idsNum.includes(idVal)) };
                                        }
                                    });
                                }}
                                placeholder="Search industries..."
                                emptyText="No industries available."
                                showIdBadge={false}
                                dropdown={true}
                                disabled={submitting}
                            />
                        </Col>
                    </Row>
                </Tab>

                {/* 2. Contact & Address */}
                <Tab eventKey="contact" title={<span {...guideAnchor('company/detail.edit.tab.contact')}>Contact & Location</span>}>
                    <Row className="g-3">
                        <Col md={4} {...guideAnchor('company/detail.edit.field.email')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Email Address</Form.Label>
                                <Form.Control
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => handleChange('email', e.target.value)}
                                    placeholder="info@example.com"
                                    isInvalid={Boolean(errors.email)}
                                />
                                {errors.email && (
                                    <Form.Control.Feedback type="invalid">
                                        {errors.email}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>

                        <Col md={4} {...guideAnchor('company/detail.edit.field.phone')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Phone Number</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.phone}
                                    onChange={(e) => handleChange('phone', e.target.value)}
                                    placeholder="+880 9638-993333"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4} {...guideAnchor('company/detail.edit.field.website')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Official Website</Form.Label>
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

                        <Col md={6} {...guideAnchor('company/detail.edit.field.address_line1')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Address Line 1</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.address_line1}
                                    onChange={(e) => handleChange('address_line1', e.target.value)}
                                    placeholder="Street address, building, floor"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6} {...guideAnchor('company/detail.edit.field.address_line2')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Address Line 2</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.address_line2}
                                    onChange={(e) => handleChange('address_line2', e.target.value)}
                                    placeholder="Suite, unit, area (optional)"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4} {...guideAnchor('company/detail.edit.field.country')}>
                            <UniversalSearchableDropdown
                                label="Country"
                                options={COUNTRY_OPTIONS}
                                value={formData.country}
                                onChange={(e) => handleCountryChange(e.target.value)}
                                placeholder="Select Country"
                            />
                        </Col>

                        <Col md={4} {...guideAnchor('company/detail.edit.field.city')}>
                            {cityOptions.length > 0 && !manualCityMode ? (
                                <div className="position-relative">
                                    <UniversalSearchableDropdown
                                        label="City"
                                        options={cityOptions}
                                        value={formData.city}
                                        onChange={(e) => handleChange('city', e.target.value)}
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
                                        <Form.Label className="fs-12 fw-semibold text-dark mb-0">City</Form.Label>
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
                                    />
                                </Form.Group>
                            )}
                        </Col>

                        <Col md={2} {...guideAnchor('company/detail.edit.field.state_province')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">State / Province</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.state_province}
                                    onChange={(e) => handleChange('state_province', e.target.value)}
                                    placeholder="e.g. Dhaka"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={2} {...guideAnchor('company/detail.edit.field.postal_code')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Postal Code</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.postal_code}
                                    onChange={(e) => handleChange('postal_code', e.target.value)}
                                    placeholder="e.g. 1205"
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </Tab>

                {/* 3. Corporate Statements */}
                <Tab eventKey="statements" title={<span {...guideAnchor('company/detail.edit.tab.statements')}>Statements & Narrative</span>}>
                    <Row className="g-3">
                        <Col md={12} {...guideAnchor('company/detail.edit.field.tag_line')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Tagline</Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.tag_line}
                                    onChange={(e) => handleChange('tag_line', e.target.value)}
                                    placeholder="e.g. Building Tomorrow's Infrastructure with Precision"
                                />
                            </Form.Group>
                        </Col>

                        <Col md={12} {...guideAnchor('company/detail.edit.field.description')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Company Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    value={formData.description}
                                    onChange={(e) => handleChange('description', e.target.value)}
                                    placeholder="Detailed overview of company background and operations..."
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6} {...guideAnchor('company/detail.edit.field.mission_statement')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Mission Statement</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    value={formData.mission_statement}
                                    onChange={(e) => handleChange('mission_statement', e.target.value)}
                                    placeholder="Our core purpose and mission..."
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6} {...guideAnchor('company/detail.edit.field.vision_statement')}>
                            <Form.Group>
                                <Form.Label className="fs-12 fw-semibold text-dark">Vision Statement</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    value={formData.vision_statement}
                                    onChange={(e) => handleChange('vision_statement', e.target.value)}
                                    placeholder="Our long-term aspirations and vision..."
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </Tab>

                {/* 4. Brand & Logo Assets */}
                <Tab eventKey="brand" title={<span {...guideAnchor('company/detail.edit.tab.brand')}>Brand Assets</span>}>
                    <div {...guideAnchor('company/detail.edit.field.brand_assets')}>
                    <CompanyBrandAssetGrid
                        previews={previews}
                        onFileChange={handleFileChange}
                        onRemoveFile={handleRemoveFile}
                    />
                    </div>
                </Tab>
            </Tabs>
        </AppModal>
    );
};

export default EditCompanyModal;
