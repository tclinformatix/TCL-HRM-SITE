'use client';

import React, { useEffect, useState } from 'react';
import { Row, Col, Table, Form, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import { truncateText } from '@/utils/text';
import { showToast } from '@/utils/toast';
import { bonusRecordsApi } from '../utils/bonusRecordsApi';

const BulkBonusActionModal = ({
    show,
    onHide,
    action = 'approve', // 'approve' | 'reject'
    selectedRows = [],
    onSuccess,
}) => {
    const isApprove = action === 'approve';
    const [remarks, setRemarks] = useState('');
    const [remarksError, setRemarksError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [results, setResults] = useState(null);

    useEffect(() => {
        if (show) {
            setRemarks('');
            setRemarksError('');
            setResults(null);
            setSubmitting(false);
        }
    }, [show, action]);

    const handleConfirm = async () => {
        if (!isApprove && !remarks.trim()) {
            setRemarksError('Rejection reason is required.');
            return;
        }
        const bonusRecordIds = selectedRows.map((row) => row.id).filter(Boolean);
        if (!bonusRecordIds.length) {
            showToast('No bonus records selected.', 'warning');
            return;
        }

        setSubmitting(true);
        setRemarksError('');
        try {
            const res = await bonusRecordsApi.bulkAction({
                action,
                bonus_record_ids: bonusRecordIds,
                remarks,
            });
            if (res?.failed) {
                setResults(res);
            } else {
                showToast(
                    `${isApprove ? 'Approved' : 'Rejected'} ${res?.succeeded ?? bonusRecordIds.length} bonus record(s).`,
                    'success'
                );
                onHide();
            }
            onSuccess?.();
        } catch (err) {
            const errMsg = err?.message || `Failed to bulk ${action} bonus records.`;
            showToast(errMsg, 'danger');
            setRemarksError(errMsg);
        } finally {
            setSubmitting(false);
        }
    };

    if (results) {
        const rowsById = Object.fromEntries(selectedRows.map((row) => [row.id, row]));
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
                                <div className="text-success fw-semibold fs-13">Successful</div>
                                <h3 className="mb-0 text-success fw-bold">{results.succeeded ?? 0}</h3>
                            </div>
                        </Col>
                        <Col sm={6}>
                            <div className="p-3 bg-danger-subtle border border-danger-subtle rounded d-flex align-items-center justify-content-between">
                                <div className="text-danger fw-semibold fs-13">Failed</div>
                                <h3 className="mb-0 text-danger fw-bold">{results.failed ?? 0}</h3>
                            </div>
                        </Col>
                    </Row>

                    <div className="table-responsive border rounded" style={{ maxHeight: '320px' }}>
                        <Table hover size="sm" className="mb-0 align-middle">
                            <thead className="bg-light sticky-top">
                                <tr>
                                    <th style={{ width: '40px' }}>#</th>
                                    <th>Employee</th>
                                    <th>Bonus Type</th>
                                    <th style={{ width: '110px' }}>Result</th>
                                    <th>Message</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(results.results || []).map((item, idx) => {
                                    const row = rowsById[item.bonus_record_id] || {};
                                    return (
                                        <tr key={item.bonus_record_id ?? idx}>
                                            <td>{idx + 1}</td>
                                            <td>
                                                <span className="fw-semibold text-dark fs-13">
                                                    {item.employee_name || row.employee_full_name || '—'}
                                                </span>
                                                {(item.employee_id || row.employee) && (
                                                    <span className="text-muted fs-12 ms-1">
                                                        ({item.employee_id || row.employee})
                                                    </span>
                                                )}
                                            </td>
                                            <td className="fs-13">{row.bonus_type_name || '—'}</td>
                                            <td>
                                                <StatusBadge value={item.success ? item.status : 'Failed'} />
                                            </td>
                                            <td className="fs-12 text-muted">{item.message}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </Table>
                    </div>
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
                    <span>Bulk {isApprove ? 'Approve' : 'Reject'} Bonus Records</span>
                </div>
            }
            size="lg"
            showSubmit={true}
            submitLabel={isApprove ? 'Approve Selected' : 'Reject Selected'}
            submitVariant={isApprove ? 'success' : 'danger'}
            onSubmit={handleConfirm}
            submitting={submitting}
            disabled={submitting || (!isApprove && !remarks.trim())}
        >
            <div className="d-flex flex-column gap-3">
                <Alert variant={isApprove ? 'info' : 'warning'} className="mb-0 d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:info-circle-bold" className="fs-18 flex-shrink-0" />
                    <div className="fs-13">
                        You have selected <strong>{selectedRows.length}</strong> bonus record
                        {selectedRows.length === 1 ? '' : 's'} to <strong>{action}</strong>.
                        {isApprove && ' Users who can mark bonuses as paid will be notified.'}
                    </div>
                </Alert>

                <div className="table-responsive border rounded" style={{ maxHeight: '220px' }}>
                    <Table hover size="sm" className="mb-0 align-middle">
                        <thead className="bg-light sticky-top">
                            <tr>
                                <th style={{ width: '35px' }}>#</th>
                                <th>Employee</th>
                                <th>Bonus Type</th>
                                <th>Pay Period</th>
                                <th className="text-end">Bonus Amount</th>
                                <th>Bonus Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {selectedRows.map((row, idx) => (
                                <tr key={row.id || idx}>
                                    <td className="text-muted fs-12">{idx + 1}</td>
                                    <td>
                                        <div className="fw-semibold text-dark fs-13">
                                            {truncateText(row.employee_full_name || '—', 25)}
                                        </div>
                                        {row.employee && (
                                            <small className="text-muted fs-11 font-monospace">{row.employee}</small>
                                        )}
                                    </td>
                                    <td className="fs-13">{row.bonus_type_name || '—'}</td>
                                    <td className="fs-12">{row.pay_period_name || '—'}</td>
                                    <td className="text-end fs-13 font-monospace">{formatCurrency(row.bonus_amount)}</td>
                                    <td className="fs-12">{row.bonus_date ? formatDateText(row.bonus_date) : '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </div>

                <Form.Group>
                    <Form.Label className="fw-semibold fs-13">
                        {isApprove ? 'Remarks' : 'Rejection Reason'}{' '}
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
                                ? 'Add optional remarks for these bonuses...'
                                : 'Enter the reason for rejecting these bonuses...'
                        }
                        value={remarks}
                        onChange={(e) => {
                            setRemarks(e.target.value);
                            if (remarksError) setRemarksError('');
                        }}
                        isInvalid={Boolean(remarksError)}
                        disabled={submitting}
                    />
                    {remarksError && (
                        <Form.Control.Feedback type="invalid">{remarksError}</Form.Control.Feedback>
                    )}
                </Form.Group>
            </div>
        </AppModal>
    );
};

export default BulkBonusActionModal;
