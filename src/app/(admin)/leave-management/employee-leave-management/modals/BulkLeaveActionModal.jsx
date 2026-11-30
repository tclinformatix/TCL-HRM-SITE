'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Table, Badge, Form, Alert } from 'react-bootstrap';
import { AppModal, IconifyIcon, StatusBadge, showToast } from '@/core';
import formatDate from '@/utils/formatDate';
import { truncateText } from '@/utils/text';
import { leaveManagementApi } from '../utils/leaveManagementApi';
import { guideAnchor } from '@/guidance/anchor';

const formatActionError = (err, fallback) => {
    const raw = err?.detail || err?.message || fallback;
    if (typeof raw !== 'string') return fallback;
    if (raw.trim().startsWith('{')) {
        try {
            const parsed = JSON.parse(raw);
            if (parsed?.detail) return String(parsed.detail);
            if (parsed?.message) return String(parsed.message);
            const firstKey = Object.keys(parsed)[0];
            if (firstKey) {
                const firstVal = parsed[firstKey];
                return Array.isArray(firstVal) ? String(firstVal[0]) : String(firstVal);
            }
        } catch {
            // Fall through to raw string
        }
    }
    return raw;
};

const BulkLeaveActionModal = ({
    show,
    onHide,
    action = 'approve', // 'approve' | 'reject'
    selectedRows = [],
    onSuccess,
}) => {
    const isApprove = action === 'approve';
    const [comments, setComments] = useState('');
    const [commentError, setCommentError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [results, setResults] = useState(null); // null or results object/array from backend

    useEffect(() => {
        if (show) {
            setComments(isApprove ? 'Approved' : '');
            setCommentError('');
            setResults(null);
            setSubmitting(false);
        }
    }, [show, isApprove]);

    const handleConfirm = async () => {
        if (!isApprove && !comments.trim()) {
            setCommentError('Rejection comments / reason is required.');
            return;
        }

        const leaveRequestIds = selectedRows.map((row) => row.id).filter(Boolean);
        if (!leaveRequestIds.length) {
            showToast('No leave requests selected.', 'warning');
            return;
        }

        setSubmitting(true);
        setCommentError('');

        try {
            const res = await leaveManagementApi.bulkAction({
                action,
                leave_request_ids: leaveRequestIds,
                comments: comments.trim(),
            });

            // If backend returns a structured result array or object, show the summary
            if (res && (Array.isArray(res) || res.results || res.failed_count !== undefined)) {
                setResults(res);
            } else {
                showToast(
                    `Successfully ${isApprove ? 'approved' : 'rejected'} ${leaveRequestIds.length} leave request(s).`,
                    'success'
                );
                onHide();
            }

            if (onSuccess) {
                onSuccess();
            }
        } catch (err) {
            const errMsg = formatActionError(err, `Failed to bulk ${action} leave requests.`);
            showToast(errMsg, 'danger');
            setCommentError(errMsg);
        } finally {
            setSubmitting(false);
        }
    };

    // If showing results view
    if (results) {
        const rawItems = Array.isArray(results)
            ? results
            : (results.results || results.data || []);
        
        let successCount = 0;
        let failCount = 0;

        const parsedItems = rawItems.map((item, idx) => {
            // Check tuple format [responseObj, statusCode] or regular object
            if (Array.isArray(item)) {
                const [resp, code] = item;
                const ok = (code === 200 || code === 201) && !resp?.error;
                if (ok) successCount++;
                else failCount++;
                return {
                    id: resp?.id || resp?.leave_request_id || idx + 1,
                    name: resp?.employee_name || resp?.employee || '—',
                    empId: resp?.employee_id || '',
                    status: ok ? (isApprove ? 'Approved' : 'Rejected') : 'Failed',
                    success: ok,
                    message: resp?.message || resp?.error || (ok ? 'Leave request processed successfully' : 'Failed'),
                };
            }
            const normalizedStatus = String(item.status || '').trim().toUpperCase();
            const ok = Boolean(
                (item.success ||
                    normalizedStatus === 'SUCCESS' ||
                    normalizedStatus === 'APPROVED' ||
                    normalizedStatus === 'REJECTED') &&
                    !item.error
            );
            if (ok) successCount++;
            else failCount++;
            return {
                id: item.id || item.leave_request_id || idx + 1,
                name: item.employee_name || item.employee || '—',
                empId: item.employee_id || '',
                status: item.status || (ok ? (isApprove ? 'Approved' : 'Rejected') : 'Failed'),
                success: ok,
                message: item.message || item.error || (ok ? 'Leave request processed successfully' : 'Failed'),
            };
        });

        return (
            <AppModal
                show={show}
                onHide={onHide}
                title={`Bulk ${isApprove ? 'Approval' : 'Rejection'} Results`}
                size="lg"
                showSubmit={false}
                cancelLabel="Close"
            >
                <div className="d-flex flex-column gap-3">
                    <Row className="g-2">
                        <Col sm={6}>
                            <div className="p-3 bg-success-subtle border border-success-subtle rounded d-flex align-items-center justify-content-between">
                                <div>
                                    <div className="text-success fw-semibold fs-13">Successful</div>
                                    <small className="text-muted">Processed with no issues</small>
                                </div>
                                <h3 className="mb-0 text-success fw-bold">{successCount || (results.success_count ?? 0)}</h3>
                            </div>
                        </Col>
                        <Col sm={6}>
                            <div className="p-3 bg-danger-subtle border border-danger-subtle rounded d-flex align-items-center justify-content-between">
                                <div>
                                    <div className="text-danger fw-semibold fs-13">Failed</div>
                                    <small className="text-muted">Could not be processed</small>
                                </div>
                                <h3 className="mb-0 text-danger fw-bold">{failCount || (results.failed_count ?? 0)}</h3>
                            </div>
                        </Col>
                    </Row>

                    {parsedItems.length > 0 && (
                        <div className="table-responsive border rounded" style={{ maxHeight: '320px' }}>
                            <Table hover size="sm" className="mb-0 align-middle">
                                <thead className="bg-light sticky-top">
                                    <tr>
                                        <th style={{ width: '40px' }}>#</th>
                                        <th>Employee</th>
                                        <th style={{ width: '120px' }}>Status</th>
                                        <th>Message</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {parsedItems.map((item, idx) => (
                                        <tr key={idx}>
                                            <td>{idx + 1}</td>
                                            <td>
                                                <span className="fw-semibold text-dark fs-13">{item.name}</span>
                                                {item.empId && <span className="text-muted fs-12 ms-1">({item.empId})</span>}
                                            </td>
                                            <td>
                                                <StatusBadge value={item.status} />
                                            </td>
                                            <td className="fs-12 text-muted">
                                                {item.message}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
                    )}
                </div>
            </AppModal>
        );
    }

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <div className="d-flex align-items-center gap-2">
                    <IconifyIcon
                        icon={isApprove ? 'solar:check-circle-broken' : 'solar:close-circle-broken'}
                        className={`fs-20 text-${isApprove ? 'success' : 'danger'}`}
                    />
                    <span>Bulk {isApprove ? 'Approve' : 'Reject'} Leave Requests</span>
                </div>
            }
            size="lg"
            guideId="employee-leave-management.bulk"
            showSubmit={true}
            submitLabel={isApprove ? 'Approve Selected' : 'Reject Selected'}
            submitVariant={isApprove ? 'success' : 'danger'}
            onSubmit={handleConfirm}
            submitting={submitting}
            submitDisabled={submitting || (!isApprove && !comments.trim())}
        >
            <div className="d-flex flex-column gap-3">
                <Alert variant={isApprove ? 'info' : 'warning'} className="mb-0 d-flex align-items-center gap-2 py-2.5">
                    <IconifyIcon icon="solar:info-circle-bold" className="fs-18 flex-shrink-0" />
                    <div className="fs-13">
                        You have selected <strong>{selectedRows.length}</strong> leave request{selectedRows.length === 1 ? '' : 's'} to <strong>{action}</strong>.
                    </div>
                </Alert>

                {/* Selected Table Preview */}
                <div>
                    <div className="d-flex align-items-center justify-content-between mb-2">
                        <h6 className="mb-0 fs-13 fw-semibold text-dark">Selected Requests ({selectedRows.length})</h6>
                    </div>
                    <div className="table-responsive border rounded" style={{ maxHeight: '220px' }}>
                        <Table hover size="sm" className="mb-0 align-middle">
                            <thead className="bg-light sticky-top">
                                <tr>
                                    <th style={{ width: '35px' }}>#</th>
                                    <th>Employee</th>
                                    <th>Leave Type</th>
                                    <th>Period</th>
                                    <th>Days</th>
                                    <th>Current Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {selectedRows.map((row, idx) => {
                                    const emp = row?.employee || {};
                                    const fullName = emp.employee_full_name || '—';
                                    const empId = emp.employee_id || '';
                                    const leaveType = row?.leave_policy?.leave_type || '—';
                                    const startDate = row?.leave_start_date ? formatDate(row.leave_start_date, '—') : '—';
                                    const endDate = row?.leave_end_date ? formatDate(row.leave_end_date, '—') : '—';
                                    const isSingleDay = row?.leave_start_date === row?.leave_end_date;

                                    return (
                                        <tr key={row.id || idx}>
                                            <td className="text-muted fs-12">{idx + 1}</td>
                                            <td>
                                                <div className="fw-semibold text-dark fs-13">
                                                    {truncateText(fullName, 25)}
                                                </div>
                                                {empId && (
                                                    <small className="text-muted fs-11 font-monospace">
                                                        {empId}
                                                    </small>
                                                )}
                                            </td>
                                            <td>
                                                <Badge bg="primary-subtle" text="primary" className="border border-primary-subtle fs-11">
                                                    {leaveType}
                                                </Badge>
                                            </td>
                                            <td className="fs-12">
                                                {isSingleDay ? startDate : `${startDate} → ${endDate}`}
                                            </td>
                                            <td>
                                                <span className="badge bg-light text-dark border fs-11">
                                                    {row?.leave_days ?? 0} {row?.leave_days === 1 ? 'Day' : 'Days'}
                                                </span>
                                            </td>
                                            <td>
                                                <StatusBadge value={row?.status} />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </Table>
                    </div>
                </div>

                {/* Comments Field */}
                <Form.Group {...guideAnchor('employee-leave-management.bulk.field.comments')}>
                    <Form.Label className="fw-semibold fs-13">
                        {isApprove ? 'Comments / Remarks' : 'Rejection Reason'}{' '}
                        {isApprove ? (
                            <small className="text-muted fw-normal">(Optional)</small>
                        ) : (
                            <span className="text-danger">*</span>
                        )}
                    </Form.Label>
                    <Form.Control
                        as="textarea"
                        rows={3}
                        placeholder={
                            isApprove
                                ? 'Add optional approval comments or remarks...'
                                : 'Enter reason for rejecting these leave requests...'
                        }
                        value={comments}
                        onChange={(e) => {
                            setComments(e.target.value);
                            if (commentError) setCommentError('');
                        }}
                        isInvalid={Boolean(commentError)}
                        disabled={submitting}
                    />
                    {commentError && (
                        <Form.Control.Feedback type="invalid">
                            {commentError}
                        </Form.Control.Feedback>
                    )}
                </Form.Group>
            </div>
        </AppModal>
    );
};

export default BulkLeaveActionModal;
