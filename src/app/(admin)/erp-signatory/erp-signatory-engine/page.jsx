"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

const FEATURE_NAME = "erp-signatory-engine";

const SignatoryEngine = () => {
    const router = useRouter();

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
    const [submitting, setSubmitting] = useState(false);
    const [showModal, setShowModal] = useState(false);

    const recordActions = useRecordActions({
        modelName: "Signatory Engine Configuration",
        basePath: "/erp-signatory/erp-signatory-engine",
        selectedCompany: company,
        urlCompanyKey: "company",
        deleteApiFn: signatoryEngineApi.delete,
        historyApiFn: (id) => signatoryEngineApi.getHistory(id),
        modelHistoryApiFn: () => signatoryEngineApi.getHistory(null),
        recordLabel: (row) => row?.name || "Signatory Engine",
        onDeleteSuccess: () => {
            fetchItems(company, pageNo, pageSize, activeFilters);
        }
    });

    const { columns, actions } = useSignatoryEngineTableConfig({
        onView: recordActions.handleView,
        onHistory: recordActions.recordHistoryModal.show,
        onDelete: recordActions.deleteConfirmModal.show,
    });

    const handleSave = async (formData) => {
        if (!formData) return;
        setSubmitting(true);
        try {
            const res = await signatoryEngineApi.create(formData);
            showToast("Signatory Engine saved successfully", "success");
            setShowModal(false);
            if (res && res.id) {
                router.push(`/erp-signatory/erp-signatory-engine/${res.id}?company=${company}`);
            } else {
                fetchItems(company, pageNo, pageSize, activeFilters);
            }
        } catch (error) {
            showToast(`Failed to save signatory engine: ${error.message}`, "danger");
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
                    onCreateClick={() => { setShowModal(true); }}
                    onAuditHistoryClick={recordActions.modelHistoryModal.show}
                    clearFilters={handleClearFilters}
                />

                <SmartTableSection
                    title="Signatory Engine Configuration"
                    company={company}
                    data={itemsList}
                    columns={columns}
                    actions={actions}
                    can={can}
                    pagination={pagination}
                    tableLoading={tableLoading}
                    searchPlaceholder="Search by Name…"
                    searchText={searchText}
                    onSearchChange={setSearchText}
                    pageSize={pageSize}
                    onPageSizeChange={(sz) => patchUrl({
                        page_size: String(sz),
                        page: "1",
                    })}
                    onPageChange={(p) => patchUrl({ page: String(p) })}
                    onRowClick={(r) => {
                        if (can.view) {
                            recordActions.handleView(r);
                        }
                    }}
                    rowClassName="entity-list-row cursor-pointer"
                    emptyText="No Signatory Engine configurations found."
                    selectCompanyText="Select A Company To Load Configurations."
                />

                <SignatoryEngineModal
                    show={showModal}
                    mode="create"
                    record={null}
                    companies={companies}
                    contents={contents}
                    onHide={() => { setShowModal(false); }}
                    onSave={handleSave}
                    submitting={submitting}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default SignatoryEngine;