"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import PageAccessGuard from "@/components/guards/PageAccessGuard";
import PageTitle from "@/components/ui/PageTitle";
import ModuleStateGuard from "@/components/guards/ModuleStateGuard";
import InfoAlert from "@/components/ui/InfoAlert";
import { useModulePermissions } from "@/hooks/useModulePermissions";
import useModuleUtils from "@/hooks/useModuleUtils";
import useModuleFilters from "@/hooks/useModuleFilters";
import useFetchList from "@/hooks/useFetchList";
import { useRecordActions, ModuleActionModals } from "@/hooks/useRecordActions";
import useOpt from "@/hooks/useOpt";
import { showToast } from "@/utils/toast";

import { signatoryLayerApi } from "./utils/signatoryLayerApi";
import SignatoryLayerFilters from "./components/SignatoryLayerFilters";
import { useSignatoryLayerTableConfig } from "./hooks/useSignatoryLayerTableConfig";
import SmartTableSection from "@/components/table/SmartTableSection";

import CreateLayerModal from "./modals/CreateLayerModal";
import EditLayerModal from "./modals/EditLayerModal";
import ViewLayerModal from "./modals/ViewLayerModal";
import DeleteConfirmModal from "@/components/modals/DeleteConfirmModal";

const FEATURE_NAME = "erp-signatory-layers";
const EMPTY_FORM_DATA = {
    name: "",
    layer_number: "",
    employee_ids: [],
    can_override: false,
};

const SignatoryLayersPage = () => {
    // 1. Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        "view", "create", "update", "delete", "audit-view", "audit-view-model"
    ]);

    // 2. Utils Loader
    const [company, setCompany] = useState("");

    const fetchLayersUtils = useCallback(async (companyId) => {
        const data = await signatoryLayerApi.getUtils();
        
        let enginesList = [];
        let employeesList = [];
        if (companyId) {
            try {
                const detailRes = await signatoryLayerApi.getUtils({ company_id: companyId, employee: true });
                enginesList = detailRes?.engine || detailRes?.engines || [];
                const rawEmp = detailRes?.employees;
                employeesList = Array.isArray(rawEmp) ? rawEmp : (rawEmp?.results || []);
            } catch (err) {
                // ignore
            }
        }
        
        return {
            companies: data?.companies || [],
            engines: enginesList,
            employees: employeesList,
        };
    }, []);

    const {
        initLoading,
        companies = [],
        engines = [],
        employees = [],
    } = useModuleUtils(
        fetchLayersUtils,
        {
            companies: [],
            engines: {
                default: [],
                deps: [company],
            },
            employees: {
                default: [],
                deps: [company],
            },
        },
        {
            companyId: company,
            setCompanyId: setCompany,
            urlKey: "company",
            errorMessage: "Failed to load signatory layer options",
        }
    );

    const companyOptions = useOpt(companies, "id", "company_name");
    const engineOptions = useOpt(engines, "id", "name");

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
        filterKeys: ["engine"],
        defaultPageSize: 20,
        urlCompanyKey: "company",
    });

    const onCompanyChange = useCallback((newCompanyId) => {
        handleCompanyChange(newCompanyId);
        patchUrl({
            company: newCompanyId,
            engine: "",
            page: "1",
            search: "",
        });
    }, [handleCompanyChange, patchUrl]);

    // 4. Fetch Paginated List
    const fetchLayersList = useCallback(async (engineId, size, pageNum, filters) => {
        return signatoryLayerApi.getLayers(
            engineId,
            pageNum,
            size,
            filters.search || undefined
        );
    }, []);

    const {
        dataList: itemsList,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchItems,
    } = useFetchList(fetchLayersList, {
        errorMessage: "Failed to fetch signatory layers.",
    });

    useEffect(() => {
        if (activeFilters.engine && !initLoading) {
            fetchItems(activeFilters.engine, pageNo, pageSize, activeFilters);
        }
    }, [activeFilters.engine, pageNo, pageSize, activeFilters, fetchItems, initLoading]);

    // Modals & Record Actions Setup
    const [selectedLayer, setSelectedLayer] = useState(null);
    const [viewLayerDetail, setViewLayerDetail] = useState(null);
    const [loadingLayerDetail, setLoadingLayerDetail] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [showCreate, setShowCreate] = useState(false);
    const [showEdit, setShowEdit] = useState(false);
    const [showView, setShowView] = useState(false);
    const [showDelete, setShowDelete] = useState(false);
    const [showRecordHistory, setShowRecordHistory] = useState(false);

    const [formData, setFormData] = useState(EMPTY_FORM_DATA);
    const patchForm = (patch) => setFormData((prev) => ({
        ...prev,
        ...patch,
    }));
    const resetForm = () => setFormData(EMPTY_FORM_DATA);

    const selectedCompany = useMemo(() => companies.find(c => String(c.id) === String(company)) || null, [companies, company]);
    const selectedEngine = useMemo(() => engines.find(e => String(e.id) === String(activeFilters.engine)) || null, [engines, activeFilters.engine]);

    const recordActions = useRecordActions({
        modelName: "Signatory Layers Configuration",
        selectedCompany: company,
        urlCompanyKey: "company",
        historyApiFn: (id) => signatoryLayerApi.getHistory(id),
        modelHistoryApiFn: () => signatoryLayerApi.getHistory(null),
        recordLabel: (row) => row?.name || "Signatory Layer",
    });

    useEffect(() => {
        if (showRecordHistory && selectedLayer) {
            recordActions.setSelectedRecord(selectedLayer);
            recordActions.recordHistoryModal.show();
            setShowRecordHistory(false);
        }
    }, [showRecordHistory, selectedLayer, recordActions]);

    const openCreate = () => {
        if (!company) {
            showToast("No company selected. Please select a company first.", "warning");
            return;
        }
        resetForm();
        setShowCreate(true);
    };

    const openEdit = (record) => {
        if (!company) {
            showToast("No company selected. Please select a company first.", "warning");
            return;
        }

        setSelectedLayer(record);
        resetForm();
        setLoadingLayerDetail(true);
        setShowEdit(true);

        signatoryLayerApi.getDetailsById(record.id)
            .then((detail) => {
                setSelectedLayer(detail);
                setFormData({
                    ...EMPTY_FORM_DATA,
                    name: detail.name,
                    layer_number: detail.layer_number,
                    employee_ids: detail.signatories ? detail.signatories.map((s) => s.employee_id) : [],
                    signatories: detail.signatories || [],
                    can_override: detail.can_override,
                });
            })
            .catch((e) => {
                showToast(`Failed to load layer details: ${e.message}`, "danger");
                setShowEdit(false);
            })
            .finally(() => setLoadingLayerDetail(false));
    };

    const openView = (record) => {
        setSelectedLayer(record);
        setViewLayerDetail(null);
        setLoadingLayerDetail(true);
        setShowView(true);

        signatoryLayerApi.getDetailsById(record.id)
            .then(setViewLayerDetail)
            .catch((e) => showToast(`Failed to load details: ${e.message}`, "danger"))
            .finally(() => setLoadingLayerDetail(false));
    };

    const handleCreate = async () => {
        const { name, layer_number, employee_ids } = formData;
        if (!name.trim() || !layer_number || !employee_ids.length) {
            showToast("Please fill all required fields.", "warning");
            return;
        }
        try {
            setSubmitting(true);
            await signatoryLayerApi.create({
                engine: activeFilters.engine,
                name: name.trim(),
                layer_number: Number(layer_number),
                signatories: employee_ids,
                can_override: formData.can_override,
            });
            showToast("Layer created successfully.", "success");
            setShowCreate(false);
            resetForm();
            fetchItems(activeFilters.engine, pageNo, pageSize, activeFilters);
        } catch (e) {
            showToast(`Failed to create layer: ${e.message}`, "danger");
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
                name: name.trim(),
                layer_number: Number(layer_number),
                signatories: employee_ids,
                can_override: formData.can_override,
            });
            showToast("Layer updated successfully.", "success");
            setShowEdit(false);
            resetForm();
            fetchItems(activeFilters.engine, pageNo, pageSize, activeFilters);
        } catch (e) {
            showToast(`Failed to update layer: ${e.message}`, "danger");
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
            fetchItems(activeFilters.engine, pageNo, pageSize, activeFilters);
        } catch (e) {
            showToast(`Failed to delete layer: ${e.message}`, "danger");
        } finally {
            setSubmitting(false);
        }
    };

    const resetFilters = useCallback(() => {
        handleClearFilters();
        if (companies.length > 0) {
            onCompanyChange(companies[0].id.toString());
        } else {
            onCompanyChange("");
        }
    }, [companies, handleClearFilters, onCompanyChange]);

    const { columns, actions } = useSignatoryLayerTableConfig({
        openView,
        openEdit,
        setSelectedLayer,
        setShowDelete,
        setShowRecordHistory,
    });

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Signatory Layer"
                title="Signatory Layer"
            >
                <PageTitle title="Signatory Layer" />

                <SignatoryLayerFilters
                    companies={companyOptions}
                    selectedCompanyId={company}
                    onCompanyChange={onCompanyChange}
                    engines={engineOptions}
                    selectedEngineId={activeFilters.engine || ""}
                    onEngineChange={(val) => handleFilterChange("engine", val)}
                    can={can}
                    onCreateClick={openCreate}
                    selectedEngineName={selectedEngine?.name || ""}
                    onAuditHistoryClick={recordActions.modelHistoryModal.show}
                    resetFilters={resetFilters}
                />

                {!activeFilters.engine && (
                    <InfoAlert>
                        <strong>How signatory layers work:</strong> Each Engine has ordered approval layers.
                        Layer 1 approves first, then Layer 2, and so on.
                        Select a <strong>Company</strong>, then an <strong>Engine</strong> to view and manage its layers.
                    </InfoAlert>
                )}

                <SmartTableSection
                    title="Signatory Layers"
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
                            openView(r);
                        }
                    }}
                    rowClassName="entity-list-row cursor-pointer"
                    emptyText={!activeFilters.engine ? "Select an Engine to load layers." : "No Signatory Layers found."}
                    selectCompanyText="Select A Company To Load Layers."
                />

                <CreateLayerModal
                    show={showCreate}
                    onHide={() => { setShowCreate(false); resetForm(); }}
                    companyId={company}
                    selectedCompany={selectedCompany}
                    selectedEngine={selectedEngine}
                    formData={formData}
                    onChange={patchForm}
                    submitting={submitting}
                    onSubmit={handleCreate}
                />

                <EditLayerModal
                    show={showEdit}
                    onHide={() => { setShowEdit(false); resetForm(); setSelectedLayer(null); }}
                    companyId={company}
                    selectedCompany={selectedCompany}
                    layer={selectedLayer}
                    formData={formData}
                    onChange={patchForm}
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

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default SignatoryLayersPage;