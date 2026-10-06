'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Card, CardBody, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import { salaryStructureApi } from '../utils/salaryStructureApi';

const SalaryStructureSummaryCards = ({ companyId, summaryData: preloadedSummaryData = null, loading: preloadedLoading = null }) => {
    const [internalLoading, setInternalLoading] = useState(false);
    const [internalSummaryData, setInternalSummaryData] = useState(null);
    const [error, setError] = useState(null);

    const isControlled = preloadedSummaryData !== null || preloadedLoading !== null;
    const loading = isControlled ? Boolean(preloadedLoading) : internalLoading;
    const summaryData = isControlled ? preloadedSummaryData : internalSummaryData;

    const loadSummary = useCallback(async () => {
        if (!companyId || isControlled) return;
        setInternalLoading(true);
        setError(null);
        try {
            const res = await salaryStructureApi.getSummary({ company_id: companyId, include_inactive: 'true' });
            setInternalSummaryData(res);
        } catch (err) {
            console.error('Failed to load salary structures summary:', err);
            setError(err.message || 'Unable to load summary statistics.');
        } finally {
            setInternalLoading(false);
        }
    }, [companyId, isControlled]);

    useEffect(() => {
        if (!isControlled) {
            loadSummary();
        }
    }, [loadSummary, isControlled]);

    const stats = summaryData?.statistics || {};
    const structures = summaryData?.structures || [];

    const totalStructures = stats.total_structures ?? structures.length ?? 0;
    const activeStructures = stats.active_structures ?? 0;
    const inactiveStructures = stats.inactive_structures ?? 0;
    const avgGross = stats.average_gross_salary ? Number(stats.average_gross_salary) : 0;
    const avgNet = stats.average_net_salary ? Number(stats.average_net_salary) : 0;

    const totalEmployees = useMemo(() => {
        return structures.reduce((sum, item) => sum + (Number(item?.employees_count) || 0), 0);
    }, [structures]);

    if (!companyId) return null;

    if (loading && !summaryData) {
        return (
            <div className="mb-3 pb-1">
                <Card className="border shadow-none bg-light-subtle" style={{ minHeight: '74px' }}>
                    <CardBody className="py-3 d-flex align-items-center justify-content-center text-muted fs-12">
                        <Spinner size="sm" animation="border" className="me-2 text-primary" />
                        Loading salary structures summary statistics...
                    </CardBody>
                </Card>
            </div>
        );
    }

    if (error) {
        return null;
    }

    return (
        <div className="salary-structures-summary-section mb-3 pb-1">
            <Row className="g-2">
                {/* 1. Total Structures */}
            <Col xs={6} sm={4} md={2}>
                <div
                    className="py-2 px-2 rounded border bg-light-subtle text-center h-100 d-flex flex-column justify-content-center"
                    style={{ minHeight: '74px' }}
                >
                    <div className="d-flex align-items-center justify-content-center gap-1 text-muted fs-11 text-uppercase fw-semibold mb-0.5">
                        <IconifyIcon icon="solar:layers-minimalistic-broken" className="text-primary fs-14" />
                        Total Structures
                    </div>
                    <div className="fs-18 fw-bold text-body font-monospace">
                        {totalStructures}
                    </div>
                </div>
            </Col>

            {/* 2. Active Structures */}
            <Col xs={6} sm={4} md={2}>
                <div
                    className="py-2 px-2 rounded border bg-success-subtle text-center h-100 d-flex flex-column justify-content-center"
                    style={{ minHeight: '74px' }}
                >
                    <div className="d-flex align-items-center justify-content-center gap-1 text-success fs-11 text-uppercase fw-semibold mb-0.5">
                        <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-14" />
                        Active
                    </div>
                    <div className="fs-18 fw-bold text-success font-monospace">
                        {activeStructures}
                    </div>
                </div>
            </Col>

            {/* 3. Inactive Structures */}
            <Col xs={6} sm={4} md={2}>
                <div
                    className="py-2 px-2 rounded border bg-danger-subtle text-center h-100 d-flex flex-column justify-content-center"
                    style={{ minHeight: '74px' }}
                >
                    <div className="d-flex align-items-center justify-content-center gap-1 text-danger fs-11 text-uppercase fw-semibold mb-0.5">
                        <IconifyIcon icon="solar:close-circle-broken" className="text-danger fs-14" />
                        Inactive
                    </div>
                    <div className="fs-18 fw-bold text-danger font-monospace">
                        {inactiveStructures}
                    </div>
                </div>
            </Col>

            {/* 4. Total Covered Employees */}
            <Col xs={6} sm={4} md={2}>
                <div
                    className="py-2 px-2 rounded border bg-warning-subtle text-center h-100 d-flex flex-column justify-content-center"
                    style={{ minHeight: '74px' }}
                >
                    <div className="d-flex align-items-center justify-content-center gap-1 text-warning-emphasis fs-11 text-uppercase fw-semibold mb-0.5">
                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="text-warning fs-14" />
                        Employees
                    </div>
                    <div className="fs-18 fw-bold text-warning-emphasis font-monospace">
                        {totalEmployees}
                    </div>
                </div>
            </Col>

            {/* 5. Average Gross Salary */}
            <Col xs={12} sm={6} md={2}>
                <div
                    className="py-2 px-2 rounded border bg-info-subtle text-center h-100 d-flex flex-column justify-content-center"
                    style={{ minHeight: '74px' }}
                >
                    <div className="d-flex align-items-center justify-content-center gap-1 text-info fs-11 text-uppercase fw-semibold mb-0.5">
                        <IconifyIcon icon="solar:wallet-money-broken" className="text-info fs-14" />
                        Avg Gross Salary
                    </div>
                    <div className="fs-15 fw-bold text-info font-monospace text-truncate" title={formatCurrency(avgGross)}>
                        {formatCurrency(avgGross)}
                    </div>
                </div>
            </Col>

            {/* 6. Average Net Salary */}
            <Col xs={12} sm={6} md={2}>
                <div
                    className="py-2 px-2 rounded border bg-primary-subtle text-center h-100 d-flex flex-column justify-content-center"
                    style={{ minHeight: '74px' }}
                >
                    <div className="d-flex align-items-center justify-content-center gap-1 text-primary fs-11 text-uppercase fw-semibold mb-0.5">
                        <IconifyIcon icon="solar:card-2-broken" className="text-primary fs-14" />
                        Avg Net Salary
                    </div>
                    <div className="fs-15 fw-bold text-primary font-monospace text-truncate" title={formatCurrency(avgNet)}>
                        {formatCurrency(avgNet)}
                    </div>
                </div>
            </Col>
        </Row>
    </div>
    );
};

export default React.memo(SalaryStructureSummaryCards);
