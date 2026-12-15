'use client';

import React, { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Row } from 'react-bootstrap';
import AdvanceFormLayout from '@/components/payroll/advance/AdvanceFormLayout';
import AdvanceHeadroomPanel from '@/components/payroll/advance/AdvanceHeadroomPanel';
import AdvanceAmountField from '@/components/payroll/advance/AdvanceAmountField';
import {
  CrudModal,
  IconifyIcon,
  RHFTextarea,
  formatCurrency,
  zodResolver,
} from '@/core';

/**
 * Raise the salary advance that resolves an emergency record.
 *
 * Created as Salary Advance Management creates one — repaid in full from the record's pay
 * period — but **approved on the spot**: an emergency does not go through the approval
 * workflow. The caps apply unless the record's amount was confirmed above them, in which case
 * payroll recovers the excess and carries forward what does not fit.
 */
const StartAdvanceModal = ({ show, onHide, onConfirm, submitting = false, record, headroomEvaluation, error }) => {
    const confirmedOver = Boolean(record?.over_cap_acknowledged);
    // A record confirmed above the limit is paid as recorded; the limit is only shown.
    const max = !confirmedOver && headroomEvaluation?.headroom
        ? Number(headroomEvaluation.headroom.max_requestable) : null;

    const schema = useMemo(
        () =>
            z.object({
                amount: z.coerce
                    .number({ invalid_type_error: 'Enter a valid amount.' })
                    .positive('Amount must be greater than 0.')
                    .refine((val) => max === null || val <= max, {
                        message: max !== null ? `Amount cannot exceed ${formatCurrency(max)}.` : '',
                    }),
                remarks: z.string().optional().default(''),
            }),
        [max]
    );

    const form = useForm({
        resolver: zodResolver(schema),
        defaultValues: { amount: '', remarks: '' },
    });

    const { reset, watch, control } = form;
    const amount = watch('amount');

    useEffect(() => {
        if (!show || !record) return;
        const wanted = Number(record.amount || 0);
        reset({
            amount: String(max !== null ? Math.min(wanted, max) : wanted),
            remarks: record.remarks || '',
        });
    }, [show, record, max, reset]);

    const value = Number(amount || 0);
    const clamped = max !== null && Number(record?.amount || 0) > max;
    const valid = value > 0 && (max === null || value <= max);

    const handleSubmit = (values) => {
        onConfirm({ amount: String(values.amount), remarks: (values.remarks || '').trim() });
    };

    return (
        <CrudModal
            show={show}
            onHide={onHide}
            title="Raise Salary Advance"
            size="xl"
            form={form}
            onSubmit={handleSubmit}
            submitLabel="Raise Approved Advance"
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
                        <Controller
                            name="amount"
                            control={control}
                            render={({ field }) => (
                                <AdvanceAmountField
                                    name="amount"
                                    value={field.value ?? ''}
                                    onChange={(e) => field.onChange(e.target.value)}
                                    maxRequestable={max}
                                    bindingConstraint={headroomEvaluation?.headroom?.binding_constraint}
                                />
                            )}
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
                        <RHFTextarea name="remarks" label="Remarks (Optional)" rows={2} />
                    </Col>
                    <Col xs={12}>
                        <div className="d-flex gap-2 align-items-start fs-12 text-muted">
                            <IconifyIcon icon="solar:shield-check-broken" className="fs-16 text-success flex-shrink-0" />
                            <span>
                                Approved as it is raised — an emergency skips the approval workflow — and ready to
                                disburse from this record.
                                {confirmedOver && ' The amount was confirmed above the predicted limit; payroll recovers it and carries forward what does not fit.'}
                            </span>
                        </div>
                    </Col>
                    {error && (
                        <Col xs={12}>
                            <Alert variant="danger" className="mb-0 fs-13">{error}</Alert>
                        </Col>
                    )}
                </Row>
            </AdvanceFormLayout>
        </CrudModal>
    );
};

export default StartAdvanceModal;
