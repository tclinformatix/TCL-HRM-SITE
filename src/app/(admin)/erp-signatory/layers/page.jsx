'use client'

import { usePagePermissions } from "@/hooks/usePermissions";
import { signatoryLayerApi } from "@/utils/erpSignatoryApi";
import { useEffect, useMemo, useState } from "react";
import PageAccessGuard from "@/components/PageAccessGuard";
import PageTitle from "@/components/PageTitle";
import LoadingComponent from "@/components/LoadingComponent";
import TableView from "@/components/TableView";
import {
    Alert, Badge, Button, Card, CardBody, CardHeader,
    Col, Form, InputGroup, Row,
} from "react-bootstrap";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import UniversalSearchableDropdown from "@/components/UniversalSearchableDropdown";
import HistoryViewModal from "@/components/modals/HistoryViewModal";
import RecordHistoryModal from "@/components/modals/RecordHistoryModal";
import DeleteConfirmModal from "@/components/modals/DeleteConfirmModal";
import CreateLayerModal from "./components/CreateLayerModal";
import EditLayerModal from "./components/EditLayerModal";
import ViewLayerModal from "./components/ViewLayerModal";

// ─── Constants ───────────────────────────────────────────────────────────────

const EMPTY_MESSAGE   = { show: false, text: "", variant: "success" };
const EMPTY_FORM_DATA = { name: "", layer_number: "", employee_ids: [], employeeSearch: "" };

