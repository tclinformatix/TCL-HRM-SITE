'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Card, Row, Col, Badge, Spinner, Alert, ProgressBar } from 'react-bootstrap';
import Link from 'next/link';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { companyRelationshipApi } from '../utils/companyRelationshipApi';

export default function CompanyRelationshipHierarchyTree({
    companyId,
    companies = [],
    onSelectCompany = () => {},
}) {
    const [hierarchyData, setHierarchyData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [activeCompanyId, setActiveCompanyId] = useState(companyId);

    // Sync activeCompanyId with incoming companyId prop
    useEffect(() => {
        if (companyId && companyId !== 'global') {
            setActiveCompanyId(companyId);
        } else if (companies.length > 0 && (!activeCompanyId || activeCompanyId === 'global')) {
            setActiveCompanyId(String(companies[0]?.id));
        }
    }, [companyId, companies, activeCompanyId]);

    const fetchHierarchy = useCallback(async (targetId) => {
        if (!targetId || targetId === 'global') return;
        setLoading(true);
        setError(null);
        try {
            const data = await companyRelationshipApi.getHierarchy(targetId);
            setHierarchyData(data);
        } catch (err) {
            console.error('Failed to load corporate hierarchy:', err);
            setError(err.message || 'Failed to load corporate hierarchy tree.');
            setHierarchyData(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (activeCompanyId && activeCompanyId !== 'global') {
            fetchHierarchy(activeCompanyId);
        }
    }, [activeCompanyId, fetchHierarchy]);

    const handleNodeClick = (nodeCompanyId) => {
        if (!nodeCompanyId) return;
        setActiveCompanyId(String(nodeCompanyId));
        onSelectCompany(String(nodeCompanyId));
    };

    const companyDropdownOptions = companies.map((c) => ({
        value: String(c.id),
        label: c.name || c.company_name,
    }));

    const rootCompany = hierarchyData?.company || {};
    const parents = Array.isArray(hierarchyData?.parent_companies) ? hierarchyData.parent_companies : [];
    const subsidiaries = Array.isArray(hierarchyData?.subsidiaries) ? hierarchyData.subsidiaries : [];
    const sisters = Array.isArray(hierarchyData?.sister_concerns) ? hierarchyData.sister_concerns : [];

    return (
        <div className="corporate-hierarchy-tree-container">
            {/* Header / Selector Controls */}
            <Card className="border shadow-none mb-3">
                <Card.Header className="bg-body-tertiary border-bottom py-2.5 px-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
                    <div className="d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:branching-paths-down-bold-duotone" className="text-primary fs-20" />
                        <span className="fw-semibold text-body-emphasis fs-14">
                            Corporate Hierarchy & Network Visualizer
                        </span>
                    </div>

                    <div className="d-flex align-items-center gap-2" style={{ minWidth: '240px' }}>
                        <UniversalSearchableDropdown
                            className="w-100"
                            placeholder="Select Root Company..."
                            options={companyDropdownOptions}
                            value={String(activeCompanyId || '')}
                            onChange={(e) => handleNodeClick(e.target.value)}
                            showIcon={false}
                            isClearable={false}
                        />
                        <AppButton
                            variant="outline-secondary"
                            size="sm"
                            icon="solar:refresh-linear"
                            onClick={() => fetchHierarchy(activeCompanyId)}
                            disabled={loading || !activeCompanyId}
                            title="Refresh Hierarchy"
                        />
                    </div>
                </Card.Header>

                <Card.Body className="p-3">
                    {/* Quick Metric Badges */}
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                        <span className="badge bg-secondary-subtle text-body border px-2.5 py-1.5 fs-12 d-inline-flex align-items-center gap-1.5">
                            <IconifyIcon icon="solar:arrow-up-linear" className="text-secondary" />
                            Parents / Holdings: <strong className="font-monospace ms-1">{parents.length}</strong>
                        </span>
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1.5 fs-12 d-inline-flex align-items-center gap-1.5">
                            <IconifyIcon icon="solar:arrow-down-linear" className="text-primary" />
                            Subsidiaries: <strong className="font-monospace ms-1">{subsidiaries.length}</strong>
                        </span>
                        <span className="badge bg-info-subtle text-info border border-info-subtle px-2.5 py-1.5 fs-12 d-inline-flex align-items-center gap-1.5">
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="text-info" />
                            Sister Concerns: <strong className="font-monospace ms-1">{sisters.length}</strong>
                        </span>
                    </div>

                    {loading && (
                        <div className="text-center py-5">
                            <Spinner animation="border" variant="primary" size="md" className="mb-2" />
                            <div className="text-muted fs-13">Rendering corporate network hierarchy...</div>
                        </div>
                    )}

                    {error && (
                        <Alert variant="danger" className="d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 flex-shrink-0" />
                            <span>{error}</span>
                        </Alert>
                    )}

                    {!loading && !error && (!activeCompanyId || activeCompanyId === 'global') && (
                        <div className="text-center py-5 text-muted">
                            <IconifyIcon icon="solar:buildings-3-bold-duotone" className="fs-48 text-muted opacity-50 mb-2" />
                            <div className="fw-semibold fs-14">No Specific Company Selected</div>
                            <div className="fs-12">Please select a company from the dropdown above to view its corporate hierarchy tree.</div>
                        </div>
                    )}

                    {!loading && !error && activeCompanyId && activeCompanyId !== 'global' && (
                        <div className="hierarchy-tree-flow d-flex flex-column align-items-center gap-4 py-3">
                            {/* SECTION 1: UPWARD PARENT HOLDINGS */}
                            {parents.length > 0 && (
                                <div className="w-100 d-flex flex-column align-items-center gap-2">
                                    <div className="d-flex align-items-center gap-1 text-muted fs-11 text-uppercase fw-semibold tracking-wider">
                                        <IconifyIcon icon="solar:arrow-up-broken" className="text-secondary" />
                                        Parent Holdings / Controlling Entities
                                    </div>
                                    <div className="d-flex flex-wrap justify-content-center gap-3 w-100">
                                        {parents.map((p) => (
                                            <div
                                                key={p.id}
                                                className="p-3 rounded-3 border bg-body-tertiary shadow-sm text-center position-relative cursor-pointer transition-all hover-scale"
                                                style={{ minWidth: '220px', maxWidth: '300px' }}
                                                onClick={() => handleNodeClick(p.id)}
                                            >
                                                <Badge bg="secondary-subtle" className="text-body border mb-1.5 fs-10">
                                                    Parent Holding
                                                </Badge>
                                                <div className="fw-bold fs-13 text-body-emphasis text-truncate mb-1" title={p.name}>
                                                    {p.name}
                                                </div>
                                                {p.ownership_percentage && (
                                                    <div className="mt-1">
                                                        <Badge bg="primary-subtle" className="text-primary font-monospace fs-11 px-2 py-0.5">
                                                            {Number(p.ownership_percentage).toFixed(2)}% Controlling Stake
                                                        </Badge>
                                                    </div>
                                                )}
                                                <div className="mt-2 pt-2 border-top border-secondary-subtle">
                                                    <Link
                                                        href={`/business-company/company/${p.id}`}
                                                        className="text-primary text-decoration-none fs-11 d-inline-flex align-items-center gap-1"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <span>View Company</span>
                                                        <IconifyIcon icon="solar:arrow-right-up-linear" className="fs-12" />
                                                    </Link>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Connector Arrow Down to Root */}
                                    <div className="d-flex flex-column align-items-center my-1 text-primary">
                                        <div className="border-start border-2 border-primary" style={{ height: '24px' }}></div>
                                        <IconifyIcon icon="solar:arrow-down-broken" className="fs-18" />
                                    </div>
                                </div>
                            )}

                            {/* SECTION 2: ROOT SELECTED COMPANY (CENTRAL FOCUS) */}
                            <div className="root-company-node w-100 d-flex justify-content-center">
                                <div
                                    className="p-3.5 rounded-3 border border-2 border-primary bg-primary-subtle shadow text-center position-relative"
                                    style={{ minWidth: '280px', maxWidth: '420px' }}
                                >
                                    <div className="d-flex align-items-center justify-content-between mb-2">
                                        <Badge bg="primary" className="text-white fs-11 px-2.5 py-1">
                                            Current Focus (Root Entity)
                                        </Badge>
                                        {rootCompany.short_name && (
                                            <Badge bg="secondary-subtle" className="text-body-emphasis font-monospace fs-11">
                                                {rootCompany.short_name}
                                            </Badge>
                                        )}
                                    </div>

                                    <div className="d-flex align-items-center justify-content-center gap-2.5 my-2">
                                        <div
                                            className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0 shadow-sm"
                                            style={{ width: '44px', height: '44px' }}
                                        >
                                            <IconifyIcon icon="solar:buildings-3-bold" className="fs-22" />
                                        </div>
                                        <div className="text-start min-w-0">
                                            <h6 className="mb-0 fw-bold text-body-emphasis fs-15 text-truncate" title={rootCompany.name}>
                                                {rootCompany.name || 'Company Name'}
                                            </h6>
                                            <small className="text-muted fs-11">Primary Organization</small>
                                        </div>
                                    </div>

                                    <div className="mt-2.5 pt-2 border-top border-primary-subtle d-flex justify-content-center gap-2">
                                        <Link
                                            href={`/business-company/company/${rootCompany.id}`}
                                            className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1 fs-11 px-2.5 py-1"
                                        >
                                            <IconifyIcon icon="solar:eye-broken" />
                                            <span>Full Company Profile</span>
                                        </Link>
                                    </div>
                                </div>
                            </div>

                            {/* LATERAL CONNECTIONS: SISTER CONCERNS */}
                            {sisters.length > 0 && (
                                <div className="w-100 d-flex flex-column align-items-center gap-2">
                                    <div className="d-flex align-items-center gap-1 text-muted fs-11 text-uppercase fw-semibold tracking-wider">
                                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="text-info" />
                                        Sister Concerns (Lateral Affiliates)
                                    </div>
                                    <div className="d-flex flex-wrap justify-content-center gap-2.5 w-100">
                                        {sisters.map((s) => (
                                            <div
                                                key={s.id}
                                                className="p-2.5 rounded-3 border bg-body-tertiary shadow-sm text-center cursor-pointer transition-all hover-scale"
                                                style={{ minWidth: '180px', maxWidth: '240px' }}
                                                onClick={() => handleNodeClick(s.id)}
                                            >
                                                <Badge bg="info-subtle" className="text-info border border-info-subtle mb-1 fs-10">
                                                    Sister Concern
                                                </Badge>
                                                <div className="fw-semibold fs-12 text-body-emphasis text-truncate" title={s.name}>
                                                    {s.name}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* SECTION 3: DOWNWARD SUBSIDIARIES */}
                            {subsidiaries.length > 0 && (
                                <div className="w-100 d-flex flex-column align-items-center gap-2">
                                    {/* Connector Arrow Down from Root */}
                                    <div className="d-flex flex-column align-items-center my-1 text-primary">
                                        <IconifyIcon icon="solar:arrow-down-broken" className="fs-18" />
                                        <div className="border-start border-2 border-primary" style={{ height: '20px' }}></div>
                                    </div>

                                    <div className="d-flex align-items-center gap-1 text-muted fs-11 text-uppercase fw-semibold tracking-wider">
                                        <IconifyIcon icon="solar:branching-paths-down-broken" className="text-primary" />
                                        Direct Subsidiaries ({subsidiaries.length})
                                    </div>

                                    <div className="d-flex flex-wrap justify-content-center gap-3 w-100">
                                        {subsidiaries.map((sub) => {
                                            const pct = sub.ownership_percentage ? Number(sub.ownership_percentage) : 0;
                                            return (
                                                <div
                                                    key={sub.id}
                                                    className="p-3 rounded-3 border bg-body-tertiary shadow-sm text-center position-relative cursor-pointer transition-all hover-scale"
                                                    style={{ minWidth: '220px', maxWidth: '300px' }}
                                                    onClick={() => handleNodeClick(sub.id)}
                                                >
                                                    <div className="d-flex align-items-center justify-content-between mb-1.5">
                                                        <Badge bg="primary-subtle" className="text-primary border border-primary-subtle fs-10">
                                                            Subsidiary
                                                        </Badge>
                                                        {pct > 50 && (
                                                            <Badge bg="success-subtle" className="text-success fs-10">
                                                                Majority
                                                            </Badge>
                                                        )}
                                                    </div>

                                                    <div className="fw-bold fs-13 text-body-emphasis text-truncate mb-2" title={sub.name}>
                                                        {sub.name}
                                                    </div>

                                                    {pct > 0 && (
                                                        <div className="mb-2">
                                                            <div className="d-flex justify-content-between fs-11 text-muted mb-1">
                                                                <span>Equity Stake</span>
                                                                <span className="font-monospace fw-semibold text-primary">{pct.toFixed(2)}%</span>
                                                            </div>
                                                            <ProgressBar now={pct} variant="primary" style={{ height: '6px' }} />
                                                        </div>
                                                    )}

                                                    <div className="mt-2 pt-2 border-top border-secondary-subtle">
                                                        <Link
                                                            href={`/business-company/company/${sub.id}`}
                                                            className="text-primary text-decoration-none fs-11 d-inline-flex align-items-center gap-1"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            <span>View Company</span>
                                                            <IconifyIcon icon="solar:arrow-right-up-linear" className="fs-12" />
                                                        </Link>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {parents.length === 0 && subsidiaries.length === 0 && sisters.length === 0 && (
                                <div className="text-center py-4 text-muted">
                                    <IconifyIcon icon="solar:info-circle-broken" className="fs-24 mb-1" />
                                    <div className="fs-13">No associated corporate relationships recorded for this company.</div>
                                </div>
                            )}
                        </div>
                    )}
                </Card.Body>
            </Card>
        </div>
    );
}
