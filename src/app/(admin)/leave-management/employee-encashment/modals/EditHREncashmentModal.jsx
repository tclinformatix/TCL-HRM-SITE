'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { formatCurrency } from '@/utils/numberFormatter';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const EditHREncashmentModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    encashable = null,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        number_of_days_requested: 1,
        employee_comments: '',
    });
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        if (show && record) {
            setFormData({
                number_of_days_requested: record.number_of_days_requested || 1,
                employee_comments: record.employee_comments || '',
            });
            setErrorMsg('');
        }
    }, [show, record]);

    const maxDays = encashable?.max_encashable_days ?? 0;
    const salaryPerDay = encashable?.salary_per_day ?? 0;

    const estimatedAmount = useMemo(() => {
        const days = Number(formData.number_of_days_requested) || 0;
        return days * salaryPerDay;
    }, [formData.number_of_days_requested, salaryPerDay]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setErrorMsg('');

        const days = Number(formData.number_of_days_requested);
        if (!days || days <= 0) {
            setErrorMsg('Please enter a valid number of days (at least 1).');
            return;
        }

        if (maxDays > 0 && days > maxDays) {
            setErrorMsg(`Requested days cannot exceed the maximum encashable limit (${maxDays} days).`);
            return;
        }

        onSubmit({
            number_of_days_requested: days,
            employee_comments: formData.employee_comments.trim(),
        });
    };

    const emp = record?.employee_details || {};

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Edit Encashment Request #${record?.id || ''}`}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={
                submitting ||
                !formData.number_of_days_requested ||
                Number(formData.number_of_days_requested) <= 0 ||
                (maxDays > 0 && Number(formData.number_of_days_requested) > maxDays)
            }
        >
            <Row className="g-3">
                {/* Employee Context Preview */}
                {emp.employee_id && (
                    <Col xs={12}>
                        <div className="p-2 px-3 rounded-2 bg-light border d-flex align-items-center justify-content-between">
                            <span className="fs-12 text-muted">
                                Employee: <strong className="text-dark">{emp.employee_full_name}</strong> ({emp.employee_id})
                            </span>
                            <span className="fs-12 text-muted">
                                {emp.employee_department_name} • {emp.employee_designation_name}
                            </span>
                        </div>
                    </Col>
                )}

                {errorMsg && (
                    <Col xs={12}>
                        <Alert variant="danger" className="py-2 px-3 fs-12 mb-0">
                            {errorMsg}
                        </Alert>
                    </Col>
                )}

                {/* Number of Days Requested */}
                <Col md={6}>
                    <Form.Group>
                        <div className="d-flex align-items-center justify-content-between mb-1">
                            <Form.Label className="fs-13 fw-semibold mb-0">
                                Number of Days Requested <span className="text-danger">*</span>
                            </Form.Label>
                            {maxDays > 0 && (
                                <span
                                    className="badge fs-11 px-2 py-1 fw-bold"
                                    style={
                                        Number(formData.number_of_days_requested) > maxDays
                                            ? { backgroundColor: '#dc2626', color: '#ffffff' }
                                            : { backgroundColor: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', border: '1px solid rgba(59, 130, 246, 0.3)' }
                                    }
                                >
                                    Max Allowed: {maxDays} {maxDays === 1 ? 'day' : 'days'}
                                </span>
                            )}
                        </div>
                        <Form.Control
                            type="number"
                            min="1"
                            max={maxDays > 0 ? maxDays : undefined}
                            step="1"
                            isInvalid={Boolean(
                                (maxDays > 0 && Number(formData.number_of_days_requested) > maxDays) ||
                                (formData.number_of_days_requested && Number(formData.number_of_days_requested) <= 0)
                            )}
                            value={formData.number_of_days_requested}
                            onChange={(e) => {
                                setErrorMsg('');
                                setFormData((prev) => ({
                                    ...prev,
                                    number_of_days_requested: e.target.value,
                                }));
                            }}
                            required
                        />

                        {maxDays > 0 && Number(formData.number_of_days_requested) > maxDays ? (
                            <div
                                className="mt-1 p-2 rounded-2 d-flex align-items-center gap-1 fs-12 fw-semibold"
                                style={{
                                    backgroundColor: 'rgba(239, 68, 68, 0.15)',
                                    color: '#f87171',
                                    border: '1px solid rgba(239, 68, 68, 0.35)',
                                }}
                            >
                                <IconifyIcon icon="solar:danger-triangle-bold" className="flex-shrink-0" width={16} height={16} />
                                <span>
                                    Limit exceeded! You can only request up to <strong>{maxDays} {maxDays === 1 ? 'day' : 'days'}</strong>.
                                </span>
                            </div>
                        ) : maxDays > 0 ? (
                            <div
                                className="mt-1 p-1 px-2 rounded-2 d-flex align-items-center gap-1 fs-11"
                                style={{
                                    backgroundColor: 'rgba(56, 189, 248, 0.12)',
                                    color: '#38bdf8',
                                    border: '1px solid rgba(56, 189, 248, 0.25)',
                                }}
                            >
                                <IconifyIcon icon="solar:info-circle-bold" className="flex-shrink-0" width={14} height={14} />
                                <span>
                                    Policy limit: You can request up to <strong>{maxDays} {maxDays === 1 ? 'day(s)' : 'days'}</strong> based on current balance.
                                </span>
                            </div>
                        ) : (
                            <Form.Text className="text-muted fs-11">
                                Enter the number of earned leave days to encash.
                            </Form.Text>
                        )}
                    </Form.Group>
                </Col>

                {/* Estimated Encashment Amount */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-semibold">
                            Estimated Encashment Payout
                        </Form.Label>
                        <div
                            className="p-2 border rounded-2 bg-light d-flex align-items-center justify-content-between"
                            style={{ minHeight: '38px' }}
                        >
                            <span className="text-muted fs-12">Estimated Total:</span>
                            <span className="fw-bold font-monospace text-success fs-14">
                                {salaryPerDay > 0
                                    ? formatCurrency(estimatedAmount)
                                    : formatCurrency(record?.total_amount_encashed ?? 0)}
                            </span>
                        </div>
                        {salaryPerDay > 0 && (
                            <Form.Text className="text-muted fs-11">
                                Valued at {formatCurrency(salaryPerDay)} / day.
                            </Form.Text>
                        )}
                    </Form.Group>
                </Col>

                {/* Remarks & Comments */}
                <Col xs={12}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-semibold">
                            Remarks / Comments
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder="Add notes or administrative comments regarding this encashment request..."
                            value={formData.employee_comments}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    employee_comments: e.target.value,
                                }))
                            }
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditHREncashmentModal;
