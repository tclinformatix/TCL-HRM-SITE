'use client';

import React from 'react';
import { Card, CardBody, CardHeader, Form, InputGroup, Col, Row } from 'react-bootstrap';
import Button from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/TableView';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import PaginationBar from '@/components/PaginationBar';

const VoucherTypeTableSection = ({
    data = [],
    columns = [],
    actions = [],
    loading = false,
    searchTerm = '',
    onSearchChange = () => {},
    onClearSearch = () => {},
    uiPermissions = {},
    submitting = false,
    onAddClick = () => {},
    onHistoryClick = () => {},
    totalRecords = 0,
    companyId = '',
    companyOptions = [],
    onCompanyChange = () => {},
    pagination = { currentPage: 1, totalPage: 1, totalRecords: 0 },
    pageSize = 20,
    onPageChange = () => {},
    onPageSizeChange = () => {},
    onRowClick
}) => {
    const activeFilterCount = 0;
    const canResetFilter = searchTerm;

    return (
        <>
            {/* Filters Card */}
            <Card className="mb-3 border">
                <CardHeader className="py-2 border-bottom bg-transparent">
                    <div className="d-flex justify-content-between align-items-center">
                        <span className="fw-medium d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:filter-broken" className="fs-16 text-primary" />
                            Filters
                            {activeFilterCount > 0 && (
                                <span className="badge bg-primary rounded-pill">
                                    {activeFilterCount}
                                </span>
                            )}
                        </span>
                    </div>
                </CardHeader>
                <CardBody className="py-2">
                    <Row className="g-2 align-items-stretch">
                        {/* Company Selector */}
                        <Col xs={12} sm={6} md={4} className="d-flex">
                            <UniversalSearchableDropdown
                                className="h-100 w-100 d-flex flex-column"
                                options={companyOptions}
                                value={companyId}
                                label="Company"
                                onChange={(e) => onCompanyChange(e.target.value)}
                                placeholder="Select Company"
                                showIcon={false}
                                required
                            />
                        </Col>
                    </Row>

                    <Row className="mt-2">
                        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
                            {uiPermissions.canCreate && (
                                <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={onAddClick}
                                    disabled={submitting || !companyId}
                                    className="d-inline-flex align-items-center gap-1"
                                    style={{ height: 38 }}
                                >
                                    <IconifyIcon icon="solar:plus-broken" className="fs-16" />
                                    Create Voucher Type
                                </Button>
                            )}
                            <Button
                                variant="outline-secondary"
                                size="sm"
                                onClick={onClearSearch}
                                disabled={!canResetFilter || !companyId}
                                style={{ height: 38 }}
                                className="d-inline-flex align-items-center"
                            >
                                <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
                            </Button>
                            {uiPermissions.canAuditViewModel && (
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={onHistoryClick}
                                    disabled={submitting || !companyId}
                                    style={{ height: 38 }}
                                    className="d-inline-flex align-items-center"
                                >
                                    <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
                                </Button>
                            )}
                        </Col>
                    </Row>
                </CardBody>
            </Card>

            {/* Table Card */}
            <Card className="border">
                <CardHeader className="py-2 border-bottom bg-transparent">
                    <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                        <small className="text-muted">
                            {companyId && !loading && (
                                <>
                                    Showing <span className="fw-semibold text-dark">{data.length}</span> of{' '}
                                    <span className="fw-semibold text-dark">{totalRecords}</span> voucher types
                                </>
                            )}
                        </small>

                        <div style={{ maxWidth: 320, width: '100%' }}>
                            <InputGroup>
                                <InputGroup.Text className="bg-light border-end-0">
                                    <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                </InputGroup.Text>
                                <Form.Control
                                    className="border-start-0 bg-light"
                                    placeholder="Search by name or type..."
                                    value={searchTerm}
                                    onChange={(e) => onSearchChange(e.target.value)}
                                    disabled={!companyId}
                                />
                                {searchTerm && (
                                    <Button variant="outline-secondary" onClick={onClearSearch} disabled={!companyId}>
                                        <IconifyIcon icon="solar:close-circle-broken" />
                                    </Button>
                                )}
                            </InputGroup>
                        </div>
                    </div>
                </CardHeader>

                <CardBody className="p-0">
                    <TableView
                        data={companyId ? data : []}
                        columns={columns}
                        actions={actions}
                        loading={companyId && loading}
                        bordered
                        showSerial={false}
                        onRowClick={onRowClick}
                        emptyText={
                            !companyId
                                ? 'Please select a company to view voucher types.'
                                : searchTerm
                                ? `No voucher types match "${searchTerm}".`
                                : 'No voucher types found for this company. Create the first one.'
                        }
                        emptyAction={
                            uiPermissions.canCreate && !searchTerm && !loading && companyId
                                ? {
                                      label: 'Create First Voucher Type',
                                      icon: 'solar:plus-broken',
                                      variant: 'primary',
                                      onClick: onAddClick
                                  }
                                : null
                        }
                    />
                    {companyId && !loading && totalRecords > 0 && (
                        <div className="p-3 border-top">
                            <PaginationBar
                                info={pagination}
                                onPage={onPageChange}
                                pageSize={pageSize}
                                onPageSizeChange={onPageSizeChange}
                            />
                        </div>
                    )}
                </CardBody>
            </Card>
        </>
    );
};

export default VoucherTypeTableSection;
