'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Badge, Collapse, Form } from 'react-bootstrap';
import { AppModal, AppButton, IconifyIcon, ActionConfirmModal, showToast } from '@/core';
import formatDate from '@/utils/formatDate';
import { leaveManagementApi } from '../utils/leaveManagementApi';
import { subAnchor } from '@/guidance/anchor';

const STATUS_MAP = {
    Pending: { bg: 'warning', text: 'white', icon: 'solar:clock-circle-broken' },
    Approved: { bg: 'success', text: 'white', icon: 'solar:check-circle-broken' },
    Rejected: { bg: 'danger', text: 'white', icon: 'solar:close-circle-broken' },
    Cancelled: { bg: 'secondary', text: 'white', icon: 'solar:close-circle-broken' },
    default: { bg: 'secondary', text: 'white', icon: 'solar:question-circle-broken' },
};

const getStatus = (s) => {
    if (!s) return STATUS_MAP.default;
    const normalized = String(s).charAt(0).toUpperCase() + String(s).slice(1).toLowerCase();
    return STATUS_MAP[normalized] ?? STATUS_MAP[s] ?? STATUS_MAP.default;
};

const getLayerStatus = (layer) => {
    if (layer.layer_status) return layer.layer_status;
    if (layer.status) return layer.status;
    const sigs = layer.all_signatories || [];
    if (sigs.some((s) => String(s.status).toLowerCase() === 'approved')) return 'Approved';
    if (sigs.some((s) => String(s.status).toLowerCase() === 'rejected')) return 'Rejected';
    return sigs[0]?.status || 'Pending';
};

const summarizeApprovers = (signatories = []) => {
    const names = signatories.map((sig) => {
        const name = sig.employee_name || sig.employee?.employee_full_name || '—';
        const id = sig.employee_id || sig.employee?.employee_id;
        return id ? `${name} (${id})` : name;
    });
    if (names.length <= 2) return names.join(', ');
    return `${names.slice(0, 2).join(', ')}... +${names.length - 2} more`;
};

const SignatoryActionButton = ({ variant, icon, label, disabled, onClick, anchorProps = {} }) => {
    const softVariant = variant === 'success' ? 'soft-success' : variant === 'danger' ? 'soft-danger' : variant;
    return (
        <AppButton
            {...anchorProps}
            size="sm"
            variant={softVariant}
            className="d-inline-flex align-items-center gap-1"
            disabled={disabled}
            onClick={onClick}
            style={{ fontSize: 10, padding: '2px 6px', lineHeight: 1.5, height: '24px' }}
        >
            <IconifyIcon icon={icon} style={{ marginTop: '1px' }} />
            {label}
        </AppButton>
    );
};

