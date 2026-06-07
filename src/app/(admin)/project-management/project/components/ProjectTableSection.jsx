'use client';

import React from 'react';
import { Card, CardBody } from 'react-bootstrap';
import TableView from '@/components/TableView';
import PaginationBar from '@/components/PaginationBar';

const ProjectTableSection = ({
    company = '',
    projects = [],
    columns = [],
    actions = [],
    pagination = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 },
    tableLoading = false,
    activeFilterCount = 0,
    pageSize = 10,
    onPageSizeChange = () => {},
    onPageChange = () => {},
    onRowClick = () => {},
}) => {
    return (
        <Card className="border-0 shadow-sm animate__animated animate__fadeIn">
            <CardBody className="p-3">
                {company && !tableLoading && (
                    <div className="d-flex align-items-center justify-content-between mb-2">
                        <small className="text-muted">
                            Page <span className="fw-semibold text-dark">{pagination.currentPage}</span>
                            {' '}of <span className="fw-semibold text-dark">{pagination.totalPage}</span>
                            {' '}— <span className="fw-semibold text-dark">{pagination.totalRecords}</span>
                            {' '}total record{pagination.totalRecords !== 1 ? 's' : ''}
                        </small>
                        {activeFilterCount > 0 && (
                            <small className="text-muted fst-italic">
                                Showing <span className="fw-semibold text-dark">{projects.length}</span> filtered result{projects.length !== 1 ? 's' : ''}
                            </small>
                        )}
                    </div>
                )}

                <TableView
                    data={projects}
                    columns={columns}
                    actions={actions}
                    loading={tableLoading}
                    emptyText={
                        !company          ? 'Select a company to load projects.'         :
                        activeFilterCount ? 'No projects match the selected filters.'    :
                                           'No projects found. Create the first one.'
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

export default ProjectTableSection;
