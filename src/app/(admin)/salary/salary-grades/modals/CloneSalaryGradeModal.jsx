'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

const CloneSalaryGradeModal = ({
    show,
    onHide,
    onConfirm,
    record = null,
    submitting = false,
}) => {
    const handleConfirm = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!record?.id || submitting) return;
        onConfirm(record);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Clone Salary Grade"
            size="md"
            onSubmit={handleConfirm}
            submitLabel="Clone Grade"
            submitIcon="solar:copy-broken"
            submitVariant="primary"
            submitting={submitting}
            submitDisabled={!record?.id || submitting}
        >
            <div className="text-center mb-3">
                <div
                    className="avatar-lg rounded-circle bg-soft-primary mx-auto mb-2 d-flex align-items-center justify-content-center"
                    style={{ width: '56px', height: '56px', backgroundColor: 'rgba(59, 130, 246, 0.1)' }}
                >
                    <IconifyIcon
                        icon="solar:copy-broken"
                        className="text-primary"
                        style={{ fontSize: '32px' }}
                    />
                </div>
                <h5 className="fs-15 mb-1">Confirm Clone Operation</h5>
                <p className="text-muted fs-12 mb-0">
                    Are you sure you want to clone this salary grade? A duplicate copy will be created.
                </p>
            </div>

            {record && (
                <div className="bg-light p-3 rounded border">
                    <Row className="g-2 fs-13">
                        <Col xs={4} className="text-muted">
                            Grade Name:
                        </Col>
                        <Col xs={8} className="fw-semibold text-dark">
                            {record.grade_name || '—'}
                        </Col>

                        <Col xs={4} className="text-muted">
                            Grade Code:
                        </Col>
                        <Col xs={8} className="font-monospace fw-medium text-dark">
                            {record.grade_code || '—'}
                        </Col>

                        <Col xs={4} className="text-muted">
                            Salary Range:
                        </Col>
                        <Col xs={8} className="font-monospace fw-medium text-dark">
                            {formatCurrency(record.min_salary)} – {formatCurrency(record.max_salary)}
                        </Col>

                        {record.company_details?.name && (
                            <>
                                <Col xs={4} className="text-muted">
                                    Company:
                                </Col>
                                <Col xs={8} className="text-dark">
                                    {record.company_details.name}
                                </Col>
                            </>
                        )}
                    </Row>
                </div>
            )}
        </AppModal>
    );
};

export default CloneSalaryGradeModal;
