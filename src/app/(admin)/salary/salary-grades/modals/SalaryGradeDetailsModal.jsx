import React from 'react';
import { Row, Col } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import StatusBadge from '@/components/ui/StatusBadge';
import { formatCurrency } from '@/utils/numberFormatter';

const SalaryGradeDetailsModal = ({
    show,
    onHide,
    record = null,
}) => {
    if (!record) return null;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <div className="d-flex align-items-center gap-2">
                    <span>{`Salary Grade: ${record.grade_name || 'Details'}`}</span>
                    <StatusBadge value={record.is_active ? 'active' : 'inactive'} />
                </div>
            }
            size="lg"
            showSubmit={false}
            cancelLabel="Close"
            cancelVariant="outline-secondary"
        >
            {/* Specifications Card */}
            <div className="border rounded p-3 bg-light-subtle">
                <Row className="g-3">
                    <Col sm={6}>
                        <div className="text-muted fs-12 mb-1">Grade Name</div>
                        <div className="fw-semibold text-dark fs-13">
                            {record.grade_name || '—'}
                        </div>
                    </Col>

                    <Col sm={6}>
                        <div className="text-muted fs-12 mb-1">Grade Code</div>
                        <div className="font-monospace fw-medium text-dark fs-13">
                            {record.grade_code || '—'}
                        </div>
                    </Col>

                    <Col sm={12}>
                        <div className="text-muted fs-12 mb-1">Company</div>
                        <div className="text-dark fs-13 fw-medium">
                            {record.company_details?.name || '—'}
                            {record.company_details?.short_name ? (
                                <span className="text-muted font-monospace ms-2 fs-12">
                                    ({record.company_details.short_name})
                                </span>
                            ) : null}
                        </div>
                    </Col>

                    <Col sm={6}>
                        <div className="text-muted fs-12 mb-1">Minimum Salary</div>
                        <div className="font-monospace fw-semibold text-dark fs-13">
                            {formatCurrency(record.min_salary)}
                        </div>
                    </Col>

                    <Col sm={6}>
                        <div className="text-muted fs-12 mb-1">Maximum Salary</div>
                        <div className="font-monospace fw-semibold text-dark fs-13">
                            {formatCurrency(record.max_salary)}
                        </div>
                    </Col>




                    <Col xs={12}>
                        <div className="text-muted fs-12 mb-1">Description</div>
                        {record.description ? (
                            <div className="text-body fs-13 bg-white p-2 rounded border" style={{ whiteSpace: 'pre-wrap' }}>
                                {record.description}
                            </div>
                        ) : (
                            <span className="text-muted fs-12">No description provided.</span>
                        )}
                    </Col>
                </Row>
            </div>
        </AppModal>
    );
};

export default SalaryGradeDetailsModal;
