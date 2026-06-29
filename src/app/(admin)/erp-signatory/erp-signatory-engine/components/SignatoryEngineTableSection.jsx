"use client";

import { Card, CardBody, CardHeader } from "react-bootstrap";
import TableSearch from "@/components/table/TableSearch";
import TableView from "@/components/table/TableView";
import PaginationBar from "@/components/table/PaginationBar";

const SignatoryEngineTableSection = ({
    companyFilter = "",
    dataLoading = false,
    engineRecords = [],
    pagination = { currentPage: 1, totalPage: 1, totalRecords: 0 },
    pageSize = 20,
    onPageSizeChange = () => {},
    onPageChange = () => {},
    search = "",
    onSearchChange = () => {},
    columns = [],
    actions = [],
    onRowClick = null,
}) => {
    return (
        <Card className="border">
            <CardHeader className="py-2 border-bottom">
                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                    <small className="text-muted">
                        {companyFilter && !dataLoading && (
                            <>
                                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                                <span className="fw-semibold text-dark">{pagination.totalPage}</span> —{' '}
                                <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record{pagination.totalRecords !== 1 ? 's' : ''}
                            </>
                        )}
                    </small>
                    <TableSearch
                        value={search}
                        onChange={onSearchChange}
                        placeholder="Search by name…"
                        disabled={!companyFilter}
                        width={320}
                    />
                </div>
            </CardHeader>
            <CardBody className="p-0">
                <TableView
                    data={engineRecords}
                    columns={columns}
                    actions={actions}
                    loading={dataLoading}
                    onRowClick={onRowClick}
                    emptyText={
                        !companyFilter ?
                            `Select Company to load Data` :
                        search
                            ? `No records match "${search}".`
                            : `No engine records found. Click "Create Engine" to add one.`
                    }
                />
                {companyFilter && !dataLoading && engineRecords.length > 0 && (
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
    );
};

export default SignatoryEngineTableSection;