const LAYER_COLUMNS = [
    { key: "name", label: "Name" },
    {
        key: "layer_number",
        label: "Layer",
        render: (val) => <Badge bg="primary" className="fs-6">Layer {val}</Badge>,
    },
    {
        key: "signatories_count",
        label: "Signatories",
        render: (val) => <Badge bg="success" className="fs-6">{val}</Badge>,
    },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

const SignatoryLayersPage = () => {

    const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
        "erp-signatory-layers",
        ["view", "create", "update", "delete", "audit_view"],
    );

    const uiPermissions = useMemo(() => ({
        canView:      hasPermission("view"),
        canCreate:    hasPermission("create"),
        canUpdate:    hasPermission("update"),
        canDelete:    hasPermission("delete"),
        canAuditView: hasPermission("audit_view"),
        superUser:    isSuperUser,
    }), [hasPermission, isSuperUser]);

    // ── Data ─────────────────────────────────────────────────────────────────
    const [companies,       setCompanies]       = useState([]);
    const [engines,         setEngines]         = useState([]);
    const [layers,          setLayers]          = useState([]);
    const [employees,       setEmployees]       = useState([]);
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [selectedEngine,  setSelectedEngine]  = useState(null);
    const [selectedLayer,   setSelectedLayer]   = useState(null);
    const [search,          setSearch]          = useState("");

    // ── UI ───────────────────────────────────────────────────────────────────
    const [message,           setMessage]           = useState(EMPTY_MESSAGE);
    const [loading,           setLoading]           = useState(false);
    const [loadingEmployees,  setLoadingEmployees]  = useState(false);
    const [loadingLayerDetail,setLoadingLayerDetail]= useState(false);
    const [submitting,        setSubmitting]        = useState(false);
    const [viewLayerDetail,   setViewLayerDetail]   = useState(null);

    // ── Modal toggles ────────────────────────────────────────────────────────
    const [showCreate,        setShowCreate]        = useState(false);
    const [showEdit,          setShowEdit]          = useState(false);
    const [showView,          setShowView]          = useState(false);
    const [showDelete,        setShowDelete]        = useState(false);
    const [showHistory,       setShowHistory]       = useState(false);
    const [showRecordHistory, setShowRecordHistory] = useState(false);

    // ── Form ─────────────────────────────────────────────────────────────────
    const [formData, setFormData] = useState(EMPTY_FORM_DATA);
    const patchForm  = (patch) => setFormData((prev) => ({ ...prev, ...patch }));
    const resetForm  = () => setFormData(EMPTY_FORM_DATA);

    // ── Helpers ───────────────────────────────────────────────────────────────
    const showAlert = (text, variant = "success") => {
        setMessage({ show: true, text, variant });
        setTimeout(() => setMessage(EMPTY_MESSAGE), 4000);
    };

    // filtered employee list for the modal's internal search
    const filteredEmployees = useMemo(() => {
        const q = (formData.employeeSearch || "").toLowerCase();
        return q
            ? employees.filter(
                (e) =>
                    e.employee_full_name?.toLowerCase().includes(q) ||
                    e.employee_id?.toString().includes(q),
            )
            : employees;
    }, [employees, formData.employeeSearch]);

    const engineOptions   = useMemo(() => engines.map((e) => ({ value: e.id, label: e.name })),   [engines]);
    const companiesOption = useMemo(() => companies.map((c) => ({ value: c.id, label: c.company_name })), [companies]);

    // ── API calls ─────────────────────────────────────────────────────────────
    const fetchCompanies = async () => {
        try {
            setLoading(true);
            const res = await signatoryLayerApi.getUtils();
            if (res?.companies) setCompanies(res.companies);
            else throw new Error("Unexpected response");
        } catch (e) {
            showAlert(`Failed to load companies. ${e.message}`, "danger");
        } finally {
            setLoading(false);
        }
    };

    const fetchEngines = async (companyId) => {
        try {
            setLoading(true);
            const res = await signatoryLayerApi.getUtils(companyId);
            if (Array.isArray(res?.engine)) setEngines(res.engine);
            else throw new Error("Unexpected response");
        } catch (e) {
            showAlert(`Failed to load engines. ${e.message}`, "danger");
        } finally {
            setLoading(false);
        }
    };

    const fetchLayers = async (engineId) => {
        try {
            setLoading(true);
            const res = await signatoryLayerApi.getLayers(engineId);
            if (Array.isArray(res)) setLayers(res);
            else throw new Error("Unexpected response");
        } catch (e) {
            showAlert(`Failed to load layers. ${e.message}`, "danger");
        } finally {
            setLoading(false);
        }
    };

    const fetchEmployees = async (companyId) => {
        try {
            setLoadingEmployees(true);
            const res = await signatoryLayerApi.getUtils(companyId);
            if (Array.isArray(res?.employees)) setEmployees(res.employees);
        } catch (e) {
            showAlert(`Failed to load employees. ${e.message}`, "danger");
        } finally {
            setLoadingEmployees(false);
        }
    };

    const fetchHistory = (id = null) => signatoryLayerApi.getHistory(id);

    // ── Event handlers ────────────────────────────────────────────────────────
    const handleCompanySelect = (companyId) => {
        const found = companies.find((c) => String(c.id) === String(companyId));
        setSelectedCompany(found || null);
        setSelectedEngine(null);
        setEngines([]);
        setLayers([]);
        if (found) fetchEngines(companyId);
    };

    const handleEngineSelect = async (engineId) => {
        const found = engines.find((e) => String(e.id) === String(engineId));
        setSelectedEngine(found || null);
        setLayers([]);
        if (found) fetchLayers(engineId);
    };

    // ── Modal openers ─────────────────────────────────────────────────────────
    const openCreate = async () => {
        resetForm();
        await fetchEmployees(selectedCompany.id);
        setShowCreate(true);
    };

    const openEdit = async (record) => {
        setSelectedLayer(record);
        try {
            setLoadingLayerDetail(true);
            const detail = await signatoryLayerApi.getDetailsById(record.id);
            patchForm({
                name:         detail.name,
                layer_number: detail.layer_number,
                employee_ids: detail.signatories.map((s) => s.employee_id),
            });
            await fetchEmployees(selectedCompany.id);
            setShowEdit(true);
        } catch (e) {
            showAlert(`Failed to load layer details. ${e.message}`, "danger");
        } finally {
            setLoadingLayerDetail(false);
        }
    };

    const openView = async (record) => {
        setSelectedLayer(record);
        setShowView(true);
        try {
            setLoadingLayerDetail(true);
            const detail = await signatoryLayerApi.getDetailsById(record.id);
            setViewLayerDetail(detail);
        } catch (e) {
            showAlert(`Failed to load layer details. ${e.message}`, "danger");
        } finally {
            setLoadingLayerDetail(false);
        }
    };

    // ── CRUD ──────────────────────────────────────────────────────────────────
    const handleCreate = async () => {
        const { name, layer_number, employee_ids } = formData;
        if (!name.trim() || !layer_number || !employee_ids.length) {
            showAlert("Please fill all required fields.", "warning");
            return;
        }
        try {
            setSubmitting(true);
            await signatoryLayerApi.create({
                engine:       selectedEngine.id,
                name:         name.trim(),
                layer_number: Number(layer_number),
                signatories:  employee_ids,
            });
            showAlert("Layer created successfully.");
            setShowCreate(false);
            resetForm();
            fetchLayers(selectedEngine.id);
        } catch (e) {
            showAlert(`Failed to create layer. ${e.message}`, "danger");
        } finally {
            setSubmitting(false);
        }
    };

    const handleEdit = async () => {
        const { name, layer_number, employee_ids } = formData;
        if (!name.trim() || !layer_number || !employee_ids.length) {
            showAlert("Please fill all required fields.", "warning");
            return;
        }
        try {
            setSubmitting(true);
            await signatoryLayerApi.update(selectedLayer.id, {
                name:         name.trim(),
                layer_number: Number(layer_number),
                signatories:  employee_ids,
            });
            showAlert("Layer updated successfully.");
            setShowEdit(false);
            resetForm();
            fetchLayers(selectedEngine.id);
        } catch (e) {
            showAlert(`Failed to update layer. ${e.message}`, "danger");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!selectedLayer) return;
        try {
            setSubmitting(true);
            await signatoryLayerApi.delete(selectedLayer.id);
            showAlert("Layer deleted successfully.");
            setShowDelete(false);
            setSelectedLayer(null);
            fetchLayers(selectedEngine.id);
        } catch (e) {
            showAlert(`Failed to delete layer. ${e.message}`, "danger");
        } finally {
            setSubmitting(false);
        }
    };

    // ── Table actions ─────────────────────────────────────────────────────────
    const tableActions = useMemo(() => [
        {
            key:     "view",
            label:   "View",
            icon:    "solar:eye-broken",
            variant: "soft-info",
            visible: uiPermissions.canView,
            onClick: openView,
        },
        {
            key:     "edit",
            label:   "Edit",
            icon:    "solar:pen-2-broken",
            variant: "soft-primary",
            visible: uiPermissions.canUpdate,
            onClick: openEdit,
        },
        {
            key:     "delete",
            label:   "Delete",
            icon:    "solar:trash-bin-minimalistic-2-broken",
            variant: "soft-danger",
            visible: uiPermissions.canDelete,
            onClick: (record) => { setSelectedLayer(record); setShowDelete(true); },
        },
        {
            key:     "audit",
            label:   "Audit History",
            icon:    "solar:history-broken",
            variant: "soft-secondary",
            visible: uiPermissions.canAuditView,
            onClick: (record) => { setSelectedLayer(record); setShowRecordHistory(true); },
        },
    ].filter((a) => a.visible), [uiPermissions]);

    // ── Init ──────────────────────────────────────────────────────────────────
    useEffect(() => { fetchCompanies(); }, []);

    // ── Guard ──────────────────────────────────────────────────────────────────
    if (permissionsLoading) {
        return (
            <LoadingComponent
                pageTitle="Signatory Layer"
                pageSubName="Signatory Layer"
                message="Checking permissions…"
            />
        );
    }

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <PageAccessGuard featureName="erp-signatory-layers" requiredAction="view">
            <>
                <PageTitle subName="Signatory" title="Signatory Layer" />

                {/* Flash */}
                {message.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert
                                variant={message.variant}
                                dismissible
                                onClose={() => setMessage(EMPTY_MESSAGE)}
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

                <Row>
                    <Col xl={12}>
                        <Card>
                            {/* Toolbar */}
                            <CardHeader className="border-bottom">
                                <Row className="align-items-center g-2">
                                    <Col md={2}>
                                        <InputGroup size="sm">
                                            <InputGroup.Text className="bg-light border-end-0">
                                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                className="border-start-0 bg-light"
                                                placeholder="Search records…"
                                                value={search}
                                                onChange={(e) => setSearch(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>

                                    <Col md={3}>
                                        <UniversalSearchableDropdown
                                            required
                                            options={companiesOption}
                                            value={selectedCompany?.id || ""}
                                            onChange={(e) => handleCompanySelect(e.target.value)}
                                            placeholder="Select Company"
                                            showIcon={false}
                                        />
                                    </Col>

                                    <Col md={3}>
                                        <UniversalSearchableDropdown
                                            options={engineOptions}
                                            value={selectedEngine?.id || ""}
                                            onChange={(e) => handleEngineSelect(e.target.value)}
                                            placeholder="Select Engine"
                                            disabled={!selectedCompany}
                                            showIcon={false}
                                        />
                                    </Col>

                                    <Col md={2}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={() => setSearch("")}
                                            disabled={!search}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </Col>

                                    <Col xs="auto" className="ms-auto">
                                        <div className="d-flex gap-2">
                                            {uiPermissions.canCreate && (
                                                <Button
                                                    variant="primary"
                                                    onClick={openCreate}
                                                    disabled={!selectedEngine}
                                                    title={!selectedEngine ? "Select an engine first" : ""}
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1 fs-16" />
                                                    Create Layer
                                                </Button>
                                            )}
                                            {uiPermissions.canAuditView && (
                                                <Button variant="secondary" onClick={() => setShowHistory(true)}>
                                                    <IconifyIcon icon="solar:history-broken" className="me-1 fs-16" />
                                                    Audit History
                                                </Button>
                                            )}
                                        </div>
                                    </Col>
                                </Row>

                                <Alert variant="info" className="mt-3 mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    Select a Company, then an Engine to load layers.
                                    Layers define the approval order — Layer 1 approves first.
                                </Alert>
                            </CardHeader>

                            {/* Table */}
                            <CardBody className="p-0">
                                <TableView
                                    data={layers}
                                    columns={LAYER_COLUMNS}
                                    actions={tableActions}
                                    loading={loading}
                                    emptyText={
                                        selectedEngine
                                            ? `No layers found for "${selectedEngine.name}".`
                                            : `Select a Company and Engine to load layers.`
                                    }
                                />
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* ── Modals ───────────────────────────────────────────── */}

                <CreateLayerModal
                    show={showCreate}
                    onHide={() => { setShowCreate(false); resetForm(); }}
                    selectedCompany={selectedCompany}
                    selectedEngine={selectedEngine}
                    formData={formData}
                    onChange={patchForm}
                    employees={filteredEmployees}
                    loadingEmployees={loadingEmployees}
                    submitting={submitting}
                    onSubmit={handleCreate}
                />

                <EditLayerModal
                    show={showEdit}
                    onHide={() => { setShowEdit(false); resetForm(); setSelectedLayer(null); }}
                    layer={selectedLayer}
                    formData={formData}
                    onChange={patchForm}
                    employees={filteredEmployees}
                    loadingEmployees={loadingEmployees}
                    submitting={submitting}
                    onSubmit={handleEdit}
                />

                <ViewLayerModal
                    show={showView}
                    onHide={() => { setShowView(false); setViewLayerDetail(null); setSelectedLayer(null); }}
                    layer={viewLayerDetail}
                    loading={loadingLayerDetail}
                />

                <DeleteConfirmModal
                    show={showDelete}
                    onHide={() => { setShowDelete(false); setSelectedLayer(null); }}
                    onConfirm={handleDelete}
                    title="Delete Signatory Layer"
                    message="Are you sure you want to delete this signatory layer?"
                    itemName={selectedLayer?.name || ""}
                    submitting={submitting}
                />

                <HistoryViewModal
                    show={showHistory}
                    fetchData={() => fetchHistory()}
                    onHide={() => setShowHistory(false)}
                />

                <RecordHistoryModal
                    show={showRecordHistory}
                    fetchData={() => fetchHistory(selectedLayer?.id)}
                    onHide={() => { setShowRecordHistory(false); setSelectedLayer(null); }}
                    modelName="Signatory Layers Configuration"
                />
            </>
        </PageAccessGuard>
    );
};

export default SignatoryLayersPage;