'use client';

import React, { useState } from 'react';
import { Row, Col, Card, Badge, Form, Button } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import formatDate from '@/utils/formatDate';
import { showToast } from '@/utils/toast';
import { leaveManagementApi } from '../utils/leaveManagementApi';

const LeaveSignatoryModal = ({
    show,
    onHide,
    approvals = [],
    leaveId,
    status,
    onActionSuccess,
}) => {
    const [activeActionModal, setActiveActionModal] = useState(null); // 'approve' | 'reject' | 'overrideApprove' | 'overrideReject'
    const [selectedApproval, setSelectedApproval] = useState(null);
    const [comments, setComments] = useState('');
    const [commentError, setCommentError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleOpenAction = (actionType, signatory) => {
        setSelectedApproval(signatory);
        setActiveActionModal(actionType);
        setComments('');
        setCommentError('');
    };

    const handleCloseActionModal = () => {
        setActiveActionModal(null);
        setSelectedApproval(null);
        setComments('');
        setCommentError('');
    };

    const handleConfirmAction = async () => {
        const isReject = activeActionModal === 'reject' || activeActionModal === 'overrideReject';
        if (isReject && !comments.trim()) {
            setCommentError('Comment is required for rejection.');
            return;
        }

        setSubmitting(true);
        try {
            const targetId = selectedApproval?.approval_id || leaveId;
            console.log(targetId)

            if (activeActionModal === 'approve') {
                await leaveManagementApi.approve(targetId, comments.trim() || 'Approved');
                showToast('Leave request approved successfully.', 'success');
            } else if (activeActionModal === 'reject') {
                await leaveManagementApi.reject(targetId, comments.trim());
                showToast('Leave request rejected.', 'success');
            } else if (activeActionModal === 'overrideApprove') {
                await leaveManagementApi.overrideApprove(targetId, comments.trim() || 'Approved');
                showToast('Leave request override approved.', 'success');
            } else if (activeActionModal === 'overrideReject') {
                await leaveManagementApi.overrideReject(targetId, comments.trim());
                showToast('Leave request override rejected.', 'success');
            }

            handleCloseActionModal();
            if (onActionSuccess) {
                await onActionSuccess();
            }
        } catch (err) {
            showToast(err.message || 'Failed to process approval action.', 'danger');
            setCommentError(err.message || 'Action failed.');
        } finally {
            setSubmitting(false);
        }
    };

    const getActionModalTitle = () => {
        switch (activeActionModal) {
            case 'approve':
                return 'Approve Leave Request';
            case 'reject':
                return 'Reject Leave Request';
            case 'overrideApprove':
                return 'Override Approve Leave Request';
            case 'overrideReject':
                return 'Override Reject Leave Request';
            default:
                return 'Confirm Action';
        }
    };

    const getActionVariant = () => {
        switch (activeActionModal) {
            case 'approve':
            case 'overrideApprove':
                return 'success';
            case 'reject':
            case 'overrideReject':
                return 'danger';
            default:
                return 'primary';
        }
    };

    return (
        <>
            <AppModal
                show={show}
                onHide={onHide}
                title="Signatory Approvals Flow"
                size="lg"
                showSubmit={false}
                cancelLabel="Close"
            >
                <div className="d-flex flex-column gap-3">
                    {/* Top Status Summary */}
                    <div className="d-flex align-items-center justify-content-between p-3 rounded bg-light border">
                        <div className="d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-22 text-primary" />
                            <div>
                                <h6 className="mb-0 fw-semibold text-dark">Multi-Layer Approval Workflow</h6>
                                <small className="text-muted">Application #{leaveId}</small>
                            </div>
                        </div>
                        <StatusBadge value={status} />
                    </div>

                    {/* Layers List */}
                    {approvals.length === 0 ? (
                        <div className="text-center py-4 text-muted">
                            <IconifyIcon icon="solar:info-circle-broken" className="fs-32 mb-2 d-block mx-auto text-muted opacity-50" />
                            No approval signatories assigned for this leave request.
                        </div>
                    ) : (
                        approvals.map((layer, layerIdx) => (
                            <Card key={layerIdx} className="border shadow-none mb-0">
                                <Card.Header className="bg-light py-2 px-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
                                    <div className="d-flex align-items-center gap-2">
                                        <Badge bg="primary" className="px-2 py-1 fs-11">
                                            Layer {layer.layer_number ?? layerIdx + 1}
                                        </Badge>
                                        <span className="fw-semibold text-dark fs-13">
                                            {layer.layer_name || `Signatory Layer ${layer.layer_number ?? layerIdx + 1}`}
                                        </span>
                                        {layer.department && (
                                            <Badge bg="secondary-subtle" text="secondary" className="border fs-11">
                                                {layer.department}
                                            </Badge>
                                        )}
                                        {layer.location && (
                                            <Badge bg="info-subtle" text="info" className="border fs-11">
                                                {layer.location}
                                            </Badge>
                                        )}
                                    </div>
                                    <StatusBadge value={layer.layer_status} />
                                </Card.Header>

                                <Card.Body className="p-3">
                                    <div className="d-flex flex-column gap-2">
                                        {(layer.all_signatories || []).map((sig, sigIdx) => (
                                            <div
                                                key={sig.approval_id || sigIdx}
                                                className="p-2.5 rounded border bg-white d-flex flex-column gap-2"
                                            >
                                                <div className="d-flex align-items-start justify-content-between flex-wrap gap-2">
                                                    <div>
                                                        <div className="fw-semibold text-dark fs-13">
                                                            {sig.employee_name || 'Signatory'}
                                                            <span className="text-muted fs-12 fw-normal ms-1">
                                                                ({sig.employee_id || '—'})
                                                            </span>
                                                        </div>
                                                        <div className="text-muted fs-12">
                                                            {sig.designation || 'Signatory'}
                                                        </div>
                                                    </div>

                                                    <div className="d-flex align-items-center gap-2">
                                                        <StatusBadge value={sig.status} />
                                                        {sig.action_date && (
                                                            <span className="text-muted fs-11">
                                                                {formatDate(sig.action_date, '—')}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Comments if any */}
                                                {sig.comments && (
                                                    <div className="p-2 rounded bg-light border fs-12 text-muted fst-italic">
                                                        &ldquo;{sig.comments}&rdquo;
                                                    </div>
                                                )}

                                                {/* Signatory Action Buttons */}
                                                {(sig.can_approve || sig.can_reject || sig.can_override_approve || sig.can_override_reject) && (
                                                    <div className="d-flex align-items-center justify-content-end gap-2 pt-2 border-top mt-1">
                                                        {sig.can_approve && (
                                                            <Button
                                                                variant="success"
                                                                size="sm"
                                                                className="d-inline-flex align-items-center gap-1 py-1 px-2.5 fs-12"
                                                                onClick={() => handleOpenAction('approve', sig)}
                                                            >
                                                                <IconifyIcon icon="solar:check-circle-broken" className="fs-14" />
                                                                Approve
                                                            </Button>
                                                        )}

                                                        {sig.can_reject && (
                                                            <Button
                                                                variant="danger"
                                                                size="sm"
                                                                className="d-inline-flex align-items-center gap-1 py-1 px-2.5 fs-12"
                                                                onClick={() => handleOpenAction('reject', sig)}
                                                            >
                                                                <IconifyIcon icon="solar:close-circle-broken" className="fs-14" />
                                                                Reject
                                                            </Button>
                                                        )}

                                                        {sig.can_override_approve && (
                                                            <Button
                                                                variant="outline-success"
                                                                size="sm"
                                                                className="d-inline-flex align-items-center gap-1 py-1 px-2.5 fs-12"
                                                                onClick={() => handleOpenAction('overrideApprove', sig)}
                                                            >
                                                                <IconifyIcon icon="solar:shield-check-broken" className="fs-14" />
                                                                Override Approve
                                                            </Button>
                                                        )}

                                                        {sig.can_override_reject && (
                                                            <Button
                                                                variant="outline-danger"
                                                                size="sm"
                                                                className="d-inline-flex align-items-center gap-1 py-1 px-2.5 fs-12"
                                                                onClick={() => handleOpenAction('overrideReject', sig)}
                                                            >
                                                                <IconifyIcon icon="solar:shield-cross-broken" className="fs-14" />
                                                                Override Reject
                                                            </Button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </Card.Body>
                            </Card>
                        ))
                    )}
                </div>
            </AppModal>

            {/* Action Confirmation Modal */}
            {activeActionModal && (
                <ActionConfirmModal
                    show={Boolean(activeActionModal)}
                    onHide={handleCloseActionModal}
                    actionName={getActionModalTitle()}
                    variant={getActionVariant()}
                    message={`Are you sure you want to ${activeActionModal.replace(/([A-Z])/g, ' $1').toLowerCase()} this leave request?`}
                    onConfirm={handleConfirmAction}
                    submitting={submitting}
                >
                    <Form.Group className="mt-2">
                        <Form.Label className="fw-semibold fs-13">
                            Comments {activeActionModal.includes('reject') || activeActionModal.includes('Reject') ? <span className="text-danger">*</span> : <small className="text-muted">(Optional)</small>}
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder={activeActionModal.includes('reject') || activeActionModal.includes('Reject') ? 'Please provide a reason for rejection...' : 'Add remarks or comments...'}
                            value={comments}
                            onChange={(e) => {
                                setComments(e.target.value);
                                if (commentError) setCommentError('');
                            }}
                            isInvalid={Boolean(commentError)}
                        />
                        {commentError && (
                            <Form.Control.Feedback type="invalid">
                                {commentError}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                </ActionConfirmModal>
            )}
        </>
    );
};

export default LeaveSignatoryModal;
