'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Row, Col, Table, Form, InputGroup, Spinner, Alert } from 'react-bootstrap';
import { AppModal, IconifyIcon, formatCurrency, showToast } from '@/core';
import { salaryStructureApi } from '../utils/salaryStructureApi';

const SalaryBreakdownModal = ({
    show,
    onHide,
    structureId,
    initialStructure = null,
}) => {
    const [loading, setLoading] = useState(false);
    const [breakdownData, setBreakdownData] = useState(null);
    const [customBaseSalary, setCustomBaseSalary] = useState('');
    const [customHourlyRate, setCustomHourlyRate] = useState('');
    const requestIdRef = useRef(0);
    const activeSessionRef = useRef('');

    const sessionKey = show && structureId ? String(structureId) : '';
    activeSessionRef.current = sessionKey;

    const fetchBreakdown = useCallback(
        async (customParams = {}) => {
            if (!show || !structureId) return;
            const requestSession = String(structureId);
            const requestId = ++requestIdRef.current;
            const isCurrent = () =>
                requestIdRef.current === requestId && activeSessionRef.current === requestSession;

            setLoading(true);
            try {
                const res = await salaryStructureApi.getBreakdown(structureId, customParams);
                if (!isCurrent()) return;
                setBreakdownData(res);
            } catch (err) {
                if (!isCurrent()) return;
                setBreakdownData(null);
                showToast(err.message || 'Failed to calculate salary breakdown.', 'danger');
            } finally {
                if (isCurrent()) {
                    setLoading(false);
                }
            }
        },
        [show, structureId]
    );

    useEffect(() => {
        if (show && structureId) {
            setBreakdownData(null);
            setCustomBaseSalary(initialStructure?.base_salary || '');
            setCustomHourlyRate(initialStructure?.hourly_rate || '');
            fetchBreakdown();
        } else {
            requestIdRef.current += 1;
            setBreakdownData(null);
            setLoading(false);
        }
        return () => {
            requestIdRef.current += 1;
        };
    }, [show, structureId, initialStructure, fetchBreakdown]);

    const handleApplySimulation = (e) => {
        if (e?.preventDefault) e.preventDefault();
        const params = {};
        if (customBaseSalary && !isNaN(Number(customBaseSalary))) {
            params.base_salary = String(Number(customBaseSalary));
        }
        if (customHourlyRate && !isNaN(Number(customHourlyRate))) {
            params.hourly_rate = String(Number(customHourlyRate));
        }
        fetchBreakdown(params);
    };

    const handleResetSimulation = () => {
        setCustomBaseSalary(initialStructure?.base_salary || '');
        setCustomHourlyRate(initialStructure?.hourly_rate || '');
        fetchBreakdown();
    };

    const bData = breakdownData?.breakdown || {};
    const allowances = Array.isArray(bData.allowances) ? bData.allowances : [];
    const deductions = Array.isArray(bData.deductions) ? bData.deductions : [];
    const totals = bData.totals || {};
    const isHourly = bData.salary_type === 'HOURLY';

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Salary Breakdown & Simulation: ${
                breakdownData?.structure_name || initialStructure?.structure_name || ''
            }`}
            size="xl"
            cancelLabel="Close"
            submitLabel="Refresh Breakdown"
            submitIcon="solar:refresh-broken"
            submitVariant="outline-primary"
            onSubmit={() => fetchBreakdown()}
            submitting={loading}
        >
            {/* Top Interactive Simulation Bar */}
            <div className="bg-body-tertiary p-3 rounded border mb-3">
                <Row className="g-2 align-items-end">
                    <Col xs={12} sm={6} md={3}>
                        <Form.Label className="fs-11 fw-medium text-muted mb-1 d-flex align-items-center gap-1" style={{ minHeight: '17px' }}>
                            <IconifyIcon icon="solar:calculator-minimalistic-broken" className="text-primary fs-14" />
                            Calculation Base
                        </Form.Label>
                        <div
                            className="form-control form-control-sm bg-body d-flex align-items-center justify-content-between"
                            style={{ height: '31px' }}
                        >
                            <span className="badge bg-primary-subtle text-primary border border-primary-subtle fs-10 px-2 py-0.5 text-uppercase">
                                {breakdownData?.calculation_base || 'structure'}
                            </span>
                            <span className="text-muted fs-11 text-truncate ms-1" title={breakdownData?.company_name}>
                                {breakdownData?.company_name || ''}
                            </span>
                        </div>
                    </Col>

                    <Col xs={12} sm={6} md={3}>
                        <Form.Label className="fs-11 fw-medium text-muted mb-1 d-block" style={{ minHeight: '17px' }}>
                            Simulate Base Salary
                        </Form.Label>
                        <InputGroup size="sm" style={{ height: '31px' }}>
                            <InputGroup.Text className="text-muted" style={{ height: '31px' }}>৳</InputGroup.Text>
                            <Form.Control
                                type="number"
                                placeholder="0.00"
                                value={customBaseSalary}
                                onChange={(e) => setCustomBaseSalary(e.target.value)}
                                disabled={loading}
                                style={{ height: '31px' }}
                            />
                        </InputGroup>
                    </Col>

                    <Col xs={12} sm={6} md={3}>
                        <Form.Label className="fs-11 fw-medium text-muted mb-1 d-block" style={{ minHeight: '17px' }}>
                            Simulate Hourly Rate
                        </Form.Label>
                        <InputGroup size="sm" style={{ height: '31px' }}>
                            <InputGroup.Text className="text-muted" style={{ height: '31px' }}>৳</InputGroup.Text>
                            <Form.Control
                                type="number"
                                placeholder="0.00"
                                value={customHourlyRate}
                                onChange={(e) => setCustomHourlyRate(e.target.value)}
                                disabled={loading}
                                style={{ height: '31px' }}
                            />
                        </InputGroup>
                    </Col>

                    <Col xs={12} sm={6} md={3}>
                        <Form.Label className="fs-11 fw-medium text-muted mb-1 d-block opacity-0" style={{ minHeight: '17px' }}>
                            Action
                        </Form.Label>
                        <div className="d-flex align-items-center gap-1" style={{ height: '31px' }}>
                            <button
                                type="button"
                                className="btn btn-sm btn-primary flex-fill d-flex align-items-center justify-content-center gap-1 h-100"
                                onClick={handleApplySimulation}
                                disabled={loading}
                            >
                                <IconifyIcon icon="solar:play-circle-broken" className="fs-14" />
                                <span>Simulate</span>
                            </button>
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary d-flex align-items-center justify-content-center h-100 px-2"
                                onClick={handleResetSimulation}
                                disabled={loading}
                                title="Reset to structure standard"
                                style={{ width: '31px' }}
                            >
                                <IconifyIcon icon="solar:restart-broken" className="fs-14" />
                            </button>
                        </div>
                    </Col>
                </Row>
            </div>

            {loading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" className="mb-2" />
                    <div className="fs-13 text-muted">Computing salary structure financial breakdown...</div>
                </div>
            ) : breakdownData ? (
                <>
                    {/* Key Metrics Strip */}
                    <Row className="g-3 mb-3">
                        <Col xs={6} md={3}>
                            <div className="p-3 rounded border bg-body-tertiary text-center h-100 d-flex flex-column justify-content-center">
                                <div className="text-muted fs-11 text-uppercase fw-semibold mb-1">
                                    {isHourly ? 'Hourly Rate' : 'Monthly Base Salary'}
                                </div>
                                <div className="fs-16 fw-bold text-body-emphasis font-monospace">
                                    {formatCurrency(isHourly ? bData.hourly_rate : bData.monthly_salary || bData.base_salary)}
                                    {isHourly && <span className="fs-11 text-muted fw-normal"> / hr</span>}
                                </div>
                            </div>
                        </Col>

                        <Col xs={6} md={3}>
                            <div className="p-3 rounded border bg-success-subtle text-center h-100 d-flex flex-column justify-content-center">
                                <div className="text-success fs-11 text-uppercase fw-semibold mb-1">
                                    Total Allowances
                                </div>
                                <div className="fs-16 fw-bold text-success font-monospace">
                                    +{formatCurrency(totals.total_allowances)}
                                </div>
                            </div>
                        </Col>

                        <Col xs={6} md={3}>
                            <div className="p-3 rounded border bg-danger-subtle text-center h-100 d-flex flex-column justify-content-center">
                                <div className="text-danger fs-11 text-uppercase fw-semibold mb-1">
                                    Total Deductions
                                </div>
                                <div className="fs-16 fw-bold text-danger font-monospace">
                                    -{formatCurrency(totals.total_deductions)}
                                </div>
                            </div>
                        </Col>

                        <Col xs={6} md={3}>
                            <div className="p-3 rounded border bg-primary-subtle text-center h-100 d-flex flex-column justify-content-center">
                                <div className="text-primary fs-11 text-uppercase fw-semibold mb-1">
                                    Estimated Net Salary
                                </div>
                                <div className="fs-16 fw-bold text-primary font-monospace">
                                    {formatCurrency(totals.net_salary)}
                                </div>
                            </div>
                        </Col>
                    </Row>

                    {/* Symmetrical Two-Column Table View: Allowances vs Deductions with locked height and aligned rows */}
                    <Row className="g-3">
                        {/* Allowances Table */}
                        <Col md={6}>
                            <div className="border rounded h-100 bg-body d-flex flex-column">
                                <div className="p-2 border-bottom bg-body-tertiary d-flex align-items-center justify-content-between">
                                    <span className="fw-semibold text-body-emphasis fs-13 d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:wallet-money-broken" className="text-success fs-16" />
                                        Earnings & Allowances ({allowances.length})
                                    </span>
                                    <span className="badge bg-success-subtle text-success border border-success-subtle fs-11">
                                        +{formatCurrency(totals.total_allowances)}
                                    </span>
                                </div>

                                <div className="table-responsive flex-grow-1">
                                    <Table hover className="table-sm fs-12 mb-0 align-middle">
                                        <thead className="bg-body-tertiary">
                                            <tr>
                                                <th style={{ width: '45%' }}>Component</th>
                                                <th style={{ width: '15%' }}>Type</th>
                                                <th className="text-end" style={{ width: '20%' }}>Rate</th>
                                                <th className="text-end" style={{ width: '20%' }}>Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {allowances.length > 0 ? (
                                                allowances.map((item, idx) => (
                                                    <tr key={item.type_id || idx} style={{ minHeight: '44px' }}>
                                                        <td>
                                                            <div className="fw-medium text-body-emphasis">{item.name}</div>
                                                            {item.code && (
                                                                <small className="text-muted font-monospace fs-10">
                                                                    {item.code}
                                                                </small>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <span className="badge bg-body-tertiary text-body-emphasis border fs-10 px-1 py-0.5 font-monospace">
                                                                {item.calculation_type}
                                                            </span>
                                                        </td>
                                                        <td className="text-end font-monospace text-muted">
                                                            {item.calculation_type === 'PERCENTAGE'
                                                                ? `${item.rate}%`
                                                                : formatCurrency(item.rate)}
                                                        </td>
                                                        <td className="text-end font-monospace fw-semibold text-success">
                                                            +{formatCurrency(item.amount)}
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={4} className="text-center text-muted py-4">
                                                        No allowances configured for this structure.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </Table>
                                </div>

                                <div className="p-2 border-top bg-body-tertiary mt-auto d-flex align-items-center justify-content-between">
                                    <span className="fw-semibold text-body-emphasis fs-12">
                                        Total Gross Earnings (Base + Allowances)
                                    </span>
                                    <span className="font-monospace fw-bold text-body-emphasis fs-13">
                                        {formatCurrency(totals.gross_salary)}
                                    </span>
                                </div>
                            </div>
                        </Col>

                        {/* Deductions Table */}
                        <Col md={6}>
                            <div className="border rounded h-100 bg-body d-flex flex-column">
                                <div className="p-2 border-bottom bg-body-tertiary d-flex align-items-center justify-content-between">
                                    <span className="fw-semibold text-body-emphasis fs-13 d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:hand-money-broken" className="text-danger fs-16" />
                                        Configured Deductions ({deductions.length})
                                    </span>
                                    <span className="badge bg-danger-subtle text-danger border border-danger-subtle fs-11">
                                        -{formatCurrency(totals.total_deductions)}
                                    </span>
                                </div>

                                <div className="table-responsive flex-grow-1">
                                    <Table hover className="table-sm fs-12 mb-0 align-middle">
                                        <thead className="bg-body-tertiary">
                                            <tr>
                                                <th style={{ width: '45%' }}>Component</th>
                                                <th style={{ width: '15%' }}>Category</th>
                                                <th className="text-end" style={{ width: '20%' }}>Rate</th>
                                                <th className="text-end" style={{ width: '20%' }}>Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {deductions.length > 0 ? (
                                                deductions.map((item, idx) => (
                                                    <tr key={item.type_id || idx} style={{ minHeight: '44px' }}>
                                                        <td>
                                                            <div className="fw-medium text-body-emphasis">{item.name}</div>
                                                            {item.code && (
                                                                <small className="text-muted font-monospace fs-10">
                                                                    {item.code}
                                                                </small>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle fs-10 px-1 py-0.5">
                                                                {item.category || item.calculation_type}
                                                            </span>
                                                        </td>
                                                        <td className="text-end font-monospace text-muted">
                                                            {item.calculation_type === 'PERCENTAGE'
                                                                ? `${item.rate}%`
                                                                : formatCurrency(item.rate)}
                                                        </td>
                                                        <td className="text-end font-monospace fw-semibold text-danger">
                                                            -{formatCurrency(item.amount)}
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={4} className="text-center text-muted py-4">
                                                        No deductions configured for this structure.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </Table>
                                </div>

                                <div className="p-2 border-top bg-body-tertiary mt-auto d-flex align-items-center justify-content-between">
                                    <span className="fw-semibold text-body-emphasis fs-12">
                                        Net Take-Home Pay (Gross - Deductions)
                                    </span>
                                    <span className="font-monospace fw-bold text-primary fs-13">
                                        {formatCurrency(totals.net_salary)}
                                    </span>
                                </div>
                            </div>
                        </Col>
                    </Row>
                </>
            ) : (
                <Alert variant="warning" className="text-center my-3 py-3">
                    <IconifyIcon icon="solar:danger-circle-broken" className="fs-24 mb-1 d-block mx-auto" />
                    Unable to fetch salary structure financial breakdown.
                </Alert>
            )}
        </AppModal>
    );
};

export default SalaryBreakdownModal;
