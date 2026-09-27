"use client";

import { useState, useEffect, useMemo } from "react";
import { Form, Row, Col } from "react-bootstrap";
import AppModal from "@/components/ui/AppModal";
import CompanyFilter from "@/components/ui/CompanyFilter";
import UniversalSearchableDropdown from "@/components/form/UniversalSearchableDropdown";
import InfoAlert from "@/components/ui/InfoAlert";
import useDependencyDropdowns from "@/hooks/useDependencyDropdowns";
import { signatoryEngineApi } from "../utils/signatoryEngineApi";

const EMPTY_FORM = {
    company: "",
    task_content_type: "",
    name: "",
    allow_time_limit: false,
    time_limit: "",
    allow_roles_to_override: false,
    allow_project_manager_first_signatory: false,
    allow_project_signatory: false,
    allow_project_manager_override: false,
    allow_line_manager_first_signatory: false,
    allow_department_head_first_signatory: false,
    description: "",
};

const REQUIRED_FIELDS = {
    company: "Company",
    task_content_type: "Task Type",
    name: "Name",
};

export default function EditEngineModal({
    show,
    onHide,
    engine,
    onSubmit,
    submitting,
}) {
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [validationErrors, setValidationErrors] = useState({});

    const [selectedTaskTypeItem, setSelectedTaskTypeItem] = useState(null);

    // Populate form state when modal opens or engine record changes
    useEffect(() => {
        if (show && engine) {
            const initialTaskType = (engine.task_type !== null && engine.task_type !== undefined && engine.task_type !== "")
                ? String(engine.task_type)
                : (engine.task_content_type !== null && engine.task_content_type !== undefined)
                ? String(engine.task_content_type)
                : "";

            setFormData({
                company: engine.company || "",
                task_content_type: initialTaskType,
                name: engine.name || "",
                allow_time_limit: engine.allow_time_limit || false,
                time_limit: engine.time_limit || "",
                allow_roles_to_override: engine.allow_roles_to_override || false,
                allow_project_manager_first_signatory: engine.allow_project_manager_first_signatory || false,
                allow_project_signatory: engine.allow_project_signatory || false,
                allow_project_manager_override: engine.allow_project_manager_override || false,
                allow_line_manager_first_signatory: engine.allow_line_manager_first_signatory || false,
                allow_department_head_first_signatory: engine.allow_department_head_first_signatory || false,
                description: engine.description || "",
            });
            setSelectedTaskTypeItem(null);
            setValidationErrors({});
        }
    }, [show, engine]);

    // useDependencyDropdowns Hook for Cascading Modal Dropdowns
    const {
        options,
        fetchers,
        hasMoreMap,
        nextUrlMap,
    } = useDependencyDropdowns(
        signatoryEngineApi.getUtils,
        {
            company: {
                apiKey: "static",
                responseKey: "companies",
                value: formData.company,
                queryParamKey: "company_id",
                valueKey: "id",
                labelKey: "company_name",
            },
            task_content_type: {
                dependsOn: "company",
                apiKey: "content_type",
                responseKey: "content_type",
                valueKey: (item) => item?.task_type_id ?? item?.id,
                labelKey: "label",
                pageParam: "content_type_page",
            },
        },
        { syncUrl: false }
    );

    const handleChange = (field, value, selectedOption) => {
        if (field === "task_content_type") {
            const opt = selectedOption || options.task_content_type?.find(
                (o) => String(o.value) === String(value) || String(o.id) === String(value) || String(o.task_type_id) === String(value)
            );
            setSelectedTaskTypeItem(opt || null);
        }
        if (field === "company") {
            setSelectedTaskTypeItem(null);
        }

        setFormData((prev) => {
            const updated = {
                ...prev,
                [field]: value,
            };
            if (field === "allow_time_limit") {
                if (!value) {
                    updated.time_limit = "";
                } else if (!prev.time_limit) {
                    updated.time_limit = "00:00:00";
                }
            }
            if (field === "company") {
                updated.task_content_type = "";
            }
            return updated;
        });

        if (validationErrors[field]) {
            setValidationErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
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
        let match = str.match(/^(\d+)\s+([0-9]\d|2[0-3]|\d):([0-5]\d):([0-5]\d)(?:\.\d+)?$/);
        if (match) {
            return {
                days: parseInt(match[1], 10),
                hours: parseInt(match[2], 10),
                minutes: parseInt(match[3], 10),
                seconds: parseInt(match[4], 10),
            };
        }
        match = str.match(/^([0-9]\d|2[0-3]|\d):([0-5]\d):([0-5]\d)(?:\.\d+)?$/);
        if (match) {
            return {
                days: 0,
                hours: parseInt(match[1], 10),
                minutes: parseInt(match[2], 10),
                seconds: parseInt(match[3], 10),
            };
        }
        return defaultVal;
    };

    const handleTimePartChange = (part, value) => {
        const parts = parseTimeLimit(formData.time_limit);
        parts[part] = parseInt(value, 10);

        const d = parts.days;
        const hh = String(parts.hours).padStart(2, "0");
        const mm = String(parts.minutes).padStart(2, "0");
        const ss = String(parts.seconds).padStart(2, "0");

        handleChange("time_limit", d > 0 ? `${d} ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`);
    };

    const daysOptions = useMemo(() => Array.from({ length: 366 }, (_, i) => ({
        value: String(i),
        label: `${i} day${i !== 1 ? "s" : ""}`,
    })), []);

    const hoursOptions = useMemo(() => Array.from({ length: 24 }, (_, i) => ({
        value: String(i),
        label: `${String(i).padStart(2, "0")} hr${i !== 1 ? "s" : ""}`,
    })), []);

    const minutesOptions = useMemo(() => Array.from({ length: 60 }, (_, i) => ({
        value: String(i),
        label: `${String(i).padStart(2, "0")} min${i !== 1 ? "s" : ""}`,
    })), []);

    const secondsOptions = useMemo(() => Array.from({ length: 60 }, (_, i) => ({
        value: String(i),
        label: `${String(i).padStart(2, "0")} sec${i !== 1 ? "s" : ""}`,
    })), []);

    const validate = () => {
        const errors = {};
        Object.entries(REQUIRED_FIELDS).forEach(([field, label]) => {
            if (!String(formData[field] ?? "").trim()) {
                errors[field] = `${label} is required.`;
            }
        });
        if (formData.allow_time_limit) {
            const regex = /^(?:(\d+)\s+)?(\d{1,2}):([0-5]\d):([0-5]\d)$/;
            if (!formData.time_limit.trim()) {
                errors.time_limit = "Time Limit is required.";
            } else if (!regex.test(formData.time_limit)) {
                errors.time_limit = "Format must be: [D ]HH:MM:SS";
            }
        }
        setValidationErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = () => {
        if (validate()) {
            const selectedOpt = selectedTaskTypeItem || options.task_content_type?.find(
                (opt) => String(opt.value) === String(formData.task_content_type)
            );
            const isHrm = selectedOpt?.task_type_id !== null && selectedOpt?.task_type_id !== undefined;

            const submissionData = { ...formData };
            if (isHrm) {
                submissionData.task_content_type = selectedOpt?.id ?? formData.task_content_type;
                submissionData.task_type = selectedOpt.task_type_id;
            } else if (selectedOpt) {
                submissionData.task_content_type = selectedOpt.id;
            }

            onSubmit(submissionData);
        }
    };

    const hasValidationErrors = Object.keys(validationErrors).length > 0;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            onSubmit={handleSubmit}
            title="Edit Signatory Engine"
            submitting={submitting}
            submitLabel="Update Engine"
            submittingLabel="Updating..."
            submitDisabled={hasValidationErrors}
            size="lg"
        >
            <Form noValidate>
                <Row>
                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <CompanyFilter
                                options={options.company || []}
                                fetchOptions={fetchers.company}
                                value={formData.company}
                                onChange={(e) => handleChange("company", e.target.value)}
                                placeholder="Select Company"
                                isInvalid={!!validationErrors.company}
                                valueKey="value"
                                labelKey="label"
                                hasMore={hasMoreMap.company}
                                nextUrl={nextUrlMap.company}
                                required
                            />
                            {validationErrors.company && (
                                <div className="text-danger small mt-1">{validationErrors.company}</div>
                            )}
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <UniversalSearchableDropdown
                                label="Task Type"
                                options={options.task_content_type || []}
                                fetchOptions={fetchers.task_content_type}
                                value={formData.task_content_type}
                                initialLabel={engine?.task_type_name || (typeof engine?.task_type === 'string' ? engine?.task_type : '') || engine?.task_content_type_name || engine?.task_type_label || engine?.label || ''}
                                onChange={(e, selectedOpt) => handleChange("task_content_type", e.target.value, selectedOpt)}
                                placeholder={formData.company ? "Select Task Type" : "Select company first"}
                                showIcon={false}
                                disabled={!formData.company}
                                isInvalid={!!validationErrors.task_content_type}
                                valueKey="value"
                                labelKey="label"
                                hasMore={hasMoreMap.task_content_type}
                                nextUrl={nextUrlMap.task_content_type}
                                required
                            />
                            {validationErrors.task_content_type && (
                                <div className="text-danger small mt-1">{validationErrors.task_content_type}</div>
                            )}
                        </Form.Group>
                    </Col>
                </Row>

                <Row>
                    <Col md={12}>
                        <Form.Group className="mb-3">
                            <Form.Label>
                                Name <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter engine name"
                                value={formData.name}
                                onChange={(e) => handleChange("name", e.target.value)}
                                isInvalid={!!validationErrors.name}
                                maxLength={255}
                                required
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
                            id="edit-allow-time-limit"
                            label="Allow Time Limit"
                            checked={formData.allow_time_limit}
                            onChange={(e) => handleChange("allow_time_limit", e.target.checked)}
                        />
                    </Col>
                    <Col md={6} className="mb-2">
                        <Form.Check
                            type="switch"
                            id="edit-allow-roles-override"
                            label="Allow Roles To Override"
                            checked={formData.allow_roles_to_override}
                            onChange={(e) => handleChange("allow_roles_to_override", e.target.checked)}
                        />
                    </Col>
                </Row>

                <Row className="mb-2">
                    <Col md={6} className="mb-2">
                        <Form.Check
                            type="switch"
                            id="edit-allow-pm-first"
                            label="Allow Project Manager First Signatory"
                            checked={formData.allow_project_manager_first_signatory}
                            onChange={(e) => handleChange("allow_project_manager_first_signatory", e.target.checked)}
                        />
                    </Col>
                    <Col md={6} className="mb-2">
                        <Form.Check
                            type="switch"
                            id="edit-allow-project-signatory"
                            label="Allow Project Signatory"
                            checked={formData.allow_project_signatory}
                            onChange={(e) => handleChange("allow_project_signatory", e.target.checked)}
                        />
                    </Col>
                </Row>

                <Row className="mb-2">
                    <Col md={6} className="mb-2">
                        <Form.Check
                            type="switch"
                            id="edit-allow-pm-override"
                            label="Allow Project Manager Override"
                            checked={formData.allow_project_manager_override}
                            onChange={(e) => handleChange("allow_project_manager_override", e.target.checked)}
                        />
                    </Col>
                    <Col md={6} className="mb-2">
                        <Form.Check
                            type="switch"
                            id="edit-allow-line-manager-first"
                            label="Allow Line Manager First Signatory"
                            checked={formData.allow_line_manager_first_signatory}
                            onChange={(e) => handleChange("allow_line_manager_first_signatory", e.target.checked)}
                        />
                    </Col>
                </Row>

                <Row className="mb-2">
                    <Col md={6} className="mb-2">
                        <Form.Check
                            type="switch"
                            id="edit-allow-dept-head-first"
                            label="Allow Department Head First Signatory"
                            checked={formData.allow_department_head_first_signatory}
                            onChange={(e) => handleChange("allow_department_head_first_signatory", e.target.checked)}
                        />
                    </Col>
                </Row>

                {formData.allow_time_limit && (
                    <Row>
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>
                                    Time Limit <span className="text-danger">*</span>
                                </Form.Label>
                                <div className="d-flex align-items-center gap-3 flex-wrap">
                                    <div className="flex-fill" style={{ minWidth: "100px" }}>
                                        <Form.Label className="text-muted fs-11 mb-1 select-none">Days</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={daysOptions}
                                            value={String(parseTimeLimit(formData.time_limit).days)}
                                            onChange={(e) => handleTimePartChange("days", e.target.value)}
                                            showIcon={false}
                                            searchable
                                            isClearable={false}
                                            isInvalid={!!validationErrors.time_limit}
                                        />
                                    </div>

                                    <div className="flex-fill" style={{ minWidth: "100px" }}>
                                        <Form.Label className="text-muted fs-11 mb-1 select-none">Hours</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={hoursOptions}
                                            value={String(parseTimeLimit(formData.time_limit).hours)}
                                            onChange={(e) => handleTimePartChange("hours", e.target.value)}
                                            showIcon={false}
                                            searchable={false}
                                            isClearable={false}
                                            isInvalid={!!validationErrors.time_limit}
                                        />
                                    </div>

                                    <div className="flex-fill" style={{ minWidth: "100px" }}>
                                        <Form.Label className="text-muted fs-11 mb-1 select-none">Minutes</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={minutesOptions}
                                            value={String(parseTimeLimit(formData.time_limit).minutes)}
                                            onChange={(e) => handleTimePartChange("minutes", e.target.value)}
                                            showIcon={false}
                                            searchable={false}
                                            isClearable={false}
                                            isInvalid={!!validationErrors.time_limit}
                                        />
                                    </div>

                                    <div className="flex-fill" style={{ minWidth: "100px" }}>
                                        <Form.Label className="text-muted fs-11 mb-1 select-none">Seconds</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={secondsOptions}
                                            value={String(parseTimeLimit(formData.time_limit).seconds)}
                                            onChange={(e) => handleTimePartChange("seconds", e.target.value)}
                                            showIcon={false}
                                            searchable={false}
                                            isClearable={false}
                                            isInvalid={!!validationErrors.time_limit}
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
                )}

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
                            />
                        </Form.Group>
                    </Col>
                </Row>

                <InfoAlert alignStart className="mb-0">
                    <strong>Guidelines</strong>
                    <ul className="mb-0 mt-1 ps-3">
                        <li>Each company can have multiple signatory engines.</li>
                        <li>The task content type determines which tasks this engine applies to.</li>
                        <li>Name must be unique within the same company and content type.</li>
                    </ul>
                </InfoAlert>
            </Form>
        </AppModal>
    );
}
