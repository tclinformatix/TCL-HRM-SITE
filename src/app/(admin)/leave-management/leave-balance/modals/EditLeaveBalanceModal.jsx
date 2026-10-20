'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { guideAnchor } from '@/guidance/anchor';

const EditLeaveBalanceModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        total_used_days: '0',
        carry_forward_balance: '0',
    });

    useEffect(() => {
        if (show && record) {
            setFormData({
                total_used_days: String(record.total_used_days ?? 0),
                carry_forward_balance: String(record.carry_forward_balance ?? 0),
            });
        }
    }, [show, record]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        const payload = {
            total_used_days: Number(formData.total_used_days || 0),
            carry_forward_balance: Number(formData.carry_forward_balance || 0),
        };

        onSubmit(record?.id, payload);
    };

    const emp = record?.employee;
    const empName = emp?.employee_full_name || emp?.name || '—';
    const empId = emp?.employee_id || record?.employee_id;
    const policyName = record?.leave_policy?.leave_type || '—';

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Leave Balance"
            guideId="leave-balance/detail.edit"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Update Balance"
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Row className="g-3">
                {/* Read-Only Context Information Card */}
                <Col md={12}>
                    <div className="p-3 rounded bg-light border d-flex flex-wrap gap-3 align-items-center justify-content-between">
                        <div>
                            <span className="text-muted fs-12 d-block">Employee</span>
                            <span className="fw-semibold text-dark fs-13">
                                {empName} {empId && <span className="text-muted font-monospace fs-11">({empId})</span>}
                            </span>
                        </div>
                        <div>
                            <span className="text-muted fs-12 d-block">Leave Policy</span>
                            <span className="fw-semibold text-dark fs-13">
                                {policyName}
                            </span>
                        </div>
                        <div>
                            <span className="text-muted fs-12 d-block">Year</span>
                            <Badge bg="light" className="text-dark border fw-semibold px-2 py-1">
                                {record?.year || '—'}
                            </Badge>
                        </div>
                        <div>
                            <span className="text-muted fs-12 d-block">Total Allocated</span>
                            <span className="font-monospace fs-13 fw-semibold text-primary">
                                {record?.leave_balance ?? record?.leave_policy?.leave_days_per_year ?? '—'} Days
                            </span>
                        </div>
                    </div>
                </Col>

                {/* Total Used Days */}
                <Col {...guideAnchor('leave-balance/detail.edit.field.total_used_days')} md={6}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-medium text-dark">
                            Total Used Days <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="number"
                            min="0"
                            step="0.5"
                            value={formData.total_used_days}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    total_used_days: e.target.value,
                                }))
                            }
                            required
                            disabled={submitting}
                        />
                        <Form.Text className="text-muted">
                            Number of leave days already taken by the employee.
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* Carry Forward Balance */}
                <Col {...guideAnchor('leave-balance/detail.edit.field.carry_forward_balance')} md={6}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-medium text-dark">
                            Carry Forward Balance (Days) <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="number"
                            min="0"
                            step="0.5"
                            value={formData.carry_forward_balance}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    carry_forward_balance: e.target.value,
                                }))
                            }
                            required
                            disabled={submitting}
                        />
                        <Form.Text className="text-muted">
                            Unused leave carried forward from the previous cycle.
                        </Form.Text>
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditLeaveBalanceModal;
