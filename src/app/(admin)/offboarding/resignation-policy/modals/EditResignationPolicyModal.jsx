'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const EditResignationPolicyModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        notice_period_name: '',
        notice_period_days: 30,
        description: '',
    });
    const [validated, setValidated] = useState(false);

    useEffect(() => {
        if (show && record) {
            setFormData({
                notice_period_name: record.notice_period_name || '',
                notice_period_days:
                    record.notice_period_days !== undefined && record.notice_period_days !== null
                        ? record.notice_period_days
                        : 30,
                description: record.description || '',
            });
            setValidated(false);
        }
    }, [show, record]);

    const handleChange = (field, value) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setValidated(true);

        const name = (formData.notice_period_name || '').trim();
        const days = Number(formData.notice_period_days);

        if (!name || isNaN(days) || days < 0) {
            return;
        }

        const payload = {
            notice_period_name: name,
            notice_period_days: days,
            description: (formData.description || '').trim() || null,
        };

        onSubmit(record.id, payload);
    };

    if (!record) return null;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:pen-new-square-bold-duotone" className="fs-18 text-warning" />
                    <span>Edit Resignation Policy</span>
                </div>
            }
            size="md"
            centered
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitIcon="solar:diskette-broken"
            submitVariant="primary"
        >
            <Form noValidate validated={validated} onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Read-only Company Info */}
                    <Col xs={12}>
                        <div className="p-2.5 rounded-2 bg-light border d-flex align-items-center justify-content-between">
                            <div className="d-flex flex-column">
                                <span className="text-muted fs-11 text-uppercase fw-semibold">Company</span>
                                <span className="text-dark fw-medium fs-13">
                                    {record.company_name || `Company #${record.company}`}
                                </span>
                            </div>
                            <span className="badge bg-secondary-subtle text-secondary border font-monospace fs-11">
                                Policy #{record.id}
                            </span>
                        </div>
                    </Col>

                    {/* Notice Period Name */}
                    <Col xs={12}>
                        <Form.Group controlId="edit_notice_period_name">
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Notice Period Name <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="e.g. Standard Notice Period"
                                value={formData.notice_period_name}
                                onChange={(e) => handleChange('notice_period_name', e.target.value)}
                                required
                                isInvalid={validated && !formData.notice_period_name.trim()}
                                className="fs-13"
                            />
                            <Form.Control.Feedback type="invalid">
                                Notice period name is required.
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* Notice Period (Days) */}
                    <Col xs={12}>
                        <Form.Group controlId="edit_notice_period_days">
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Notice Period (Days) <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="number"
                                min="0"
                                max="365"
                                placeholder="e.g. 30"
                                value={formData.notice_period_days}
                                onChange={(e) => handleChange('notice_period_days', e.target.value)}
                                required
                                isInvalid={
                                    validated &&
                                    (formData.notice_period_days === '' ||
                                        isNaN(Number(formData.notice_period_days)) ||
                                        Number(formData.notice_period_days) < 0)
                                }
                                className="fs-13 font-monospace"
                            />
                            <Form.Control.Feedback type="invalid">
                                Please enter a valid number of days (0 or greater).
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* Description */}
                    <Col xs={12}>
                        <Form.Group controlId="edit_policy_description">
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Description <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Add policy conditions, terms, or guidelines..."
                                value={formData.description}
                                onChange={(e) => handleChange('description', e.target.value)}
                                className="fs-13"
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default React.memo(EditResignationPolicyModal);
