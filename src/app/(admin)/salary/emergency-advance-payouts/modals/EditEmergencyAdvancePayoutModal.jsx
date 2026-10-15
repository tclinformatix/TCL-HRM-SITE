'use client';

import React, { useEffect, useState } from 'react';
import { Col, Form, InputGroup, Row } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { formatCurrency } from '@/utils/numberFormatter';

/**
 * Edit an unresolved emergency record: amount, reason and remarks. The amount is re-checked
 * on the server against what the record's route can pay today.
 */
const EditEmergencyAdvancePayoutModal = ({ show, onHide, onSubmit, record, submitting = false }) => {
    const [amount, setAmount] = useState('');
    const [reason, setReason] = useState('');
    const [remarks, setRemarks] = useState('');

    useEffect(() => {
        if (show && record) {
            setAmount(record.amount != null ? String(record.amount) : '');
            setReason(record.reason || '');
            setRemarks(record.remarks || '');
        }
    }, [show, record]);

    const valid = Number(amount) > 0 && reason.trim();

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!valid) return;
        onSubmit({ amount, reason: reason.trim(), remarks: remarks.trim() });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Emergency Request"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={!valid}
        >
            <Row className="g-3">
                <Col md={6}>
                    <Form.Label>Amount <span className="text-danger">*</span></Form.Label>
                    <InputGroup>
                        <InputGroup.Text>৳</InputGroup.Text>
                        <Form.Control
                            type="number"
                            min="0"
                            step="0.01"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            isInvalid={amount !== '' && !(Number(amount) > 0)}
                        />
                    </InputGroup>
                    {record?.suggested_amount != null && (
                        <div className="fs-12 text-muted mt-1">
                            Up to {formatCurrency(record.suggested_amount)} when recorded
                            {record.amount_basis_display ? ` (${record.amount_basis_display.toLowerCase()})` : ''}
                        </div>
                    )}
                </Col>
                <Col md={6}>
                    <Form.Label>Pay Period</Form.Label>
                    <Form.Control value={record?.pay_period_name || ''} readOnly disabled />
                </Col>
                <Col md={12}>
                    <Form.Group>
                        <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
                        <Form.Control as="textarea" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
                    </Form.Group>
                </Col>
                <Col md={12}>
                    <Form.Group>
                        <Form.Label>Remarks (Optional)</Form.Label>
                        <Form.Control as="textarea" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditEmergencyAdvancePayoutModal;
