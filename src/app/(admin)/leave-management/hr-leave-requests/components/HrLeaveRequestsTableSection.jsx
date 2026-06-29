'use client';

import React from 'react';
import { Card, CardBody, CardHeader, CardFooter, InputGroup, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/table/TableView';
import PaginationBar from '@/components/table/PaginationBar';

const HrLeaveRequestsTableSection = ({
    data,
    columns,
    actions,
    loading,
    company,
    currentPage,
    totalPages,
    totalCount,
    pageSize,
    onPageChange,
    onPageSizeChange,
    searchInput,
    onSearchInputChange,
    onClearSearch
}) => {
    return (
        <Card className="mt-3 border-0 shadow-sm animate__animated animate__fadeIn">
            <style>{`
                .text-underline-hover {
                    cursor: pointer !important;
                }
                .text-underline-hover:hover {
                    text-decoration: underline !important;
                    text-underline-offset: 3px;
                    color: #0b5ed7 !important;
                }
            `}</style>
            <CardHeader className="py-2 border-bottom bg-light bg-opacity-50">
                <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
                    <small className="text-muted">
                        {company && !loading && (
                            <>
                                Page <span className="fw-semibold text-dark">{currentPage}</span> of{' '}
                                <span className="fw-semibold text-dark">{totalPages}</span> —{' '}
                                <span className="fw-semibold text-dark">{totalCount}</span> total record{totalCount !== 1 ? 's' : ''}
                            </>
                        )}
                    </small>

                    <div className="d-flex align-items-center gap-3">
                        {company && (
                            <div style={{ width: 320 }}>
                                <InputGroup size="sm" className="shadow-sm">
                                    <InputGroup.Text className="bg-light border-end-0">
                                        <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        className="border-start-0 bg-light"
                                        type="text"
                                        placeholder="Search by employee name, ID..."
                                        value={searchInput}
                                        onChange={(e) => onSearchInputChange(e.target.value)}
                                        autoComplete="off"
                                    />
                                    {searchInput && (
                                        <AppButton
                                            variant="outline-secondary"
                                            className="border-start-0 bg-light"
                                            onClick={onClearSearch}
                                        >
                                            <IconifyIcon icon="solar:close-circle-broken" />
                                        </AppButton>
                                    )}
                                </InputGroup>
                            </div>
                        )}
                    </div>
                </div>
            </CardHeader>
            <CardBody className="p-0">
                <TableView
                    data={data}
                    columns={columns}
                    actions={actions}
                    loading={loading}
                    emptyText={!company ? 'Select a company to load records.' : 'No leave requests found.'}
                    srStartsFrom={((currentPage - 1) * pageSize)}
                />
            </CardBody>

            {totalCount > 0 && company && !loading && (
                <CardFooter className="d-flex justify-content-end align-items-center p-3 border-top bg-light bg-opacity-30">
                    <PaginationBar
                        info={{
                            currentPage: currentPage,
                            totalPage: totalPages,
                            previousPage: currentPage > 1,
                            nextPage: currentPage < totalPages
                        }}
                        onPage={onPageChange}
                        pageSize={pageSize}
                        onPageSizeChange={onPageSizeChange}
                    />
                </CardFooter>
            )}
        </Card>
    );
};

export default HrLeaveRequestsTableSection;
