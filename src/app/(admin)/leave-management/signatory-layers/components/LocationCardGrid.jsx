'use client';

import React, { useState, useMemo } from 'react';
import { Row, Col, Card, CardBody, Form, InputGroup, Badge, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import AppButton from '@/components/ui/AppButton';

/**
 * LocationCardGrid
 * Step 2: Displays location cards for the selected company with a single Location filter and fast instant search.
 */
const LocationCardGrid = ({
    locations = [],
    selectedLocationId = '',
    onSelectLocation,
    companyName = '',
    loading = false,
}) => {
    const [searchTerm, setSearchTerm] = useState('');

    // Filter locations locally based on search input
    const filteredLocations = useMemo(() => {
        if (!searchTerm.trim()) return locations;
        const term = searchTerm.toLowerCase();
        return locations.filter((loc) => {
            const name = (loc.name || loc.location_name || '').toLowerCase();
            const code = (loc.code || loc.location_code || '').toLowerCase();
            const id = String(loc.id || '');
            const address = (loc.address || loc.city || '').toLowerCase();
            return name.includes(term) || code.includes(term) || id.includes(term) || address.includes(term);
        });
    }, [locations, searchTerm]);

    // Format options for the dropdown
    const locationDropdownOptions = useMemo(() => {
        return locations.map((loc) => ({
            value: String(loc.id),
            label: loc.location_code ? `${loc.name} (${loc.location_code})` : loc.name,
        }));
    }, [locations]);

    return (
        <div className="signatory-location-grid-view">
            {/* Filter and Search Bar */}
            <Card className="border shadow-sm mb-4">
                <CardBody className="p-3.5">
                    <Row className="g-3 align-items-end">
                        {/* Location Filter Dropdown */}
                        <Col xs={12} md={5} lg={4}>
                            <UniversalSearchableDropdown
                                label="Filter by Location"
                                options={locationDropdownOptions}
                                value={selectedLocationId}
                                onChange={(e) => {
                                    if (e.target.value) {
                                        onSelectLocation(e.target.value);
                                    }
                                }}
                                placeholder="Select a location..."
                                clearable={false}
                                showIcon={true}
                                icon="solar:point-on-map-broken"
                            />
                        </Col>

                        {/* Search Input */}
                        <Col xs={12} md={5} lg={5}>
                            <Form.Group className="mb-0">
                                <Form.Label className="fs-12 fw-medium text-muted mb-1.5 d-flex align-items-center gap-1">
                                    <IconifyIcon icon="solar:magnifer-broken" className="text-info fs-14" />
                                    <span>Search Location Cards</span>
                                </Form.Label>
                                <InputGroup>
                                    <InputGroup.Text className="bg-light-subtle border-end-0 text-muted ps-3">
                                        <IconifyIcon icon="solar:magnifer-broken" className="fs-16" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        type="text"
                                        placeholder="Search by location name or code..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="border-start-0 ps-1"
                                    />
                                    {searchTerm && (
                                        <InputGroup.Text
                                            className="bg-light-subtle cursor-pointer pe-3 text-muted hover-text-dark"
                                            onClick={() => setSearchTerm('')}
                                            title="Clear search"
                                        >
                                            <IconifyIcon icon="solar:close-circle-bold" className="fs-15" />
                                        </InputGroup.Text>
                                    )}
                                </InputGroup>
                            </Form.Group>
                        </Col>

                        {/* Summary Counter */}
                        <Col xs={12} md={2} lg={3} className="text-md-end">
                            <div className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill bg-info bg-opacity-10 border border-info border-opacity-25 text-info">
                                <IconifyIcon icon="solar:point-on-map-broken" className="fs-15 align-middle" />
                                <span className="fs-12 fw-semibold">
                                    {filteredLocations.length} {filteredLocations.length === 1 ? 'Location' : 'Locations'}
                                </span>
                            </div>
                        </Col>
                    </Row>
                </CardBody>
            </Card>

            {/* Loading State */}
            {loading ? (
                <div className="text-center py-5 my-4">
                    <Spinner animation="border" variant="info" />
                    <p className="mt-3 text-muted fs-13 fw-medium">Loading locations for {companyName || 'selected company'}...</p>
                </div>
            ) : filteredLocations.length === 0 ? (
                /* Empty State */
                <Card className="border border-dashed text-center py-5 shadow-sm my-3">
                    <CardBody className="py-5">
                        <div className="avatar-xl bg-light rounded-circle mx-auto mb-3.5 d-flex align-items-center justify-content-center">
                            <IconifyIcon icon="solar:point-on-map-broken" className="fs-40 text-muted" />
                        </div>
                        <h5 className="fw-semibold text-dark mb-1">No Locations Found</h5>
                        <p className="text-muted fs-13 mb-4 mx-auto" style={{ maxWidth: '420px' }}>
                            {searchTerm
                                ? `No locations matched "${searchTerm}". Try adjusting your search query.`
                                : `No locations are configured for ${companyName || 'this company'}.`}
                        </p>
                        {searchTerm && (
                            <AppButton
                                variant="outline-info"
                                size="sm"
                                onClick={() => setSearchTerm('')}
                                icon="solar:restart-broken"
                                className="px-3 py-1.5 rounded-pill"
                            >
                                Reset Search
                            </AppButton>
                        )}
                    </CardBody>
                </Card>
            ) : (
                /* Location Cards Grid */
                <Row className="row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xl-4 g-3.5">
                    {filteredLocations.map((loc) => {
                        const locId = String(loc.id);
                        const isSelected = String(selectedLocationId) === locId;
                        const code = loc.location_code || loc.code || `ID #${loc.id}`;

                        return (
                            <Col key={loc.id}>
                                <Card
                                    onClick={() => onSelectLocation(locId)}
                                    className={`h-100 border transition-all cursor-pointer signatory-entity-card ${
                                        isSelected
                                            ? 'border-info shadow-sm bg-info-subtle'
                                            : 'border-light-subtle shadow-sm hover-border-info'
                                    }`}
                                    style={{
                                        transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.25s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.25s ease',
                                    }}
                                >
                                    <CardBody className="p-4 d-flex flex-column justify-content-between">
                                        <div>
                                            {/* Top Header: Icon + Code Badge */}
                                            <div className="d-flex align-items-start justify-content-between gap-2.5 mb-3.5">
                                                <div
                                                    className="avatar-md rounded-3 bg-info bg-opacity-10 text-info d-flex align-items-center justify-content-center fs-20 border border-info border-opacity-25 shadow-sm"
                                                    style={{ width: '48px', height: '48px' }}
                                                >
                                                    <IconifyIcon icon="solar:point-on-map-broken" />
                                                </div>

                                                <Badge
                                                    bg="light"
                                                    text="dark"
                                                    className="border font-monospace fs-11 px-2.5 py-1.5 rounded-2"
                                                >
                                                    {code}
                                                </Badge>
                                            </div>

                                            {/* Location Name */}
                                            <h6 className="fw-bold text-dark mb-2 fs-15 text-truncate-2" title={loc.name}>
                                                {loc.name || loc.location_name}
                                            </h6>

                                            {/* Subtitle / Meta */}
                                            <div className="text-muted fs-12 mb-3.5">
                                                {loc.address || loc.city ? (
                                                    <span className="text-truncate d-block">
                                                        <IconifyIcon icon="solar:map-point-broken" className="me-1 fs-12 text-secondary" />
                                                        {loc.address || loc.city}
                                                    </span>
                                                ) : (
                                                    <span className="text-muted fst-italic">
                                                        Click to select and view policies
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Bottom Action Footer */}
                                        <div className="pt-3 border-top d-flex align-items-center justify-content-between text-info fs-13 fw-semibold">
                                            <span>View Leave Policies</span>
                                            <div className="avatar-xs rounded-circle bg-info bg-opacity-10 d-flex align-items-center justify-content-center transition-all action-arrow-badge">
                                                <IconifyIcon icon="solar:arrow-right-broken" className="fs-14 text-info" />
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
                .signatory-entity-card {
                    min-height: 220px;
                }
                .signatory-entity-card:hover {
                    transform: translateY(-5px);
                    box-shadow: 0 12px 26px rgba(0, 0, 0, 0.1) !important;
                }
                .signatory-entity-card:hover .action-arrow-badge {
                    background-color: var(--bs-info) !important;
                    transform: translateX(4px);
                }
                .signatory-entity-card:hover .action-arrow-badge svg,
                .signatory-entity-card:hover .action-arrow-badge [data-icon] {
                    color: #ffffff !important;
                }
            `}</style>
        </div>
    );
};

export default LocationCardGrid;
