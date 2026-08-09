'use client';

import { useMemo, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import PageTitle from '@/components/ui/PageTitle';
import { useModal } from '@/hooks/useModalView';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useFetchList from '@/hooks/useFetchList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { showToast } from '@/utils/toast';

// Module-Specific API, Components, and Table Config
import { boqLineItemApi, boqBudgetingApi, boqLineItemBulkApi } from './utils/boqItemApi';
import CreateBoqItemModal from './modals/CreateBoqItemModal';
import EditBoqItemModal from './modals/EditBoqItemModal';
import BoqItemFilters from './components/BoqItemFilters';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useBoqItemTableConfig } from './hooks/useBoqItemTableConfig';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';

const BoqItemsAllPage = () => {
    const FEATURE_NAME = 'boq-items';
    const router = useRouter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, can: uiPermissions } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'export',
        'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json',
    ]);

    // Feature permissions for inline create
    const { hasPermission: hasFeaturePermission } = useBulkPagePermissions({
        'work-breakdown':      ['create'],
        'work-type':           ['create'],
        'unit-of-measurement': ['create'],
    });
    const canCreateWorkBreakdown = hasFeaturePermission('work-breakdown', 'create');
    const canCreateWorkType      = hasFeaturePermission('work-type',      'create');
    const canCreateUnit          = hasFeaturePermission('unit-of-measurement', 'create');

    // ── Cascading Dropdown Schema ──────────────────────────────────────────────
    const dropdownFields = useMemo(() => ({
        project: {
            dependsOn: 'company',
            apiKey: 'project',
            queryParamKey: 'project_code',
            responseKey: 'projects',
            searchParam: 'project_search',
            pageParam: 'project_page',
            label: 'Project',
            valueKey: 'project_code',
            labelKey: (p) => (p.project_name ? `${p.project_name} (${p.project_code})` : p.project_code || ''),
        },
        boq_header: {
            dependsOn: 'project',
            apiKey: 'boq_header',
            queryParamKey: 'boq_header_code',
            responseKey: 'boq_header',
            searchParam: 'boq_header_search',
            pageParam: 'boq_header_page',
            label: 'BOQ Header',
            valueKey: 'code',
            labelKey: (bh) => bh.code + (bh.title ? ` — ${bh.title}` : ''),
        },
        work_type: {
            dependsOn: 'project',
            apiKey: 'work_type',
            queryParamKey: 'work_type_id',
            responseKey: 'work_type',
            searchParam: 'work_type_search',
            pageParam: 'work_type_page',
            label: 'Work Type',
            valueKey: 'id',
            labelKey: 'work_type',
        },
        work_breakdown: {
            dependsOn: 'work_type',
            apiKey: 'work_breakdown',
            queryParamKey: 'work_breakdown_id',
            responseKey: 'work_breakdown',
            searchParam: 'work_breakdown_search',
            pageParam: 'work_breakdown_page',
            label: 'Work Breakdown',
            valueKey: 'id',
            labelKey: (wb) => `${wb.name} (${wb.code})`,
        },
    }), []);

    // ── 1. Fetch companies list & manage active company selection context ──────
    const {
        companies,
        companyId: company,
        loading: initLoading,
        handleCompanyChange,
    } = useCompanyFilter(() => boqLineItemApi.getUtils({ static: 'true' }).then((r) => r.companies || []));

    // ── 2. Setup cascading dropdown filters & standard URL sync ────────────────
    const {
        appliedFilters,
        fields,
        options: dropdownOptions,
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
        boqLineItemApi.getUtils,
        {
            company: { value: company, queryParamKey: 'company_id' },
            project: dropdownFields.project,
            boq_header: dropdownFields.boq_header,
            work_type: dropdownFields.work_type,
            work_breakdown: dropdownFields.work_breakdown,
        },
        { defaultPageSize: 10 }
    );

    // ── 3. Fetch Paginated BOQ Items List ──────────────────────────────────────
    const {
        dataList: items,
        pagination,
        loading: tableLoading,
        apiError,
        setApiError,
        fetchList: fetchItems,
    } = useFetchList(boqLineItemApi.getAllCompany, {
        companyId: company,
        page: pageNo,
        pageSize: pageSize,
        filters: {
            projectCode: activeFilters.project_code || undefined,
            boqHeaderCode: activeFilters.boq_header_code || undefined,
            workBreakdownId: activeFilters.work_breakdown_id || undefined,
            search: activeFilters.search || undefined,
        },
        passAsObject: true,
        autoFetch: !initLoading,
        errorMessage: 'Failed to fetch BOQ items.',
        mapData: (data) =>
            (data?.results || []).map((item) => ({
                ...item,
                id: item.id,
            })),
    });

    // Modals & Record Actions setup
    const itemModal = useModal();
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();
    const [selectedRecord, setSelectedRecord] = useState(null);
    const [modalMode, setModalMode] = useState('create');
    const [submitting, setSubmitting] = useState(false);
    const [itemLoading, setItemLoading] = useState(false);

    const recordActions = useRecordActions({
        modelName: 'BOQ Item',
        basePath: '/project-management/boq-management/boq-items',
        selectedCompany: company,
        deleteApiFn: boqLineItemApi.delete,
        historyApiFn: boqLineItemApi.getHistory,
        modelHistoryApiFn: boqLineItemApi.getHistory,
        recordLabel: (row) => row?.work_breakdown_name || 'BOQ Item',
        onDeleteSuccess: () => {
            fetchItems(company, pageNo, pageSize, {
                projectCode: activeFilters.project_code || undefined,
                boqHeaderCode: activeFilters.boq_header_code || undefined,
                workBreakdownId: activeFilters.work_breakdown_id || undefined,
                search: activeFilters.search || undefined,
            });
        },
    });

    // Auto-create Budgeting Header from a BOQ item
    const [creatingBudgetRowId, setCreatingBudgetRowId] = useState(null);

    const handleAutoCreateBudget = useCallback(async (row) => {
        if (creatingBudgetRowId) return;
        setCreatingBudgetRowId(row.id);
        try {
            const created = await boqBudgetingApi.create({
                boq_header_line: String(row.id),
                title: row.item_name || row.code || '',
                vat: 0,
            });
            showToast('Budgeting header created successfully.', 'success');
            router.push(`/project-management/budget-management/budget-items/${created.id}?company_id=${company}&from=boq-items`);
        } catch (err) {
            showToast(err.message || 'Failed to create budgeting header.', 'danger');
        } finally {
            setCreatingBudgetRowId(null);
        }
    }, [company, router, creatingBudgetRowId]);

    const [exportingRowId, setExportingRowId] = useState(null);

    const handleExportPdf = useCallback(async (row) => {
        if (exportingRowId) return;
        setExportingRowId(row.id);
        try {
            const blob = await boqLineItemApi.exportPdf(row.id);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `BOQ_Item_Statement_${row.code || row.id}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (err) {
            showToast(err.message || 'Failed to export PDF.', 'danger');
        } finally {
            setExportingRowId(null);
        }
    }, [exportingRowId]);

    const openCreateModal = () => {
        setSelectedRecord(null);
        setModalMode('create');
        itemModal.show();
    };

    const openEditModal = async (row) => {
        setItemLoading(true);
        try {
            const full = await boqLineItemApi.getById(row.id);
            setSelectedRecord(full);
            setModalMode('edit');
            itemModal.show();
        } catch (err) {
            showToast(err.message || 'Failed to load item details.', 'danger');
        } finally {
            setItemLoading(false);
        }
    };

    const closeItemModal = () => {
        itemModal.hide();
        setSelectedRecord(null);
    };

    const handleSave = useCallback(async (payload) => {
        setSubmitting(true);
        try {
            if (modalMode === 'create') {
                await boqLineItemApi.create(payload);
                showToast('BOQ item created successfully.', 'success');
            } else {
                await boqLineItemApi.update(selectedRecord.id, payload);
                showToast('BOQ item updated successfully.', 'success');
            }
            closeItemModal();
            fetchItems(company, pageNo, pageSize, {
                projectCode: activeFilters.project_code || undefined,
                boqHeaderCode: activeFilters.boq_header_code || undefined,
                workBreakdownId: activeFilters.work_breakdown_id || undefined,
                search: activeFilters.search || undefined,
            });
        } catch (err) {
            showToast(err.message || 'Failed to save BOQ item.', 'danger');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selectedRecord, company, pageSize, pageNo, activeFilters, fetchItems]);

    const handleRowClick = useCallback((row) => {
        if (row.boq_budgeting_header_pk) {
            router.push(`/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${company}&from=boq-items`);
        } else {
            handleAutoCreateBudget(row);
        }
    }, [company, router, handleAutoCreateBudget]);

    // Table columns & actions hook
    const { columns, actions } = useBoqItemTableConfig({
        uiPermissions,
        selectedCompanyId: company,
        onEdit: openEditModal,
        onBudget: (row) => router.push(`/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${company}&from=boq-items`),
        onCreateBudget: handleAutoCreateBudget,
        onDelete: recordActions.deleteConfirmModal.show,
        onHistory: recordActions.recordHistoryModal.show,
        onExportPdf: handleExportPdf,
        exportingRowId,
        router,
    });

    const refreshItemUtils = useCallback(() => {
        if (fetchers.project) fetchers.project();
        if (fetchers.work_type) fetchers.work_type();
        if (fetchers.work_breakdown) fetchers.work_breakdown();
        if (fetchers.uom) fetchers.uom();
    }, [fetchers]);

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="BOQ Management"
                title="BOQ Items"
            >
                <PageTitle title="Bill Of Quotation (BOQ) Items" />

                <Row>
                    <Col xl={12}>
                        <BoqItemFilters
                            companyOptions={companies}
                            company={company}
                            onCompanyChange={handleCompanyChange}
                            fields={fields}
                            onFilterChange={handleFilterChange}
                            onResetFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            appliedFilters={appliedFilters}
                            canCreate={uiPermissions.create}
                            canAuditViewModel={uiPermissions.auditViewModel}
                            onCreateClick={openCreateModal}
                            onOpenHistory={recordActions.modelHistoryModal.show}
                            utilsLoading={initLoading}
                            can={uiPermissions}
                            onBulkUpload={bulkUploadModal.show}
                            onBulkHistory={bulkHistoryModal.show}
                            canExport={uiPermissions.export}
                            exportFilters={{
                                project_code: activeFilters.project_code || undefined,
                                boq_header_code: activeFilters.boq_header_code || undefined,
                                work_breakdown_id: activeFilters.work_breakdown_id || undefined,
                                search: activeFilters.search || undefined,
                            }}
                        />

                        <SmartTableSection
                            title="BOQ Items"
                            titleIcon="solar:clipboard-list-broken"
                            company={company}
                            data={items}
                            columns={columns}
                            actions={actions}
                            pagination={pagination}
                            tableLoading={tableLoading || itemLoading}
                            searchPlaceholder="Search by Code, Item, Unit name and symbol..."
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onRowClick={handleRowClick}
                            emptyText="No BOQ items found."
                            selectCompanyText="Select a company to view BOQ items."
                        />
                    </Col>
                </Row>

                <CreateBoqItemModal
                    show={itemModal.open && modalMode === 'create'}
                    onHide={closeItemModal}
                    onSubmit={handleSave}
                    companyId={company}
                    preselectedProjectCode={activeFilters.project_code || ''}
                    preselectedBoqHeaderPk={
                        (dropdownOptions.boq_header || []).find(bh => bh.code === activeFilters.boq_header_code)?.pk ?? ''
                    }
                    canCreateWorkBreakdown={canCreateWorkBreakdown}
                    canCreateWorkType={canCreateWorkType}
                    canCreateUnit={canCreateUnit}
                    submitting={submitting}
                    onRefreshUtils={refreshItemUtils}
                />


                <EditBoqItemModal
                    show={itemModal.open && modalMode === 'edit'}
                    onHide={closeItemModal}
                    onSubmit={handleSave}
                    item={selectedRecord}
                    companyId={company}
                    canCreateWorkBreakdown={canCreateWorkBreakdown}
                    canCreateWorkType={canCreateWorkType}
                    canCreateUnit={canCreateUnit}
                    submitting={submitting}
                    onRefreshUtils={refreshItemUtils}
                />

                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    api={boqLineItemBulkApi}
                    company={company}
                    title="Bulk Upload BOQ Items"
                    onCompleted={() => fetchItems(company, pageNo, pageSize, {
                        projectCode: activeFilters.project_code || undefined,
                        boqHeaderCode: activeFilters.boq_header_code || undefined,
                        workBreakdownId: activeFilters.work_breakdown_id || undefined,
                        search: activeFilters.search || undefined,
                    })}
                />

                <BulkJobHistoryModal
                    show={bulkHistoryModal.open}
                    onHide={bulkHistoryModal.hide}
                    api={boqLineItemBulkApi}
                    company={company}
                    title="BOQ Item Bulk Upload History"
                />

                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default BoqItemsAllPage;
