"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PageAccessGuard from "@/components/guards/PageAccessGuard";
import PageTitle from "@/components/ui/PageTitle";
import ModuleStateGuard from "@/components/guards/ModuleStateGuard";
import InfoAlert from "@/components/ui/InfoAlert";
import { useModulePermissions } from "@/hooks/useModulePermissions";
import useModuleUtils from "@/hooks/useModuleUtils";
import useModuleFilters from "@/hooks/useModuleFilters";
import { useRecordActions, ModuleActionModals } from "@/hooks/useRecordActions";
import { showToast } from "@/utils/toast";

import { projectSignatoryApi } from "./utils/projectSignatoryApi";
import ProjectSignatoryFilters from "./components/ProjectSignatoryFilters";
import { useProjectSignatoryTableConfig } from "./hooks/useProjectSignatoryTableConfig";
import SmartTableSection from "@/components/table/SmartTableSection";

import CreateLayerModal from "./components/CreateLayerModal";
import EditLayerModal from "./components/EditLayerModal";
import ViewLayerModal from "./components/ViewLayerModal";
import DeleteConfirmModal from "@/components/modals/DeleteConfirmModal";

const FEATURE_NAME = "project-signatory";
const EMPTY_FORM_DATA = {
    name: "",
    layer_number: "",
    employee_ids: [] 
};

