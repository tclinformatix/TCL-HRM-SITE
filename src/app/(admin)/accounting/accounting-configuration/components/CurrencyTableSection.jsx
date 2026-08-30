'use client';

import React from 'react';
import { Card, CardBody, CardHeader, Form, InputGroup, Col, Row } from 'react-bootstrap';
import Button from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/table/TableView';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import PaginationBar from '@/components/table/PaginationBar';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const CurrencyTableSection = ({
    data = [],
    columns = [],
    actions = [],
    loading = false,
    searchTerm = '',
    onSearchChange = () => {},
    onClearSearch = () => {},
    can = {},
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
    onPageSizeChange = () => {}
}) => {
    const activeFilterCount = 0; // No status or other filters for currency currently
    const canResetFilter = searchTerm;

    return (
        <>
            {/* Filters and Actions */}
            <FilterContainer
                activeFilterCount={activeFilterCount}
                onClearFilters={onClearSearch}
            >
                <Row className="g-2 align-items-stretch">
                    {/* Company */}
                    <Col xs={12} sm={6} md={4} className="d-flex">
                        <CompanyFilter
                            options={companyOptions}
                            value={companyId}
                            onChange={(e) => onCompanyChange(e.target.value)}
                        />
                    </Col>
                </Row>

                <FilterActionButtons
                    showCreate={can.create}
                    onCreate={onAddClick}
                    createLabel="Add Currency"
                    createDisabled={submitting || !companyId}
                    showReset={true}
                    onReset={onClearSearch}
                    resetDisabled={!canResetFilter || !companyId}
                    showHistory={can.auditViewModel}
                    onHistory={onHistoryClick}
                    historyDisabled={submitting || !companyId}
                />
            </FilterContainer>

            {/* Table Card */}
            <Card className="border">
                <CardHeader className="py-2 border-bottom bg-transparent">
                    <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                        <small className="text-muted">
                            {companyId && !loading && (
                                <>
                                    Showing <span className="fw-semibold text-dark">{data.length}</span> of{' '}
                                    <span className="fw-semibold text-dark">{totalRecords}</span> currencies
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
                                    placeholder="Search by code, name, symbol..."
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
                        can={can}
                        loading={companyId && loading}
                        bordered
                        emptyText={
                            !companyId
                                ? 'Please select a company to view currencies.'
                                : searchTerm
                                ? `No currencies match "${searchTerm}".`
                                : 'No currencies have been configured yet.'
                        }
                        emptyAction={
                            can.create && !searchTerm && !loading && companyId
                                ? {
                                      label: 'Add First Currency',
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

export default CurrencyTableSection;
