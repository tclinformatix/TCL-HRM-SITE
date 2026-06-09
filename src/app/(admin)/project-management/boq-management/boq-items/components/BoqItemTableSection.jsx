'use client';

import React from 'react';
import { Card, CardBody, CardHeader, Form, InputGroup, Button, Badge } from 'react-bootstrap';
import TableView from '@/components/TableView';
import PaginationBar from '@/components/PaginationBar';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const BoqItemTableSection = ({
    company = '',
    displayItems = [],
    columns = [],
    actions = [],
    pagination = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 },
    tableLoading = false,
    itemLoading = false,
    searchText = '',
    onSearchChange = () => {},
    onClearSearch = () => {},
    onPageChange = () => {},
    pageSize = 10,
    onPageSizeChange = () => {},
    onRowClick = null,
}) => {
    return (
        <>
            <style>{`
                tr:hover .hover-underline {
                    text-decoration: underline !important;
                }
            `}</style>
            <Card className="mb-3 border-0 shadow-sm animate__animated animate__fadeIn">
                {/* ── Header ───────────────────────────────────── */}
                <CardHeader className="py-2 border-bottom bg-transparent">
                    <span className="fw-semibold d-flex align-items-center gap-2 text-dark">
                        <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18 text-primary" />
                        BOQ Items
                        <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                            {pagination.totalRecords}
                        </Badge>
                    </span>
                </CardHeader>

                {/* ── Body ─────────────────────────────────────── */}
                <CardBody className="p-3">
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                        {company && !tableLoading ? (
                            <small className="text-muted">
                                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                                <span className="fw-semibold text-dark">{pagination.totalPage}</span> —{' '}
                                <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                                {pagination.totalRecords !== 1 ? 's' : ''}
                            </small>
                        ) : <div />}

                        <div style={{ maxWidth: 280, width: '100%' }}>
                            <InputGroup>
                                <InputGroup.Text className="bg-light border-end-0">
                                    <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                </InputGroup.Text>
                                <Form.Control
                                    className="border-start-0 bg-light"
                                    placeholder="Search items…"
                                    value={searchText}
                                    onChange={(e) => onSearchChange(e.target.value)}
                                    disabled={!company}
                                />
                                {searchText && (
                                    <Button variant="outline-secondary" onClick={onClearSearch}>
                                        <IconifyIcon icon="solar:close-circle-broken" />
                                    </Button>
                                )}
                            </InputGroup>
                        </div>
                    </div>

                    <div className="w-100 overflow-hidden">
                        <TableView
                            data={displayItems}
                            columns={columns}
                            actions={actions}
                            loading={tableLoading || itemLoading}
                            emptyText={company ? 'No BOQ items found.' : 'Select a company to view BOQ items.'}
                            srStartsFrom={(pagination.currentPage - 1) * 10}
                            rowClassName={() => 'entity-list-row'}
                            onRowClick={onRowClick}
                        />
                    </div>

                    {company && !tableLoading && (
                        <div className="mt-3">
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

export default BoqItemTableSection;
