"use client";

import { useMemo, useState } from "react";
import {
    Table, Button, Badge, Dropdown, Spinner,
    Pagination, Form, Row, Col, InputGroup
} from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const EngineViewTable = ({
    records = [],
    loading = false,
    uiPermissions = {},
    onEdit = undefined,
    onDelete = undefined,
    onView = undefined,
    onAuditView = undefined
}) => {
    const [search, setSearch] = useState("");
    const [pageSize, setPageSize] = useState(10);
    const [currentPage, setCurrentPage] = useState(1);

    // ── Filtering ──────────────────────────────────────────────────────────────
    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return records;
        return records.filter((r) =>
            Object.values(r).some((v) =>
                String(v ?? "").toLowerCase().includes(q)
            )
        );
    }, [records, search]);

    // ── Pagination ─────────────────────────────────────────────────────────────
    const totalPages = Math.max(1, Math.ceil(records.length / pageSize));
    const safePage = Math.min(currentPage, totalPages);

    const paginated = useMemo(() => {
        const start = (safePage - 1) * pageSize;
        return records.slice(start, start + pageSize);
    }, [records, safePage, pageSize]);

    const handleSearchChange = (e) => {
        setSearch(e.target.value);
        setCurrentPage(1);
    };

    const handlePageSizeChange = (e) => {
        setPageSize(Number(e.target.value));
        setCurrentPage(1);
    };

    // ── Pagination button helpers ──────────────────────────────────────────────
    const getPageNumbers = () => {
        const pages = [];
        const delta = 2;
        const left = safePage - delta;
        const right = safePage + delta;

        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= left && i <= right)) {
                pages.push(i);
            } else if (pages[pages.length - 1] !== "...") {
                pages.push("...");
            }
        }
        return pages;
    };

    // ── Status badge helper ────────────────────────────────────────────────────
    const getStatusBadge = (status) => {
        const map = {
            active:   { bg: "success-subtle", text: "text-success" },
            inactive: { bg: "danger-subtle",  text: "text-danger"  },
            pending:  { bg: "warning-subtle", text: "text-warning" },
        };
        const key = String(status ?? "").toLowerCase();
        const style = map[key] ?? { bg: "secondary-subtle", text: "text-secondary" };
        return (
            <span className={`badge bg-${style.bg} ${style.text} fs-12 px-2 py-1`}>
                {status ?? "—"}
            </span>
        );
    };

    // ── Empty / Loading states ─────────────────────────────────────────────────
    const renderBody = () => {
        if (loading) {
            return (
                <tr>
                    <td colSpan={7} className="text-center py-5">
                        <Spinner animation="border" variant="primary" size="sm" className="me-2" />
                        <span className="text-muted">Loading records…</span>
                    </td>
                </tr>
            );
        }
        if (paginated.length === 0) {
            return (
                <tr>
                    <td colSpan={7} className="text-center py-5">
                        <IconifyIcon icon="solar:inbox-broken" className="fs-32 text-muted mb-2 d-block mx-auto" />
                        <span className="text-muted">
                            {search ? "No records match your search." : "No records found."}
                        </span>
                    </td>
                </tr>
            );
        }
        return paginated.map((record) => (
            <tr key={record.id}>
                <td style={{ width: 20 }} />

                {/* Module */}
                <td>
                    <div className="d-flex align-items-center gap-2">
                        <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                            <IconifyIcon icon="solar:pen-nib-broken" className="text-primary fs-18" />
                        </div>
                        <div>
                            <span className="text-dark fw-medium fs-15">
                                {record.module_name ?? "—"}
                            </span>
                            <p className="text-muted mb-0 fs-13">ID: {record.id}</p>
                        </div>
                    </div>
                </td>

                {/* Feature */}
                <td>
                    <span className="text-dark fw-medium">
                        {record.feature_name ?? "—"}
                    </span>
                </td>

                {/* Signatory Levels */}
                <td>
                    <span className="badge bg-info-subtle text-info fs-12 px-2 py-1">
                        {record.signatory_levels ?? 0} Level{record.signatory_levels !== 1 ? "s" : ""}
                    </span>
                </td>

                {/* Company */}
                <td>
                    <span className="text-muted">
                        {record.company_name ?? "All Companies"}
                    </span>
                </td>

                {/* Status */}
                <td>{getStatusBadge(record.status)}</td>

                {/* Actions */}
                <td>
                    <div className="d-flex gap-2">
                        {uiPermissions.canView && (
                            <Button
                                variant="light"
                                size="sm"
                                title="View"
                                onClick={() => onView?.(record)}
                            >
                                <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                            </Button>
                        )}
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="soft-primary"
                                size="sm"
                                title="Edit"
                                onClick={() => onEdit?.(record)}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-18" />
                            </Button>
                        )}
                        {uiPermissions.canDelete && (
                            <Button
                                variant="soft-danger"
                                size="sm"
                                title="Delete"
                                onClick={() => onDelete?.(record)}
                            >
                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-18" />
                            </Button>
                        )}
                        {uiPermissions.canAuditView && (
                            <Button
                                variant="soft-danger"
                                size="sm"
                                title="View "
                                onClick={() => onAuditView?.(record)}
                            >
                                <IconifyIcon icon="solar:history-broken" />
                            </Button>
                        )}
                    </div>
                </td>
            </tr>
        ));
    };

    // ── Render ─────────────────────────────────────────────────────────────────
    return (
        <>
            {/* Table toolbar */}
            <Row className="align-items-center mb-3 g-2">
                <Col xs={12} sm={6} md={4}>
                    <InputGroup size="sm">
                        <InputGroup.Text className="bg-light border-end-0">
                            <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                        </InputGroup.Text>
                        <Form.Control
                            className="border-start-0 bg-light"
                            placeholder="Search records…"
                            value={search}
                            onChange={handleSearchChange}
                        />
                    </InputGroup>
                </Col>
                <Col xs="auto" className="ms-auto">
                    <div className="d-flex align-items-center gap-2">
                        <span className="text-muted fs-13 text-nowrap">Rows per page:</span>
                        <Form.Select
                            size="sm"
                            style={{ width: 75 }}
                            value={pageSize}
                            onChange={handlePageSizeChange}
                        >
                            {PAGE_SIZE_OPTIONS.map((n) => (
                                <option key={n} value={n}>{n}</option>
                            ))}
                        </Form.Select>
                    </div>
                </Col>
            </Row>

            {/* Table */}
            <div className="table-responsive">
                <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                    <thead className="bg-light-subtle">
                        <tr>
                            <th style={{ width: 20 }} />
                            <th>Module</th>
                            <th>Feature</th>
                            <th>Signatory Levels</th>
                            <th>Company</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>{renderBody()}</tbody>
                </table>
            </div>

            {/* Pagination footer */}
            {!loading && records.length > 0 && (
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mt-3">
                    <p className="text-muted fs-13 mb-0">
                        Showing{" "}
                        <strong>{(safePage - 1) * pageSize + 1}</strong>–
                        <strong>{Math.min(safePage * pageSize, records.length)}</strong>{" "}
                        of <strong>{records.length}</strong> records
                        {search && ` (${records.length} total)`}
                    </p>

                    <Pagination className="mb-0 pagination-sm">
                        <Pagination.Prev
                            disabled={safePage === 1}
                            onClick={() => setCurrentPage((p) => p - 1)}
                        />
                        {getPageNumbers().map((page, idx) =>
                            page === "..." ? (
                                <Pagination.Ellipsis key={`ellipsis-${idx}`} disabled />
                            ) : (
                                <Pagination.Item
                                    key={page}
                                    active={page === safePage}
                                    onClick={() => setCurrentPage(page)}
                                >
                                    {page}
                                </Pagination.Item>
                            )
                        )}
                        <Pagination.Next
                            disabled={safePage === totalPages}
                            onClick={() => setCurrentPage((p) => p + 1)}
                        />
                    </Pagination>
                </div>
            )}
        </>
    );
};

export default EngineViewTable;