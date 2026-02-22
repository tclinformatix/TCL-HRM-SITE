"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePagePermissions } from "@/hooks/usePermissions";
import PageAccessGuard from "@/components/PageAccessGuard";
import PageTitle from "@/components/PageTitle";
import LoadingComponent from "@/components/LoadingComponent";
import EngineViewTable from "./components/EngineViewTable";
import { signatoryEngineApi, signatoryUtilsApi } from "./components/erpSignatoryApi";
import {
    Alert, Button, Card, CardBody, CardHeader,
    Col, Form, InputGroup, Pagination, Row,
} from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";

const EMPTY_MESSAGE = { show: false, text: "", variant: "success" };

// ─────────────────────────────────────────────────────────────────────────────
// Column definitions
// Each column can optionally define render(value, record) => ReactNode.
// If render is omitted, the table falls back to plain text.
// ─────────────────────────────────────────────────────────────────────────────
const ENGINE_COLUMNS = [
    {
        key:    "name",
        label:  "Name"
    },
    {
        key:   "task_type",
        label: "Task Type",
        render: (value) => (
            <span className="text-dark fw-medium">{value ?? "—"}</span>
        ),
    },
    {
        key:   "company_name",
        label: "Company",
        //width: 180,
        render: (value) => (
            <span className="text-muted">{value ?? "All Companies"}</span>
        ),
    }
];

