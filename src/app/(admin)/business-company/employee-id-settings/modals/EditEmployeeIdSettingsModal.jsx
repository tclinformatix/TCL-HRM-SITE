'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Badge, Alert } from 'react-bootstrap';
import { guideAnchor } from '@/guidance/anchor';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import CopyButton from '@/components/ui/CopyButton';
import {
    ID_FORMAT_CHOICES,
    PADDING_CHOICES,
    CASE_FORMAT_CHOICES,
    simulateEmployeeIdPreview,
} from '../utils/employeeIdSettingsApi';

const EditEmployeeIdSettingsModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        company: '',
        use_company_prefix: true,
        use_location_prefix: true,
        use_department_prefix: false,
        id_format: '{company_prefix}{location_prefix}{id_number}',
        id_length: 4,
        padding_type: '0',
        starting_number: 1,
        separator: '',
        case_format: 'upper',
        analyze_existing_ids: true,
        allow_duplicates: false,
        is_active: true,
    });

    const [isCustomFormat, setIsCustomFormat] = useState(false);
    const [customFormatText, setCustomFormatText] = useState('');

    useEffect(() => {
        if (show && record) {
            const isStandard = ID_FORMAT_CHOICES.some((c) => c.value === record.id_format);
            setIsCustomFormat(!isStandard);
            setCustomFormatText(!isStandard ? record.id_format : '');

            setFormData({
                company: record.company || '',
                use_company_prefix: record.use_company_prefix ?? true,
                use_location_prefix: record.use_location_prefix ?? true,
                use_department_prefix: record.use_department_prefix ?? false,
                id_format: record.id_format || '{company_prefix}{location_prefix}{id_number}',
                id_length: record.id_length ?? 4,
                padding_type: record.padding_type || '0',
                starting_number: record.starting_number ?? 1,
                separator: record.separator || '',
                case_format: record.case_format || 'upper',
                analyze_existing_ids: record.analyze_existing_ids ?? true,
                allow_duplicates: record.allow_duplicates ?? false,
                is_active: record.is_active ?? true,
            });
        }
    }, [show, record]);

    const sampleCompanyPrefix = useMemo(() => {
        return record?.company_prefix || record?.company_name?.slice(0, 3) || 'CMP';
    }, [record]);

    const livePreview = useMemo(() => {
        return simulateEmployeeIdPreview(formData, {
            companyPrefix: sampleCompanyPrefix,
            locationPrefix: 'LOC',
            departmentPrefix: 'DEP',
        });
    }, [formData, sampleCompanyPrefix]);

    // Validation checks
    const validationWarnings = useMemo(() => {
        const warnings = [];
        const format = formData.id_format || '';
        if (!format.includes('{id_number}')) {
            warnings.push("Format template must contain '{id_number}'.");
        }
        if (format.includes('{company_prefix}') && !formData.use_company_prefix) {
            warnings.push("Format template includes '{company_prefix}' but 'Use Company Prefix' is disabled.");
        }
        if (format.includes('{location_prefix}') && !formData.use_location_prefix) {
            warnings.push("Format template includes '{location_prefix}' but 'Use Location Prefix' is disabled.");
        }
        if (format.includes('{department_prefix}') && !formData.use_department_prefix) {
            warnings.push("Format template includes '{department_prefix}' but 'Use Department Prefix' is disabled.");
        }
        return warnings;
    }, [formData]);

    const handleChange = (key, value) => {
        setFormData((prev) => {
            const next = { ...prev, [key]: value };

            if (!isCustomFormat && (key === 'use_company_prefix' || key === 'use_location_prefix' || key === 'use_department_prefix')) {
                let parts = [];
                if (key === 'use_company_prefix' ? value : prev.use_company_prefix) parts.push('{company_prefix}');
                if (key === 'use_location_prefix' ? value : prev.use_location_prefix) parts.push('{location_prefix}');
                if (key === 'use_department_prefix' ? value : prev.use_department_prefix) parts.push('{department_prefix}');
                parts.push('{id_number}');
                next.id_format = parts.join(prev.separator || '');
            }

            if (!isCustomFormat && key === 'separator') {
                let parts = [];
                if (prev.use_company_prefix) parts.push('{company_prefix}');
                if (prev.use_location_prefix) parts.push('{location_prefix}');
                if (prev.use_department_prefix) parts.push('{department_prefix}');
                parts.push('{id_number}');
                next.id_format = parts.join(value || '');
            }

            return next;
        });
    };

    const handleFormatDropdownChange = (e) => {
        const val = e?.target ? e.target.value : e;
        if (!val) return;
        if (val === 'CUSTOM') {
            setIsCustomFormat(true);
            setCustomFormatText(formData.id_format);
        } else {
            setIsCustomFormat(false);
            setFormData((prev) => ({
                ...prev,
                id_format: val,
                use_company_prefix: val.includes('{company_prefix}'),
                use_location_prefix: val.includes('{location_prefix}'),
                use_department_prefix: val.includes('{department_prefix}'),
            }));
        }
    };

    const handleCustomFormatChange = (val) => {
        setCustomFormatText(val);
        setFormData((prev) => ({
            ...prev,
            id_format: val,
        }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!record?.id) return;
        if (validationWarnings.length > 0) return;

        const payload = {
            use_company_prefix: Boolean(formData.use_company_prefix),
            use_location_prefix: Boolean(formData.use_location_prefix),
            use_department_prefix: Boolean(formData.use_department_prefix),
            id_format: formData.id_format.trim(),
            id_length: Number(formData.id_length),
            padding_type: formData.padding_type,
            starting_number: Number(formData.starting_number),
            separator: formData.separator || '',
            case_format: formData.case_format,
            analyze_existing_ids: Boolean(formData.analyze_existing_ids),
            allow_duplicates: Boolean(formData.allow_duplicates),
            is_active: Boolean(formData.is_active),
        };

        onSubmit(record.id, payload);
    };

    const formatDropdownOptions = useMemo(() => {
        return [
            ...ID_FORMAT_CHOICES.map((opt) => ({
                value: opt.value,
                label: `${opt.label} (${opt.value})`,
            })),
            { value: 'CUSTOM', label: '★ Custom Format Template...' },
        ];
    }, []);

    const isSubmitDisabled =
        !formData.id_format.trim() ||
        validationWarnings.length > 0 ||
        submitting;

    return (
        <AppModal
            guideId="employee-id-settings/detail.edit"
            show={show}
            onHide={onHide}
            title="Edit Employee ID Settings"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                {/* 1. Company Info */}
                <Col md={12} {...guideAnchor('employee-id-settings/detail.edit.field.company')}>
                    <div className="p-3 rounded-3 bg-body-tertiary border d-flex align-items-center justify-content-between">
                        <div>
                            <span className="text-muted fs-11 d-block">Company</span>
                            <span className="fw-semibold text-body-emphasis fs-14">
                                {record?.company_name || '—'}
                            </span>
                        </div>
                        {record?.company_prefix && (
                            <Badge bg="primary-subtle" className="text-primary border border-primary-subtle font-monospace fs-12 px-2 py-1">
                                Prefix: {record.company_prefix}
                            </Badge>
                        )}
                    </div>
                </Col>

                {/* 2. Interactive Live Preview Banner */}
                <Col md={12} {...guideAnchor('employee-id-settings/detail.edit.field.preview')}>
                    <div
                        className="p-3 rounded-3 border"
                        style={{
                            background: 'linear-gradient(135deg, rgba(var(--bs-primary-rgb), 0.04), rgba(var(--bs-info-rgb), 0.08))',
                            borderColor: 'var(--bs-border-color)',
                        }}
                    >
                        <div className="d-flex align-items-center justify-content-between mb-2">
                            <div className="d-flex align-items-center gap-2 text-primary fw-semibold fs-12 text-uppercase tracking-wider">
                                <IconifyIcon icon="solar:magic-stick-3-bold-duotone" className="fs-16" />
                                Interactive Live Sample Preview
                            </div>
                            <Badge bg="primary" className="font-monospace fs-11 px-2 py-1">
                                Live Simulation
                            </Badge>
                        </div>

                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 rounded-3 bg-body border shadow-sm">
                            <div className="d-flex align-items-center gap-2">
                                <span className="text-muted fs-12 fw-medium">Generated Format:</span>
                                <span className="fs-16 fw-bold font-monospace text-primary tracking-wide">
                                    {livePreview || '—'}
                                </span>
                            </div>
                            <CopyButton text={livePreview} label="Sample ID" />
                        </div>

                        <div className="d-flex flex-wrap gap-2 mt-2 pt-2 border-top fs-11 text-muted">
                            <span className="fw-medium">Segments:</span>
                            {formData.use_company_prefix && (
                                <span className="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace px-2 py-1">
                                    Company: {sampleCompanyPrefix}
                                </span>
                            )}
                            {formData.use_location_prefix && (
                                <span className="badge bg-info-subtle text-info border border-info-subtle font-monospace px-2 py-1">
                                    Location: LOC
                                </span>
                            )}
                            {formData.use_department_prefix && (
                                <span className="badge bg-warning-subtle text-warning border border-warning-subtle font-monospace px-2 py-1">
                                    Dept: DEP
                                </span>
                            )}
                            <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle font-monospace px-2 py-1">
                                Number: {formData.padding_type === '0' ? String(formData.starting_number).padStart(formData.id_length, '0') : formData.starting_number}
                            </span>
                        </div>
                    </div>
                </Col>

                {/* Validation Warnings */}
                {validationWarnings.length > 0 && (
                    <Col md={12}>
                        <Alert variant="warning" className="p-3 mb-0 fs-12 rounded-3">
                            <div className="fw-semibold mb-1 d-flex align-items-center gap-1">
                                <IconifyIcon icon="solar:danger-triangle-bold" className="fs-14" />
                                Configuration Notice
                            </div>
                            <ul className="mb-0 ps-3">
                                {validationWarnings.map((w, idx) => (
                                    <li key={idx}>{w}</li>
                                ))}
                            </ul>
                        </Alert>
                    </Col>
                )}

                {/* 3. Prefix Segments Selection */}
                <Col md={12} {...guideAnchor('employee-id-settings/detail.edit.field.prefixes')}>
                    <Form.Label className="fs-13 fw-semibold text-body-emphasis mb-1">
                        Prefix Segments to Include
                    </Form.Label>
                    <div className="d-flex flex-wrap gap-4 p-3 rounded-3 bg-body-tertiary border">
                        <Form.Check
                            type="checkbox"
                            id="edit_use_company_prefix"
                            label="Use Company Prefix"
                            checked={formData.use_company_prefix}
                            onChange={(e) => handleChange('use_company_prefix', e.target.checked)}
                            className="fs-13 fw-medium"
                        />
                        <Form.Check
                            type="checkbox"
                            id="edit_use_location_prefix"
                            label="Use Location Prefix"
                            checked={formData.use_location_prefix}
                            onChange={(e) => handleChange('use_location_prefix', e.target.checked)}
                            className="fs-13 fw-medium"
                        />
                        <Form.Check
                            type="checkbox"
                            id="edit_use_department_prefix"
                            label="Use Department Prefix"
                            checked={formData.use_department_prefix}
                            onChange={(e) => handleChange('use_department_prefix', e.target.checked)}
                            className="fs-13 fw-medium"
                        />
                    </div>
                </Col>

                {/* 4. ID Format Template */}
                <Col md={12} {...guideAnchor('employee-id-settings/detail.edit.field.id_format')}>
                    <UniversalSearchableDropdown
                        label="ID Format Template"
                        required={true}
                        options={formatDropdownOptions}
                        value={isCustomFormat ? 'CUSTOM' : formData.id_format}
                        onChange={handleFormatDropdownChange}
                        placeholder="Select ID Format Template..."
                        showIcon={false}
                        isClearable={false}
                    />

                    {isCustomFormat && (
                        <Form.Control
                            type="text"
                            value={customFormatText}
                            onChange={(e) => handleCustomFormatChange(e.target.value)}
                            placeholder="e.g. {company_prefix}_{location_prefix}_{id_number}"
                            className="font-monospace fs-13 mt-2"
                        />
                    )}
                    <Form.Text className="text-muted fs-11 mt-1 d-block">
                        Available tags: <code className="text-primary">{'{company_prefix}'}</code>, <code className="text-primary">{'{location_prefix}'}</code>, <code className="text-primary">{'{department_prefix}'}</code>, <code className="text-danger">{'{id_number}'}</code>
                    </Form.Text>
                </Col>

                {/* 5. Numeric Configuration */}
                <Col md={6} sm={6} {...guideAnchor('employee-id-settings/detail.edit.field.id_length')}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-semibold">
                            Numeric Length (1 - 10)
                        </Form.Label>
                        <Form.Control
                            type="number"
                            min="1"
                            max="10"
                            value={formData.id_length}
                            onChange={(e) => handleChange('id_length', Math.max(1, Math.min(10, Number(e.target.value))))}
                            className="fs-13"
                            required
                        />
                        <Form.Text className="text-muted fs-11">Total digits for numeric section.</Form.Text>
                    </Form.Group>
                </Col>

                <Col md={6} sm={6} {...guideAnchor('employee-id-settings/detail.edit.field.padding_type')}>
                    <UniversalSearchableDropdown
                        label="Padding Style"
                        options={PADDING_CHOICES}
                        value={formData.padding_type}
                        onChange={(e) => handleChange('padding_type', e.target.value)}
                        showIcon={false}
                    />
                </Col>

                <Col md={4} sm={6} {...guideAnchor('employee-id-settings/detail.edit.field.starting_number')}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-semibold">
                            Starting Number
                        </Form.Label>
                        <Form.Control
                            type="number"
                            min="1"
                            value={formData.starting_number}
                            onChange={(e) => handleChange('starting_number', Math.max(1, Number(e.target.value)))}
                            className="fs-13 font-monospace"
                            required
                        />
                    </Form.Group>
                </Col>

                <Col md={4} sm={6} {...guideAnchor('employee-id-settings/detail.edit.field.separator')}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-semibold">
                            Separator (Optional)
                        </Form.Label>
                        <Form.Control
                            type="text"
                            maxLength="5"
                            value={formData.separator}
                            onChange={(e) => handleChange('separator', e.target.value)}
                            placeholder="e.g. - or _"
                            className="fs-13 font-monospace"
                        />
                    </Form.Group>
                </Col>

                <Col md={4} sm={12} {...guideAnchor('employee-id-settings/detail.edit.field.case_format')}>
                    <UniversalSearchableDropdown
                        label="Prefix Case"
                        options={CASE_FORMAT_CHOICES}
                        value={formData.case_format}
                        onChange={(e) => handleChange('case_format', e.target.value)}
                        showIcon={false}
                    />
                </Col>

                {/* 6. Behavior Toggles */}
                <Col md={12} {...guideAnchor('employee-id-settings/detail.edit.field.toggles')}>
                    <div className="p-3 rounded-3 bg-body-tertiary border d-flex flex-column gap-3">
                        <Form.Check
                            type="switch"
                            id="edit_analyze_existing_ids"
                            label="Analyze Existing IDs (Auto-detect highest sequence number in database)"
                            checked={formData.analyze_existing_ids}
                            onChange={(e) => handleChange('analyze_existing_ids', e.target.checked)}
                            className="fs-13"
                        />
                        <Form.Check
                            type="switch"
                            id="edit_allow_duplicates"
                            label="Allow Duplicate IDs (Not recommended)"
                            checked={formData.allow_duplicates}
                            onChange={(e) => handleChange('allow_duplicates', e.target.checked)}
                            className="fs-13"
                        />
                        <Form.Check
                            type="switch"
                            id="edit_is_active"
                            label="Is Active"
                            checked={formData.is_active}
                            onChange={(e) => handleChange('is_active', e.target.checked)}
                            className="fs-13 fw-semibold text-body-emphasis"
                        />
                    </div>
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditEmployeeIdSettingsModal;
