'use client';

import React, { useEffect, useState } from 'react';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AdvanceFormLayout from '@/components/payroll/advance/AdvanceFormLayout';
import AdvanceHeadroomPanel from '@/components/payroll/advance/AdvanceHeadroomPanel';
import AdvanceAmountField from '@/components/payroll/advance/AdvanceAmountField';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

/**
 * Raise the salary advance that resolves an emergency record.
 *
 * The advance is created exactly as Salary Advance Management creates one — same caps,
 * repaid in full from the record's pay period — and, unless switched off, submitted for
 * approval straight away. The record then follows it: approved, disbursed, resolved.
 */
const StartAdvanceModal = ({ show, onHide, onConfirm, submitting = false, record, headroomEvaluation, error }) => {
    const [amount, setAmount] = useState('');
    const [remarks, setRemarks] = useState('');
    const [submitNow, setSubmitNow] = useState(true);

    const max = headroomEvaluation?.headroom ? Number(headroomEvaluation.headroom.max_requestable) : null;

    useEffect(() => {
        if (!show || !record) return;
        const wanted = Number(record.amount || 0);
        setAmount(String(max !== null ? Math.min(wanted, max) : wanted));
        setRemarks(record.remarks || '');
        setSubmitNow(true);
    }, [show, record, max]);

    const value = Number(amount || 0);
    const clamped = max !== null && Number(record?.amount || 0) > max;
    const valid = value > 0 && (max === null || value <= max);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!valid) return;
        onConfirm({ amount, remarks: remarks.trim(), submit_now: submitNow });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Raise Salary Advance"
            size="xl"
            onSubmit={handleSubmit}
            submitLabel={submitNow ? 'Raise & Submit' : 'Raise as Draft'}
            submitIcon="solar:hand-money-broken"
            submitting={submitting}
            submitDisabled={!valid}
        >
            <AdvanceFormLayout
                aside={(
                    <AdvanceHeadroomPanel
                        state={{ data: headroomEvaluation, loading: false, error: null, reload: () => {} }}
                        amount={amount}
                        periodName={record?.pay_period_name}
                        subject="The employee is"
                    />
                )}
            >
                <Row className="g-3">
                    <Col xs={12}>
                        <div className="rounded-3 border p-3 bg-light-subtle fs-13">
                            <div className="fw-semibold text-body-emphasis mb-1">
                                {record?.employee_name} <span className="text-muted font-monospace fw-normal">{record?.employee_id}</span>
                            </div>
                            <div className="text-muted">
                                Payroll for <strong className="text-body">{record?.pay_period_name}</strong> is not approved, so the
                                {' '}{formatCurrency(record?.amount)} requested goes out as a salary advance, repaid in full from that
                                period&apos;s salary.
                            </div>
                        </div>
                    </Col>
                    <Col xs={12}>
                        <AdvanceAmountField
                            name="amount"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            maxRequestable={max}
                            bindingConstraint={headroomEvaluation?.headroom?.binding_constraint}
                        />
                        {clamped && (
                            <div className="fs-12 text-warning-emphasis mt-1 d-flex gap-1 align-items-start">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="flex-shrink-0 mt-1" />
                                The request was for {formatCurrency(record.amount)}; the most this employee can take against
                                {' '}{record.pay_period_name} now is {formatCurrency(max)}, so the amount was reduced.
                            </div>
                        )}
                    </Col>
                    <Col xs={12}>
                        <Form.Group>
                            <Form.Label>Remarks (Optional)</Form.Label>
                            <Form.Control as="textarea" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
                        </Form.Group>
                    </Col>
                    <Col xs={12}>
                        <Form.Check
                            type="switch"
                            id="emergency-submit-now"
                            checked={submitNow}
                            onChange={(e) => setSubmitNow(e.target.checked)}
                            label="Submit for approval now"
                        />
                        <div className="fs-12 text-muted ms-4">
                            {submitNow
                                ? 'It goes straight to the approvers. Disburse it here once it is approved.'
                                : 'It is saved as a draft linked to this record; submit it from here when ready.'}
                        </div>
                    </Col>
                    {error && (
                        <Col xs={12}>
                            <Alert variant="danger" className="mb-0 fs-13">{error}</Alert>
                        </Col>
                    )}
                </Row>
            </AdvanceFormLayout>
        </AppModal>
    );
};

export default StartAdvanceModal;
