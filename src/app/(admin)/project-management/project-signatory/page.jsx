"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Col, Row } from "react-bootstrap";
import PageAccessGuard from "@/components/guards/PageAccessGuard";
import PageTitle from "@/components/ui/PageTitle";
import ModuleStateGuard from "@/components/guards/ModuleStateGuard";
import InfoAlert from "@/components/ui/InfoAlert";
import useModulePermissions from "@/hooks/useModulePermissions";
import useCompanyFilter from "@/hooks/useCompanyFilter";
import useDependencyDropdowns from "@/hooks/useDependencyDropdowns";
import useFetchList from "@/hooks/useFetchList";
import useRecordActions, { ModuleActionModals } from "@/hooks/useRecordActions";
import { showToast } from "@/utils/toast";

import { projectSignatoryApi } from "./utils/projectSignatoryApi";
import ProjectSignatoryFilters from "./components/ProjectSignatoryFilters";
import { useProjectSignatoryTableConfig } from "./hooks/useProjectSignatoryTableConfig";
import SmartTableSection from "@/components/table/SmartTableSection";

import CreateLayerModal from "./modals/CreateLayerModal";
import EditLayerModal from "./modals/EditLayerModal";
import ViewLayerModal from "./modals/ViewLayerModal";
import { useModal } from "@/hooks/useModalView";

const FEATURE_NAME = "project-signatory";
const EMPTY_FORM_DATA = {
    name: "",
    layer_number: "",
    employee_ids: [] 
};

