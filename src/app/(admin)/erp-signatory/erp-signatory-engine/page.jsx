"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { usePagePermissions } from "@/hooks/usePermissions";
import PageAccessGuard from "@/components/PageAccessGuard";
import PageTitle from "@/components/PageTitle";
import LoadingComponent from "@/components/LoadingComponent";
import { signatoryEngineApi } from "./utils/signatoryEngineApi";
import HistoryViewModal from "@/components/modals/HistoryViewModal";
import RecordHistoryModal from "@/components/modals/RecordHistoryModal";
import SignatoryEngineModal from "./components/SignatoryEngineModal";
import DeleteConfirmModal from "@/components/modals/DeleteConfirmModal";
import SignatoryEngineFilters from "./components/SignatoryEngineFilters";
import SignatoryEngineTableSection from "./components/SignatoryEngineTableSection";
import { useSignatoryEngineTableConfig } from "./hooks/useSignatoryEngineTableConfig";
import useOpt from "@/hooks/useOpt";
import { showToast } from "@/utils/toast";

// ─────────────────────────────────────────────────────────────────────────────
// SignatoryEngine
// ─────────────────────────────────────────────────────────────────────────────
const SignatoryEngine = () => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // ── Permissions ───────────────────────────────────────────────────────────
    const {
        loading: permissionsLoading,
        hasPermission,
        isSuperUser,
    } = usePagePermissions(
        "erp-signatory-engine",
        ["view", "create", "update", "delete", "audit-view", "audit-view-model"],
    );

    const uiPermissions = useMemo(() => ({
        canView:      hasPermission("view"),
        canCreate:    hasPermission("create"),
        canUpdate:    hasPermission("update"),
        canDelete:    hasPermission("delete"),
        canAuditView: hasPermission("audit-view"),
        canAuditViewModel: hasPermission("audit-view-model"),
        superUser: isSuperUser,
    }), [hasPermission, isSuperUser]);

    // ── Data state ────────────────────────────────────────────────────────────
    const [engineRecords,  setEngineRecords]  = useState([]);
    const [selectedEngine, setSelectedEngine] = useState();
    const [companies,      setCompanies]      = useState([]);
    const [contents,       setContents]       = useState([]);
    const [dataLoading,    setDataLoading]    = useState(false);
    const [initLoading,    setInitLoading]    = useState(true);

    const companyOptions = useOpt(companies, "id", "company_name");
    const contentOptions = useOpt(contents, "id", "display_name");

    // Filters & Pagination state (derived from searchParams or default)
    const [companyFilter,  setCompanyFilter]  = useState(() => searchParams.get('company') || searchParams.get('company_id') || "");
    const [contentFilter,  setContentFilter]  = useState(() => searchParams.get('content_type') || "");
    const [currentPage,     setCurrentPage]     = useState(() => Number(searchParams.get('page')) || 1);
    const [pageSize,        setPageSize]        = useState(() => Number(searchParams.get('page_size')) || 20);
    const [pagination,     setPagination]     = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 });

    // ── Search State with Debouncing ──────────────────────────────────────────
    const [searchText, setSearchText] = useState(() => searchParams.get('search') || "");
    const [search, setSearch]         = useState(() => searchParams.get('search') || "");

    // ── UI state ──────────────────────────────────────────────────────────────
    const [submitting,              setSubmitting]              = useState(false);
    const [showModal,               setShowModal]               = useState(false);
    const [modalMode,               setModalMode]               = useState("create"); // or "edit"
    const [showDeleteModal,         setShowDeleteModal]         = useState(false);
    const [showHistoryModal,        setShowHistoryModal]        = useState(false);
    const [showRecordHistoryModal,  setShowRecordHistoryModal]  = useState(false);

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

    // ── Fetch utilities on mount & Bootstrap ──────────────────────────────────
    useEffect(() => {
        (async () => {
            try {
                const res = await signatoryEngineApi.getUtils();
                if (res) {
                    const list = res.companies || [];
                    setCompanies(list);
                    setContents(res.contents || []);

                    if (list.length > 0) {
                        // URL as source of truth
                        const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
                        let targetCompanyId = urlCompanyId;

                        if (!targetCompanyId || !list.some((c) => String(c.id) === String(targetCompanyId))) {
                            targetCompanyId = list[0].id.toString();
                        }

                        setCompanyFilter(targetCompanyId);

                        const initialSearch = searchParams.get('search') || "";
                        const initialContentFilter = searchParams.get('content_type') || "";
                        const initialPage = Number(searchParams.get('page')) || 1;
                        const initialPageSize = Number(searchParams.get('page_size')) || 20;

                        setContentFilter(initialContentFilter);
                        setSearchText(initialSearch);
                        setSearch(initialSearch);
                        setCurrentPage(initialPage);
                        setPageSize(initialPageSize);

                        // Direct fetch
                        await fetchDatas(targetCompanyId, initialPage, initialPageSize, initialSearch, initialContentFilter);
                    }
                }
            } catch (error) {
                showToast(`Failed to load signatory utilities. ${error.message}`, 'danger');
            } finally {
                setInitLoading(false);
            }
        })();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Fetch engine records from API (backend data sourcing) ─────────────────
    const fetchDatas = async (companyId, page = 1, size = 20, query = "", cFilter = "") => {
        setDataLoading(true);
        try {
            const res = await signatoryEngineApi.getData(
                companyId,
                null,
                size,
                page,
                query.trim() || undefined,
                cFilter || undefined
            );
            
            setEngineRecords(Array.isArray(res.results) ? res.results : []);
            setPagination({
                currentPage: res.current_page ?? page,
                totalPage: res.total_pages ?? 1,
                previousPage: res.previous,
                nextPage: res.next,
                totalRecords: res.count ?? 0,
            });

            // Synchronize state with URL parameters
            const params = new URLSearchParams();
            params.set('company', companyId);
            params.set('page', String(res.current_page ?? page));
            params.set('page_size', String(size));
            if (query.trim()) params.set('search', query.trim());
            if (cFilter) params.set('content_type', cFilter);
            
            router.replace(`${pathname}?${params.toString()}`);
        } catch (error) {
            showToast(`Failed to load engine records. ${error.message}`, 'danger');
        } finally {
            setDataLoading(false);
        }
    };

    // ── Effect to load data on filter / pagination changes ────────────────────
    useEffect(() => {
        if (initLoading) return;
        if (!companyFilter) return;

        fetchDatas(companyFilter, currentPage, pageSize, search, contentFilter);
    }, [companyFilter, currentPage, pageSize, search, contentFilter, initLoading]);

    const fetchRecordDetails = async (id, companyId = null) => {
        try { 
            setDataLoading(true);
            const targetCompanyId = companyId || companyFilter;
            const response = await signatoryEngineApi.getData(targetCompanyId, id);
            setSelectedEngine(response);
        } catch (error) {
            showToast(`Failed to fetch record details. ${error.message}`, 'danger');
        } finally {
            setDataLoading(false);
        }
    };

    const fetchHistory = async (id = null)=>{
        return signatoryEngineApi.getHistory(id);
    }

    // ── Table Configuration Hook ──────────────────────────────────────────────
    const handleShowRecordHistoryModal = async (engine = null) => {
        if(!uiPermissions.canAuditView){
            showToast('You do not have permission to view history', 'warning');
            return;
        }
        await fetchRecordDetails(engine.id, engine.company);
        setShowRecordHistoryModal(true);
    };

    const { columns, actions } = useSignatoryEngineTableConfig({
        uiPermissions,
        fetchRecordDetails,
        setModalMode,
        setShowModal,
        setShowDeleteModal,
        handleShowRecordHistoryModal,
    });

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleSave = async (formData) => {
        if(!formData) return;
        setSubmitting(true);
        try {
            if(modalMode === "create"){ 
                await signatoryEngineApi.create(formData);
                showToast("Signatory Engine saved successfully", "success");
            } else if(modalMode === "edit" && selectedEngine) {
                await signatoryEngineApi.update(selectedEngine.id, formData);
                showToast("Signatory Engine updated successfully", "success");
            }
            setShowModal(false);
        } catch (error) {
            showToast(`Failed to save signatory engine. ${error.message}`, 'danger');
        } finally {
            await fetchDatas(companyFilter, currentPage, pageSize, search, contentFilter);
            setSubmitting(false);
        }
    };

    const handleCompanySelection = (id) => {
        setCompanyFilter(id);
        setCurrentPage(1);
    }

    const handleContentFilterChange = (id) => {
        setContentFilter(id);
        setCurrentPage(1);
    }

    const handleDelete = async () => {
        if(!selectedEngine) return;
        setSubmitting(true);
        try {
            await signatoryEngineApi.delete(selectedEngine.id);
            showToast("Signatory Engine deleted successfully", "success");
            setShowDeleteModal(false);
            setSelectedEngine(null);
        } catch (error) {
            showToast(`Failed to delete signatory engine. ${error.message}`, 'danger');
        } finally {
            await fetchDatas(companyFilter, currentPage, pageSize, search, contentFilter);
            setSubmitting(false);
        }
    }

    // ── Handle Modal View ─────────────────────────────────────────────────────

    const handleShowHistoryModal = ()=>{
        if(!uiPermissions.canAuditViewModel){
            showToast('You do not have permission to view history', 'warning');
            return;
        }
        setShowHistoryModal(true);
    }

    const clearFilters = ()=>{
        setContentFilter("");
        setCurrentPage(1);
    }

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

                {/* ── Filters Section ───────────────────────────────────── */}
                <SignatoryEngineFilters
                    companies={companyOptions}
                    companyFilter={companyFilter}
                    onCompanyChange={handleCompanySelection}
                    contents={contentOptions}
                    contentFilter={contentFilter}
                    onContentChange={handleContentFilterChange}
                    canCreate={uiPermissions.canCreate}
                    onCreateClick={() => { setModalMode("create"); setShowModal(true); }}
                    canAuditViewModel={uiPermissions.canAuditViewModel}
                    onAuditHistoryClick={handleShowHistoryModal}
                    clearFilters={clearFilters}
                />

                {/* ── Table Section ─────────────────────────────────────── */}
                <SignatoryEngineTableSection
                    companyFilter={companyFilter}
                    dataLoading={dataLoading}
                    engineRecords={engineRecords}
                    pagination={pagination}
                    pageSize={pageSize}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setCurrentPage(1);
                    }}
                    onPageChange={setCurrentPage}
                    search={searchText}
                    onSearchChange={setSearchText}
                    columns={columns}
                    actions={actions}
                    onRowClick={(record) => {
                        if (uiPermissions.canView) {
                            fetchRecordDetails(record.id, record.company);
                            setModalMode("view");
                            setShowModal(true);
                        }
                    }}
                />

                {/* Modal View for -> Create, Edit, View */}
                <SignatoryEngineModal 
                    show={showModal} 
                    mode={modalMode} 
                    record={selectedEngine} 
                    companies={companies} 
                    contents={contents} 
                    onHide={() => { setShowModal(false); setSelectedEngine(null); setModalMode("create"); }} 
                    onSave={handleSave} 
                    submitting={submitting}
                />

                {/* Delete Confirmation Modal */}
                <DeleteConfirmModal
                    show={showDeleteModal}
                    onHide={() => { setShowDeleteModal(false); setSelectedEngine(null); }}
                    onConfirm={handleDelete}
                    title="Delete Signatory Engine"
                    message="Are you sure you want to delete this signatory engine?"
                    itemName={selectedEngine ? (selectedEngine.name || selectedEngine.engine_name) : ''}
                    submitting={submitting}
                />

                {/* History View Modal*/}
                <HistoryViewModal
                    show={showHistoryModal}
                    fetchData = {() => fetchHistory()}
                    onHide={() => setShowHistoryModal(false)}
                />
    
                <RecordHistoryModal
                    key={selectedEngine?.id}
                    show={showRecordHistoryModal}
                    fetchData = {() => fetchHistory(selectedEngine?.id)}
                    onHide={() => {
                        setShowRecordHistoryModal(false);
                        setSelectedEngine(null);
                    }}
                    modelName="Signatory Engine Configuration"
                />
            </>
        </PageAccessGuard>
    );
};

export default SignatoryEngine;