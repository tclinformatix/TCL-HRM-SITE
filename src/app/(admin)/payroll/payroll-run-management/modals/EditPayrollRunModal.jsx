'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';

export const EditPayrollRunModal = ({
    show,
    onHide,
    onSubmit,
    initialData,
    submitting = false,
}) => {
    const [runName, setRunName] = useState('');
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (show && initialData) {
            setRunName(initialData.run_name || '');
            setNotes(initialData.notes || '');
        }
    }, [show, initialData]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!runName.trim()) return;

        const companyId = initialData?.company_id || initialData?.company;
        const payPeriodId = initialData?.pay_period_id || initialData?.pay_period;
        const rawLocations = initialData?.location_ids || initialData?.locations || initialData?.location || [];
        const locationIds = Array.isArray(rawLocations)
            ? rawLocations.map(loc => typeof loc === 'object' && loc !== null ? loc.id : loc)
            : [];

        onSubmit({
            company: companyId,
            location: locationIds,
            pay_period: payPeriodId,
            run_name: runName.trim(),
            notes: notes.trim(),
        });
    };

    const isSubmitDisabled = !runName.trim() || submitting;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Payroll Run"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold mb-1">Company</Form.Label>
                        <Form.Control
                            type="text"
                            value={initialData?.company_name || ''}
                            disabled
                        />
                    </Form.Group>
                </Col>

                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fw-semibold mb-1">Pay Period</Form.Label>
                        <Form.Control
                            type="text"
                            value={initialData?.pay_period_name || ''}
                            disabled
                        />
                    </Form.Group>
                </Col>

                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fw-semibold mb-1">Locations</Form.Label>
                        <Form.Control
                            type="text"
                            value={initialData?.location_names || initialData?.locations?.map(l => l.name || l.location_name).filter(Boolean).join(', ') || ''}
                            disabled
                        />
                    </Form.Group>
                </Col>

                <Col md={12}>
                    <Form.Group controlId="edit_run_name">
                        <Form.Label className="fw-semibold mb-1">
                            Run Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={runName}
                            onChange={(e) => setRunName(e.target.value)}
                            placeholder="Enter payroll run name"
                            required
                            disabled={submitting}
                        />
                    </Form.Group>
                </Col>

                <Col md={12}>
                    <Form.Group controlId="edit_notes">
                        <Form.Label className="fw-semibold mb-1">Notes</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Enter any notes (optional)"
                            disabled={submitting}
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditPayrollRunModal;
