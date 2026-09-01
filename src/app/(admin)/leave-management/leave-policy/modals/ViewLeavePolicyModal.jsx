'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Card, Badge, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { leavePolicyApi } from '../utils/leavePolicyApi';

const ViewLeavePolicyModal = ({
    show,
    onHide,
    record,
    recordId,
    onEdit,
    canEdit = false,
}) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [details, setDetails] = useState(null);

    const activeId = recordId || record?.id || record?.pk;

    const fetchDetails = useCallback(async () => {
        if (!activeId) return;
        setLoading(true);
        setError(null);
        try {
            const data = await leavePolicyApi.getById(activeId);
            setDetails(data);
        } catch (err) {
            console.error('Error fetching leave policy details:', err);
            setError(err.message || 'Failed to load policy details.');
        } finally {
            setLoading(false);
        }
    }, [activeId]);

    useEffect(() => {
        if (show && activeId) {
            fetchDetails();
        } else if (!show) {
            setDetails(null);
            setError(null);
        }
    }, [show, activeId, fetchDetails]);

    const renderBooleanBadge = (value, trueText = 'Yes', falseText = 'No', trueVariant = 'success', falseVariant = 'secondary') => {
        if (value) {
            return (
                <span className={`badge-soft-${trueVariant} border border-${trueVariant} border-opacity-25 px-2 py-0.5 rounded fs-12 fw-medium d-inline-flex align-items-center gap-1`}>
                    <IconifyIcon icon="solar:check-circle-bold" className="fs-14" />
                    {trueText}
                </span>
            );
        }
        return (
            <span className={`badge-soft-${falseVariant} border border-${falseVariant} border-opacity-25 px-2 py-0.5 rounded fs-12 fw-medium d-inline-flex align-items-center gap-1`}>
                <IconifyIcon icon="solar:close-circle-bold" className="fs-14 opacity-75" />
                {falseText}
            </span>
        );
    };

    const renderInfoRow = (label, content, icon = null) => (
        <div className="d-flex align-items-center justify-content-between py-2 border-bottom border-light">
            <span className="text-muted fs-13 d-flex align-items-center gap-2">
                {icon && <IconifyIcon icon={icon} className="fs-16 text-secondary me-1" />}
                {label}
            </span>
            <div className="fs-13 fw-semibold text-dark text-end">
                {content !== null && content !== undefined && content !== '' ? content : '—'}
            </div>
        </div>
    );

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={details?.leave_type ? `Leave Policy: ${details.leave_type}` : 'Leave Policy Details'}
            size="lg"
            showSubmit={false}
            cancelLabel="Close"
            onRefresh={fetchDetails}
            refreshing={loading}
            extraRight={
                canEdit && onEdit && details && (
                    <AppButton
                        variant="primary"
                        size="sm"
                        icon="solar:pen-2-broken"
                        onClick={() => {
                            onHide();
                            onEdit(details);
                        }}
                    >
                        Edit Policy
                    </AppButton>
                )
            }
        >
            {loading ? (
                <div className="d-flex flex-column align-items-center justify-content-center py-5 my-3 text-center">
                    <Spinner animation="border" variant="primary" style={{ width: '2.5rem', height: '2.5rem' }} />
                    <span className="text-muted fw-medium mt-3 fs-14">Loading leave policy details...</span>
                </div>
            ) : error ? (
                <div className="text-center py-5">
                    <div className="text-danger fw-semibold fs-16 mb-2">Unable to load details</div>
                    <p className="text-muted fs-13 mb-3">{error}</p>
                    <AppButton variant="outline-primary" size="sm" onClick={fetchDetails}>
                        <IconifyIcon icon="solar:restart-broken" className="fs-14 me-1" />
                        Retry
                    </AppButton>
                </div>
            ) : details ? (
                <div className="d-flex flex-column gap-3">
                    {/* Header Summary Card */}
                    <Card className="border shadow-none bg-light bg-opacity-50 mb-0">
                        <Card.Body className="p-3">
                            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <div>
                                    <h5 className="mb-1 fw-bold text-dark d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:document-text-bold" className="text-primary fs-20" />
                                        {details.leave_type}
                                    </h5>
                                    <div className="text-muted fs-13 d-flex align-items-center gap-1">
                                        <IconifyIcon icon="solar:buildings-2-broken" className="fs-15" />
                                        <span>{details.company_name || details.company?.name || '—'}</span>
                                    </div>
                                </div>
                                <div className="d-flex flex-wrap align-items-center gap-2">
                                    {details.is_paid ? (
                                        <Badge bg="success-subtle" className="text-success border border-success-subtle fs-12 px-2 py-1">
                                            Paid Leave
                                        </Badge>
                                    ) : (
                                        <Badge bg="secondary-subtle" className="text-secondary border border-secondary-subtle fs-12 px-2 py-1">
                                            Unpaid Leave
                                        </Badge>
                                    )}
                                    {details.is_special_leave && (
                                        <Badge bg="warning-subtle" className="text-warning-emphasis border border-warning-subtle fs-12 px-2 py-1">
                                            Special Leave
                                        </Badge>
                                    )}
                                    <StatusBadge value={details.is_active} />
                                </div>
                            </div>
                        </Card.Body>
                    </Card>

                    {/* General Rules & Application Policy */}
                    <Row className="g-3">
                        <Col md={6}>
                            <Card className="border shadow-none h-100 mb-0">
                                <Card.Header className="py-2 px-3 bg-light border-bottom">
                                    <span className="fw-semibold fs-13 text-dark d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:calendar-date-broken" className="fs-16 text-primary me-1" />
                                        General Configuration
                                    </span>
                                </Card.Header>
                                <Card.Body className="p-3">
                                    {renderInfoRow(
                                        'Leave Days Per Year',
                                        <span className="font-monospace text-primary fw-bold fs-14">
                                            {details.leave_days_per_year} {details.leave_days_per_year === 1 ? 'day' : 'days'}
                                        </span>,
                                        'solar:sun-2-broken'
                                    )}
                                    {renderInfoRow(
                                        'Max Carry Forward',
                                        <span className="font-monospace">
                                            {details.max_carry_forward_days !== null && details.max_carry_forward_days !== undefined
                                                ? `${details.max_carry_forward_days} days`
                                                : '0 days'}
                                        </span>,
                                        'solar:arrow-right-broken'
                                    )}
                                    {renderInfoRow(
                                        'Paid Leave',
                                        renderBooleanBadge(details.is_paid, 'Paid', 'Unpaid', 'success', 'secondary'),
                                        'solar:wallet-money-broken'
                                    )}
                                    {renderInfoRow(
                                        'Include Holidays',
                                        renderBooleanBadge(details.include_holidays, 'Included', 'Excluded', 'info', 'secondary'),
                                        'solar:calendar-broken'
                                    )}
                                    {renderInfoRow(
                                        'Allow Document Upload',
                                        renderBooleanBadge(details.allow_document_upload, 'Allowed', 'Not Allowed', 'primary', 'secondary'),
                                        'solar:paperclip-broken'
                                    )}
                                    {renderInfoRow(
                                        'Allow Previous / Backdated',
                                        renderBooleanBadge(details.allow_previous_date, 'Allowed', 'Not Allowed', 'warning', 'secondary'),
                                        'solar:history-broken'
                                    )}
                                    {renderInfoRow(
                                        'Special Leave Status',
                                        renderBooleanBadge(details.is_special_leave, 'Special Leave', 'Standard Leave', 'warning', 'secondary'),
                                        'solar:star-broken'
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col md={6}>
                            <Card className="border shadow-none h-100 mb-0">
                                <Card.Header className="py-2 px-3 bg-light border-bottom">
                                    <span className="fw-semibold fs-13 text-dark d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-16 text-primary me-1" />
                                        Approval & Signatory Rules
                                    </span>
                                </Card.Header>
                                <Card.Body className="p-3">
                                    {renderInfoRow(
                                        'Dept Lead First Signatory',
                                        renderBooleanBadge(details.is_department_lead_first_signatory, 'Yes', 'No', 'primary', 'secondary'),
                                        'solar:user-check-broken'
                                    )}
                                    {renderInfoRow(
                                        'Line Manager First Signatory',
                                        renderBooleanBadge(details.is_line_manager_first_signatory, 'Yes', 'No', 'primary', 'secondary'),
                                        'solar:user-check-broken'
                                    )}
                                    {renderInfoRow(
                                        'Skip Line Manager if in Signatories',
                                        renderBooleanBadge(details.skip_line_manager_if_in_signatory, 'Skip', 'Do Not Skip', 'warning', 'secondary'),
                                        'solar:user-cross-broken'
                                    )}
                                    {renderInfoRow(
                                        'Skip Dept Lead if in Signatories',
                                        renderBooleanBadge(details.skip_department_lead_if_in_signatory, 'Skip', 'Do Not Skip', 'warning', 'secondary'),
                                        'solar:user-cross-broken'
                                    )}
                                    {renderInfoRow(
                                        'Active Policy Status',
                                        <StatusBadge value={details.is_active} />,
                                        'solar:shield-check-broken'
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>

                    {/* Earned Leave & Encashment Section */}
                    <Card className="border shadow-none mb-0">
                        <Card.Header className="py-2 px-3 bg-light border-bottom d-flex align-items-center justify-content-between">
                            <span className="fw-semibold fs-13 text-dark d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:money-bag-broken" className="fs-16 text-success me-1" />
                                Earned Leave & Encashment Policy
                            </span>
                            {renderBooleanBadge(details.include_earned_leave, 'Enabled', 'Disabled', 'success', 'secondary')}
                        </Card.Header>
                        <Card.Body className="p-3">
                            {details.include_earned_leave ? (
                                <Row className="g-3">
                                    <Col sm={6} md={3}>
                                        <div className="p-2.5 rounded bg-light border text-center">
                                            <div className="text-muted fs-11 fw-medium text-uppercase mb-1">Employee Eligibility</div>
                                            <div className="fs-15 fw-bold text-dark font-monospace">
                                                {details.employee_eligibilty ? `${details.employee_eligibilty} months` : '—'}
                                            </div>
                                        </div>
                                    </Col>
                                    <Col sm={6} md={3}>
                                        <div className="p-2.5 rounded bg-light border text-center">
                                            <div className="text-muted fs-11 fw-medium text-uppercase mb-1">Max Balance</div>
                                            <div className="fs-15 fw-bold text-dark font-monospace">
                                                {details.max_earned_leave_balance ? `${details.max_earned_leave_balance} days` : 'No Limit'}
                                            </div>
                                        </div>
                                    </Col>
                                    <Col sm={6} md={3}>
                                        <div className="p-2.5 rounded bg-light border text-center">
                                            <div className="text-muted fs-11 fw-medium text-uppercase mb-1">Encashment Requests / Year</div>
                                            <div className="fs-15 fw-bold text-dark font-monospace">
                                                {details.encashment_requests_per_year !== null && details.encashment_requests_per_year !== undefined
                                                    ? `${details.encashment_requests_per_year} max`
                                                    : '—'}
                                            </div>
                                        </div>
                                    </Col>
                                    <Col sm={6} md={3}>
                                        <div className="p-2.5 rounded bg-light border text-center">
                                            <div className="text-muted fs-11 fw-medium text-uppercase mb-1">Encashment Policy</div>
                                            <div className="fs-15 fw-bold text-dark font-monospace">
                                                {details.encashment_policy ? details.encashment_policy : '—'}
                                            </div>
                                        </div>
                                    </Col>
                                    {(details.number_of_days || details.leave_earned_for_number_of_days) && (
                                        <Col md={12}>
                                            <div className="p-2.5 rounded bg-info bg-opacity-10 border border-info border-opacity-25 d-flex align-items-center gap-2">
                                                <IconifyIcon icon="solar:info-circle-broken" className="text-info fs-18 flex-shrink-0" />
                                                <span className="fs-13 text-dark">
                                                    <strong>Accrual Ratio: </strong>
                                                    Earns <strong>{details.leave_earned_for_number_of_days || 1} day</strong> of leave for every <strong>{details.number_of_days || 0} working days</strong>.
                                                </span>
                                            </div>
                                        </Col>
                                    )}
                                </Row>
                            ) : (
                                <div className="text-center py-3 text-muted fs-13">
                                    <IconifyIcon icon="solar:close-circle-broken" className="fs-24 text-secondary mb-1 d-block mx-auto opacity-50" />
                                    Earned Leave & Encashment is not enabled for this leave policy.
                                </div>
                            )}
                        </Card.Body>
                    </Card>

                    {/* Terms and Conditions Section */}
                    {details.terms_and_conditions && (
                        <Card className="border shadow-none mb-0">
                            <Card.Header className="py-2 px-3 bg-light border-bottom">
                                <span className="fw-semibold fs-13 text-dark d-flex align-items-center gap-2">
                                    <IconifyIcon icon="solar:document-text-broken" className="fs-16 text-secondary me-1" />
                                    Terms & Conditions
                                </span>
                            </Card.Header>
                            <Card.Body className="p-3">
                                <div className="p-3 bg-light rounded text-secondary fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                                    {details.terms_and_conditions}
                                </div>
                            </Card.Body>
                        </Card>
                    )}

                    {/* Timestamps Card */}
                    <Card className="border shadow-none mb-0">
                        <Card.Body className="p-2.5">
                            <Row className="g-2 text-muted fs-12">
                                <Col sm={6}>
                                    <div className="d-flex align-items-center gap-1">
                                        <IconifyIcon icon="solar:clock-circle-broken" className="fs-14" />
                                        <span>Created:</span>
                                        <span className="fw-medium text-dark font-monospace">
                                            {details.created_at ? new Date(details.created_at).toLocaleString('en-GB') : '—'}
                                        </span>
                                    </div>
                                </Col>
                                <Col sm={6}>
                                    <div className="d-flex align-items-center gap-1 justify-content-sm-end">
                                        <IconifyIcon icon="solar:history-broken" className="fs-14" />
                                        <span>Last Updated:</span>
                                        <span className="fw-medium text-dark font-monospace">
                                            {details.updated_at ? new Date(details.updated_at).toLocaleString('en-GB') : '—'}
                                        </span>
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>
                </div>
            ) : null}
        </AppModal>
    );
};

export default ViewLeavePolicyModal;