const ProjectSignatoryPage = () => {
    // 1. Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        "view", "create", "update", "delete", "audit-view", "audit-view-model"
    ]);

    // 2. Utils Loader
    const [company, setCompany] = useState("");

    const {
        initLoading,
        companies = [],
        fetchProjects,
        fetchEmployees,
    } = useModuleUtils(
        projectSignatoryApi.getUtils,
        {
            companies: [],
            projects: {
            paginated: true,
            default: [],
            deps: [company] 
            },
            employees: {
                paginated: true,
                default: [],
                deps: [company],
                singularKey: 'employee',
                searchParam: 'employee_search',
            },
        },
        {
            companyId: company,
            setCompanyId: setCompany,
            urlKey: "company",
            useParamsObject: true,
            errorMessage: "Failed to load project signatory options",
        }
    );

    // Stabilize paginated fetchers to prevent unnecessary re-fetches when component re-renders
    const fetchProjectsRef = useRef(fetchProjects);
    const fetchEmployeesRef = useRef(fetchEmployees);
    
    useEffect(() => {
        fetchProjectsRef.current = fetchProjects;
        fetchEmployeesRef.current = fetchEmployees;
    }, [fetchProjects, fetchEmployees]);

    const stableFetchProjects = useCallback((search, page) => {
        return fetchProjectsRef.current?.(search, page);
    }, []);

    const stableFetchEmployees = useCallback((search, page) => {
        return fetchEmployeesRef.current?.(search, page);
    }, []);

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
        filterKeys: ["project"],
        defaultPageSize: 20,
        urlCompanyKey: "company",
    });

    const [selectedProjectRaw, setSelectedProjectRaw] = useState(null);
    const [urlProjectName, setUrlProjectName] = useState("");
    const [initialSignatories, setInitialSignatories] = useState([]);

    // Resolve project details on mount / URL load
    useEffect(() => {
        if (activeFilters.project && company) {
            projectSignatoryApi.getUtils({
                company_id: company,
                project: "true",
                project_search: activeFilters.project,
            }).then((res) => {
                const found = res?.projects?.results?.find(p => String(p.project_code) === String(activeFilters.project));
                if (found) {
                    setSelectedProjectRaw(found);
                    setUrlProjectName(found.project_name);
                } else {
                    setSelectedProjectRaw(null);
                    setUrlProjectName("");
                }
            }).catch(() => {
                setSelectedProjectRaw(null);
                setUrlProjectName("");
            });
        } else {
            setSelectedProjectRaw(null);
            setUrlProjectName("");
        }
    }, [activeFilters.project, company]);

    const onCompanyChange = useCallback((newCompanyId) => {
        handleCompanyChange(newCompanyId);
        setSelectedProjectRaw(null);
        setUrlProjectName("");
    }, [handleCompanyChange]);

    // 4. Fetch Paginated List
    const [itemsList, setItemsList] = useState([]);
    const [tableLoading, setTableLoading] = useState(false);
    const [apiError, setApiError] = useState(null);
    const [totalRecords, setTotalRecords] = useState(0);
    const [totalPages, setTotalPages] = useState(1);

    const fetchItems = useCallback(async (projectCode, page = 1, limit = 20, filters = {}) => {
        if (!projectCode) {
            setItemsList([]);
            setTotalRecords(0);
            setTotalPages(1);
            return;
        }
        setTableLoading(true);
        setApiError(null);
        try {
            const search = typeof filters === "string" ? filters : (filters?.search || "");
            const data = await projectSignatoryApi.getLayers(projectCode, page, limit, search);
            setItemsList(data?.results || []);
            setTotalRecords(data?.count || 0);
            setTotalPages(data?.total_pages || 1);
        } catch (err) {
            if (err.status === 404 || err.status === 500) {
                setApiError(err);
            } else {
                showToast(err.message || "Failed to fetch project signatory layers.", "danger");
            }
        } finally {
            setTableLoading(false);
        }
    }, []);

    const pagination = useMemo(() => ({
        currentPage: pageNo,
        totalPage: totalPages,
        totalRecords: totalRecords,
        previousPage: pageNo > 1 ? pageNo - 1 : null,
        nextPage: pageNo < totalPages ? pageNo + 1 : null,
    }), [pageNo, totalPages, totalRecords]);

    useEffect(() => {
        if (activeFilters.project && !initLoading) {
            fetchItems(activeFilters.project, pageNo, pageSize, activeFilters);
        }
    }, [activeFilters.project, pageNo, pageSize, activeFilters, fetchItems, initLoading]);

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
        ...patch 
    }));
    const resetForm = () => setFormData(EMPTY_FORM_DATA);

    const selectedCompany = useMemo(() => companies.find(c => String(c.id) === String(company)) || null, [companies, company]);
    const selectedProject = useMemo(() => selectedProjectRaw, [selectedProjectRaw]);

    const recordActions = useRecordActions({
        modelName: "Project Signatory Layer",
        selectedCompany: company,
        urlCompanyKey: "company",
        historyApiFn: (id) => projectSignatoryApi.getHistory(id),
        modelHistoryApiFn: () => projectSignatoryApi.getHistory(null),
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
        setFormData((prev) => ({
            ...prev,
            layer_number: totalRecords + 1,
        }));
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

        projectSignatoryApi.getDetailsById(record.id)
            .then((detail) => {
                setFormData({
                    ...EMPTY_FORM_DATA,
                    name: detail.name,
                    layer_number: detail.layer_number,
                    employee_ids: detail.signatories?.map((s) => String(s.employee_id)) || [],
                });
                setInitialSignatories(detail.signatories || []);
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

        projectSignatoryApi.getDetailsById(record.id)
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
            await projectSignatoryApi.create({
                project: selectedProject?.project_code || activeFilters.project,
                name: name.trim(),
                signatories: employee_ids,
            });
            showToast("Layer created successfully.", "success");
            setShowCreate(false);
            resetForm();
            fetchItems(activeFilters.project, pageNo, pageSize, activeFilters);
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
            await projectSignatoryApi.update(selectedLayer.id, {
                name: name.trim(),
                signatories: employee_ids,
            });
            showToast("Layer updated successfully.", "success");
            setShowEdit(false);
            resetForm();
            fetchItems(activeFilters.project, pageNo, pageSize, activeFilters);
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
            await projectSignatoryApi.delete(selectedLayer.id);
            showToast("Layer deleted successfully.", "success");
            setShowDelete(false);
            setSelectedLayer(null);
            fetchItems(activeFilters.project, pageNo, pageSize, activeFilters);
        } catch (e) {
            showToast(`Failed to delete layer: ${e.message}`, "danger");
        } finally {
            setSubmitting(false);
        }
    };

    const resetFilters = useCallback(() => {
        handleClearFilters();
        setSelectedProjectRaw(null);
        setUrlProjectName("");
        if (companies.length > 0) {
            onCompanyChange(companies[0].id.toString());
        } else {
            onCompanyChange("");
        }
    }, [companies, handleClearFilters, onCompanyChange]);

    const { columns, actions } = useProjectSignatoryTableConfig({
        can,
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
                subName="Project Signatory"
                title="Project Signatory"
            >
                <PageTitle title="Project Signatory" />

                <ProjectSignatoryFilters
                    companies={companies}
                    selectedCompanyId={company}
                    onCompanyChange={onCompanyChange}
                    fetchProjects={stableFetchProjects}
                    selectedProjectCode={activeFilters.project || ""}
                    onProjectChange={(val, payload) => {
                        handleFilterChange("project", val);
                        if (payload) {
                            setSelectedProjectRaw(payload);
                            setUrlProjectName(payload.project_name || payload.label?.split(" (")[0] || "");
                        } else {
                            setSelectedProjectRaw(null);
                            setUrlProjectName("");
                        }
                    }}
                    can={can}
                    onCreateClick={openCreate}
                    selectedProjectName={urlProjectName || ""}
                    onAuditHistoryClick={recordActions.modelHistoryModal.show}
                    resetFilters={resetFilters}
                />

                {!activeFilters.project && (
                    <InfoAlert>
                        <strong>How project signatory layers work:</strong> Each Project has ordered approval layers.
                        Layer 1 approves first, then Layer 2, and so on.
                        Select a <strong>Company</strong>, then a <strong>Project</strong> to view and manage its signatory layers.
                    </InfoAlert>
                )}

                <SmartTableSection
                    title="Project Signatories List"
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
                        page: "1" 
                    })}
                    onPageChange={(p) => patchUrl({ page: String(p) })}
                    onRowClick={(r) => {
                        if (can.view) {
                            openView(r);
                        }
                    }}
                    rowClassName="entity-list-row cursor-pointer"
                    emptyText={!activeFilters.project ? "Select a Project to load signatory layers." : "No Signatory Layers found."}
                    selectCompanyText="Select A Company To Load Layers."
                />

                <CreateLayerModal
                    show={showCreate}
                    onHide={() => { setShowCreate(false); resetForm(); }}
                    selectedCompany={selectedCompany}
                    selectedProject={selectedProject}
                    formData={formData}
                    onChange={patchForm}
                    fetchEmployees={stableFetchEmployees}
                    submitting={submitting}
                    onSubmit={handleCreate}
                />

                <EditLayerModal
                    show={showEdit}
                    onHide={() => { setShowEdit(false); resetForm(); setSelectedLayer(null); }}
                    layer={selectedLayer}
                    formData={formData}
                    onChange={patchForm}
                    fetchEmployees={stableFetchEmployees}
                    initialSignatories={initialSignatories}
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

export default ProjectSignatoryPage;
