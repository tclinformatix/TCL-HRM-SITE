'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Card, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { leavePolicyApi } from '../utils/leavePolicyApi';
import ApprovalWorkflowConfig from '../components/ApprovalWorkflowConfig';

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

    const renderInfoRow = (label, content, icon = null) => (
        <div className="d-flex align-items-center justify-content-between py-2 border-bottom border-light">
            <span className="text-dark fw-semibold fs-12 d-flex align-items-center gap-2">
                {icon && <IconifyIcon icon={icon} className="fs-15 text-muted me-1" />}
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
            {loading && !details ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <p className="mt-2 text-muted fs-13">Loading policy details...</p>
                </div>
            ) : error ? (
                <div className="alert alert-danger p-3 my-3">
                    <div className="d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="fs-20 flex-shrink-0" />
                        <div>{error}</div>
                    </div>
                </div>
            ) : details ? (
                <div className="d-flex flex-column gap-3">
                    {/* Header Summary Banner */}
                    <Card className="border shadow-none mb-0 bg-light bg-opacity-50">
                        <Card.Body className="p-3">
                            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                                <div>
                                    <h5 className="mb-1 text-dark fw-bold d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-20" />
                                        {details.leave_type}
                                    </h5>
                                    <div className="text-muted fs-12 d-flex align-items-center gap-1">
                                        <IconifyIcon icon="solar:buildings-2-broken" className="fs-15" />
                                        <span>{details.company_name || details.company?.name || '—'}</span>
                                    </div>
                                </div>
                                <div className="d-flex flex-wrap align-items-center gap-2">
                                    <StatusBadge
                                        value={details.is_paid}
                                        status_display={details.is_paid ? 'Paid' : 'Unpaid'}
                                        variant={details.is_paid ? 'success' : 'secondary'}
                                    />
                                    {details.is_special_leave && (
                                        <StatusBadge
                                            value="special_leave"
                                            status_display="Special Leave"
                                            variant="warning"
                                        />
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
                                    <span className="fw-bold fs-13 text-dark d-flex align-items-center gap-2">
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
                                        <StatusBadge
                                            value={details.is_paid}
                                            status_display={details.is_paid ? 'Paid' : 'Unpaid'}
                                            variant={details.is_paid ? 'success' : 'secondary'}
                                        />,
                                        'solar:wallet-money-broken'
                                    )}
                                    {renderInfoRow(
                                        'Include Holidays',
                                        <StatusBadge
                                            value={details.include_holidays}
                                            status_display={details.include_holidays ? 'Included' : 'Excluded'}
                                            variant={details.include_holidays ? 'success' : 'secondary'}
                                        />,
                                        'solar:calendar-broken'
                                    )}
                                    {renderInfoRow(
                                        'Allow Document Upload',
                                        <StatusBadge
                                            value={details.allow_document_upload}
                                            status_display={details.allow_document_upload ? 'Allowed' : 'Not Allowed'}
                                            variant={details.allow_document_upload ? 'success' : 'secondary'}
                                        />,
                                        'solar:paperclip-broken'
                                    )}
                                    {renderInfoRow(
                                        'Allow Previous / Backdated',
                                        <StatusBadge
                                            value={details.allow_previous_date}
                                            status_display={details.allow_previous_date ? 'Allowed' : 'Not Allowed'}
                                            variant={details.allow_previous_date ? 'success' : 'secondary'}
                                        />,
                                        'solar:history-broken'
                                    )}
                                    {renderInfoRow(
                                        'Special Leave Status',
                                        <StatusBadge
                                            value={details.is_special_leave}
                                            status_display={details.is_special_leave ? 'Special Leave' : 'Standard Leave'}
                                            variant={details.is_special_leave ? 'warning' : 'secondary'}
                                        />,
                                        'solar:star-broken'
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col md={6}>
                            <Card className="border shadow-none h-100 mb-0">
                                <Card.Header className="py-2 px-3 bg-light border-bottom">
                                    <span className="fw-bold fs-13 text-dark d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-16 text-primary me-1" />
                                        Approval & Signatory Rules
                                    </span>
                                </Card.Header>
                                <Card.Body className="p-3">
                                    {renderInfoRow(
                                        'Dept Lead First Signatory',
                                        <StatusBadge
                                            value={details.is_department_lead_first_signatory}
                                            status_display={details.is_department_lead_first_signatory ? 'Yes' : 'No'}
                                            variant={details.is_department_lead_first_signatory ? 'success' : 'secondary'}
                                        />,
                                        'solar:user-check-broken'
                                    )}
                                    {renderInfoRow(
                                        'Line Manager First Signatory',
                                        <StatusBadge
                                            value={details.is_line_manager_first_signatory}
                                            status_display={details.is_line_manager_first_signatory ? 'Yes' : 'No'}
                                            variant={details.is_line_manager_first_signatory ? 'success' : 'secondary'}
                                        />,
                                        'solar:user-check-broken'
                                    )}
                                    {renderInfoRow(
                                        'Skip Line Manager if in Signatories',
                                        <StatusBadge
                                            value={details.skip_line_manager_if_in_signatory}
                                            status_display={details.skip_line_manager_if_in_signatory ? 'Skip' : 'Do Not Skip'}
                                            variant={details.skip_line_manager_if_in_signatory ? 'warning' : 'secondary'}
                                        />,
                                        'solar:user-cross-broken'
                                    )}
                                    {renderInfoRow(
                                        'Skip Dept Lead if in Signatories',
                                        <StatusBadge
                                            value={details.skip_department_lead_if_in_signatory}
                                            status_display={details.skip_department_lead_if_in_signatory ? 'Skip' : 'Do Not Skip'}
                                            variant={details.skip_department_lead_if_in_signatory ? 'warning' : 'secondary'}
                                        />,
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
                            <span className="fw-bold fs-13 text-dark d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:money-bag-broken" className="fs-16 text-success me-1" />
                                Earned Leave & Encashment Policy
                            </span>
                            <StatusBadge
                                value={details.include_earned_leave}
                                status_display={details.include_earned_leave ? 'Enabled' : 'Disabled'}
                                variant={details.include_earned_leave ? 'success' : 'secondary'}
                            />
                        </Card.Header>
                        <Card.Body className="p-3">
                            {details.include_earned_leave ? (
                                <Row className="g-3">
                                    <Col sm={6} md={3}>
                                        <div className="p-2.5 rounded bg-light border text-center">
                                            <div className="text-dark fs-11 fw-semibold text-uppercase mb-1">Employee Eligibility</div>
                                            <div className="fs-15 fw-bold text-dark font-monospace">
                                                {details.employee_eligibilty ? `${details.employee_eligibilty} months` : '—'}
                                            </div>
                                        </div>
                                    </Col>
                                    <Col sm={6} md={3}>
                                        <div className="p-2.5 rounded bg-light border text-center">
                                            <div className="text-dark fs-11 fw-semibold text-uppercase mb-1">Max Balance</div>
                                            <div className="fs-15 fw-bold text-dark font-monospace">
                                                {details.max_earned_leave_balance ? `${details.max_earned_leave_balance} days` : 'No Limit'}
                                            </div>
                                        </div>
                                    </Col>
                                    <Col sm={6} md={3}>
                                        <div className="p-2.5 rounded bg-light border text-center">
                                            <div className="text-dark fs-11 fw-semibold text-uppercase mb-1">Encashment Requests / Year</div>
                                            <div className="fs-15 fw-bold text-dark font-monospace">
                                                {details.encashment_requests_per_year !== null && details.encashment_requests_per_year !== undefined
                                                    ? `${details.encashment_requests_per_year} requests`
                                                    : '—'}
                                            </div>
                                        </div>
                                    </Col>
                                    <Col sm={6} md={3}>
                                        <div className="p-2.5 rounded bg-light border text-center">
                                            <div className="text-dark fs-11 fw-semibold text-uppercase mb-1">Encashment Policy</div>
                                            <div className="fs-15 fw-bold text-dark font-monospace">
                                                {details.encashment_policy ? `${details.encashment_policy}%` : '—'}
                                            </div>
                                        </div>
                                    </Col>
                                    {(details.number_of_days || details.leave_earned_for_number_of_days) && (
                                        <Col xl={12} lg={12}>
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
                                <p className="text-muted fs-13 mb-0">Earned leave accrual and encashment are disabled for this policy.</p>
                            )}
                        </Card.Body>
                    </Card>

                    {/* Terms & Conditions */}
                    {details.terms_and_conditions && (
                        <Card className="border shadow-none mb-0">
                            <Card.Header className="py-2 px-3 bg-light border-bottom">
                                <span className="fw-bold fs-13 text-dark d-flex align-items-center gap-2">
                                    <IconifyIcon icon="solar:notes-broken" className="fs-16 text-primary me-1" />
                                    Terms & Conditions
                                </span>
                            </Card.Header>
                            <Card.Body className="p-3">
                                <div className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                                    {details.terms_and_conditions}
                                </div>
                            </Card.Body>
                        </Card>
                    )}
                </div>
            ) : null}
        </AppModal>
    );
};

export default ViewLeavePolicyModal;
