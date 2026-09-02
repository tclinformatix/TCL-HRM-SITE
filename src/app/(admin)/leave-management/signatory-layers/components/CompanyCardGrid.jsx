'use client';

import React from 'react';
import { Row, Col, Card, CardBody, Badge, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import CompanyFilter from '@/components/ui/CompanyFilter';
import InfoAlert from '@/components/ui/InfoAlert';

/**
 * CompanyCardGrid
 * Step 1: Displays company cards in a responsive grid layout using the standard CompanyFilter component.
 */
const CompanyCardGrid = ({
    companies = [],
    selectedCompanyId = '',
    onSelectCompany,
    loading = false,
}) => {
    const getCompanyInitials = (name = '') => {
        if (!name) return 'CO';
        const parts = name.trim().split(/\s+/);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[1][0]).toUpperCase();
        }
        return name.slice(0, 2).toUpperCase();
    };

    return (
        <div className="signatory-company-grid-view">
            {/* Context Info Guide */}
            <InfoAlert variant="light" className="border shadow-none mb-3.5" icon="solar:info-circle-broken">
                Select a <strong>Company</strong> from the dropdown or click a card below to explore its locations and leave approval policies.
            </InfoAlert>

            {/* Filter Toolbar */}
            <Card className="border shadow-sm mb-4">
                <CardBody className="p-3.5">
                    <Row className="g-3 align-items-end justify-content-between">
                        {/* Standard Company Filter */}
                        <Col xs={12} md={6} lg={5}>
                            <CompanyFilter
                                options={companies}
                                value={selectedCompanyId}
                                onChange={(e) => {
                                    if (e.target.value) {
                                        onSelectCompany(e.target.value);
                                    }
                                }}
                                valueKey="id"
                                labelKey="name"
                                placeholder="Select Company"
                                isClearable={false}
                                required={false}
                                disableWhenSingle={false}
                            />
                        </Col>

                        {/* Summary Counter */}
                        <Col xs={12} md={4} lg={3} className="text-md-end">
                            <div className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-25 text-primary">
                                <IconifyIcon icon="solar:buildings-2-broken" className="fs-15 align-middle" />
                                <span className="fs-12 fw-semibold">
                                    {companies.length} {companies.length === 1 ? 'Company' : 'Companies'}
                                </span>
                            </div>
                        </Col>
                    </Row>
                </CardBody>
            </Card>

            {/* Loading State */}
            {loading ? (
                <div className="text-center py-5 my-4">
                    <Spinner animation="border" variant="primary" />
                    <p className="mt-3 text-muted fs-13 fw-medium">Loading companies...</p>
                </div>
            ) : companies.length === 0 ? (
                /* Empty State */
                <Card className="border border-dashed text-center py-5 shadow-sm my-3">
                    <CardBody className="py-5">
                        <div className="avatar-xl bg-light rounded-circle mx-auto mb-3.5 d-flex align-items-center justify-content-center">
                            <IconifyIcon icon="solar:buildings-3-broken" className="fs-40 text-muted" />
                        </div>
                        <h5 className="fw-semibold text-dark mb-1">No Companies Found</h5>
                        <p className="text-muted fs-13 mb-0 mx-auto" style={{ maxWidth: '420px' }}>
                            No companies are available to configure signatory layers.
                        </p>
                    </CardBody>
                </Card>
            ) : (
                /* Company Cards Grid with generous row & column gaps */
                <Row className="row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xl-4 gx-3.5 gy-4">
                    {companies.map((company) => {
                        const compId = String(company.id);
                        const initials = getCompanyInitials(company.name || company.company_name);
                        const isSelected = String(selectedCompanyId) === compId;
                        const code = company.short_name || company.code || company.company_code || `ID #${company.id}`;

                        return (
                            <Col key={company.id}>
                                <Card
                                    onClick={() => onSelectCompany(compId)}
                                    className={`h-100 border transition-all cursor-pointer signatory-entity-card ${
                                        isSelected
                                            ? 'border-primary shadow-sm bg-primary-subtle'
                                            : 'border-light-subtle shadow-sm hover-border-primary'
                                    }`}
                                    style={{
                                        transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.25s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.25s ease',
                                    }}
                                >
                                    <CardBody className="p-3.5 d-flex flex-column justify-content-between">
                                        <div>
                                            {/* Top Header: Avatar Initials + Code Badge */}
                                            <div className="d-flex align-items-start justify-content-between gap-2.5 mb-3">
                                                <div
                                                    className="avatar-md rounded-3 bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center fw-bold fs-15 border border-primary border-opacity-25 shadow-sm"
                                                    style={{ width: '44px', height: '44px' }}
                                                >
                                                    {initials}
                                                </div>

                                                <Badge
                                                    bg="light"
                                                    text="dark"
                                                    className="border font-monospace fs-11 px-2.5 py-1.5 rounded-2"
                                                >
                                                    {code}
                                                </Badge>
                                            </div>

                                            {/* Company Name */}
                                            <h6 className="fw-bold text-dark mb-1 fs-15 text-truncate-2" title={company.name || company.company_name}>
                                                {company.name || company.company_name}
                                            </h6>

                                            {/* Subtitle / Contact Info (if present) */}
                                            {(company.email || company.phone) && (
                                                <div className="text-muted fs-12 mt-1">
                                                    <span className="text-truncate d-block">
                                                        {company.email || company.phone}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Bottom Action Footer */}
                                        <div className="pt-3 mt-3 border-top d-flex align-items-center justify-content-between text-primary fs-13 fw-semibold">
                                            <span>View Locations</span>
                                            <div className="avatar-xs rounded-circle bg-primary bg-opacity-10 d-flex align-items-center justify-content-center transition-all action-arrow-badge">
                                                <IconifyIcon icon="solar:arrow-right-broken" className="fs-14 text-primary" />
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>
                        );
                    })}
                </Row>
            )}

            <style jsx global>{`
                .signatory-entity-card:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12) !important;
                    border-color: rgba(var(--bs-primary-rgb), 0.4) !important;
                }
                .signatory-entity-card:hover .action-arrow-badge {
                    background-color: rgba(var(--bs-primary-rgb), 0.22) !important;
                    transform: translateX(4px);
                }
                .text-truncate-2 {
                    display: -webkit-box;
                    -webkit-line-clamp: 2;
                    -webkit-box-orient: vertical;
                    overflow: hidden;
                }
            `}</style>
        </div>
    );
};

export default CompanyCardGrid;
