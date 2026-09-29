'use client';

import React from 'react';
import { Row, Col, Badge, Card } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDateText from '@/utils/formatDateText';

const ResignationPolicyDetailsModal = ({
    show,
    onHide,
    detail,
    can = {},
    onEdit,
    onDelete,
    onHistory,
}) => {
    if (!detail) return null;

    const count = Number(detail.resignation_count) || 0;

    const extraRight = (
        <div className="d-flex align-items-center gap-2">
            {can.auditView !== false && (
                <AppButton
                    variant="soft-secondary"
                    size="sm"
                    icon="solar:history-broken"
                    onClick={() => {
                        onHide();
                        onHistory?.(detail);
                    }}
                >
                    History
                </AppButton>
            )}
            {can.delete !== false && (
                <AppButton
                    variant="soft-danger"
                    size="sm"
                    icon="solar:trash-bin-trash-broken"
                    onClick={() => {
                        onHide();
                        onDelete?.(detail);
                    }}
                >
                    Delete
                </AppButton>
            )}
            {can.update !== false && (
                <AppButton
                    variant="primary"
                    size="sm"
                    icon="solar:pen-new-square-broken"
                    onClick={() => {
                        onHide();
                        onEdit?.(detail);
                    }}
                >
                    Edit Policy
                </AppButton>
            )}
        </div>
    );

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <div className="d-flex align-items-center gap-2">
                    <div
                        className="d-flex align-items-center justify-content-center rounded-2 bg-primary-subtle text-primary"
                        style={{ width: '32px', height: '32px' }}
                    >
                        <IconifyIcon icon="solar:document-text-bold-duotone" className="fs-18" />
                    </div>
                    <div>
                        <div className="fs-15 fw-bold text-dark">
                            {detail.notice_period_name || 'Resignation Policy'}
                        </div>
                        <div className="fs-11 text-muted font-monospace">
                            Policy ID: #{detail.id}
                        </div>
                    </div>
                </div>
            }
            size="lg"
            centered
            showSubmit={false}
            cancelLabel="Close"
            cancelVariant="secondary"
            extraRight={extraRight}
        >
            <div className="d-flex flex-column gap-3">
                {/* Highlight Cards */}
                <Row className="g-2">
                    <Col xs={12} sm={4}>
                        <div className="p-3 rounded-3 bg-light border text-center">
                            <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">
                                Notice Period
                            </span>
                            <div className="d-flex align-items-center justify-content-center gap-1.5 text-primary fw-bold fs-18 font-monospace">
                                <IconifyIcon icon="solar:clock-circle-bold-duotone" className="fs-20" />
                                <span>{detail.notice_period_days ?? '—'}</span>
                                <span className="fs-13 fw-normal text-muted">Days</span>
                            </div>
                        </div>
                    </Col>
                    <Col xs={12} sm={4}>
                        <div className="p-3 rounded-3 bg-light border text-center">
                            <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">
                                Linked Resignations
                            </span>
                            <div className="d-flex align-items-center justify-content-center gap-1.5 text-info fw-bold fs-18">
                                <IconifyIcon icon="solar:users-group-rounded-bold-duotone" className="fs-20" />
                                <span>{count}</span>
                                <span className="fs-13 fw-normal text-muted">
                                    {count === 1 ? 'Record' : 'Records'}
                                </span>
                            </div>
                        </div>
                    </Col>
                    <Col xs={12} sm={4}>
                        <div className="p-3 rounded-3 bg-light border text-center">
                            <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">
                                Company Scope
                            </span>
                            <div className="d-flex align-items-center justify-content-center gap-1 text-dark fw-semibold fs-13 text-truncate">
                                <IconifyIcon icon="solar:buildings-2-bold-duotone" className="fs-16 text-muted flex-shrink-0" />
                                <span className="text-truncate">{detail.company_name || `Company #${detail.company}`}</span>
                            </div>
                        </div>
                    </Col>
                </Row>

                {/* Detail Specifications */}
                <div className="border rounded-3 p-3 bg-white">
                    <h6 className="fs-12 text-uppercase fw-bold text-muted mb-3 d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:info-circle-broken" className="text-primary fs-15" />
                        Policy Specifications
                    </h6>
                    <Row className="gy-3 gx-2">
                        <Col xs={12} sm={6}>
                            <span className="text-muted fs-11 d-block mb-0.5">Policy Name</span>
                            <span className="text-dark fw-semibold fs-13">
                                {detail.notice_period_name || '—'}
                            </span>
                        </Col>
                        <Col xs={12} sm={6}>
                            <span className="text-muted fs-11 d-block mb-0.5">Associated Company</span>
                            <span className="text-dark fw-semibold fs-13">
                                {detail.company_name || '—'}
                            </span>
                        </Col>
                        <Col xs={12} sm={6}>
                            <span className="text-muted fs-11 d-block mb-0.5">Notice Duration</span>
                            <span className="text-dark fw-medium fs-13 font-monospace">
                                {detail.notice_period_days !== undefined ? `${detail.notice_period_days} Calendar Days` : '—'}
                            </span>
                        </Col>
                        <Col xs={12} sm={6}>
                            <span className="text-muted fs-11 d-block mb-0.5">Usage in Offboarding</span>
                            <Badge
                                bg={count > 0 ? 'info' : 'secondary'}
                                className="bg-opacity-10 text-dark border px-2 py-1 fs-12 fw-medium"
                            >
                                {count > 0
                                    ? `Applied to ${count} resignation ${count === 1 ? 'request' : 'requests'}`
                                    : 'Not currently assigned to any resignation request'}
                            </Badge>
                        </Col>
                        <Col xs={12} sm={6}>
                            <span className="text-muted fs-11 d-block mb-0.5">Date Created</span>
                            <span className="text-muted fs-12 font-monospace">
                                {detail.created_at ? formatDateText(detail.created_at) : '—'}
                            </span>
                        </Col>
                        <Col xs={12} sm={6}>
                            <span className="text-muted fs-11 d-block mb-0.5">Last Updated</span>
                            <span className="text-muted fs-12 font-monospace">
                                {detail.updated_at ? formatDateText(detail.updated_at) : '—'}
                            </span>
                        </Col>
                    </Row>
                </div>

                {/* Description */}
                <div className="border rounded-3 p-3 bg-white">
                    <h6 className="fs-12 text-uppercase fw-bold text-muted mb-2 d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:notes-broken" className="text-primary fs-15" />
                        Policy Notes & Conditions
                    </h6>
                    {detail.description ? (
                        <p className="text-dark fs-13 mb-0" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                            {detail.description}
                        </p>
                    ) : (
                        <p className="text-muted fs-12 fst-italic mb-0">
                            No special notes or terms specified for this notice period policy.
                        </p>
                    )}
                </div>
            </div>
        </AppModal>
    );
};

export default React.memo(ResignationPolicyDetailsModal);
