'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { formatCurrency } from '@/utils/numberFormatter';

const EditEncashmentRequestModal = ({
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
                        <Form.Label className="fs-13 fw-semibold">
                            Number of Days Requested <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="number"
                            min="1"
                            max={maxDays > 0 ? maxDays : undefined}
                            step="1"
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
                        <Form.Text className="text-muted fs-11">
                            {maxDays > 0
                                ? `Current policy maximum is ${maxDays} day(s).`
                                : 'Enter the number of earned leave days to encash.'}
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* Estimated Encashment Amount */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-semibold">
                            Estimated Encashment Payout
                        </Form.Label>
                        <div className="p-2 border rounded-2 bg-light d-flex align-items-center justify-content-between" style={{ minHeight: '38px' }}>
                            <span className="text-muted fs-12">Estimated Total:</span>
                            <span className="fw-bold font-monospace text-success fs-14">
                                {salaryPerDay > 0 ? formatCurrency(estimatedAmount) : formatCurrency(record?.total_amount_encashed ?? 0)}
                            </span>
                        </div>
                        {salaryPerDay > 0 && (
                            <Form.Text className="text-muted fs-11">
                                Valued at {formatCurrency(salaryPerDay)} / day.
                            </Form.Text>
                        )}
                    </Form.Group>
                </Col>

                {/* Employee Comments */}
                <Col xs={12}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-semibold">
                            Employee Remarks / Comments
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder="Add any specific comments or reason for your encashment request..."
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

export default EditEncashmentRequestModal;
