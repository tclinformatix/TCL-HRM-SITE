'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { formatCurrency } from '@/utils/numberFormatter';

const EditMyEarlyPayoutModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
}) => {
    const [reason, setReason] = useState('');
    const [remarks, setRemarks] = useState('');

    useEffect(() => {
        if (show && record) {
            setReason(record.reason || '');
            setRemarks(record.remarks || '');
        }
    }, [show, record]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!reason.trim()) return;

        onSubmit({
            reason: reason.trim(),
            remarks: remarks.trim(),
        });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Early Payout Request"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={!reason.trim()}
        >
            <Row className="g-3">
                {record && (
                    <Col md={12}>
                        <div className="p-3 rounded bg-body-secondary bg-opacity-50 border border-secondary-subtle fs-13 d-flex flex-column gap-2 mb-1">
                            <div className="d-flex justify-content-between align-items-center">
                                <span className="text-muted">Payroll Run:</span>
                                <span className="fw-semibold text-body">
                                    {record.payroll_run_name || `Run #${record.payroll_run}`} ({record.pay_period_name || '—'})
                                </span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center">
                                <span className="text-muted">Payout Amount:</span>
                                <span className="fw-bold font-monospace text-primary">
                                    {formatCurrency(record.amount)}
                                </span>
                            </div>
                        </div>
                    </Col>
                )}

                <Col md={12}>
                    <Form.Group>
                        <Form.Label>
                            Reason for Early Payout <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder="Enter reason for early payout..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            required
                        />
                    </Form.Group>
                </Col>

                <Col md={12}>
                    <Form.Group>
                        <Form.Label>Remarks (Optional)</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={2}
                            placeholder="Any additional notes or remarks..."
                            value={remarks}
                            onChange={(e) => setRemarks(e.target.value)}
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditMyEarlyPayoutModal;
