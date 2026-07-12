'use client';

import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCeil3Decimals } from '@/utils/numberFormatter';

const fmt = (v) => formatCeil3Decimals(v);
const toNum = (v) => Number(v) || 0;

/**
 * Record consumption directly against a BOQ budgeting line — a manual budget
 * adjustment independent of the requisition / material-issue flow.
 * Positive quantity consumes (depletes available); negative releases.
 */
const RecordConsumptionModal = ({ show, item, onHide, onSave, submitting = false, error = '' }) => {
    const [quantity, setQuantity] = useState('');
    const [note, setNote] = useState('');

    useEffect(() => {
        if (show) { setQuantity(''); setNote(''); }
    }, [show, item?.id]);

    const planned = toNum(item?.planned_quantity);
    const consumed = toNum(item?.consumption);
    const currentAvailable = item?.available != null ? toNum(item.available) : planned - consumed;

    const delta = quantity === '' || quantity === '-' ? 0 : toNum(quantity);
    const projectedConsumed = Math.max(0, consumed + delta);
    const projectedAvailable = planned - projectedConsumed;
    const overBudget = planned > 0 && projectedConsumed > planned;

    const itemName = item?.boq_item?.name || '—';
    const uom = item?.boq_item?.base_uom_name || '';

    const canSubmit = useMemo(() => quantity !== '' && quantity !== '-' && toNum(quantity) !== 0, [quantity]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!canSubmit) return;
        onSave({
 quantity: toNum(quantity),
note: note.trim() 
});
    };

    return (
        <Modal show={show} onHide={onHide} centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title className="fs-16 fw-semibold text-primary d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:cart-large-minimalistic-broken" /> Record Consumption
                </Modal.Title>
            </Modal.Header>
            <Form onSubmit={handleSubmit}>
                <Modal.Body>
                    {error && <Alert variant="danger" className="py-2">{error}</Alert>}

                    <div className="mb-3">
                        <div className="fw-semibold">{itemName}</div>
                        <div className="text-muted small">{uom && `Unit: ${uom}`}</div>
                    </div>

                    <Row className="g-2 mb-3 text-center">
                        <Col xs={4}>
                            <div className="border rounded p-2">
                                <div className="text-muted text-uppercase" style={{ fontSize: '0.62rem' }}>Planned</div>
                                <div className="fw-semibold">{fmt(planned)}</div>
                            </div>
                        </Col>
                        <Col xs={4}>
                            <div className="border rounded p-2">
                                <div className="text-muted text-uppercase" style={{ fontSize: '0.62rem' }}>Consumed</div>
                                <div className="fw-semibold">{fmt(consumed)}</div>
                            </div>
                        </Col>
                        <Col xs={4}>
                            <div className="border rounded p-2">
                                <div className="text-muted text-uppercase" style={{ fontSize: '0.62rem' }}>Available</div>
                                <div className="fw-semibold text-primary">{fmt(currentAvailable)}</div>
                            </div>
                        </Col>
                    </Row>

                    <Form.Group className="mb-3">
                        <Form.Label>Consumption Quantity <span className="text-danger">*</span></Form.Label>
                        <Form.Control
                            type="number"
                            step="0.001"
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            placeholder="Positive to consume, negative to release"
                            autoFocus
                        />
                        <Form.Text className="text-muted">
                            Enter a negative value to release previously recorded consumption.
                        </Form.Text>
                    </Form.Group>

                    <Form.Group className="mb-2">
                        <Form.Label>Note</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={2}
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Reason for this adjustment (optional)"
                        />
                    </Form.Group>

                    {canSubmit && (
                        <div className="d-flex justify-content-between align-items-center rounded p-2 bg-light">
                            <span className="text-muted small">Resulting available</span>
                            <span className={`fw-semibold ${projectedAvailable < 0 ? 'text-danger' : 'text-dark'}`}>
                                {fmt(projectedAvailable)}
                            </span>
                        </div>
                    )}

                    {overBudget && (
                        <Alert variant="warning" className="py-2 mt-2 mb-0 small">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                            This exceeds the planned quantity. It will still be recorded (over-budget).
                        </Alert>
                    )}
                </Modal.Body>
                <Modal.Footer className="bg-light py-2">
                    <Button variant="light" onClick={onHide} disabled={submitting}>Cancel</Button>
                    <Button variant="primary" type="submit" disabled={!canSubmit || submitting}>
                        {submitting ? 'Recording…' : 'Record Consumption'}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default RecordConsumptionModal;
