import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useOpt from '@/hooks/useOpt';
import InfoAlert from '@/components/ui/InfoAlert';

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

/** Blank slate — used to reset the form on every open */
const EMPTY_FORM = {
    company:                               "",
    task_content_type:                     "",
    name:                                  "",
    allow_time_limit:                      false,
    time_limit:                            "",
    allow_roles_to_override:               false,
    allow_project_manager_first_signatory: false,
    allow_project_signatory:               false,
    allow_project_manager_override:        false,
    description:                           "",
};

/** Required fields and their user-facing labels */
const REQUIRED_FIELDS = {
    company:           "Company",
    task_content_type: "Task Content Type",
    name:              "Name",
};

// Per-mode config so the JSX stays free of scattered ternaries
const MODE_CONFIG = {
    create: {
        title:      "Add Signatory Engine",
        icon:       "solar:add-circle-broken",
        submitLabel: "Create",
        submitting:  "Creating…",
    },
    edit: {
        title:      "Edit Signatory Engine",
        icon:       "solar:pen-2-broken",
        submitLabel: "Update",
        submitting:  "Updating…",
    },
    view: {
        title:      "Signatory Engine Details",
        icon:       "solar:eye-broken",
        submitLabel: null,  // no submit in view mode
        submitting:  null,
    },
};

// ─────────────────────────────────────────────────────────────────────────────
// SignatoryEngineModal
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Handles create / edit / view for a Signatory Engine record.
 *
 * Props (unchanged):
 *   show        boolean        — controls modal visibility
 *   mode        "create"|"edit"|"view"
 *   record      object|null    — existing record (required for edit/view)
 *   companies   object[]       — list of companies for the dropdown  { id, name }
 *   contents    object[]       — list of task content types          { id, name }
 *   onHide      () => void     — called when the modal should close
 *   onSave      (formData) => void  — called with validated form data on submit
 *   submitting  boolean        — disables the submit button while the API call is in-flight
 */
