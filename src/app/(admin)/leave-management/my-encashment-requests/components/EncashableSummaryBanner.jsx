'use client';

import React from 'react';
import { Card, CardBody, Row, Col, Alert } from 'react-bootstrap';
import Link from 'next/link';
import { AppBadge, IconifyIcon, formatCurrency } from '@/core';
import { MY_ENCASHMENT_REQUESTS_CONFIG } from '../config/module.config';
import { guideAnchor } from '@/guidance/anchor';

const EncashableSummaryBanner = ({ encashable, loading = false }) => {
    const {
        year,
        earned_leave_policy,
        usable_balance = 0,
        encashment_percentage = 0,
        max_encashable_days = 0,
        requests_allowed_per_year = 0,
        requests_remaining = 0,
        open_request_id = null,
        salary_per_day = 0,
        can_encash = false,
        reasons = [],
    } = encashable || {};

    return (
        <>
            <div role="status" aria-live="polite" className={loading ? undefined : 'visually-hidden'}>
                {loading && (
                    <Card className="border shadow-none mb-3">
                        <CardBody className="py-3">
                            <div className="d-flex align-items-center gap-2 text-muted">
                                <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                                <span className="fs-13">Loading encashment eligibility details...</span>
                            </div>
                        </CardBody>
                    </Card>
                )}
            </div>

            {!loading && encashable && (
                <Card {...guideAnchor('employee-encashment.banner')} className="border shadow-none mb-3 bg-body-tertiary">
            <CardBody className="p-2 p-sm-3">
                <div className="d-flex flex-wrap align-items-start align-items-sm-center justify-content-between gap-2 mb-3">
                    <div className="d-flex align-items-start gap-2 min-w-0">
                        <div className="avatar-xs bg-primary-subtle text-primary rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 mt-1 mt-sm-0">
                            <IconifyIcon icon="solar:wallet-money-broken" width={18} height={18} />
                        </div>
                        <div className="min-w-0">
                            <h6 className="mb-0 fs-14 fw-semibold text-body text-break">
                                Earned Leave Encashment Summary ({year || new Date().getFullYear()})
                            </h6>
                            <span className="text-muted fs-11 d-block">
                                Policy: {earned_leave_policy?.leave_type || 'Earned Leave'} • Encashable Rate: {encashment_percentage}%
                            </span>
                        </div>
                    </div>

                    <div className="flex-shrink-0">
                        {can_encash ? (
                            <AppBadge variant="success" soft className="px-2 py-1 fs-12">
                                <IconifyIcon icon="solar:check-circle-bold" className="me-1" />
                                Eligible for Encashment
                            </AppBadge>
                        ) : (
                            <AppBadge variant="warning" soft className="px-2 py-1 fs-12">
                                <IconifyIcon icon="solar:info-circle-bold" className="me-1" />
                                Policy Ineligible
                            </AppBadge>
                        )}
                    </div>
                </div>

                <Row className="g-2 text-start">
                    <Col xs={6} md={3}>
                        <div className="p-2 p-sm-3 border rounded-2 bg-body h-100 d-flex flex-column justify-content-between">
                            <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">
                                Usable Earned Balance
                            </span>
                            <span className="fw-bold fs-15 text-body font-monospace">
                                {usable_balance} {usable_balance === 1 ? 'Day' : 'Days'}
                            </span>
                        </div>
                    </Col>

                    <Col xs={6} md={3}>
                        <div className="p-2 p-sm-3 border rounded-2 bg-body h-100 d-flex flex-column justify-content-between">
                            <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">
                                Max Encashable
                            </span>
                            <span className="fw-bold fs-15 text-primary font-monospace">
                                {max_encashable_days} {max_encashable_days === 1 ? 'Day' : 'Days'}
                            </span>
                        </div>
                    </Col>

                    <Col xs={6} md={3}>
                        <div className="p-2 p-sm-3 border rounded-2 bg-body h-100 d-flex flex-column justify-content-between">
                            <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">
                                Daily Valuation Rate
                            </span>
                            <span className="fw-bold fs-15 text-body font-monospace">
                                {formatCurrency(salary_per_day)}
                            </span>
                        </div>
                    </Col>

                    <Col xs={6} md={3}>
                        <div className="p-2 p-sm-3 border rounded-2 bg-body h-100 d-flex flex-column justify-content-between">
                            <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">
                                Requests Remaining
                            </span>
                            <span className="fw-bold fs-15 text-body font-monospace">
                                {requests_remaining} <span className="text-muted fs-12">/ {requests_allowed_per_year}</span>
                            </span>
                        </div>
                    </Col>
                </Row>

                {open_request_id && (
                    <Alert variant="info" className="mt-2 mb-0 py-2 px-3 fs-12 d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div className="d-flex align-items-center gap-2 min-w-0">
                            <IconifyIcon icon="solar:clock-circle-broken" width={16} height={16} className="flex-shrink-0" />
                            <span>
                                You have an open encashment request in progress: <strong>Request #{open_request_id}</strong>
                            </span>
                        </div>
                        <Link
                            href={`${MY_ENCASHMENT_REQUESTS_CONFIG.basePath}/${open_request_id}`}
                            className="btn btn-sm btn-link p-0 text-decoration-none fw-semibold flex-shrink-0"
                        >
                            View Request →
                        </Link>
                    </Alert>
                )}

                {!can_encash && reasons.length > 0 && (
                    <div className="mt-2 p-2 rounded-2 bg-warning-subtle border border-warning-subtle text-warning-emphasis fs-12">
                        <div className="fw-semibold mb-1 d-flex align-items-center gap-1">
                            <IconifyIcon icon="solar:shield-warning-broken" width={15} height={15} />
                            Encashment Conditions:
                        </div>
                        <ul className="mb-0 ps-3">
                            {reasons.map((r, i) => (
                                <li key={i}>{r}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </CardBody>
        </Card>
            )}
        </>
    );
};

export default EncashableSummaryBanner;
