'use client';

import React from 'react';
import { Modal, Button, Form, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const HrLeaveRequestConfirmModal = ({
    show,
    onHide,
    confirmAction,
    employeeName,
    employeeId,
    rejectReason,
    setRejectReason,
    onConfirm,
    submitting
}) => {
    if (!confirmAction) return null;

    const { type } = confirmAction;

    return (
        <Modal show={show} onHide={onHide} centered>
            <Modal.Header closeButton>
                <Modal.Title className="d-flex align-items-center">
                    <IconifyIcon
                        icon={type === 'approve' ? "solar:check-circle-broken" :
                            type === 'reject' ? "solar:close-circle-broken" : "solar:trash-bin-trash-broken"}
                        className={`me-2 fs-24 text-${type === 'approve' ? 'success' : 'danger'}`}
                    />
                    {type === 'approve' && 'Approve Leave Request'}
                    {type === 'reject' && 'Reject Leave Request'}
                    {type === 'delete' && 'Delete Leave Request'}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <p>
                    Are you sure you want to <strong>{type}</strong> this leave request for <strong>{employeeName}</strong>
                    {employeeId ? ` (ID: ${employeeId})` : ''}?
                </p>
                {type === 'reject' && (
                    <Form.Group className="mt-3">
                        <Form.Label className="fw-bold text-dark fs-12">
                            Rejection Reason / Comments <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Enter rejection reason..."
                            required
                        />
                    </Form.Group>
                )}
            </Modal.Body>
            <Modal.Footer>
                <Button variant="light" onClick={onHide} disabled={submitting}>
                    Cancel
                </Button>
                <Button
                    variant={type === 'approve' ? 'success' : 'danger'}
                    onClick={onConfirm}
                    disabled={submitting || (type === 'reject' && !rejectReason.trim())}
                >
                    {submitting ? (
                        <>
                            <Spinner animation="border" size="sm" className="me-1" />
                            Processing...
                        </>
                    ) : (
                        `Confirm ${type.charAt(0).toUpperCase() + type.slice(1)}`
                    )}
                </Button>
            </Modal.Footer>
        </Modal>
    );
};
