import { useState, useEffect } from 'react';
import { Modal, Form, Row, Col, Spinner, Alert } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────

/** Blank slate — used to reset the form on every open */
const EMPTY_FORM = {
    company:                 "",
    task_content_type:       "",
    name:                    "",
    allow_time_limit:        false,
    time_limit:              "",
    allow_roles_to_override: false,
    description:             "",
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

    // ── Form state ────────────────────────────────────────────────────────────
    const [formData,         setFormData]         = useState(EMPTY_FORM);
    const [validationErrors, setValidationErrors] = useState({});
    const [modalError,       setModalError]       = useState("");

    // ── Populate / reset on open ──────────────────────────────────────────────
    // FIX: original deps were `fiscalYear, companyId` which don't exist here.
    //      Correct deps are `show, mode, record`.
    useEffect(() => {
        if (!show) return;

        setValidationErrors({});
        setModalError("");

        if (mode === "create") {
            setFormData(EMPTY_FORM);
        } else if (record) {
            // Map record fields → formData (safe fallback to "" if a field is missing)
            setFormData({
                company:                 record.company           ?? "",
                task_content_type:       record.task_type ?? "",
                name:                    record.name              ?? "",
                allow_time_limit:        record.allow_time_limit  ?? false,
                time_limit:              record.time_limit        ?? "",
                allow_roles_to_override: record.allow_roles_to_override ?? false,
                description:             record.description       ?? "",
            });
        }
    }, [show, mode, record]);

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
        if(field === 'allow_time_limit') handleChange('time_limit', "");
    };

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
        setModalError("");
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

                    {/* API-level error from the parent (e.g. 400 / 500 response) */}
                    {modalError && (
                        <Alert
                            variant="danger"
                            dismissible
                            onClose={() => setModalError("")}
                            className="d-flex align-items-center gap-2"
                        >
                            <IconifyIcon icon="solar:danger-circle-broken" className="fs-18 flex-shrink-0" />
                            {modalError}
                        </Alert>
                    )}

                    {/* ── Row 1: Company + Task Content Type ─────────────── */}
                    <Row>
                        {/* Company */}
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Company{" "}
                                    {!isReadOnly && <span className="text-danger">*</span>}
                                </Form.Label>
                                <Form.Select
                                    value={formData.company}
                                    onChange={(e) => handleChange("company", e.target.value)}
                                    isInvalid={!!validationErrors.company}
                                    disabled={isReadOnly || mode === "edit"} // company cannot be changed in edit mode
                                    aria-label="Select company"
                                >
                                    <option value="">— Select Company —</option>
                                    {companies.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.company_name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.company}
                                </Form.Control.Feedback>
                            </Form.Group>
                        </Col>

                        {/* Task Content Type */}
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Task Content Type{" "}
                                    {!isReadOnly && <span className="text-danger">*</span>}
                                </Form.Label>
                                <Form.Select
                                    value={formData.task_content_type}
                                    onChange={(e) => handleChange("task_content_type", e.target.value)}
                                    isInvalid={!!validationErrors.task_content_type}
                                    disabled={isReadOnly}
                                    aria-label="Select task content type"
                                >
                                    <option value="">— Select Content Type —</option>
                                    {contents.map((c) => (
                                        <option key={c.id} value={c.model_name}>
                                            {c.model_name}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.task_content_type}
                                </Form.Control.Feedback>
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

                    <Row className='mb-2'>
                        <Col md={6}>
                            <Form.Check
                                inline
                                label="Allow Time Limit"
                                checked={formData.allow_time_limit}
                                onChange={(e) => {
                                    handleChange('allow_time_limit', e.target.checked);
                                }}
                                disabled={isReadOnly}
                            />
                        </Col>
                        <Col md={6}>
                            <Form.Check
                                inline
                                label="Allow Roles To Override"
                                checked={formData.allow_roles_to_override}
                                onChange={(e) => handleChange('allow_roles_to_override', e.target.checked)}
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
                                <Form.Control
                                    type="text"
                                    placeholder={"e.g., 1 00:00:00 for 1 day, 0 02:00:00 for 2 hours, 0 00:00:45 for 45s"}
                                    value={formData.time_limit || ""}
                                    onChange={(e) => handleChange("time_limit", e.target.value)}
                                    isInvalid={!!validationErrors.time_limit}
                                    disabled={isReadOnly}
                                />
                                <Form.Control.Feedback type="invalid">
                                    {validationErrors.time_limit}
                                </Form.Control.Feedback>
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
                        <Alert variant="info" className="mb-0 d-flex align-items-start gap-2">
                            <IconifyIcon icon="solar:info-circle-broken" className="fs-18 flex-shrink-0 mt-1" />
                            <div>
                                <strong>Guidelines</strong>
                                <ul className="mb-0 mt-1 ps-3">
                                    <li>Each company can have multiple signatory engines.</li>
                                    <li>The task content type determines which tasks this engine applies to.</li>
                                    <li>Name must be unique within the same company and content type.</li>
                                </ul>
                            </div>
                        </Alert>
                    )}
                </Modal.Body>

                {/* ── Footer ───────────────────────────────────────────────── */}
                <Modal.Footer>
                    <AppButton
                        variant="secondary"
                        onClick={onHide}
                        disabled={submitting}
                    >
                        {isReadOnly ? "Close" : "Cancel"}
                    </AppButton>

                    {!isReadOnly && (
                        <AppButton
                            variant="primary"
                            type="submit"
                            disabled={submitting || Object.keys(validationErrors).length > 0}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    {config.submitting}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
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