const ProjectSignatoryPage = () => {
    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        "view", "create", "update", "delete", "audit-view", "audit-view-model"
    ]);

    // ── 1. Fetch companies list & manage active company selection context ──────
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() => projectSignatoryApi.getUtils({ static: 'true' }).then((r) => r.companies || []));

    const [selectedProject, setSelectedProject] = useState(null);
    const [initialSignatories, setInitialSignatories] = useState([]);

    // Derived project name (resolved from raw API project object or manual select payload)
    const selectedProjectName = useMemo(() => {
        if (!selectedProject) return "";
        return selectedProject.project_name || selectedProject.label?.split(" (")[0] || "";
    }, [selectedProject]);

    // ── Cascading Dropdown Schema ──────────────────────────────────────────────
    const dropdownFields = useMemo(() => ({
        project: {
            dependsOn: 'company',
            apiKey: 'project',
            queryParamKey: 'project',
            responseKey: 'projects',
            searchParam: 'project_search',
            pageParam: 'project_page',
            label: 'Project',
            valueKey: 'project_code',
            labelKey: (item) => `${item.project_name} (${item.project_code})`,
        },
        employee: {
            dependsOn: 'company',
            apiKey: 'employee',
            responseKey: 'employees',
            searchParam: 'employee_search',
            pageParam: 'employee_page',
            valueKey: 'employee_id',
            labelKey: (item) => `${item.employee_full_name} (${item.employee_id})`,
        },
    }), []);

    // ── 2. Setup cascading dropdown filters & standard URL sync ────────────────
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
        fetchers,
    } = useDependencyDropdowns(
        projectSignatoryApi.getUtils,
        {
            company: {
                value: company,
                queryParamKey: 'company_id',
            },
            project: dropdownFields.project,
            employee: dropdownFields.employee,
        },
        {
            defaultPageSize: 20,
        }
    );

    // Resolve project details on mount / URL load
    useEffect(() => {
        if (activeFilters.project && company) {
            projectSignatoryApi.getUtils({
                company_id: company,
                project: "true",
                project_search: activeFilters.project,
            }).then((res) => {
                const found = res?.projects?.results?.find(p => String(p.project_code) === String(activeFilters.project));
                setSelectedProject(found || null);
            }).catch(() => {
                setSelectedProject(null);
            });
        } else {
            setSelectedProject(null);
        }
    }, [activeFilters.project, company]);

    const onCompanyChange = useCallback((newCompanyId) => {
        handleCompanyChange(newCompanyId);
        setSelectedProject(null);
    }, [handleCompanyChange]);

    // ── 3. Fetch Paginated List ───────────────────────────────────────────────
    const {
        dataList: itemsList,
        loading: tableLoading,
        apiError,
        setApiError,
        pagination,
        fetchList: fetchItems,
    } = useFetchList(
        useCallback((projectCode, limit, page, filters) => {
            const search = typeof filters === "string" ? filters : (filters?.search || "");
            return projectSignatoryApi.getLayers(projectCode, page, limit, search);
        }, []),
        {
            companyId: activeFilters.project || undefined,
            page: pageNo,
            pageSize: pageSize,
            filters: activeFilters,
            autoFetch: !initLoading && !!activeFilters.project,
            errorMessage: "Failed to fetch project signatory layers.",
        }
    );

    // ── Modals & Row Actions Setup ────────────────────────────────────────────
    const createModal = useModal();
    const editModal = useModal();
    const viewModal = useModal();

    const [selectedLayer, setSelectedLayer] = useState(null);
    const [viewLayerDetail, setViewLayerDetail] = useState(null);
    const [loadingLayerDetail, setLoadingLayerDetail] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [formData, setFormData] = useState(EMPTY_FORM_DATA);
    const patchForm = (patch) => setFormData((prev) => ({
        ...prev,
        ...patch 
    }));
    const resetForm = () => setFormData(EMPTY_FORM_DATA);

    const selectedCompany = useMemo(() => companies.find(c => String(c.id) === String(company)) || null, [companies, company]);

    const recordActions = useRecordActions({
        modelName: "Project Signatory Layer",
        selectedCompany: company,
        urlCompanyKey: "company",
        deleteApiFn: projectSignatoryApi.delete,
        historyApiFn: (id) => projectSignatoryApi.getHistory(id),
        modelHistoryApiFn: () => projectSignatoryApi.getHistory(null),
        recordLabel: (row) => row?.name || "Signatory Layer",
        onDeleteSuccess: () => {
            fetchItems(activeFilters.project, pageNo, pageSize, activeFilters);
        },
    });

    const openCreate = () => {
        if (!company) {
            showToast("No company selected. Please select a company first.", "warning");
            return;
        }
        resetForm();
        setFormData((prev) => ({
            ...prev,
            layer_number: (pagination?.totalRecords || 0) + 1,
        }));
        createModal.show();
    };

    const openEdit = (record) => {
        if (!company) {
            showToast("No company selected. Please select a company first.", "warning");
            return;
        }

        setSelectedLayer(record);
        resetForm();
        setLoadingLayerDetail(true);
        editModal.show();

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
                editModal.hide();
            })
            .finally(() => setLoadingLayerDetail(false));
    };

    const openView = (record) => {
        setSelectedLayer(record);
        setViewLayerDetail(null);
        setLoadingLayerDetail(true);
        viewModal.show();

        projectSignatoryApi.getDetailsById(record.id)
            .then(setViewLayerDetail)
            .catch((e) => showToast(`Failed to load details: ${e.message}`, "danger"))
            .finally(() => setLoadingLayerDetail(false));
    };

    const handleCreate = async () => {
        const { name, layer_number, employee_ids } = formData;
        if (!name?.trim() || !layer_number || !employee_ids?.length) {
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
            createModal.hide();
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
        if (!name?.trim() || !layer_number || !employee_ids?.length) {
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
            editModal.hide();
            resetForm();
            fetchItems(activeFilters.project, pageNo, pageSize, activeFilters);
        } catch (e) {
            showToast(`Failed to update layer: ${e.message}`, "danger");
        } finally {
            setSubmitting(false);
        }
    };

    const { columns, actions } = useProjectSignatoryTableConfig({
        can,
        onView: openView,
        onEdit: openEdit,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
    });

    const enrichedAppliedFilters = useMemo(() => {
        return appliedFilters.map(f => {
            if (f.key === 'project' && selectedProjectName) {
                return {
                    ...f,
                    value: `${selectedProjectName} (${activeFilters.project})`
                };
            }
            return f;
        });
    }, [appliedFilters, selectedProjectName, activeFilters.project]);

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Project Management"
                title="Project Signatory"
            >
                <PageTitle title="Project Signatory" />

                <Row className="mb-3">
                    <Col xs={12}>
                        <ProjectSignatoryFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={onCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={enrichedAppliedFilters}
                            canCreate={can.create}
                            canAuditViewModel={can.auditViewModel}
                            onCreateClick={openCreate}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={initLoading}
                            selectedProjectCode={activeFilters.project || ""}
                        />
                    </Col>
                </Row>

                {!activeFilters.project && (
                    <Row className="mb-3">
                        <Col xs={12}>
                            <InfoAlert>
                                <strong>How project signatory layers work:</strong> Each Project has ordered approval layers.
                                Layer 1 approves first, then Layer 2, and so on.
                                Select a <strong>Company</strong>, then a <strong>Project</strong> to view and manage its signatory layers.
                            </InfoAlert>
                        </Col>
                    </Row>
                )}

                <Row>
                    <Col xs={12}>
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
                            onPageSizeChange={(size) => patchUrl({
                                page_size: String(size),
                                page: '1',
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
                    </Col>
                </Row>

                <CreateLayerModal
                    show={createModal.open}
                    onHide={() => { createModal.hide(); resetForm(); }}
                    selectedCompany={selectedCompany}
                    selectedProject={selectedProject}
                    formData={formData}
                    onChange={patchForm}
                    fetchEmployees={fetchers.employee}
                    submitting={submitting}
                    onSubmit={handleCreate}
                />

                <EditLayerModal
                    show={editModal.open}
                    onHide={() => { editModal.hide(); resetForm(); setSelectedLayer(null); }}
                    layer={selectedLayer}
                    formData={formData}
                    onChange={patchForm}
                    fetchEmployees={fetchers.employee}
                    initialSignatories={initialSignatories}
                    loadingDetail={loadingLayerDetail}
                    submitting={submitting}
                    onSubmit={handleEdit}
                />

                <ViewLayerModal
                    show={viewModal.open}
                    onHide={() => { viewModal.hide(); setViewLayerDetail(null); setSelectedLayer(null); }}
                    layer={viewLayerDetail}
                    loading={loadingLayerDetail}
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default ProjectSignatoryPage;
