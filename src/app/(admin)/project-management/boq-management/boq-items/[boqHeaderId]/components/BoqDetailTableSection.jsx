'use client';

import React from 'react';
import { Button, Card, CardBody, CardHeader, Form, InputGroup, Badge } from 'react-bootstrap';
import TableView from '@/components/TableView';
import PaginationBar from '@/components/PaginationBar';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const BoqDetailTableSection = ({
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
    totalRecords = 0,
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick = () => {},
    onHistoryClick = () => {},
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
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                        <span className="fw-semibold d-flex align-items-center gap-2 text-dark">
                            <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18 text-primary" />
                            BOQ Items
                            <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                                {totalRecords}
                            </Badge>
                        </span>

                        <div className="d-flex gap-2">
                            {canCreate && (
                                <Button variant="primary" size="sm" onClick={onCreateClick} disabled={itemLoading}>
                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Add BOQ Item
                                </Button>
                            )}
                            {canAuditViewModel && (
                                <Button variant="secondary" size="sm" onClick={onHistoryClick}>
                                    <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
                                </Button>
                            )}
                        </div>
                    </div>
                </CardHeader>

                {/* ── Pagination info + search ──────────────────── */}
                <CardBody className="p-3">
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                        {!tableLoading ? (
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
                            emptyText="No BOQ items found. Add the first item."
                            srStartsFrom={(pagination.currentPage - 1) * 10}
                            rowClassName={() => 'entity-list-row'}
                            onRowClick={onRowClick}
                        />
                    </div>

                    {!tableLoading && (
                        <div className="mt-3">
                            <PaginationBar
                                info={pagination}
                                onPage={onPageChange}
                            />
                        </div>
                    )}
                </CardBody>
            </Card>
        </>
    );
};

export default BoqDetailTableSection;
