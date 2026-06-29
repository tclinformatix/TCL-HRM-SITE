"use client";

import { Card, CardBody, CardHeader } from "react-bootstrap";
import TableSearch from "@/components/table/TableSearch";
import TableView from "@/components/table/TableView";
import PaginationBar from "@/components/table/PaginationBar";

const SignatoryLayerTableSection = ({
    selectedCompany = null,
    selectedEngine = null,
    dataLoading = false,
    layers = [],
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
                        {selectedEngine && !dataLoading && (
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
                        placeholder="Search By Layers…"
                        disabled={!selectedEngine}
                        width={320}
                    />
                </div>
            </CardHeader>
            <CardBody className="p-0">
                <TableView
                    data={layers}
                    columns={columns}
                    actions={actions}
                    loading={dataLoading}
                    onRowClick={onRowClick}
                    emptyText={
                        !selectedCompany ? "← Start by selecting a Company above."
                        : !selectedEngine ? "← Now select an Engine to load its layers."
                        : `No layers yet for "${selectedEngine.name}". Click "Create Layer" to add the first one.`
                    }
                />
                {selectedEngine && !dataLoading && layers.length > 0 && (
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

export default SignatoryLayerTableSection;
