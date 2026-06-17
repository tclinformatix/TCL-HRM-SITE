'use client'

import { usePagePermissions } from "@/hooks/usePermissions";
import { signatoryLayerApi } from "./utils/signatoryLayerApi";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import PageAccessGuard from "@/components/PageAccessGuard";
import PageTitle from "@/components/PageTitle";
import LoadingComponent from "@/components/LoadingComponent";
import TableView from "@/components/TableView";
import { Alert, Badge, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import UniversalSearchableDropdown from "@/components/UniversalSearchableDropdown";
import HistoryViewModal from "@/components/modals/HistoryViewModal";
import RecordHistoryModal from "@/components/modals/RecordHistoryModal";
import CreateLayerModal from "./components/CreateLayerModal";
import EditLayerModal from "./components/EditLayerModal";
import ViewLayerModal from "./components/ViewLayerModal";
import ModelHistoryButton from "@/components/ModelHistoryButton";
import DeleteConfirmModal from "@/components/modals/DeleteConfirmModal";
import FilterContainer from "@/components/FilterContainer";
import TableSearch from "@/components/TableSearch";
import { showToast } from "@/utils/toast";

// ─── Constants ────────────────────────────────────────────────────────────────

const EMPTY_FORM_DATA = { name: "", layer_number: "", employee_ids: [], employeeSearch: "", can_override: false };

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
            showToast(`Failed to load companies. ${e.message}`, "danger");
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
            showToast(`Failed to load engines. ${e.message}`, "danger");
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
            showToast(`Failed to load layers. ${e.message}`, "danger");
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

    const openCreate = () => {
        if (!selectedCompany) {
            showToast("No company selected. Please select a company first.", "warning");
            return;
        }

        resetForm();
        setShowCreate(true);
        setLoadingEmployees(true);
        signatoryLayerApi.getUtils(selectedCompany.id)
            .then((res) => { if (Array.isArray(res?.employees)) setEmployees(res.employees); })
            .catch((e) => showToast(`Failed to load employees. ${e.message}`, "danger"))
            .finally(() => setLoadingEmployees(false));
    };

    const openEdit = (record) => {
        if (!selectedCompany) {
            showToast("No company selected. Please select a company first.", "warning");
            return;
        }

        setSelectedLayer(record);
        resetForm();
        setLoadingLayerDetail(true);
        setShowEdit(true);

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
            showToast(`Failed to load layer details. ${e.message}`, "danger");
            setShowEdit(false);
        }).finally(() => setLoadingLayerDetail(false));
    };

    const openView = (record) => {
        setSelectedLayer(record);
        setViewLayerDetail(null);
        setLoadingLayerDetail(true);
        setShowView(true);

        signatoryLayerApi.getDetailsById(record.id)
            .then(setViewLayerDetail)
            .catch((e) => showToast(`Failed to load details. ${e.message}`, "danger"))
            .finally(() => setLoadingLayerDetail(false));
    };

    // ── CRUD ──────────────────────────────────────────────────────────────────
    const handleCreate = async () => {
        const { name, layer_number, employee_ids } = formData;
        if (!name.trim() || !layer_number || !employee_ids.length) {
            showToast("Please fill all required fields.", "warning");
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
            showToast("Layer created successfully.", "success");
            setShowCreate(false);
            resetForm();
            fetchLayers(selectedEngine.id);
        } catch (e) {
            showToast(`Failed to create layer. ${e.message}`, "danger");
        } finally {
            setSubmitting(false);
        }
    };

    const handleEdit = async () => {
        const { name, layer_number, employee_ids } = formData;
        if (!name.trim() || !layer_number || !employee_ids.length) {
            showToast("Please fill all required fields.", "warning");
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
            showToast("Layer updated successfully.", "success");
            setShowEdit(false);
            resetForm();
            fetchLayers(selectedEngine.id);
        } catch (e) {
            showToast(`Failed to update layer. ${e.message}`, "danger");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!selectedLayer) return;
        try {
            setSubmitting(true);
            await signatoryLayerApi.delete(selectedLayer.id);
            showToast("Layer deleted successfully.", "success");
            setShowDelete(false);
            setSelectedLayer(null);
            fetchLayers(selectedEngine.id);
        } catch (e) {
            showToast(`Failed to delete layer. ${e.message}`, "danger");
        } finally {
            setSubmitting(false);
        }
    };

    // ── Table columns ─────────────────────────────────────────────────────────
    const layerColumns = useMemo(() => [
        { 
            key: "name", 
            label: "Name",
            underlineOnHover: true,
            render: (value, record) => (
                <span 
                    className="fw-medium text-dark cursor-pointer"
                    onClick={() => openView(record)}
                >
                    {value}
                </span>
            )
        },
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
    ], [openView]);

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

                {/* ── Filters Section ───────────────────────────────────── */}
                <FilterContainer activeFilterCount={selectedEngine ? 1 : 0}>
                    <Row className="g-2 align-items-stretch">
                        <Col xs={12} sm={6} md={3} className="d-flex">
                            <UniversalSearchableDropdown
                                label="Company"
                                options={companiesOption}
                                value={selectedCompany?.id || ""}
                                onChange={(e) => handleCompanySelect(e.target.value)}
                                placeholder="Select Company"
                                showIcon={false}
                                required
                                className="h-100 w-100 d-flex flex-column"
                            />
                        </Col>

                        <Col xs={12} sm={6} md={3} className="d-flex">
                            <UniversalSearchableDropdown
                                label="Engine"
                                options={engineOptions}
                                value={selectedEngine?.id || ""}
                                onChange={(e) => handleEngineSelect(e.target.value)}
                                placeholder="Select Engine"
                                disabled={!selectedCompany}
                                showIcon={false}
                                className="h-100 w-100 d-flex flex-column"
                            />
                        </Col>
                    </Row>
                    <Row className="mt-2">
                        <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
                            {uiPermissions.canCreate && (
                                <AppButton
                                    variant="primary"
                                    size="sm"
                                    style={{ height: 38 }}
                                    onClick={openCreate}
                                    disabled={!selectedEngine}
                                    title={
                                        !selectedCompany ? "Select a Company first"
                                        : !selectedEngine ? "Select an Engine first"
                                        : `Add a new layer to "${selectedEngine.name}"`
                                    }
                                    className="d-inline-flex align-items-center gap-1"
                                >
                                    <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                                    Create Layer
                                </AppButton>
                            )}
                            <AppButton
                                variant="outline-secondary"
                                size="sm"
                                style={{ height: 38 }}
                                onClick={() => {
                                    setSearch("");
                                    setSelectedCompany(null);
                                    setSelectedEngine(null);
                                    setEngines([]);
                                    setLayers([]);
                                }}
                                disabled={!selectedCompany}
                                className="d-inline-flex align-items-center gap-1"
                            >
                                <IconifyIcon icon="solar:restart-broken" className="" />
                                Reset All
                            </AppButton>
                            <ModelHistoryButton
                                show={uiPermissions.canAuditViewModel}
                                onClick={() => setShowHistory(true)}
                                style={{ height: 38 }}
                            />
                        </Col>
                    </Row>
                </FilterContainer>

                {/* Contextual help — only when layers not yet loaded */}
                {!selectedEngine && (
                    <Alert variant="info" className="mb-3 d-flex align-items-start gap-2">
                        <IconifyIcon icon="solar:info-circle-broken" className="fs-18 flex-shrink-0 mt-1" />
                        <div>
                            <strong>How signatory layers work:</strong> Each Engine has ordered approval layers.
                            Layer 1 approves first, then Layer 2, and so on.
                            Select a <strong>Company</strong>, then an <strong>Engine</strong> to view and manage its layers.
                        </div>
                    </Alert>
                )}

                {/* ── Table Section ─────────────────────────────────────── */}
                <Card className="border">
                    <CardHeader className="py-2 border-bottom">
                        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                            <small className="text-muted">
                                {selectedEngine && !loading && (
                                    <>
                                        Total <span className="fw-semibold text-dark">{filteredLayers.length}</span> record{filteredLayers.length !== 1 ? 's' : ''}
                                    </>
                                )}
                            </small>
                            <TableSearch
                                value={search}
                                onChange={setSearch}
                                placeholder="Search layers…"
                                disabled={!selectedEngine}
                                width={320}
                            />
                        </div>
                    </CardHeader>
                    <CardBody className="p-0">
                        <TableView
                            data={filteredLayers}
                            columns={layerColumns}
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
                />

                <EditLayerModal
                    show={showEdit}
                    onHide={() => { setShowEdit(false); resetForm(); setSelectedLayer(null); }}
                    layer={selectedLayer}
                    formData={formData}
                    onChange={patchForm}
                    employees={filteredEmployees}
                    loadingEmployees={loadingEmployees}
                    loadingDetail={loadingLayerDetail}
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