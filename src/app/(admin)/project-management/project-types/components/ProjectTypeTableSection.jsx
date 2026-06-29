'use client';

import React from 'react';
import { Card, CardBody, CardHeader, Form, InputGroup } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import TableView from '@/components/table/TableView';
import PaginationBar from '@/components/table/PaginationBar';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const ProjectTypeTableSection = ({
    company = '',
    projectTypes = [],
    columns = [],
    actions = [],
    pagination = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 },
    tableLoading = false,
    pageSize = 10,
    onPageSizeChange = () => {},
    onPageChange = () => {},
    onRowClick = () => {},
    searchText = '',
    onSearchChange = () => {},
    onClearSearch = () => {},
}) => {
    const isSearchActive = !!searchText;

    return (
        <Card className="border-0 shadow-sm animate__animated animate__fadeIn">
            <CardHeader className="py-2 border-bottom bg-transparent">
                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                    <small className="text-muted">
                        {company && !tableLoading && (
                            <>
                                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                                <span className="fw-semibold text-dark">{pagination.totalPage}</span> —{' '}
                                <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                                {pagination.totalRecords !== 1 ? 's' : ''}
                                {isSearchActive && (
                                    <span className="fst-italic ms-2">
                                        (showing <span className="fw-semibold text-dark">{projectTypes.length}</span> filtered result{projectTypes.length !== 1 ? 's' : ''})
                                    </span>
                                )}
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
                                placeholder="Search by name or company..."
                                value={searchText}
                                onChange={(e) => onSearchChange(e.target.value)}
                                disabled={!company}
                            />
                            {searchText && (
                                <AppButton variant="outline-secondary" onClick={onClearSearch}>
                                    <IconifyIcon icon="solar:close-circle-broken" />
                                </AppButton>
                            )}
                        </InputGroup>
                    </div>
                </div>
            </CardHeader>

            <CardBody className="p-3">
                <TableView
                    data={projectTypes}
                    columns={columns}
                    actions={actions}
                    loading={tableLoading}
                    emptyText={
                        !company      ? 'Select a company to load project types.'      :
                        isSearchActive ? `No project types match "${searchText}".`       :
                                        'No types found for this company. Create the first one.'
                    }
                    srStartsFrom={(pagination.currentPage - 1) * pageSize}
                    onRowClick={onRowClick}
                    rowClassName={() => 'entity-list-row'}
                />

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
    );
};

export default ProjectTypeTableSection;
