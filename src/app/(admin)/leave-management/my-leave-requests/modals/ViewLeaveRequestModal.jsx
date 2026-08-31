import React from 'react';
import { Row, Col, Card } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDate from '@/utils/formatDate';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const ViewLeaveRequestModal = ({
    show,
    onHide,
    record = null,
}) => {
    if (!record) return null;

    const emp = record.employee || {};
    const createdBy = record.created_by || {};

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Leave Request Details #${record.id}`}
            size="lg"
            showSubmit={false}
            cancelLabel="Close"
        >
            <Row className="g-3">
                {/* Header status bar */}
                <Col md={12}>
                    <div className="d-flex align-items-center justify-content-between p-3 rounded bg-light border">
                        <div className="d-flex align-items-center gap-2">
                            <div
                                className="avatar-md rounded bg-primary text-white d-flex align-items-center justify-content-center"
                                style={{ width: '40px', height: '40px' }}
                            >
                                <IconifyIcon icon="solar:calendar-date-broken" className="fs-22" />
                            </div>
                            <div>
                                <h6 className="mb-0 fw-semibold text-dark">
                                    {record.leave_policy?.leave_type || 'Leave Request'}
                                </h6>
                                <small className="text-muted">Application ID: #{record.id}</small>
                            </div>
                        </div>
                        <StatusBadge value={record.status} />
                    </div>
                </Col>

                {/* Period & Duration */}
                <Col md={6}>
                    <Card className="border shadow-none h-100 mb-0">
                        <Card.Body className="p-3">
                            <div className="text-muted fs-12 mb-1">Leave Period</div>
                            <div className="fw-semibold text-dark fs-14">
                                {formatDate(record.leave_start_date, '—')} &nbsp;—&nbsp; {formatDate(record.leave_end_date, '—')}
                            </div>
                            <div className="mt-2 pt-2 border-top d-flex align-items-center justify-content-between">
                                <span className="fs-12 text-muted">Total Duration:</span>
                                <span className="badge bg-primary-subtle text-primary fs-12 px-2 py-1">
                                    {record.leave_days} {record.leave_days === 1 ? 'Day' : 'Days'}
                                </span>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>

                {/* Employee Details */}
                <Col md={6}>
                    <Card className="border shadow-none h-100 mb-0">
                        <Card.Body className="p-3">
                            <div className="text-muted fs-12 mb-1">Applicant Details</div>
                            <div className="fw-semibold text-dark fs-14">
                                {emp.employee_full_name || '—'}
                            </div>
                            <div className="fs-12 text-muted mt-1">
                                <div>ID: {emp.employee_id || '—'}</div>
                                <div>Designation: {emp.employee_designation || '—'}</div>
                                <div>Department: {emp.employee_department || '—'}</div>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>

                {/* Leave Reason */}
                <Col md={12}>
                    <div className="p-3 rounded border bg-white">
                        <div className="fw-semibold text-dark mb-1 fs-13">Reason for Leave:</div>
                        <p className="text-muted fs-13 mb-0" style={{ whiteSpace: 'pre-line' }}>
                            {record.leave_reason || 'No detailed reason provided.'}
                        </p>
                    </div>
                </Col>

                {/* Timestamps & Audit details */}
                <Col md={12}>
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 text-muted fs-12 pt-2 border-top">
                        <div>
                            Applied on: <strong>{formatDate(record.created_at, '—')}</strong>
                        </div>
                        {createdBy.employee_full_name && (
                            <div>
                                Created by: {createdBy.employee_full_name} ({createdBy.employee_id})
                            </div>
                        )}
                    </div>
                </Col>
            </Row>
        </AppModal>
    );
};

export default ViewLeaveRequestModal;
