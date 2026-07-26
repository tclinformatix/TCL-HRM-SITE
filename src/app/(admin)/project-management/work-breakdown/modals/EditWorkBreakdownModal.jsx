'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';

const EditWorkBreakdownModal = ({
    show,
    onHide,
    onSubmit,
    workBreakdown = null,
    submitting = false,
}) => {
    const [name, setName] = useState('');

    useEffect(() => {
        if (show && workBreakdown) {
            setName(workBreakdown.name || '');
        }
    }, [show, workBreakdown]);

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!name.trim()) {
            return;
        }

        // Send only name and keep the existing work_type and parent
        onSubmit({
            name: name.trim(),
            work_type: workBreakdown?.work_type?.id,
            parent: workBreakdown?.parent?.id || null,
        });
    };

    const companyName = workBreakdown?.work_type?.company?.company_name || '—';
    const projectName = workBreakdown?.project?.project_name
        ? `${workBreakdown.project.project_name} (${workBreakdown.project.project_code || ''})`
        : workBreakdown?.project_name || '—';
    const workTypeName = workBreakdown?.work_type?.work_type || '—';
    const parentName = workBreakdown?.parent?.name
        ? `${workBreakdown.parent.name} (${workBreakdown.parent.code || ''})`
        : '— (Root Level)';

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Work Breakdown"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Update Work Breakdown"
            submitting={submitting}
            submitDisabled={!name.trim()}
        >
            <Row className="g-3">
                <Col md={12}>
                    <Form.Group>
                        <Form.Label>Company</Form.Label>
                        <Form.Control
                            type="text"
                            value={companyName}
                            disabled
                            className="bg-light text-muted"
                        />
                    </Form.Group>
                </Col>

                <Col md={12}>
                    <Form.Group>
                        <Form.Label>Project</Form.Label>
                        <Form.Control
                            type="text"
                            value={projectName}
                            disabled
                            className="bg-light text-muted"
                        />
                    </Form.Group>
                </Col>

                <Col md={12}>
                    <Form.Group>
                        <Form.Label>Work Type</Form.Label>
                        <Form.Control
                            type="text"
                            value={workTypeName}
                            disabled
                            className="bg-light text-muted"
                        />
                    </Form.Group>
                </Col>

                <Col md={12}>
                    <Form.Group>
                        <Form.Label>Parent Work Breakdown</Form.Label>
                        <Form.Control
                            type="text"
                            value={parentName}
                            disabled
                            className="bg-light text-muted"
                        />
                    </Form.Group>
                </Col>

                <Col md={12}>
                    <Form.Group>
                        <Form.Label>
                            Work Breakdown Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Earth Work"
                            required
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditWorkBreakdownModal;
