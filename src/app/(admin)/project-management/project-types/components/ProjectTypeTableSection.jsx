'use client';

import { Button, Card, CardBody, CardHeader, Form, InputGroup } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/TableView';
import PaginationBar from '@/components/PaginationBar';

const ProjectTypeTableSection = ({
    data = [],
    columns = [],
    actions = [],
    pagination = { currentPage: 1, totalPage: 1, totalRecords: 0 },
    tableLoading = false,
    searchText = '',
    onSearchChange = () => {},
    onClearSearch = () => {},
    pageSize = 10,
    onPageSizeChange = () => {},
    onPageChange = () => {},
    company = '',
    onRowClick = () => {},
    rowClassName = null,
    emptyAction = null,
}) => {
    return (
        <Card>
            <CardHeader className="py-2 border-bottom">
                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                    <small className="text-muted">
                        {company && !tableLoading && (
                            <>
                                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                                <span className="fw-semibold text-dark">{pagination.totalPage}</span> —{' '}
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
                                placeholder="Search by name or company..."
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

            <CardBody className="p-3">
                <TableView
                    data={data}
                    columns={columns}
                    actions={actions}
                    loading={tableLoading}
                    emptyText={
                        !company
                            ? 'Select A Company To Load Project Types.'
                            : searchText
                            ? `No project types match "${searchText}".`
                            : 'No Project Types Found. Create The First One.'
                    }
                    emptyAction={company && !tableLoading ? emptyAction : null}
                    onRowClick={onRowClick}
                    rowClassName={rowClassName}
                    srStartsFrom={(pagination.currentPage - 1) * pageSize}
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
