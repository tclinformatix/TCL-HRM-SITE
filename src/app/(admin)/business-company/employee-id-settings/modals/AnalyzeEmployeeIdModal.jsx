'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Table, Badge, Form, InputGroup, Card } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { employeeIdSettingsApi, extractUtilsDropdownOptions } from '../utils/employeeIdSettingsApi';
import {
  IconifyIcon,
  AppButton,
  UniversalSearchableDropdown,
  showToast,
  AppModal,
} from '@/core';

const AnalyzeEmployeeIdModal = ({
    show,
    onHide,
    setting = null,
}) => {
    const settingId = setting?.id || null;
    const companyId = setting?.company || setting?.company_id || null;

    const [searchFilter, setSearchFilter] = useState('');

    // Specific combination analysis state
    const [specificLocId, setSpecificLocId] = useState('');
    const [specificDeptId, setSpecificDeptId] = useState('');
    const [specificResult, setSpecificResult] = useState(null);
    const [specificLoading, setSpecificLoading] = useState(false);

    const { data: analysisData = null, isFetching: loadingAnalysis, error: analysisError } = useQuery({
        queryKey: ['employee-id-settings-analyze', settingId],
        queryFn: () => employeeIdSettingsApi.analyze(settingId),
        enabled: Boolean(show && settingId),
        retry: false,
    });

    const { data: utilsRes } = useQuery({
        queryKey: ['employee-id-settings-utils', companyId],
        queryFn: () =>
            employeeIdSettingsApi.getUtils({
                company_id: companyId,
                location: 'true',
                department: 'true',
            }),
        enabled: Boolean(show && companyId),
        staleTime: 5 * 60 * 1000,
    });

    const loading = loadingAnalysis;

    const { locations, departments } = useMemo(
        () => extractUtilsDropdownOptions(utilsRes || {}),
        [utilsRes]
    );

    useEffect(() => {
        if (analysisError) {
            showToast(analysisError.message || 'Failed to analyze employee IDs.', 'danger');
        }
    }, [analysisError]);

    useEffect(() => {
        if (!show) return;
        setSearchFilter('');
        setSpecificLocId('');
        setSpecificDeptId('');
        setSpecificResult(null);
    }, [show, settingId]);

    useEffect(() => {
        if (show && locations.length > 0) {
            setSpecificLocId((prev) => prev || locations[0].value);
        }
    }, [show, locations]);

    const handleAnalyzeSpecific = async () => {
        if (!specificLocId) {
            showToast('Please select a location.', 'warning');
            return;
        }
        setSpecificLoading(true);
        try {
            const res = await employeeIdSettingsApi.analyzeSpecific({
                location_id: specificLocId,
                department_id: specificDeptId || undefined,
            });
            setSpecificResult(res?.analysis || res?.data || res);
        } catch (err) {
            showToast(err.message || 'Failed to analyze specific combination.', 'danger');
        } finally {
            setSpecificLoading(false);
        }
    };

    const combinationsList = useMemo(() => {
        return analysisData?.analysis_results || [];
    }, [analysisData]);

    const filteredCombinations = useMemo(() => {
        if (!searchFilter.trim()) return combinationsList;
        const q = searchFilter.toLowerCase();
        return combinationsList.filter(
            (c) =>
                (c.location && String(c.location).toLowerCase().includes(q)) ||
                (c.department && String(c.department).toLowerCase().includes(q)) ||
                (c.expected_prefix && String(c.expected_prefix).toLowerCase().includes(q))
        );
    }, [combinationsList, searchFilter]);

    const statsSummary = useMemo(() => {
        const totalCombos = combinationsList.length;
        const totalAssigned = combinationsList.reduce((acc, c) => acc + (c.matching_count || 0), 0);
        const maxSeq = combinationsList.reduce((acc, c) => Math.max(acc, c.max_number || 0), 0);
        return { totalCombos, totalAssigned, maxSeq };
    }, [combinationsList]);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Employee ID Sequence & Combination Analysis"
            size="xl"
            showSubmit={false}
            cancelLabel="Close"
            loading={loading}
            loadingMessage="Analyzing existing employee IDs across branches..."
        >
            <Row className="g-3">
                {/* 1. Header Context & KPI Tiles */}
                <Col md={12}>
                    <div className="p-2 rounded bg-body-tertiary border d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                        <div>
                            <span className="text-muted fs-11 d-block">Company Analyzed</span>
                            <span className="fw-semibold text-body-emphasis fs-14">
                                {setting?.company_name || analysisData?.company_name || '—'}
                            </span>
                        </div>
                        <Badge bg="primary-subtle" className="text-primary border border-primary-subtle font-monospace fs-11 px-2 py-1">
                            Format: {setting?.id_format || '—'}
                        </Badge>
                    </div>

                    <Row className="g-2">
                        <Col sm={4}>
                            <div className="p-3 rounded border bg-body d-flex align-items-center gap-3">
                                <div className="avatar-sm rounded bg-primary-subtle text-primary d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:branching-paths-down-broken" className="fs-20" />
                                </div>
                                <div>
                                    <span className="text-muted fs-11 d-block">Active Combinations</span>
                                    <span className="fs-18 fw-bold text-body-emphasis">{statsSummary.totalCombos}</span>
                                </div>
                            </div>
                        </Col>
                        <Col sm={4}>
                            <div className="p-3 rounded border bg-body d-flex align-items-center gap-3">
                                <div className="avatar-sm rounded bg-success-subtle text-success d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-20" />
                                </div>
                                <div>
                                    <span className="text-muted fs-11 d-block">Total Matching Employees</span>
                                    <span className="fs-18 fw-bold text-success">{statsSummary.totalAssigned}</span>
                                </div>
                            </div>
                        </Col>
                        <Col sm={4}>
                            <div className="p-3 rounded border bg-body d-flex align-items-center gap-3">
                                <div className="avatar-sm rounded bg-warning-subtle text-warning d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:sort-from-bottom-to-top-broken" className="fs-20" />
                                </div>
                                <div>
                                    <span className="text-muted fs-11 d-block">Highest Sequence Found</span>
                                    <span className="fs-18 fw-bold text-warning font-monospace">#{statsSummary.maxSeq}</span>
                                </div>
                            </div>
                        </Col>
                    </Row>
                </Col>

                {/* 2. Combinations Breakdown Table */}
                <Col md={12}>
                    <div className="border rounded-3 overflow-hidden bg-body">
                        <div className="p-3 border-bottom bg-body-tertiary d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <div className="fw-semibold text-body-emphasis fs-13 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:list-check-bold" className="text-primary fs-16" />
                                Branch & Department Prefix Combinations ({filteredCombinations.length})
                            </div>
                            <div style={{ width: '240px' }}>
                                <InputGroup size="sm">
                                    <InputGroup.Text className="bg-body border-end-0">
                                        <IconifyIcon icon="solar:magnifer-linear" className="text-muted fs-14" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        type="text"
                                        placeholder="Filter branch or prefix..."
                                        value={searchFilter}
                                        onChange={(e) => setSearchFilter(e.target.value)}
                                        className="border-start-0 fs-12"
                                    />
                                </InputGroup>
                            </div>
                        </div>

                        <div className="table-responsive" style={{ maxHeight: '300px' }}>
                            <Table hover className="table-centered table-nowrap mb-0 fs-12">
                                <thead className="bg-body-tertiary sticky-top">
                                    <tr>
                                        <th>Location / Branch</th>
                                        <th>Department</th>
                                        <th>Expected Prefix</th>
                                        <th className="text-center">Matching Count</th>
                                        <th className="text-center">Highest Sequence</th>
                                        <th className="text-center">Next Sequence</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredCombinations.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="text-center py-4 text-muted">
                                                No combinations match the filter.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredCombinations.map((row, idx) => (
                                            <tr key={idx}>
                                                <td className="fw-semibold text-body-emphasis">{row.location || '—'}</td>
                                                <td className="text-muted">{row.department || '—'}</td>
                                                <td>
                                                    <span className="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace fs-11 px-2 py-1">
                                                        {row.expected_prefix || '—'}
                                                    </span>
                                                </td>
                                                <td className="text-center">
                                                    <Badge bg={row.matching_count > 0 ? 'success-subtle' : 'light'} className={row.matching_count > 0 ? 'text-success' : 'text-muted'}>
                                                        {row.matching_count ?? 0}
                                                    </Badge>
                                                </td>
                                                <td className="text-center font-monospace">
                                                    #{row.max_number ?? 0}
                                                </td>
                                                <td className="text-center">
                                                    <span className="badge bg-info-subtle text-info border border-info-subtle font-monospace fs-11 px-2 py-1">
                                                        #{row.next_number ?? 1}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </Table>
                        </div>
                    </div>
                </Col>

                {/* 3. Deep Dive for Specific Combination */}
                <Col md={12}>
                    <div className="p-3 rounded-3 border bg-body-tertiary">
                        <div className="fw-semibold text-body-emphasis fs-13 mb-2 d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:tuning-square-2-bold" className="text-primary fs-16" />
                            Deep Dive: Analyze Specific Branch Combination
                        </div>
                        <Row className="g-2 align-items-end">
                            <Col md={5} sm={6}>
                                <UniversalSearchableDropdown
                                    label="Select Branch / Location"
                                    options={locations}
                                    value={specificLocId}
                                    onChange={(e) => setSpecificLocId(e.target.value)}
                                    placeholder="Select Location"
                                    showIcon={false}
                                />
                            </Col>
                            <Col md={5} sm={6}>
                                <UniversalSearchableDropdown
                                    label="Select Department (Optional)"
                                    options={departments}
                                    value={specificDeptId}
                                    onChange={(e) => setSpecificDeptId(e.target.value)}
                                    placeholder="Select Department"
                                    showIcon={false}
                                />
                            </Col>
                            <Col md={2} sm={12}>
                                <AppButton
                                    variant="outline-primary"
                                    className="w-100"
                                    onClick={handleAnalyzeSpecific}
                                    loading={specificLoading}
                                    disabled={!specificLocId || specificLoading}
                                    icon="solar:chart-2-linear"
                                >
                                    Analyze
                                </AppButton>
                            </Col>
                        </Row>

                        {specificResult && (
                            <div className="mt-3 p-3 rounded bg-body border shadow-sm">
                                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                                    <div>
                                        <span className="text-muted fs-11 d-block">Expected Pattern Prefix</span>
                                        <span className="font-monospace fw-bold text-primary fs-14">
                                            {specificResult.expected_prefix || '—'}
                                        </span>
                                    </div>
                                    <div className="d-flex flex-wrap align-items-center gap-3">
                                        <div className="text-center px-2 border-end">
                                            <span className="text-muted fs-11 d-block">Highest Sequence</span>
                                            <span className="font-monospace fw-bold text-body-emphasis fs-14">
                                                #{specificResult.max_number ?? specificResult.highest_sequence ?? 0}
                                            </span>
                                        </div>
                                        <div className="text-center px-2 border-end">
                                            <span className="text-muted fs-11 d-block">Next Sequence</span>
                                            <span className="badge bg-info-subtle text-info border border-info-subtle font-monospace fs-12 px-2 py-1">
                                                #{specificResult.next_number ?? specificResult.next_sequence ?? 1}
                                            </span>
                                        </div>
                                        <div className="text-center px-2">
                                            <span className="text-muted fs-11 d-block">Matching Profiles</span>
                                            <span className="badge bg-success-subtle text-success border border-success-subtle font-monospace fs-12 px-2 py-1">
                                                {specificResult.matching_count ?? 0} Employees
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </Col>
            </Row>
        </AppModal>
    );
};

export default AnalyzeEmployeeIdModal;
