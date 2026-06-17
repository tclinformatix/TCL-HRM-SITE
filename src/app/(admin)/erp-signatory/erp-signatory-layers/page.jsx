"use client";

import { usePagePermissions } from "@/hooks/usePermissions";
import { signatoryLayerApi } from "./utils/signatoryLayerApi";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import PageAccessGuard from "@/components/PageAccessGuard";
import PageTitle from "@/components/PageTitle";
import LoadingComponent from "@/components/LoadingComponent";
import { Alert } from 'react-bootstrap';
import HistoryViewModal from "@/components/modals/HistoryViewModal";
import RecordHistoryModal from "@/components/modals/RecordHistoryModal";
import CreateLayerModal from "./components/CreateLayerModal";
import EditLayerModal from "./components/EditLayerModal";
import ViewLayerModal from "./components/ViewLayerModal";
import DeleteConfirmModal from "@/components/modals/DeleteConfirmModal";
import { showToast } from "@/utils/toast";
import useOpt from "@/hooks/useOpt";
import { useSignatoryLayerTableConfig } from "./hooks/useSignatoryLayerTableConfig";
import SignatoryLayerFilters from "./components/SignatoryLayerFilters";
import SignatoryLayerTableSection from "./components/SignatoryLayerTableSection";
import IconifyIcon from "@/components/wrappers/IconifyIcon";

// ─── Constants ────────────────────────────────────────────────────────────────

const EMPTY_FORM_DATA = { name: "", layer_number: "", employee_ids: [], can_override: false };

// ─── Page ─────────────────────────────────────────────────────────────────────

const SignatoryLayersPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const pathname = usePathname();

    const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions("erp-signatory-layers", [
        "view",
        "create",
        "update",
        "delete",
        "audit-view",
        "audit-view-model"
    ]);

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
    const [initLoading,     setInitLoading]     = useState(true);
    const [companies,       setCompanies]       = useState([]);
    const [engines,         setEngines]         = useState([]);
    const [layers,          setLayers]          = useState([]);
    const [employees,       setEmployees]       = useState([]);
    const [selectedLayer,   setSelectedLayer]   = useState(null);

    // ── Filters & Pagination state (derived from searchParams or default) ────
    const [companyFilter, setCompanyFilter] = useState(() => searchParams.get('company') || searchParams.get('company_id') || "");
    const [engineFilter,  setEngineFilter]  = useState(() => searchParams.get('engine') || searchParams.get('engine_id') || "");
    const [currentPage,   setCurrentPage]   = useState(() => Number(searchParams.get('page')) || 1);
    const [pageSize,      setPageSize]      = useState(() => Number(searchParams.get('page_size')) || 20);
    const [pagination,    setPagination]    = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 });

    // ── Search State with Debouncing ──────────────────────────────────────────
    const [searchText, setSearchText] = useState(() => searchParams.get('search') || "");
    const [search, setSearch]         = useState(() => searchParams.get('search') || "");

    // ── Derived objects ────────────────────────────────────────────────────────
    const selectedCompany = useMemo(() => companies.find(c => String(c.id) === String(companyFilter)) || null, [companies, companyFilter]);
    const selectedEngine = useMemo(() => engines.find(e => String(e.id) === String(engineFilter)) || null, [engines, engineFilter]);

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

    const companyOptions = useOpt(companies, "id", "company_name");
    const engineOptions = useOpt(engines, "id", "name");

    // ── Search Debounce Logic ─────────────────────────────────────────────────
    useEffect(() => {
        if (!searchText) {
            setSearch("");
            setCurrentPage(1);
            return;
        }

        const timer = setTimeout(() => {
            setSearch(searchText);
            setCurrentPage(1);
        }, 300);

        return () => clearTimeout(timer);
    }, [searchText]);

    // ── API ───────────────────────────────────────────────────────────────────
    const fetchLayers = async (engineId, page = 1, size = 20, query = "") => {
        if (!engineId) return;
        try {
            setLoading(true);
            const res = await signatoryLayerApi.getLayers(engineId, page, size, query);
            setLayers(Array.isArray(res.results) ? res.results : []);
            setPagination({
                currentPage: res.current_page ?? page,
                totalPage: res.total_pages ?? 1,
                previousPage: res.previous,
                nextPage: res.next,
                totalRecords: res.count ?? 0,
            });
        } catch (e) {
            showToast(`Failed to load layers. ${e.message}`, "danger");
        } finally {
            setLoading(false);
        }
    };

    const fetchHistory = (id = null) => signatoryLayerApi.getHistory(id);

    // ── Event handlers ────────────────────────────────────────────────────────
    const handleCompanySelect = async (companyId) => {
        setCompanyFilter(companyId);
        setEngineFilter("");
        setEngines([]);
        setLayers([]);
        setCurrentPage(1);
        setPagination({ currentPage: 1, totalPage: 1, totalRecords: 0 });
        if (companyId) {
            try {
                setLoading(true);
                const res = await signatoryLayerApi.getUtils(companyId);
                setEngines(res?.engine || []);
            } catch (e) {
                showToast(`Failed to load engines. ${e.message}`, "danger");
            } finally {
                setLoading(false);
            }
        }
    };

    const handleEngineSelect = async (engineId) => {
        setEngineFilter(engineId);
        setLayers([]);
        setCurrentPage(1);
        setPagination({ currentPage: 1, totalPage: 1, totalRecords: 0 });
    };

    // ── Modal openers ─────────────────────────────────────────────────────────
    const openCreate = () => {
        if (!companyFilter) {
            showToast("No company selected. Please select a company first.", "warning");
            return;
        }

        resetForm();
        setShowCreate(true);
        setLoadingEmployees(true);
        signatoryLayerApi.getUtils(companyFilter)
            .then((res) => { if (Array.isArray(res?.employees)) setEmployees(res.employees); })
            .catch((e) => showToast(`Failed to load employees. ${e.message}`, "danger"))
            .finally(() => setLoadingEmployees(false));
    };

    const openEdit = (record) => {
        if (!companyFilter) {
            showToast("No company selected. Please select a company first.", "warning");
            return;
        }

        setSelectedLayer(record);
        resetForm();
        setLoadingLayerDetail(true);
        setShowEdit(true);

        Promise.all([
            signatoryLayerApi.getDetailsById(record.id),
            signatoryLayerApi.getUtils(companyFilter),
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
                engine:       engineFilter,
                name:         name.trim(),
                layer_number: Number(layer_number),
                signatories:  employee_ids,
                can_override: formData.can_override,
            });
            showToast("Layer created successfully.", "success");
            setShowCreate(false);
            resetForm();
            fetchLayers(engineFilter, currentPage, pageSize, search);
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
            fetchLayers(engineFilter, currentPage, pageSize, search);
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
            fetchLayers(engineFilter, currentPage, pageSize, search);
        } catch (e) {
            showToast(`Failed to delete layer. ${e.message}`, "danger");
        } finally {
            setSubmitting(false);
        }
    };

    const resetFilters = () => {
        setSearchText("");
        setSearch("");
        if (companies.length > 0) {
            handleCompanySelect(companies[0].id.toString());
        } else {
            setCompanyFilter("");
            setEngineFilter("");
            setEngines([]);
            setLayers([]);
        }
    };

    // ── Table Column and Action Hooks ──────────────────────────────────────────
    const { columns, actions } = useSignatoryLayerTableConfig({
        uiPermissions,
        openView,
        openEdit,
        setSelectedLayer,
        setShowDelete,
        setShowRecordHistory,
    });

    // ── Bootstrap: load companies, auto-select first, and fetch engine + layers if query params exist ──
    useEffect(() => {
        const bootstrap = async () => {
            try {
                setInitLoading(true);
                const utilsRes = await signatoryLayerApi.getUtils();
                const fetchedCompanies = utilsRes?.companies || [];
                setCompanies(fetchedCompanies);

                if (fetchedCompanies.length > 0) {
                    let activeCompanyId = companyFilter;
                    if (!activeCompanyId || !fetchedCompanies.some((c) => String(c.id) === String(activeCompanyId))) {
                        activeCompanyId = fetchedCompanies[0].id.toString();
                    }
                    setCompanyFilter(activeCompanyId);

                    const companyUtils = await signatoryLayerApi.getUtils(activeCompanyId);
                    const fetchedEngines = companyUtils?.engine || [];
                    setEngines(fetchedEngines);

                    let activeEngineId = engineFilter;
                    if (activeEngineId && fetchedEngines.some((e) => String(e.id) === String(activeEngineId))) {
                        const initialPage = Number(searchParams.get('page')) || 1;
                        const initialPageSize = Number(searchParams.get('page_size')) || 20;
                        const initialSearch = searchParams.get('search') || "";

                        setSearchText(initialSearch);
                        setSearch(initialSearch);
                        setCurrentPage(initialPage);
                        setPageSize(initialPageSize);
                    } else {
                        setEngineFilter("");
                        setLayers([]);
                    }
                }
            } catch (e) {
                showToast(`Failed to initialize signatory layers. ${e.message}`, "danger");
            } finally {
                setInitLoading(false);
            }
        };

        bootstrap();
    }, []);

    // ── Effect to load data on filter / pagination changes ────────────────────
    useEffect(() => {
        if (initLoading) return;
        if (!engineFilter) return;

        fetchLayers(engineFilter, currentPage, pageSize, search);
    }, [engineFilter, currentPage, pageSize, search, initLoading]);

    // ── Sync states to URL search parameters ──
    useEffect(() => {
        if (initLoading) return;
        const params = new URLSearchParams();
        if (companyFilter) params.set("company", companyFilter);
        if (engineFilter) params.set("engine", engineFilter);
        if (currentPage > 1) params.set("page", String(currentPage));
        if (pageSize !== 20) params.set("page_size", String(pageSize));
        if (search) params.set("search", search);

        router.replace(`${pathname}?${params.toString()}`);
    }, [companyFilter, engineFilter, currentPage, pageSize, search, initLoading]);

    if (permissionsLoading || initLoading) {
        return (
            <LoadingComponent
                pageTitle="Signatory Layer"
                pageSubName="Signatory Layer"
                message={permissionsLoading ? "Checking permissions…" : "Initializing data…"}
            />
        );
    }

    return (
        <PageAccessGuard featureName="erp-signatory-layers" requiredAction="view">
            <>
                <PageTitle subName="Signatory" title="Signatory Layer" />

                {/* ── Filters Section ───────────────────────────────────── */}
                <SignatoryLayerFilters
                    companies={companyOptions}
                    selectedCompanyId={companyFilter}
                    onCompanyChange={handleCompanySelect}
                    engines={engineOptions}
                    selectedEngineId={engineFilter}
                    onEngineChange={handleEngineSelect}
                    canCreate={uiPermissions.canCreate}
                    onCreateClick={openCreate}
                    selectedEngineName={selectedEngine?.name || ""}
                    canAuditViewModel={uiPermissions.canAuditViewModel}
                    onAuditHistoryClick={() => setShowHistory(true)}
                    resetFilters={resetFilters}
                />

                {/* Contextual help — only when layers not yet loaded */}
                {!engineFilter && (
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
                <SignatoryLayerTableSection
                    selectedCompany={selectedCompany}
                    selectedEngine={selectedEngine}
                    dataLoading={loading}
                    layers={layers}
                    pagination={pagination}
                    pageSize={pageSize}
                    onPageSizeChange={setPageSize}
                    onPageChange={setCurrentPage}
                    search={searchText}
                    onSearchChange={setSearchText}
                    columns={columns}
                    actions={actions}
                    onRowClick={(record) => {
                        if (uiPermissions.canView) {
                            openView(record);
                        }
                    }}
                />

                {/* ── Modals ─────────────────────────────────────────────── */}

                <CreateLayerModal
                    show={showCreate}
                    onHide={() => { setShowCreate(false); resetForm(); }}
                    selectedCompany={selectedCompany}
                    selectedEngine={selectedEngine}
                    formData={formData}
                    onChange={patchForm}
                    employees={employees}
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
                    employees={employees}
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