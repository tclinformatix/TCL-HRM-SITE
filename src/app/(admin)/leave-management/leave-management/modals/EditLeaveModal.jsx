'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Card, Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const EditLeaveModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
    formErrors = {},
}) => {
    const today = new Date().toISOString().split('T')[0];

    const [formData, setFormData] = useState({
        leave_start_date: '',
        leave_end_date: '',
        leave_reason: '',
    });

    const [documents, setDocuments] = useState([]);

    useEffect(() => {
        if (show && record) {
            setFormData({
                leave_start_date: record.leave_start_date || '',
                leave_end_date: record.leave_end_date || '',
                leave_reason: record.leave_reason || '',
            });
            setDocuments([]);
        }
    }, [show, record]);

    const policy = record?.leave_policy || {};

    const calculatedDays = useMemo(() => {
        if (!formData.leave_start_date || !formData.leave_end_date) return 0;
        const start = new Date(formData.leave_start_date);
        const end = new Date(formData.leave_end_date);
        if (end < start) return 0;
        const diffTime = Math.abs(end - start);
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    }, [formData.leave_start_date, formData.leave_end_date]);

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            const newFiles = Array.from(e.target.files);
            setDocuments((prev) => [...prev, ...newFiles]);
        }
    };

    const handleRemoveFile = (index) => {
        setDocuments((prev) => prev.filter((_, i) => i !== index));
    };

    const handleFormSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        if (!formData.leave_start_date || !formData.leave_end_date || !formData.leave_reason.trim()) {
            return;
        }

        if (policy?.allow_document_upload && documents.length > 0) {
            const payload = new FormData();
            payload.append('leave_start_date', formData.leave_start_date);
            payload.append('leave_end_date', formData.leave_end_date);
            payload.append('leave_reason', formData.leave_reason);
            documents.forEach((file) => {
                payload.append('documents', file);
            });
            onSubmit(record?.id, payload);
        } else {
            const payload = {
                leave_start_date: formData.leave_start_date,
                leave_end_date: formData.leave_end_date,
                leave_reason: formData.leave_reason,
            };
            onSubmit(record?.id, payload);
        }
    };

    const isSubmitDisabled =
        submitting ||
        !formData.leave_start_date ||
        !formData.leave_end_date ||
        !formData.leave_reason.trim() ||
        (formData.leave_start_date &&
            formData.leave_end_date &&
            formData.leave_end_date < formData.leave_start_date);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Edit Leave Request #${record?.id || ''}`}
            size="lg"
            onSubmit={handleFormSubmit}
            submitLabel="Save Changes"
            submitIcon="solar:disk-broken"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                {/* Policy & Employee Summary */}
                <Col md={12}>
                    <Card className="border bg-light mb-0 shadow-none">
                        <Card.Body className="p-3">
                            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                                <div>
                                    <span className="text-muted fs-11 text-uppercase fw-semibold d-block">Employee</span>
                                    <span className="fw-semibold text-dark fs-13">
                                        {record?.employee?.employee_full_name || '—'} ({record?.employee?.employee_id || '—'})
                                    </span>
                                </div>
                                <div>
                                    <span className="text-muted fs-11 text-uppercase fw-semibold d-block">Leave Type</span>
                                    <Badge bg="primary-subtle" text="primary" className="border border-primary-subtle px-2 py-1 fs-12">
                                        {policy.leave_type || '—'}
                                    </Badge>
                                </div>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>

                {/* Start Date */}
                <Col md={6}>
                    <UniversalDatePicker
                        label="Start Date"
                        required
                        value={formData.leave_start_date}
                        min={policy?.allow_previous_date ? undefined : today}
                        onChange={(e) => {
                            const newStart = e.target.value;
                            setFormData((prev) => ({
                                ...prev,
                                leave_start_date: newStart,
                                leave_end_date:
                                    prev.leave_end_date && prev.leave_end_date < newStart
                                        ? newStart
                                        : prev.leave_end_date,
                            }));
                        }}
                        isInvalid={!!formErrors.leave_start_date}
                    />
                    {formErrors.leave_start_date && (
                        <div className="text-danger mt-1 small fw-semibold">
                            {Array.isArray(formErrors.leave_start_date)
                                ? formErrors.leave_start_date.join(', ')
                                : formErrors.leave_start_date}
                        </div>
                    )}
                </Col>

                {/* End Date */}
                <Col md={6}>
                    <UniversalDatePicker
                        label="End Date"
                        required
                        value={formData.leave_end_date}
                        min={formData.leave_start_date || (policy?.allow_previous_date ? undefined : today)}
                        disabled={!formData.leave_start_date}
                        onChange={(e) => setFormData((prev) => ({ ...prev, leave_end_date: e.target.value }))}
                        isInvalid={!!formErrors.leave_end_date}
                    />
                    {formErrors.leave_end_date && (
                        <div className="text-danger mt-1 small fw-semibold">
                            {Array.isArray(formErrors.leave_end_date)
                                ? formErrors.leave_end_date.join(', ')
                                : formErrors.leave_end_date}
                        </div>
                    )}
                </Col>

                {/* Calculated Duration */}
                {calculatedDays > 0 && (
                    <Col md={12}>
                        <div className="d-flex align-items-center justify-content-between p-2 px-3 rounded bg-primary-subtle border border-primary-subtle text-primary">
                            <span className="fs-13 fw-medium d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:calendar-broken" className="fs-16" />
                                Requested Duration:
                            </span>
                            <span className="fs-14 fw-bold">
                                {calculatedDays} {calculatedDays === 1 ? 'Day' : 'Days'}
                            </span>
                        </div>
                    </Col>
                )}

                {/* Reason Textarea */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Reason for Leave <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            value={formData.leave_reason}
                            onChange={(e) => setFormData((prev) => ({ ...prev, leave_reason: e.target.value }))}
                            isInvalid={!!formErrors.leave_reason}
                            required
                        />
                        {formErrors.leave_reason && (
                            <Form.Control.Feedback type="invalid">
                                {Array.isArray(formErrors.leave_reason)
                                    ? formErrors.leave_reason.join(', ')
                                    : formErrors.leave_reason}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                </Col>

                {/* Document Upload if allowed */}
                {policy?.allow_document_upload && (
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold d-flex align-items-center justify-content-between">
                                <span>Upload Additional Documents</span>
                                <small className="text-muted">PDF, PNG, JPG, DOC (Max 5MB)</small>
                            </Form.Label>
                            <Form.Control
                                type="file"
                                multiple
                                onChange={handleFileChange}
                                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                            />

                            {documents.length > 0 && (
                                <div className="mt-2 d-flex flex-column gap-1">
                                    {documents.map((file, idx) => (
                                        <div
                                            key={idx}
                                            className="d-flex align-items-center justify-content-between p-2 rounded bg-light border fs-12"
                                        >
                                            <span className="text-truncate me-2 d-flex align-items-center gap-2">
                                                <IconifyIcon icon="solar:document-text-broken" className="fs-16 text-primary flex-shrink-0" />
                                                {file.name} ({(file.size / 1024).toFixed(1)} KB)
                                            </span>
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-link text-danger p-0 border-0"
                                                onClick={() => handleRemoveFile(idx)}
                                                title="Remove file"
                                            >
                                                <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Form.Group>
                    </Col>
                )}
            </Row>
        </AppModal>
    );
};

export default EditLeaveModal;