const SignatoryEngineModal = ({
    show,
    mode,
    record,
    companies = [],
    contents  = [],
    onHide,
    onSave,
    submitting,
}) => {
    const searchParams = useSearchParams();

    // ── Mapped Options ────────────────────────────────────────────────────────
    const companyOptions = useOpt(companies, "id", "company_name");
    const contentOptions = useOpt(contents, "model_name", "display_name");

    // ── Form state ────────────────────────────────────────────────────────────
    const [formData,         setFormData]         = useState(EMPTY_FORM);
    const [validationErrors, setValidationErrors] = useState({});

    // ── Populate / reset on open ──────────────────────────────────────────────
    useEffect(() => {
        if (!show) return;

        setValidationErrors({});

        if (mode === "create") {
            const companyParam = searchParams.get('company') || searchParams.get('company_id') || "";
            const contentTypeParam = searchParams.get('content_type') || "";

            // Find matching company in companies list
            let initialCompany = "";
            if (companyParam && companies.length > 0) {
                const matchedCompany = companies.find(
                    (c) => String(c.id) === String(companyParam)
                );
                if (matchedCompany) {
                    initialCompany = String(matchedCompany.id);
                }
            }

            // Find matching task type in contents list
            let initialContentType = "";
            if (contentTypeParam && contents.length > 0) {
                const matchedContent = contents.find(
                    (c) => String(c.id) === String(contentTypeParam) || String(c.model_name) === String(contentTypeParam)
                );
                if (matchedContent) {
                    initialContentType = matchedContent.model_name;
                }
            }

            setFormData({
                ...EMPTY_FORM,
                company:                 initialCompany,
                task_content_type:       initialContentType,
            });
        } else if (record) {
            // Map record fields → formData (safe fallback to "" if a field is missing)
            setFormData({
                company:                 record.company           ?? "",
                task_content_type:       record.task_type ?? "",
                name:                    record.name              ?? "",
                allow_time_limit:        record.allow_time_limit  ?? false,
                time_limit:              record.time_limit        ?? "",
                allow_roles_to_override: record.allow_roles_to_override ?? false,
                allow_project_manager_first_signatory: record.allow_project_manager_first_signatory ?? false,
                allow_project_signatory: record.allow_project_signatory ?? false,
                allow_project_manager_override: record.allow_project_manager_override ?? false,
                description:             record.description       ?? "",
            });
        }
    }, [show, mode, record, companies, contents, searchParams]);

    // ── Helpers ───────────────────────────────────────────────────────────────

    /** Update a single field and clear its validation error immediately */
    const handleChange = (field, value) => {
        setFormData((prev) => ({ 
            ...prev, 
            [field]: value,
        }));
        if (validationErrors[field]) {
            setValidationErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
        if (field === 'allow_time_limit') {
            handleChange('time_limit', value ? "0 00:00:00" : "");
        }
    };

    const parseTimeLimit = (str) => {
        const defaultVal = {
            days: 0,
            hours: 0,
            minutes: 0,
            seconds: 0,
        };
        if (!str) return defaultVal;
        const match = str.match(/^(\d+)\s([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/);
        if (!match) return defaultVal;
        return {
            days: parseInt(match[1], 10),
            hours: parseInt(match[2], 10),
            minutes: parseInt(match[3], 10),
            seconds: parseInt(match[4], 10),
        };
    };

    const handleTimePartChange = (part, value) => {
        const parts = parseTimeLimit(formData.time_limit);
        parts[part] = parseInt(value, 10);

        const d = parts.days;
        const hh = String(parts.hours).padStart(2, '0');
        const mm = String(parts.minutes).padStart(2, '0');
        const ss = String(parts.seconds).padStart(2, '0');

        const newTimeLimit = `${d} ${hh}:${mm}:${ss}`;
        handleChange('time_limit', newTimeLimit);
    };

    const daysOptions = useMemo(() => Array.from({ length: 366 }, (_, i) => ({
        value: String(i),
        label: `${i} day${i !== 1 ? 's' : ''}`,
    })), []);

    const hoursOptions = useMemo(() => Array.from({ length: 24 }, (_, i) => ({
        value: String(i),
        label: `${String(i).padStart(2, '0')} hr${i !== 1 ? 's' : ''}`,
    })), []);

    const minutesOptions = useMemo(() => Array.from({ length: 60 }, (_, i) => ({
        value: String(i),
        label: `${String(i).padStart(2, '0')} min${i !== 1 ? 's' : ''}`,
    })), []);

    const secondsOptions = useMemo(() => Array.from({ length: 60 }, (_, i) => ({
        value: String(i),
        label: `${String(i).padStart(2, '0')} sec${i !== 1 ? 's' : ''}`,
    })), []);

    /** Returns true when form is valid, otherwise populates validationErrors */
    const validateForm = () => {
        const errors = {};
        Object.entries(REQUIRED_FIELDS).forEach(([field, label]) => {
            if (!String(formData[field] ?? "").trim()) {
                errors[field] = `${label} is required.`;
            }
        });
        if(formData.allow_time_limit){
            const regex = /^\d+\s([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/;
            if( !formData.time_limit.trim() ) errors["time_limit"] = `Time Limit is required`;
            else if( !regex.test(formData.time_limit) ) errors["time_limit"] = `Format must be: D HH:MM:SS`;
        }
        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (validateForm()) onSave(formData);
    };

    // ── Derived values ────────────────────────────────────────────────────────
    const isReadOnly = mode === "view";
    const config     = MODE_CONFIG[mode] ?? MODE_CONFIG.view;

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <Modal show={show} onHide={onHide} size="lg" centered>

            {/* ── Header ───────────────────────────────────────────────────── */}
            <Modal.Header closeButton>
                <Modal.Title className="d-flex align-items-center gap-2">
                    <IconifyIcon icon={config.icon} className="fs-20" />
                    {config.title}
                </Modal.Title>
            </Modal.Header>

            {/* ── Body ─────────────────────────────────────────────────────── */}
            <Form onSubmit={handleSubmit} noValidate>
                <Modal.Body>

                    {/* ── Row 1: Company + Task Content Type ─────────────── */}
                    <Row>
                        {/* Company */}
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <UniversalSearchableDropdown
                                    label="Company"
                                    options={companyOptions}
                                    value={formData.company}
                                    onChange={(e) => handleChange("company", e.target.value)}
                                    placeholder="Select Company"
                                    showIcon={false}
                                    isInvalid={!!validationErrors.company}
                                    disabled={isReadOnly || mode === "edit"} // company cannot be changed in edit mode
                                    required={!isReadOnly}
                                />
                                {validationErrors.company && (
                                    <div className="text-danger small mt-1">{validationErrors.company}</div>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Task Content Type */}
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <UniversalSearchableDropdown
                                    label="Task Type"
                                    options={contentOptions}
                                    value={formData.task_content_type}
                                    onChange={(e) => handleChange("task_content_type", e.target.value)}
                                    placeholder="Select Task Type"
                                    showIcon={false}
                                    isInvalid={!!validationErrors.task_content_type}
                                    disabled={isReadOnly}
                                    required={!isReadOnly}
                                />
                                {validationErrors.task_content_type && (
                                    <div className="text-danger small mt-1">{validationErrors.task_content_type}</div>
                                )}
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* ── Row 2: Name ─────────────────────────────────────── */}
                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Name{" "}
                                    {!isReadOnly && <span className="text-danger">*</span>}
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter engine name"
                                    value={formData.name}
                                    onChange={(e) => handleChange("name", e.target.value)}
                                    isInvalid={!!validationErrors.name}
                                    disabled={isReadOnly}
                                    maxLength={255}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.name}
                                </Form.Control.Feedback>
                            </Form.Group>
                        </Col>
                    </Row>

                    <Row className="mb-2">
                        <Col md={6} className="mb-2">
                            <Form.Check
                                type="switch"
                                id="allow_time_limit"
                                label={<span style={{ userSelect: 'text' }}>Allow Time Limit</span>}
                                checked={formData.allow_time_limit}
                                onChange={(e) => {
                                    handleChange('allow_time_limit', e.target.checked);
                                }}
                                disabled={isReadOnly}
                            />
                        </Col>
                        <Col md={6} className="mb-2">
                            <Form.Check
                                type="switch"
                                id="allow_roles_to_override"
                                label={<span style={{ userSelect: 'text' }}>Allow Roles To Override</span>}
                                checked={formData.allow_roles_to_override}
                                onChange={(e) => handleChange('allow_roles_to_override', e.target.checked)}
                                disabled={isReadOnly}
                            />
                        </Col>
                    </Row>

                    <Row className="mb-2">
                        <Col md={6} className="mb-2">
                            <Form.Check
                                type="switch"
                                id="allow_project_manager_first_signatory"
                                label={<span style={{ userSelect: 'text' }}>Allow Project Manager First Signatory</span>}
                                checked={formData.allow_project_manager_first_signatory}
                                onChange={(e) => handleChange('allow_project_manager_first_signatory', e.target.checked)}
                                disabled={isReadOnly}
                            />
                        </Col>
                        <Col md={6} className="mb-2">
                            <Form.Check
                                type="switch"
                                id="allow_project_signatory"
                                label={<span style={{ userSelect: 'text' }}>Allow Project Signatory</span>}
                                checked={formData.allow_project_signatory}
                                onChange={(e) => handleChange('allow_project_signatory', e.target.checked)}
                                disabled={isReadOnly}
                            />
                        </Col>
                    </Row>

                    <Row className="mb-2">
                        <Col md={6} className="mb-2">
                            <Form.Check
                                type="switch"
                                id="allow_project_manager_override"
                                label={<span style={{ userSelect: 'text' }}>Allow Project Manager Override</span>}
                                checked={formData.allow_project_manager_override}
                                onChange={(e) => handleChange('allow_project_manager_override', e.target.checked)}
                                disabled={isReadOnly}
                            />
                        </Col>
                    </Row>

                    {formData.allow_time_limit &&
                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Time Limit{" "}
                                    {!isReadOnly && <span className="text-danger">*</span>}
                                </Form.Label>
                                <div className="d-flex align-items-center gap-3 flex-wrap">
                                    <div className="flex-fill" style={{ minWidth: '100px' }}>
                                        <Form.Label className="text-muted fs-11 mb-1 select-none">Days</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={daysOptions}
                                            value={String(parseTimeLimit(formData.time_limit).days)}
                                            onChange={(e) => handleTimePartChange('days', e.target.value)}
                                            showIcon={false}
                                            searchable={true}
                                            isClearable={false}
                                            isInvalid={!!validationErrors.time_limit}
                                            disabled={isReadOnly}
                                        />
                                    </div>

                                    <div className="flex-fill" style={{ minWidth: '100px' }}>
                                        <Form.Label className="text-muted fs-11 mb-1 select-none">Hours</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={hoursOptions}
                                            value={String(parseTimeLimit(formData.time_limit).hours)}
                                            onChange={(e) => handleTimePartChange('hours', e.target.value)}
                                            showIcon={false}
                                            searchable={false}
                                            isClearable={false}
                                            isInvalid={!!validationErrors.time_limit}
                                            disabled={isReadOnly}
                                        />
                                    </div>

                                    <div className="flex-fill" style={{ minWidth: '100px' }}>
                                        <Form.Label className="text-muted fs-11 mb-1 select-none">Minutes</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={minutesOptions}
                                            value={String(parseTimeLimit(formData.time_limit).minutes)}
                                            onChange={(e) => handleTimePartChange('minutes', e.target.value)}
                                            showIcon={false}
                                            searchable={false}
                                            isClearable={false}
                                            isInvalid={!!validationErrors.time_limit}
                                            disabled={isReadOnly}
                                        />
                                    </div>

                                    <div className="flex-fill" style={{ minWidth: '100px' }}>
                                        <Form.Label className="text-muted fs-11 mb-1 select-none">Seconds</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={secondsOptions}
                                            value={String(parseTimeLimit(formData.time_limit).seconds)}
                                            onChange={(e) => handleTimePartChange('seconds', e.target.value)}
                                            showIcon={false}
                                            searchable={false}
                                            isClearable={false}
                                            isInvalid={!!validationErrors.time_limit}
                                            disabled={isReadOnly}
                                        />
                                    </div>
                                </div>
                                {validationErrors.time_limit && (
                                    <div className="text-danger small mt-1">
                                        {validationErrors.time_limit}
                                    </div>
                                )}
                            </Form.Group>
                        </Col>
                    </Row>
                    }

                    {/* ── Row 3: Description ──────────────────────────────── */}
                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    placeholder="Enter a description (optional)"
                                    value={formData.description}
                                    onChange={(e) => handleChange("description", e.target.value)}
                                    disabled={isReadOnly}
                                    style={{ resize: isReadOnly ? "none" : "vertical" }}
                                />
                            </Form.Group>
                        </Col>
                    </Row>

                    {/* ── Guidelines info box (create/edit only) ───────────── */}
                    {!isReadOnly && (
                        <InfoAlert alignStart className="mb-0">
                            <strong>Guidelines</strong>
                            <ul className="mb-0 mt-1 ps-3">
                                <li>Each company can have multiple signatory engines.</li>
                                <li>The task content type determines which tasks this engine applies to.</li>
                                <li>Name must be unique within the same company and content type.</li>
                            </ul>
                        </InfoAlert>
                    )}
                </Modal.Body>

                {/* ── Footer ───────────────────────────────────────────────── */}
                <Modal.Footer>
                    <AppButton
                        variant="outline-secondary"
                        onClick={onHide}
                        disabled={submitting}
                        className="d-inline-flex align-items-center gap-1"
                    >
                        <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                        {isReadOnly ? "Close" : "Cancel"}
                    </AppButton>

                    {!isReadOnly && (
                        <AppButton
                            variant="primary"
                            type="submit"
                            disabled={submitting || Object.keys(validationErrors).length > 0}
                            className="d-inline-flex align-items-center gap-1"
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" />
                                    {config.submitting}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
                                    {config.submitLabel}
                                </>
                            )}
                        </AppButton>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default SignatoryEngineModal;