const LeaveLayerCard = ({ layer, layerIdx, onAction, actionLoading, guideId }) => {
    const [expanded, setExpanded] = useState(true);
    const seq = layer.layer_number ?? layerIdx + 1;
    const signatories = layer.all_signatories || [];
    const layerStatus = getLayerStatus(layer);
    const { bg, text, icon } = getStatus(layerStatus);

    return (
        <div className="border rounded-3 overflow-hidden">
            <button
                type="button"
                aria-expanded={expanded}
                className={`w-100 border-0 text-start d-flex align-items-center justify-content-between gap-2 px-3 py-2 bg-${bg} bg-opacity-10 user-select-none ${
                    expanded ? 'border-bottom' : ''
                }`}
                style={{ cursor: 'pointer' }}
                onClick={() => setExpanded((prev) => !prev)}
            >
                <span className="d-flex align-items-center gap-2 min-w-0 flex-wrap">
                    <span
                        className={`rounded-circle bg-${bg} d-flex align-items-center justify-content-center fw-bold flex-shrink-0`}
                        style={{
                            width: 22,
                            height: 22,
                            fontSize: 11,
                            color: text === 'dark' ? '#0f172a' : '#ffffff',
                        }}
                    >
                        {seq}
                    </span>
                    <span className="fw-semibold fs-13 flex-shrink-0 text-body">
                        {layer.layer_name || `Layer ${seq}`}
                    </span>
                    {layer.department && (
                        <Badge bg="secondary-subtle" text="secondary" className="border fs-11 fw-normal">
                            {layer.department}
                        </Badge>
                    )}
                    {layer.location && (
                        <Badge bg="info-subtle" text="info" className="border fs-11 fw-normal">
                            {layer.location}
                        </Badge>
                    )}
                    {!expanded && (
                        <span className="text-muted fw-normal text-truncate" style={{ fontSize: 11, minWidth: 0 }}>
                            · {summarizeApprovers(signatories)}
                        </span>
                    )}
                </span>

                <span className="d-flex align-items-center gap-2 flex-shrink-0">
                    <Badge bg={bg} text={text} className="d-flex align-items-center gap-1" style={{ fontSize: 10 }}>
                        <IconifyIcon icon={icon} /> {layerStatus}
                    </Badge>
                    <IconifyIcon
                        icon="solar:alt-arrow-down-broken"
                        className="text-muted fs-16"
                        style={{
                            transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 0.2s ease-in-out',
                        }}
                    />
                </span>
            </button>

            <Collapse in={expanded}>
                <div>
                    <div className="px-3 py-2 d-flex flex-column gap-1">
                        {signatories.length === 0 ? (
                            <span className="text-muted small py-1">No signatories assigned for this layer.</span>
                        ) : (
                            signatories.map((sig, sigIdx) => {
                                const sigStatus = sig.status || 'Pending';
                                const sigStatusMeta = getStatus(sigStatus);
                                const approverName = sig.employee_name || 'Signatory';
                                const approverId = sig.employee_id;
                                const designation = sig.designation;

                                return (
                                    <div
                                        key={sig.approval_id || sigIdx}
                                        className="d-flex align-items-center justify-content-between gap-2 py-1.5 px-1 border-bottom border-light"
                                        style={{
                                            borderBottomWidth: sigIdx === signatories.length - 1 ? 0 : 1,
                                        }}
                                    >
                                        <div className="min-w-0">
                                            <div className="fw-medium lh-sm text-truncate" style={{ fontSize: 13 }}>
                                                {approverName}
                                                {approverId && (
                                                    <span className="text-muted fw-normal fs-12 ms-1">
                                                        ({approverId})
                                                    </span>
                                                )}
                                            </div>
                                            <div className="text-muted" style={{ fontSize: 11 }}>
                                                {designation || 'Signatory'}
                                                {sig.action_date && (
                                                    <span className="ms-2">
                                                        · {formatDate(sig.action_date)}
                                                    </span>
                                                )}
                                            </div>
                                            {sig.comments && (
                                                <div
                                                    className={`small mt-1 p-1 px-2 rounded-2 ${
                                                        String(sigStatus).toLowerCase() === 'rejected'
                                                            ? 'bg-danger-subtle text-danger-emphasis border border-danger-subtle fw-medium'
                                                            : 'text-muted bg-body-tertiary border'
                                                    }`}
                                                    style={{ fontSize: 11, width: 'fit-content' }}
                                                >
                                                    <IconifyIcon
                                                        icon={
                                                            String(sigStatus).toLowerCase() === 'rejected'
                                                                ? 'solar:info-circle-broken'
                                                                : 'solar:notes-broken'
                                                        }
                                                        className="me-1"
                                                        width={12}
                                                    />
                                                    {`Comment: ${sig.comments}`}
                                                </div>
                                            )}
                                        </div>

                                        <div className="d-flex align-items-center gap-2 flex-shrink-0">
                                            {sig.can_approve && (
                                                <SignatoryActionButton
                                                    variant="success"
                                                    icon="solar:check-circle-broken"
                                                    label="Approve"
                                                    anchorProps={subAnchor(guideId, 'approve')}
                                                    disabled={actionLoading}
                                                    onClick={() => onAction('approve', sig)}
                                                />
                                            )}
                                            {sig.can_reject && (
                                                <SignatoryActionButton
                                                    variant="danger"
                                                    icon="solar:close-circle-broken"
                                                    label="Reject"
                                                    anchorProps={subAnchor(guideId, 'reject')}
                                                    disabled={actionLoading}
                                                    onClick={() => onAction('reject', sig)}
                                                />
                                            )}
                                            {sig.can_override_approve && (
                                                <SignatoryActionButton
                                                    variant="success"
                                                    icon="solar:shield-check-broken"
                                                    label="Override Approve"
                                                    anchorProps={subAnchor(guideId, 'override_approve')}
                                                    disabled={actionLoading}
                                                    onClick={() => onAction('overrideApprove', sig)}
                                                />
                                            )}
                                            {sig.can_override_reject && (
                                                <SignatoryActionButton
                                                    variant="danger"
                                                    icon="solar:shield-cross-broken"
                                                    label="Override Reject"
                                                    anchorProps={subAnchor(guideId, 'override_reject')}
                                                    disabled={actionLoading}
                                                    onClick={() => onAction('overrideReject', sig)}
                                                />
                                            )}

                                            <Badge
                                                bg={sigStatusMeta.bg}
                                                text={sigStatusMeta.text}
                                                className="d-flex align-items-center gap-1"
                                                style={{ fontSize: 10 }}
                                            >
                                                <IconifyIcon icon={sigStatusMeta.icon} /> {sigStatus}
                                            </Badge>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </Collapse>
        </div>
    );
};

const LeaveSignatoryModal = ({
    show,
    onHide,
    approvals = [],
    leaveId,
    status,
    onActionSuccess,
    title = 'Signatory Approvals',
    guideId = 'employee-leave-management/detail',
}) => {
    const [activeActionModal, setActiveActionModal] = useState(null); // 'approve' | 'reject' | 'overrideApprove' | 'overrideReject'
    const [selectedApproval, setSelectedApproval] = useState(null);
    const [comments, setComments] = useState('');
    const [commentError, setCommentError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!show) {
            setActiveActionModal(null);
            setSelectedApproval(null);
            setComments('');
            setCommentError('');
        }
    }, [show]);

    const totalLayers = approvals.length;
    const resolvedLayers = useMemo(() => {
        return approvals.filter((layer) => {
            const layerStatus = String(getLayerStatus(layer)).toLowerCase();
            return layerStatus === 'approved' || layerStatus === 'rejected';
        }).length;
    }, [approvals]);

    const overallStatusMeta = useMemo(() => getStatus(status || 'Pending'), [status]);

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
            showToast('Comment is required for rejection.', 'danger');
            setCommentError('Comment is required for rejection.');
            return;
        }

        setSubmitting(true);
        try {
            const targetId = selectedApproval?.approval_id || leaveId;
            let res = null;

            if (activeActionModal === 'approve') {
                res = await leaveManagementApi.approve(targetId, comments.trim() || 'Approved');
                showToast(res?.detail || res?.message || 'Leave request approved successfully.', 'success');
            } else if (activeActionModal === 'reject') {
                res = await leaveManagementApi.reject(targetId, comments.trim());
                showToast(res?.detail || res?.message || 'Leave request rejected.', 'success');
            } else if (activeActionModal === 'overrideApprove') {
                res = await leaveManagementApi.overrideApprove(targetId, comments.trim() || 'Approved');
                showToast(res?.detail || res?.message || 'Leave request override approved.', 'success');
            } else if (activeActionModal === 'overrideReject') {
                res = await leaveManagementApi.overrideReject(targetId, comments.trim());
                showToast(res?.detail || res?.message || 'Leave request override rejected.', 'success');
            }

            handleCloseActionModal();
            if (onActionSuccess) {
                await onActionSuccess();
            }
            onHide?.();
        } catch (err) {
            showToast(err?.detail || err?.message || 'Failed to process approval action.', 'danger');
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
                show={show && !activeActionModal}
                onHide={onHide}
                title={title}
                guideId={guideId ? `${guideId}.signatories` : undefined}
                size="lg"
                showSubmit={false}
                cancelLabel="Close"
            >
                <div className="d-flex flex-column gap-2" {...subAnchor(guideId, 'signatories')}>
                    {/* Top Status Summary */}
                    <div className="d-flex align-items-center justify-content-between p-2.5 px-3 rounded-3 bg-body-tertiary border flex-wrap gap-2 mb-1">
                        <div className="d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-20 text-primary" />
                            <div>
                                <div className="fw-semibold text-body fs-13">Multi-Layer Approval Workflow</div>
                                <div className="text-muted" style={{ fontSize: 11 }}>Application #{leaveId}</div>
                            </div>
                        </div>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                            {totalLayers > 0 && (
                                <span className="text-muted small text-nowrap">
                                    {resolvedLayers}/{totalLayers} layers
                                </span>
                            )}
                            <Badge
                                bg={overallStatusMeta.bg}
                                text={overallStatusMeta.text}
                                className="d-flex align-items-center gap-1 text-nowrap"
                                style={{ fontSize: 10 }}
                            >
                                <IconifyIcon icon={overallStatusMeta.icon} /> {status || 'Pending'}
                            </Badge>
                        </div>
                    </div>

                    {/* Layers List */}
                    {approvals.length === 0 ? (
                        <div className="text-center py-4 text-muted">
                            <IconifyIcon icon="solar:info-circle-broken" className="fs-32 mb-2 d-block mx-auto text-muted opacity-50" />
                            No approval signatories assigned for this leave request.
                        </div>
                    ) : (
                        <div className="d-flex flex-column gap-2">
                            {approvals.map((layer, layerIdx) => (
                                <LeaveLayerCard
                                    key={layer.layer_number ?? layerIdx}
                                    layer={layer}
                                    layerIdx={layerIdx}
                                    onAction={handleOpenAction}
                                    actionLoading={submitting}
                                    guideId={guideId}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </AppModal>

            {/* Action Confirmation Modal */}
            {show && activeActionModal && (
                <ActionConfirmModal
                    show={Boolean(show && activeActionModal)}
                    onHide={handleCloseActionModal}
                    actionName={getActionModalTitle()}
                    variant={getActionVariant()}
                    message={`Are you sure you want to ${activeActionModal.replace(/([A-Z])/g, ' $1').toLowerCase()} this leave request?`}
                    onConfirm={handleConfirmAction}
                    submitting={submitting}
                >
                    <Form.Group className="mt-2" {...subAnchor(guideId, 'action.comments')}>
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
