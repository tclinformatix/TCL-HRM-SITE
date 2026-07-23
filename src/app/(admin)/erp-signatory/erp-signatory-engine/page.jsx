"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import PageAccessGuard from "@/components/guards/PageAccessGuard";
import PageTitle from "@/components/ui/PageTitle";
import ModuleStateGuard from "@/components/guards/ModuleStateGuard";
import { useModulePermissions } from "@/hooks/useModulePermissions";
import useCompanyFilter from "@/hooks/useCompanyFilter";
import useDependencyDropdowns from "@/hooks/useDependencyDropdowns";
import useFetchList from "@/hooks/useFetchList";
import { useRecordActions, ModuleActionModals } from "@/hooks/useRecordActions";
import { showToast } from "@/utils/toast";

import { signatoryEngineApi } from "./utils/signatoryEngineApi";
import SignatoryEngineFilters from "./components/SignatoryEngineFilters";
import { useSignatoryEngineTableConfig } from "./hooks/useSignatoryEngineTableConfig";
import SmartTableSection from "@/components/table/SmartTableSection";
import { useModal } from "@/hooks/useModalView";
import CreateEngineModal from "./modals/CreateEngineModal";

const FEATURE_NAME = "erp-signatory-engine";

const SignatoryEngine = () => {
    const router = useRouter();

    // 1. Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        "view", "create", "update", "delete", "audit-view", "audit-view-model"
    ]);

    // 2. Global Company Context
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() => signatoryEngineApi.getUtils({ static: "true" }).then((r) => r.companies || []));

    // 3. Cascading Dropdowns & URL Sync
    const {
        appliedFilters,
        fields,
        handleFilterChange,
        handleClearFilters,
        searchText,
        setSearchText,
        pageNo,
        pageSize,
        activeFilters,
        activeFilterCount,
        patchUrl,
    } = useDependencyDropdowns(
        signatoryEngineApi.getUtils,
        {
            company: {
                value: company,
                queryParamKey: "company_id",
            },
            content_type: {
                dependsOn: "company",
                apiKey: "content_type",
                responseKey: "content_type",
                queryParamKey: "task_content_type",
                valueKey: "id",
                labelKey: (item) => {
                    if (item.task_type_id !== null && item.task_type_id !== undefined) {
                        return `${item.label} (${item.task_type_id})`;
                    }
                    return item.label;
                },
                pageParam: "content_type_page",
                label: "Task Type",
            },
        },
        { defaultPageSize: 20 }
    );

    // 4. Fetch Paginated List
    const fetchEngineList = useCallback(async ({ companyId, page, pageSize, search, task_content_type }) => {
        return signatoryEngineApi.getData(
            companyId,
            null,
            pageSize,
            page,
            search || undefined,
            task_content_type || undefined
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
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: activeFilters,
        passAsObject: true,
        autoFetch: !initLoading && !!company,
        errorMessage: "Failed to fetch signatory engine records.",
    });

    // Modals & Record Actions Setup
    const [submitting, setSubmitting] = useState(false);
    const createModal = useModal();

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
            createModal.hide();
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
                    companyOptions={companies}
                    company={company}
                    onCompanyChange={handleCompanyChange}
                    fields={fields}
                    onFilterChange={handleFilterChange}
                    onResetFilters={handleClearFilters}
                    activeFilterCount={activeFilterCount}
                    appliedFilters={appliedFilters}
                    can={can}
                    onCreateClick={createModal.show}
                    onAuditHistoryClick={recordActions.modelHistoryModal.show}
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

                <CreateEngineModal
                    show={createModal.open}
                    onHide={createModal.hide}
                    onSubmit={handleSave}
                    submitting={submitting}
                    preselectedCompanyId={company}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default SignatoryEngine;