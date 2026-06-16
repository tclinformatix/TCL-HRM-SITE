'use client'

import { usePagePermissions } from "@/hooks/usePermissions";
import { signatoryLayerApi } from "@/utils/erpSignatoryApi";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import PageAccessGuard from "@/components/PageAccessGuard";
import PageTitle from "@/components/PageTitle";
import LoadingComponent from "@/components/LoadingComponent";
import TableView from "@/components/TableView";
import { Alert, Badge, Card, CardBody, CardHeader, Col, Form, InputGroup, Row } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import UniversalSearchableDropdown from "@/components/UniversalSearchableDropdown";
import HistoryViewModal from "@/components/modals/HistoryViewModal";
import RecordHistoryModal from "@/components/modals/RecordHistoryModal";
import DeleteConfirmModal from "@/components/modals/DeleteConfirmModal";
import CreateLayerModal from "./components/CreateLayerModal";
import EditLayerModal from "./components/EditLayerModal";
import ViewLayerModal from "./components/ViewLayerModal";

// ─── Constants ────────────────────────────────────────────────────────────────

const EMPTY_MESSAGE   = { show: false, text: "", variant: "success" };
const EMPTY_FORM_DATA = { name: "", layer_number: "", employee_ids: [], employeeSearch: "", can_override: false };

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
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
        "erp-signatory-layers",
        ["view", "create", "update", "delete", "audit-view", 'audit-view-model'],
    );

    const uiPermissions = useMemo(() => ({
        canView:      hasPermission("view"),
        canCreate:    hasPermission("create"),
        canUpdate:    hasPermission("update"),
        canDelete:    hasPermission("delete"),
        canAuditView: hasPermission("audit-view"),
        canAuditViewModel: hasPermission("audit-view-model"),
        superUser:    isSuperUser,
    }), [hasPermission, isSuperUser]);

    // ── Data ──────────────────────────────────────────────────────────────────
    const [companies,       setCompanies]       = useState([]);
    const [engines,         setEngines]         = useState([]);
    const [layers,          setLayers]          = useState([]);
    const [employees,       setEmployees]       = useState([]);
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [selectedEngine,  setSelectedEngine]  = useState(null);
    const [selectedLayer,   setSelectedLayer]   = useState(null);
    const [search,          setSearch]          = useState("");

    // ── UI ────────────────────────────────────────────────────────────────────
    const [message,            setMessage]            = useState(EMPTY_MESSAGE);
    const [loading,            setLoading]            = useState(false);
    const [loadingEmployees,   setLoadingEmployees]   = useState(false);
    const [loadingLayerDetail, setLoadingLayerDetail] = useState(false);
    const [submitting,         setSubmitting]         = useState(false);
    const [viewLayerDetail,    setViewLayerDetail]    = useState(null);

    // ── Modal toggles ─────────────────────────────────────────────────────────
    const [showCreate,        setShowCreate]        = useState(false);
    const [showEdit,          setShowEdit]          = useState(false);
    const [showView,          setShowView]          = useState(false);
    const [showDelete,        setShowDelete]        = useState(false);
    const [showHistory,       setShowHistory]       = useState(false);
    const [showRecordHistory, setShowRecordHistory] = useState(false);

    // ── Form ──────────────────────────────────────────────────────────────────
    const [formData, setFormData] = useState(EMPTY_FORM_DATA);
    const patchForm  = (patch) => setFormData((prev) => ({ ...prev, ...patch }));
    const resetForm  = () => setFormData(EMPTY_FORM_DATA);

    // ── Helpers ───────────────────────────────────────────────────────────────
    const showAlert = (text, variant = "success") => {
        setMessage({ show: true, text, variant });
        setTimeout(() => setMessage(EMPTY_MESSAGE), 4000);
    };

    const filteredLayers = useMemo(()=>{
        let result = layers;
        const q = search.trim().toLocaleLowerCase();
        if(q) result = result.filter(r => r.name.toLocaleLowerCase().includes(q) )
        return result;
    }, [search, layers])

    // Sort: selected employees always appear at top of list
    const filteredEmployees = useMemo(() => {
        const q = (formData.employeeSearch || "").toLowerCase();
        const list = q
            ? employees.filter(
                (e) =>
                    e.employee_full_name?.toLowerCase().includes(q) ||
                    e.employee_id?.toString().includes(q),
            )
            : [...employees];

        const selected   = list.filter((e) =>  formData.employee_ids.includes(e.employee_id));
        const unselected = list.filter((e) => !formData.employee_ids.includes(e.employee_id));
        return [...selected, ...unselected];
    }, [employees, formData.employeeSearch, formData.employee_ids]);

    const engineOptions   = useMemo(() => engines.map(  (e) => ({ value: e.id, label: e.name })),         [engines]);
    const companiesOption = useMemo(() => companies.map((c) => ({ value: c.id, label: c.company_name })), [companies]);

    // ── API ───────────────────────────────────────────────────────────────────
    const fetchCompanies = async () => {
        try {
            setLoading(true);
            const res = await signatoryLayerApi.getUtils();
            if (res?.companies) {
                const fetchedCompanies = res.companies;
                setCompanies(fetchedCompanies);

                // URL as source of truth
                const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
                let targetCompanyId = urlCompanyId;

                if (!targetCompanyId || !fetchedCompanies.some((c) => String(c.id) === String(targetCompanyId))) {
                    if (fetchedCompanies.length > 0) {
                        targetCompanyId = fetchedCompanies[0].id.toString();
                    }
                }

                if (targetCompanyId) {
                    const found = fetchedCompanies.find((c) => String(c.id) === String(targetCompanyId));
                    if (found) {
                        setSelectedCompany(found);
                        fetchEngines(targetCompanyId);
                        
                        // Sync URL
                        if (!urlCompanyId) {
                            const params = new URLSearchParams(searchParams.toString());
                            params.set('company', targetCompanyId);
                            router.replace(`${pathname}?${params.toString()}`);
                        }
                    }
                }
            }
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

    const fetchHistory = (id = null) => signatoryLayerApi.getHistory(id);

    // ── Event handlers ────────────────────────────────────────────────────────
    const handleCompanySelect = (companyId) => {
        const found = companies.find((c) => String(c.id) === String(companyId));
        setSelectedCompany(found || null);
        setSelectedEngine(null);
        setEngines([]);
        setLayers([]);
        if (found) fetchEngines(companyId);
        const params = new URLSearchParams();
        if (companyId) params.set('company', companyId);
        router.replace(`${pathname}?${params.toString()}`);
    };

    const handleEngineSelect = (engineId) => {
        const found = engines.find((e) => String(e.id) === String(engineId));
        setSelectedEngine(found || null);
        setLayers([]);
        if (found) fetchLayers(engineId);
    };

    // ── Modal openers ─────────────────────────────────────────────────────────

    /** FIX: open modal immediately — employees load in background, modal shows its own spinner */
    const openCreate = () => {
        if (!selectedCompany) {
            showAlert("No company selected. Please select a company first.", "warning");
            return;
        }

        resetForm();
        setShowCreate(true);
        setLoadingEmployees(true);
        signatoryLayerApi.getUtils(selectedCompany.id)
            .then((res) => { if (Array.isArray(res?.employees)) setEmployees(res.employees); })
            .catch((e) => showAlert(`Failed to load employees. ${e.message}`, "danger"))
            .finally(() => setLoadingEmployees(false));
    };

    /** FIX: open modal immediately — detail + employees load concurrently, modal shows skeleton */
    const openEdit = (record) => {
        if (!selectedCompany) {
            showAlert("No company selected. Please select a company first.", "warning");
            return;
        }

        setSelectedLayer(record);
        resetForm();
        setLoadingLayerDetail(true);
        setShowEdit(true); // ← opens instantly, no waiting

        Promise.all([
            signatoryLayerApi.getDetailsById(record.id),
            signatoryLayerApi.getUtils(selectedCompany.id),
        ]).then(([detail, utils]) => {
            setFormData({
                ...EMPTY_FORM_DATA,
                name:         detail.name,
                layer_number: detail.layer_number,
                employee_ids: detail.signatories.map((s) => s.employee_id),
                can_override: detail.can_override,
            });
            if (Array.isArray(utils?.employees)) setEmployees(utils.employees);
        }).catch((e) => {
            showAlert(`Failed to load layer details. ${e.message}`, "danger");
            setShowEdit(false);
        }).finally(() => setLoadingLayerDetail(false));
    };

    const openView = (record) => {
        setSelectedLayer(record);
        setViewLayerDetail(null);
        setLoadingLayerDetail(true);
        setShowView(true); // ← opens instantly

        signatoryLayerApi.getDetailsById(record.id)
            .then(setViewLayerDetail)
            .catch((e) => showAlert(`Failed to load details. ${e.message}`, "danger"))
            .finally(() => setLoadingLayerDetail(false));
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
                can_override: formData.can_override,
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
                can_override: formData.can_override,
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
            key: "view", label: "View", icon: "solar:eye-broken",
            variant: "soft-info", visible: uiPermissions.canView,
            onClick: openView,
        },
        {
            key: "edit", label: "Edit", icon: "solar:pen-2-broken",
            variant: "soft-primary", visible: uiPermissions.canUpdate,
            onClick: openEdit,
        },
        {
            key: "delete", label: "Delete", icon: "solar:trash-bin-minimalistic-2-broken",
            variant: "soft-danger", visible: uiPermissions.canDelete,
            onClick: (record) => { setSelectedLayer(record); setShowDelete(true); },
        },
        {
            key: "audit", label: "Audit History", icon: "solar:history-broken",
            variant: "soft-secondary", visible: uiPermissions.canAuditView,
            onClick: (record) => { setSelectedLayer(record); setShowRecordHistory(true); },
        },
    ].filter((a) => a.visible), [uiPermissions, selectedCompany, selectedEngine]);

    // ── Init ──────────────────────────────────────────────────────────────────
    useEffect(() => { fetchCompanies(); }, []);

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
                            <CardHeader className="border-bottom">
                                {/* ── Toolbar ── */}
                                <Row className="align-items-end g-2">
                                    

                                    <Col md={3}>
                                        <Form.Label className="small text-muted mb-1">
                                            Company <span className="text-danger">*</span>
                                        </Form.Label>
                                        <UniversalSearchableDropdown
                                            required
                                            options={companiesOption}
                                            value={selectedCompany?.id || ""}
                                            onChange={(e) => handleCompanySelect(e.target.value)}
                                            placeholder="1. Select Company…"
                                            showIcon={false}
                                        />
                                    </Col>

                                    <Col md={3}>
                                        <Form.Label className="small mb-1">
                                            {selectedCompany
                                                ? <span>Engine <span className="text-danger">*</span></span>
                                                : <span className="text-muted">Engine <small>(select company first)</small></span>
                                            }
                                        </Form.Label>
                                        <UniversalSearchableDropdown
                                            options={engineOptions}
                                            value={selectedEngine?.id || ""}
                                            onChange={(e) => handleEngineSelect(e.target.value)}
                                            placeholder="2. Select Engine…"
                                            disabled={!selectedCompany}
                                            showIcon={false}
                                        />
                                    </Col>

                                    <Col md={3}>
                                        <Form.Label className="small text-muted mb-1">Search</Form.Label>
                                        <InputGroup >
                                            <InputGroup.Text className="bg-light border-end-0">
                                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                className="border-start-0 bg-light"
                                                placeholder="Search layers by name…"
                                                value={search}
                                                onChange={(e) => setSearch(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>

                                    <Col md={1}>
                                        <AppButton
                                            variant="outline-secondary"
                                            
                                            className="w-100"
                                            onClick={() => {
                                                setSearch("");
                                                setSelectedCompany(null);
                                                setSelectedEngine(null);
                                                setEngines([]);
                                                setLayers([]);
                                            }}
                                            disabled={!search && !selectedCompany}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Reset All
                                        </AppButton>
                                    </Col>

                                    <Col xs="auto" className="ms-auto">
                                        <div className="d-flex gap-2">
                                            {uiPermissions.canCreate && (
                                                <AppButton
                                                    variant="primary"
                                                    onClick={openCreate}
                                                    disabled={!selectedEngine}
                                                    title={
                                                        !selectedCompany ? "Select a Company first"
                                                        : !selectedEngine ? "Select an Engine first"
                                                        : `Add a new layer to "${selectedEngine.name}"`
                                                    }
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1 fs-16" />
                                                    Create Layer
                                                </AppButton>
                                            )}
                                            {uiPermissions.canAuditViewModel && (
                                                <AppButton variant="soft-secondary" onClick={() => setShowHistory(true)}>
                                                    <IconifyIcon icon="solar:history-broken" className="me-1 fs-16" />
                                                    Audit History
                                                </AppButton>
                                            )}
                                        </div>
                                    </Col>
                                </Row>

                                {/* Contextual help — only when layers not yet loaded */}
                                {!selectedEngine && (
                                    <Alert variant="info" className="mt-3 mb-0 d-flex align-items-start gap-2">
                                        <IconifyIcon icon="solar:info-circle-broken" className="fs-18 flex-shrink-0 mt-1" />
                                        <div>
                                            <strong>How signatory layers work:</strong> Each Engine has ordered approval layers.
                                            Layer 1 approves first, then Layer 2, and so on.
                                            Select a <strong>Company</strong>, then an <strong>Engine</strong> to view and manage its layers.
                                        </div>
                                    </Alert>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                <TableView
                                    data={filteredLayers}
                                    columns={LAYER_COLUMNS}
                                    actions={tableActions}
                                    loading={loading}
                                    emptyText={
                                        !selectedCompany  ? "← Start by selecting a Company above."
                                        : !selectedEngine ? "← Now select an Engine to load its layers."
                                        : `No layers yet for "${selectedEngine.name}". Click "Create Layer" to add the first one.`
                                    }
                                />
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* ── Modals ─────────────────────────────────────────────── */}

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
                    error={message.show ? message.text : ""}
                />

                <EditLayerModal
                    show={showEdit}
                    onHide={() => { setShowEdit(false); resetForm(); setSelectedLayer(null); }}
                    layer={selectedLayer}
                    formData={formData}
                    onChange={patchForm}
                    employees={filteredEmployees}
                    loadingEmployees={loadingEmployees}
                    loadingDetail={loadingLayerDetail}   // ← new prop: skeleton while fetching
                    submitting={submitting}
                    onSubmit={handleEdit}
                    error={message.show ? message.text : ""}
                />

                <ViewLayerModal
                    show={showView}
                    onHide={() => { setShowView(false); setViewLayerDetail(null); setSelectedLayer(null); }}
                    layer={viewLayerDetail}
                    loading={loadingLayerDetail}
                    error={message.show ? message.text : ""}
                />

                <DeleteConfirmModal
                    show={showDelete}
                    onHide={() => { setShowDelete(false); setSelectedLayer(null); }}
                    onConfirm={handleDelete}
                    title="Delete Signatory Layer"
                    message="Are you sure you want to delete this signatory layer?"
                    itemName={selectedLayer?.name || ""}
                    submitting={submitting}
                    error={message.show ? message.text : ""}
                />

                <HistoryViewModal
                    show={showHistory}
                    fetchData={() => fetchHistory()}
                    onHide={() => setShowHistory(false)}
                />

                <RecordHistoryModal
                    key={selectedLayer?.id}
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