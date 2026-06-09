'use client';

import React from 'react';
import { Card, CardBody, CardHeader, Form, InputGroup, Button } from 'react-bootstrap';
import TableView from '@/components/TableView';
import PaginationBar from '@/components/PaginationBar';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const BudgetTableSection = ({
    company = '',
    displayHeaders = [],
    columns = [],
    actions = [],
    pagination = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 },
    tableLoading = false,
    searchText = '',
    onSearchChange = () => {},
    onClearSearch = () => {},
    onPageChange = () => {},
    pageSize = 20,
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
            <Card>
            {/* ── Header containing Pagination info & Search ──────────────── */}
            <CardHeader className="py-2 border-bottom">
                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                    <small className="text-muted">
                        {company && !tableLoading && (
                            <>
                                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                                <span className="fw-semibold text-dark">{pagination.totalPage}</span> -{' '}
                                <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                                {pagination.totalRecords !== 1 ? 's' : ''}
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
                                placeholder="Search by Title…"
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
            </CardHeader>

            {/* ── Body ──────────────────────────────────────── */}
            <CardBody className="p-3">
                <div className="w-100 overflow-hidden">
                    <TableView
                        data={displayHeaders}
                        columns={columns}
                        actions={actions}
                        loading={tableLoading}
                        emptyText={company ? 'No budgeting headers found.' : 'Select a company to load budgeting headers.'}
                        srStartsFrom={(pagination.currentPage - 1) * pageSize}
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

export default BudgetTableSection;