// ─────────────────────────────────────────────────────────────────────────────
// SignatoryEngine
// ─────────────────────────────────────────────────────────────────────────────
const SignatoryEngine = () => {

    // ── Permissions ───────────────────────────────────────────────────────────
    const {
        loading: permissionsLoading,
        hasPermission,
        isSuperUser,
    } = usePagePermissions(
        "erp-signatory-engine",
        ["view", "create", "update", "delete", "audit_view"],
    );

    const can = useMemo(() => ({
        view:      hasPermission("view"),
        create:    hasPermission("create"),
        update:    hasPermission("update"),
        delete:    hasPermission("delete"),
        auditView: hasPermission("audit_view"),
        superUser: isSuperUser,
    }), [hasPermission, isSuperUser]);

    // ── Data state ────────────────────────────────────────────────────────────
    const [engineRecords, setEngineRecords] = useState([]);
    const [companies,     setCompanies]     = useState([]);
    const [contents,      setContents]      = useState([]);
    const [dataLoading,   setDataLoading]   = useState(false);
    const [dataError,     setDataError]     = useState(null);

    // ── UI state ──────────────────────────────────────────────────────────────
    const [message,     setMessage]     = useState(EMPTY_MESSAGE);
    const [search,      setSearch]      = useState("");

    // ── Flash message ─────────────────────────────────────────────────────────
    const showMessage = useCallback((text, variant = "success") => {
        setMessage({ show: true, text, variant });
        const id = setTimeout(() => setMessage(EMPTY_MESSAGE), 4000);
        return () => clearTimeout(id);
    }, []);

    const dismissMessage = useCallback(() => setMessage(EMPTY_MESSAGE), []);

    // ── Fetch on mount ────────────────────────────────────────────────────────
    useEffect(() => {

        const fetchAll = async () => {
            setDataLoading(true);

            try {
                const [recordsRes, utilsRes] = await Promise.allSettled([
                    signatoryEngineApi.getData(),
                    signatoryUtilsApi.getUtils(),
                ]);

                setEngineRecords(Array.isArray(recordsRes.value) ? recordsRes.value : []);
                if (Array.isArray(utils.companies)) setCompanies(utils.companies);
                if (Array.isArray(utils.contents))  setContents(utils.contents);

            }catch (error) {
                showMessage(`Failed to load records. ${error.message}`, 'danger');
            } finally {
                setDataLoading(false);
            }
        };

        fetchAll();
    }, []);

    // ── Filtering ─────────────────────────────────────────────────────────────
    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return engineRecords;
        return engineRecords.filter((r) =>
            Object.values(r).some((v) =>
                String(v ?? "").toLowerCase().includes(q)
            )
        );
    }, [engineRecords, search]);

    // ── Action definitions ────────────────────────────────────────────────────
    const tableActions = useMemo(() => [
        {
            key:     "view",
            label:   "View",
            icon:    "solar:eye-broken",
            variant: "soft-info",
            visible: can.view,
            onClick: (record) => { /* TODO: open view modal */ console.log("View", record); },
        },
        {
            key:     "edit",
            label:   "Edit",
            icon:    "solar:pen-2-broken",
            variant: "soft-primary",
            visible: can.update,
            onClick: (record) => { /* TODO: open edit modal */ console.log("Edit", record); },
        },
        {
            key:     "delete",
            label:   "Delete",
            icon:    "solar:trash-bin-minimalistic-2-broken",
            variant: "soft-danger",
            visible: can.delete,
            onClick: (record) => { /* TODO: confirm + delete API call */ console.log("Delete", record); },
        },
        {
            key:     "audit",
            label:   "Audit History",
            icon:    "solar:history-broken",
            variant: "soft-secondary",
            visible: can.auditView,
            onClick: (record) => { /* TODO: open audit modal */ console.log("Audit", record); },
        },
    ].filter((a) => a.visible), [can]);

    // ── Permission loading ────────────────────────────────────────────────────
    if (permissionsLoading) {
        return (
            <LoadingComponent
                pageTitle="Signatory Engine"
                pageSubName="Signatory Engine"
                message="Checking permissions…"
            />
        );
    }

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="erp-signatory-engine" requiredAction="view">
            <>
                <PageTitle subName="Signatory" title="Signatory Engine" />

                {/* Flash message */}
                {message.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert
                                variant={message.variant}
                                dismissible
                                onClose={dismissMessage}
                                className="d-flex align-items-center gap-2"
                            >
                                <IconifyIcon
                                    icon={message.variant === "danger"
                                        ? "solar:danger-circle-broken"
                                        : "solar:check-circle-broken"}
                                    className="fs-18 flex-shrink-0"
                                />
                                {message.text}
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* Data fetch error */}
                {dataError && !dataLoading && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant="danger" className="d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:danger-circle-broken" className="fs-18 flex-shrink-0" />
                                {dataError}
                            </Alert>
                        </Col>
                    </Row>
                )}

                <Row>
                    <Col xl={12}>
                        <Card>

                            {/* ── Toolbar ───────────────────────────────────── */}
                            <CardHeader className="border-bottom">
                                <Row className="align-items-center g-2">

                                    {/* Search */}
                                    <Col xs={12} sm={6} md={4}>
                                        <InputGroup size="sm">
                                            <InputGroup.Text className="bg-light border-end-0">
                                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                className="border-start-0 bg-light"
                                                placeholder="Search records…"
                                                value={search}
                                                onChange={(e) => { setSearch(e.target.value)}}
                                                aria-label="Search engine records"
                                            />
                                        </InputGroup>
                                    </Col>

                                    {/* Rows per page
                                    <Col xs="auto">
                                        <div className="d-flex align-items-center gap-2">
                                            <span className="text-muted fs-13 text-nowrap">Rows:</span>
                                            <Form.Select
                                                size="sm"
                                                style={{ width: 70 }}
                                                value={pageSize}
                                                onChange={handlePageSizeChange}
                                                aria-label="Rows per page"
                                            >
                                                {PAGE_SIZE_OPTIONS.map((n) => (
                                                    <option key={n} value={n}>{n}</option>
                                                ))}
                                            </Form.Select>
                                        </div>
                                    </Col> */}

                                    {/* Buttons */}
                                    <Col xs="auto" className="ms-auto">
                                        <div className="d-flex gap-2">
                                            {can.create && (
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => { /* TODO: open create modal */ }}
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1 fs-16" />
                                                    Create Engine
                                                </Button>
                                            )}
                                            {can.auditView && (
                                                <Button
                                                    variant="outline-secondary"
                                                    size="sm"
                                                    onClick={() => { /* TODO: open audit history modal */ }}
                                                >
                                                    <IconifyIcon icon="solar:history-broken" className="me-1 fs-16" />
                                                    Audit History
                                                </Button>
                                            )}
                                        </div>
                                    </Col>
                                </Row>
                            </CardHeader>

                            {/* ── Table ─────────────────────────────────────── */}
                            <CardBody className="p-0">
                                <EngineViewTable
                                    data={filtered}
                                    columns={ENGINE_COLUMNS}
                                    actions={tableActions}
                                    loading={dataLoading}
                                    emptyText={
                                        search
                                            ? `No records match "${search}".`
                                            : `No engine records found. Click "Create Engine" to add one.`
                                    }
                                />
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        </PageAccessGuard>
    );
};

export default SignatoryEngine;