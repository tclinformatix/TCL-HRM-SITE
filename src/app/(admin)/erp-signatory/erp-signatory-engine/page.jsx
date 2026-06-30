"use client";

import { useCallback, useEffect, useState } from "react";
import PageAccessGuard from "@/components/guards/PageAccessGuard";
import PageTitle from "@/components/ui/PageTitle";
import ModuleStateGuard from "@/components/guards/ModuleStateGuard";
import { useModulePermissions } from "@/hooks/useModulePermissions";
import useModuleUtils from "@/hooks/useModuleUtils";
import useModuleFilters from "@/hooks/useModuleFilters";
import useFetchList from "@/hooks/useFetchList";
import { useRecordActions, ModuleActionModals } from "@/hooks/useRecordActions";
import useOpt from "@/hooks/useOpt";
import { showToast } from "@/utils/toast";

import { signatoryEngineApi } from "./utils/signatoryEngineApi";
import SignatoryEngineFilters from "./components/SignatoryEngineFilters";
import { useSignatoryEngineTableConfig } from "./hooks/useSignatoryEngineTableConfig";
import SmartTableSection from "@/components/table/SmartTableSection";
import SignatoryEngineModal from "./components/SignatoryEngineModal";
import DeleteConfirmModal from "@/components/modals/DeleteConfirmModal";

const FEATURE_NAME = "erp-signatory-engine";

const SignatoryEngine = () => {
    // 1. Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        "view", "create", "update", "delete", "audit-view", "audit-view-model"
    ]);

    // 2. Utils Loader
    const [company, setCompany] = useState("");

    const fetchSignatoryUtils = useCallback(async () => {
        return signatoryEngineApi.getUtils();
    }, []);

    const {
        initLoading,
        companies = [],
        contents = [],
    } = useModuleUtils(
        fetchSignatoryUtils,
        {
            companies: [],
            contents: [],
        },
        {
            companyId: company,
            setCompanyId: setCompany,
            urlKey: "company",
            errorMessage: "Failed to load signatory options",
        }
    );

    const companyOptions = useOpt(companies, "id", "company_name");
    const contentOptions = useOpt(contents, "id", "display_name");

    // 3. Filters setup
    const {
        pageNo,
        pageSize,
        searchText,
        setSearchText,
        patchUrl,
        activeFilters,
        handleFilterChange,
        handleClearFilters,
        handleCompanyChange,
    } = useModuleFilters({
        selectedCompany: company,
        setSelectedCompany: setCompany,
        filterKeys: ["content_type"],
        defaultPageSize: 20,
        urlCompanyKey: "company",
    });

    // 4. Fetch Paginated List
    const fetchEngineList = useCallback(async (companyId, size, pageNum, filters) => {
        return signatoryEngineApi.getData(
            companyId,
            null,
            size,
            pageNum,
            filters.search || undefined,
            filters.content_type || undefined
        );
    }, []);

    const {
        dataList: itemsList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchItems,
    } = useFetchList(fetchEngineList, {
        errorMessage: "Failed to fetch signatory engine records.",
    });

    useEffect(() => {
        if (company && !initLoading) {
            fetchItems(company, pageNo, pageSize, activeFilters);
        }
    }, [company, pageNo, pageSize, activeFilters, fetchItems, initLoading]);

    // Modals & Record Actions Setup
    const [selectedEngine, setSelectedEngine] = useState(null);
    const [dataLoading, setDataLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState("create");
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const recordActions = useRecordActions({
        modelName: "Signatory Engine Configuration",
        selectedCompany: company,
        urlCompanyKey: "company",
        historyApiFn: (id) => signatoryEngineApi.getHistory(id),
        modelHistoryApiFn: () => signatoryEngineApi.getHistory(null),
        recordLabel: (row) => row?.name || "Signatory Engine",
    });

    const fetchRecordDetails = useCallback(async (id, companyId) => {
        try {
            setDataLoading(true);
            const res = await signatoryEngineApi.getData(companyId || company, id);
            setSelectedEngine(res);
        } catch (err) {
            showToast(err.message || "Failed to fetch record details.", "danger");
        } finally {
            setDataLoading(false);
        }
    }, [company]);

    const { columns, actions } = useSignatoryEngineTableConfig({
        can,
        fetchRecordDetails,
        setModalMode,
        setShowModal,
        setShowDeleteModal,
        handleShowRecordHistoryModal: (r) => {
            recordActions.setSelectedRecord(r);
            recordActions.recordHistoryModal.show();
        },
    });

    const handleSave = async (formData) => {
        if (!formData) return;
        setSubmitting(true);
        try {
            if (modalMode === "create") {
                await signatoryEngineApi.create(formData);
                showToast("Signatory Engine saved successfully", "success");
            } else if (modalMode === "edit" && selectedEngine) {
                await signatoryEngineApi.update(selectedEngine.id, formData);
                showToast("Signatory Engine updated successfully", "success");
            }
            setShowModal(false);
            setSelectedEngine(null);
            fetchItems(company, pageNo, pageSize, activeFilters);
        } catch (error) {
            showToast(`Failed to save signatory engine: ${error.message}`, "danger");
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!selectedEngine) return;
        setSubmitting(true);
        try {
            await signatoryEngineApi.delete(selectedEngine.id);
            showToast("Signatory Engine deleted successfully", "success");
            setShowDeleteModal(false);
            setSelectedEngine(null);
            fetchItems(company, pageNo, pageSize, activeFilters);
        } catch (error) {
            showToast(`Failed to delete signatory engine: ${error.message}`, "danger");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Signatory Engine"
                title="Signatory Engine"
            >
                <PageTitle title="Signatory Engine" />

                <SignatoryEngineFilters
                    companies={companyOptions}
                    companyFilter={company}
                    onCompanyChange={handleCompanyChange}
                    contents={contentOptions}
                    contentFilter={activeFilters.content_type || ""}
                    onContentChange={(val) => handleFilterChange("content_type", val)}
                    can={can}
                    onCreateClick={() => { setModalMode("create"); setShowModal(true); }}
                    onAuditHistoryClick={recordActions.modelHistoryModal.show}
                    clearFilters={handleClearFilters}
                />

                <SmartTableSection
                    title="Signatory Engine Configuration"
                    titleIcon="solar:shield-keyhole-broken"
                    titleBadge={pagination.totalRecords}
                    company={company}
                    data={itemsList}
                    columns={columns}
                    actions={actions}
                    pagination={pagination}
                    tableLoading={tableLoading || dataLoading}
                    searchText={searchText}
                    onSearchChange={setSearchText}
                    pageSize={pageSize}
                    onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: "1" })}
                    onPageChange={(p) => patchUrl({ page: String(p) })}
                    onRowClick={(r) => {
                        if (can.view) {
                            fetchRecordDetails(r.id, r.company);
                            setModalMode("view");
                            setShowModal(true);
                        }
                    }}
                    rowClassName="entity-list-row cursor-pointer"
                    emptyText="No Signatory Engine configurations found."
                    selectCompanyText="Select A Company To Load Configurations."
                />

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

                <DeleteConfirmModal
                    show={showDeleteModal}
                    onHide={() => { setShowDeleteModal(false); setSelectedEngine(null); }}
                    onConfirm={handleDelete}
                    title="Delete Signatory Engine"
                    message="Are you sure you want to delete this signatory engine?"
                    itemName={selectedEngine ? (selectedEngine.name || selectedEngine.engine_name) : ""}
                    submitting={submitting}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default SignatoryEngine;