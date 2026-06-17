"use client";

import { Card, CardBody, CardHeader } from "react-bootstrap";
import TableSearch from "@/components/TableSearch";
import TableView from "@/components/TableView";

const SignatoryLayerTableSection = ({
    selectedCompany = null,
    selectedEngine = null,
    dataLoading = false,
    layers = [],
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
                                Total <span className="fw-semibold text-dark">{layers.length}</span> record{layers.length !== 1 ? 's' : ''}
                            </>
                        )}
                    </small>
                    <TableSearch
                        value={search}
                        onChange={onSearchChange}
                        placeholder="Search layers…"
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
            </CardBody>
        </Card>
    );
};

export default SignatoryLayerTableSection;
