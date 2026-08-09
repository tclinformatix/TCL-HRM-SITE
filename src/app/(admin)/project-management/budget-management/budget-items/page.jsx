'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';
import PageTitle from '@/components/ui/PageTitle';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import ModuleStateGuard from '@/components/guards/ModuleStateGuard';
import { useModal } from '@/hooks/useModalView';
import { boqBudgetingApi, boqBudgetingLineApi, boqBudgetingLineBulkApi } from '../utils/budgetApi';
import { formatNumber } from '@/utils/numberFormatter';
import { showToast } from '@/utils/toast';

import BudgetItemsTable from './[budgetHeaderId]/components/BudgetItemsTable';
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton';
import BudgetItemAllModal from './components/BudgetItemAllModal';
import BudgetItemFilters from './components/BudgetItemFilters';
import BudgetGrandTotalCard from './components/BudgetGrandTotalCard';
import BudgetBulkUploadSettings from './components/BudgetBulkUploadSettings';
import { useBudgetItemTableConfig } from './hooks/useBudgetItemTableConfig';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';

import useModuleFilters from '@/hooks/useModuleFilters';
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions';
import useOpt from '@/hooks/useOpt';
import useModuleUtils from '@/hooks/useModuleUtils';
import useModulePermissions from '@/hooks/useModulePermissions';
import GroupedSmartTableSection from '@/components/table/GroupedSmartTableSection';

const formatQuantity = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const formatCost = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

// ─────────────────────────────────────────────────────────────────────────────
const BudgetItemsAllPage = () => {
    const searchParams = useSearchParams();
    const [apiError, setApiError] = useState(null);

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permissionsLoading, can } = useModulePermissions('budget-items', [
        'view', 'create', 'update', 'delete',
        'audit-view', 'audit-view-model',
        'approve', 'reject', 'override',
        'submit', 'resubmit', 'export',
        'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json',
    ]);

    const uiPermissions = useMemo(() => ({
        canCreate: can.create,
        canUpdate: can.update,
        canDelete: can.delete,
        canAuditView: can.auditView,
        canAuditViewModel: can.auditViewModel,
        canApprove: can.approve,
        canReject: can.reject,
        canOverride: can.override,
        canSubmit: can.submit,
        canResubmit: can.resubmit,
    }), [can]);

    // ── Filter state & URL sync ───────────────────────────────────────────────
    const [selectedCompanyId, setSelectedCompanyId] = useState(() => searchParams.get('company') || '');

    const {
        pageNo: page,
        pageSize,
        searchText,
        setSearchText,
        patchUrl,
        activeFilters,
        activeFilterCount,
        handleClearFilters,
        handleCompanyChange,
    } = useModuleFilters({
        selectedCompany: selectedCompanyId,
        setSelectedCompany: setSelectedCompanyId,
        filterKeys: ['project', 'boq_header', 'boq_item', 'budget_header', 'version'],
    });

    const selectedProjectCode = activeFilters.project || '';
    const selectedBoqHeaderPk = activeFilters.boq_header || '';
    const selectedBoqItemPk = activeFilters.boq_item || '';
    const selectedBudgetHeaderId = activeFilters.budget_header || '';
    const selectedVersionId = activeFilters.version || '';

    // ── Fetch Utils / drop down list data declaratively ─────────────────────
    const fetchUtils = useCallback(
        async (companyId, projectCode, boqHeaderPk, boqHeaderLineItemPk, boqBudgetingHeaderPk) => {
            return await boqBudgetingLineApi.getUtils({
                companyId,
                projectCode,
                boqHeaderPk,
                boqHeaderLineItemPk,
                boqBudgetingHeaderPk,
            });
        },
        []
    );

    const {
        initLoading,
        companies = [],
        projects = [],
        boq_headers: filterBoqHeaders = [],
        boq_header_line_items: filterBoqItems = [],
        boq_budgeting_headers: filterBudgetHeaders = [],
        boq_budgeting_versions: filterVersions = [],
        boq_item_types: itemTypes = {},
        item_category: itemCategories = [],
        units = [],
    } = useModuleUtils(
        fetchUtils,
        {
            companies: [],
            projects: { default: [], deps: [selectedCompanyId] },
            boq_headers: { default: [], deps: [selectedProjectCode ? selectedCompanyId : '', selectedProjectCode] },
            boq_header_line_items: { default: [], deps: [selectedBoqHeaderPk ? selectedCompanyId : '', selectedProjectCode, selectedBoqHeaderPk] },
            boq_budgeting_headers: { default: [], deps: [selectedBoqItemPk ? selectedCompanyId : '', selectedProjectCode, selectedBoqHeaderPk, selectedBoqItemPk] },
            boq_budgeting_versions: { default: [], deps: [selectedBudgetHeaderId ? selectedCompanyId : '', selectedProjectCode, selectedBoqHeaderPk, selectedBoqItemPk, selectedBudgetHeaderId] },
            boq_item_types: { default: {}, deps: [selectedCompanyId] },
            item_category: { default: [], deps: [selectedCompanyId] },
            units: { default: [], deps: [selectedCompanyId] },
        },
        { companyId: selectedCompanyId, setCompanyId: setSelectedCompanyId }
    );

    // ── Options mappings using useOpt ─────────────────────────────────────────
    const companyOptions = useOpt(companies, 'id', 'company_name');
    const projectOptions = useOpt(projects, 'project_code', (p) => `${p.project_name} (${p.project_code})`);
    const boqHeaderOptions = useOpt(filterBoqHeaders, 'boq_header_pk', (h) => h.boq_header_code + (h.title ? ` — ${h.title}` : ''));
    const boqItemOptions = useOpt(filterBoqItems, 'boq_header_line_item_pk', 'boq_header_line_item_code');
    const budgetHeaderOptions = useOpt(filterBudgetHeaders, 'boq_budgeting_header_pk', 'title');
    const versionOptions = useOpt(filterVersions, 'boq_budget_version_pk', (v) => `Version ${v.version_no}`);

    const finalActiveFilterCount = activeFilterCount + (activeFilters.search ? 1 : 0);

    // ── Budget header data (for signatory) ────────────────────────────────────
    const [budgetHeaderData, setBudgetHeaderData] = useState(null);
    const [budgetHeaderLoading, setBudgetHeaderLoading] = useState(false);

    const fetchBudgetHeaderData = useCallback(async () => {
        if (!selectedBudgetHeaderId) {
            setBudgetHeaderData(null);
            return;
        }
        setBudgetHeaderLoading(true);
        try {
            const data = await boqBudgetingApi.getById(selectedBudgetHeaderId);
            setBudgetHeaderData(data);
        } catch { /* silent */ } finally {
            setBudgetHeaderLoading(false);
        }
    }, [selectedBudgetHeaderId]);

    useEffect(() => {
        fetchBudgetHeaderData();
    }, [fetchBudgetHeaderData]);

    // Pick the only mode the header's current status allows; the picker still lets
    // the user confirm/change it before uploading.
    useEffect(() => {
        const status = String(budgetHeaderData?.status_display || '').toLowerCase();
        if (status === 'draft') setBulkMode('update');
        else if (status === 'approved') setBulkMode('revision');
        else setBulkMode('');
    }, [budgetHeaderData]);

    // ── Auto-select latest version ────────────────────────────────────────────
    useEffect(() => {
        if (selectedBudgetHeaderId) {
            if (filterVersions.length > 0) {
                const hasSelected = filterVersions.some(v => String(v.boq_budget_version_pk) === String(selectedVersionId));
                if (!selectedVersionId || !hasSelected) {
                    const latest = filterVersions.reduce((a, b) => (b.version_no > a.version_no ? b : a), filterVersions[0]);
                    patchUrl({ version: String(latest.boq_budget_version_pk), page: '1' });
                }
            }
        }
    }, [filterVersions, selectedVersionId, selectedBudgetHeaderId, patchUrl]);

    // ── Table data ────────────────────────────────────────────────────────────
    const [sections, setSections] = useState({});
    const [grandTotal, setGrandTotal] = useState(null);
    const [pageTotal, setPageTotal] = useState(null);
    const [pagination, setPagination] = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);

    const activeBackendSearch = useRef('');
    const allItemsRef = useRef([]);

    // ── Modal state ───────────────────────────────────────────────────────────
    const [selected, setSelected] = useState(null);
    const [modalMode, setModalMode] = useState('create');
    const [modalError, setModalError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [loadingItemId, setLoadingItemId] = useState(null);
    const itemLoading = loadingItemId !== null;
    const [canUpdateCheck, setCanUpdateCheck] = useState(null);

    const itemModal = useModal();
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();
    const [bulkMode, setBulkMode] = useState('');

    // ── Fetch items ───────────────────────────────────────────────────────────
    const fetchItems = useCallback(async (pg = 1, search = '', size = DEFAULT_PAGE_SIZE) => {
        if (!selectedCompanyId) return;
        setTableLoading(true);
        setApiError(null);
        try {
            const data = await boqBudgetingLineApi.getAllCompany({
                companyId: selectedCompanyId,
                projectCode: selectedProjectCode || undefined,
                boqHeaderPk: selectedBoqHeaderPk || undefined,
                boqHeaderLineItemPk: selectedBoqItemPk || undefined,
                boqBudgetingHeaderId: selectedBudgetHeaderId || undefined,
                versionId: selectedVersionId || undefined,
                page: pg,
                pageSize: size,
                search: search || undefined,
            });

            const results = data.results || {};
            const sectionData = {};
            for (const itemTypeObj of (results.item_types || [])) {
                const typeKey = Object.keys(itemTypeObj).find(k => k !== 'total_cost' && k !== 'total_quantity');
                if (!typeKey) continue;
                const categories = itemTypeObj[typeKey].map(catObj => {
                    const [catName, catData] = Object.entries(catObj)[0];
                    return { name: catName, data: catData.data || [], total_cost: catData.total_cost, total_quantity: catData.total_quantity };
                });
                sectionData[typeKey] = { categories, total_cost: itemTypeObj.total_cost, total_quantity: itemTypeObj.total_quantity };
            }

            setSections(sectionData);
            setGrandTotal(results.grand_total ? {
                ...results.grand_total,
                grand_total_before_vat_addition: results.grand_total_before_vat_addition || 0,
                grand_total_after_vat_addition: results.grand_total_after_vat_addition || 0,
            } : null);
            setPageTotal(results.page_total || null);
            allItemsRef.current = Object.values(sectionData).flatMap(t => t.categories.flatMap(c => c.data));

            setPagination({
                currentPage: data.current_page ?? 1,
                totalPage: data.total_pages ?? 1,
                previousPage: data.previous,
                nextPage: data.next,
                totalRecords: data.count ?? 0,
            });
        } catch (err) {
            setApiError(err.message || 'Failed to fetch budget items.');
            showToast(err.message || 'Failed to fetch budget items.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, [selectedCompanyId, selectedProjectCode, selectedBoqHeaderPk, selectedBoqItemPk, selectedBudgetHeaderId, selectedVersionId]);

    // Re-fetch when filters or page/pageSize change
    useEffect(() => {
        if (selectedCompanyId && !initLoading) {
            activeBackendSearch.current = activeFilters.search || '';
            fetchItems(page, activeFilters.search || '', pageSize);
        }
    }, [fetchItems, page, pageSize, activeFilters, selectedCompanyId, initLoading]);

    // ── Client-side filtered sections ─────────────────────────────────────────
    const filteredSections = useMemo(() => {
        const currentSearch = activeFilters.search || '';
        if (!currentSearch) return sections;
        const q = currentSearch.toLowerCase();
        const result = {};
        Object.entries(sections).forEach(([typeKey, typeData]) => {
            const filteredCats = typeData.categories.map(cat => ({
                ...cat,
                data: cat.data.filter(row => {
                    if ((row.boq_item?.name ?? '').toLowerCase().includes(q)) return true;
                    if ((row.boq_item?.sub_category_name ?? '').toLowerCase().includes(q)) return true;
                    return false;
                }),
            })).filter(cat => cat.data.length > 0);
            if (filteredCats.length > 0) result[typeKey] = { ...typeData, categories: filteredCats };
        });
        return Object.keys(result).length > 0 ? result : sections;
    }, [sections, activeFilters.search]);

    // ── Filter change handlers with proper dependent clears ───────────────────
    const handleProjectChange = (code) => {
        patchUrl({ project: code }, ['boq_header', 'boq_item', 'budget_header', 'version', 'page']);
    };

    const handleBoqHeaderChange = (pk) => {
        patchUrl({ boq_header: pk }, ['boq_item', 'budget_header', 'version', 'page']);
    };

    const handleBoqItemChange = (pk) => {
        patchUrl({ boq_item: pk }, ['budget_header', 'version', 'page']);
    };

    const handleBudgetHeaderChange = (id) => {
        patchUrl({ budget_header: id }, ['version', 'page']);
    };

    const handleVersionChange = (v) => {
        patchUrl({ version: v, page: '1' });
    };

    // ── Row Actions using recordActions ───────────────────────────────────────
    const recordActions = useRecordActions({
        modelName: 'Budget Item',
        deleteApiFn: boqBudgetingLineApi.delete,
        historyApiFn: boqBudgetingLineApi.getHistory,
        modelHistoryApiFn: boqBudgetingLineApi.getHistory,
        onDeleteSuccess: () => {
            fetchItems(page, activeBackendSearch.current, pageSize);
        },
        recordLabel: (row) => row?.boq_item?.name || `#${row.id}`,
    });

    // ── Open modals ───────────────────────────────────────────────────────────
    const openCreateModal = () => {
        setSelected(null); setModalMode('create'); setModalError(''); setCanUpdateCheck(null);
        itemModal.show();
    };

    const openEditModal = async (row) => {
        setLoadingItemId(row.id);
        try {
            const check = await boqBudgetingLineApi.canUpdate(row.id);
            setCanUpdateCheck(check);
            if (check?.can_update !== false) {
                const full = await boqBudgetingLineApi.getById(row.id);
                setSelected(full);
            } else {
                setSelected(row);
            }
            setModalMode('edit'); setModalError('');
            itemModal.show();
        } catch (err) {
            showToast(err.message || 'Failed to load item details.', 'danger');
        } finally {
            setLoadingItemId(null);
        }
    };

    const closeItemModal = () => { itemModal.hide(); setSelected(null); setModalError(''); setCanUpdateCheck(null); };

    // ── Save ──────────────────────────────────────────────────────────────────
    const handleSave = useCallback(async (payload, context = {}) => {
        setSubmitting(true); setModalError('');
        try {
            if (modalMode === 'create') {
                const { budgetHeaderPk, versionPk } = context;
                if (!budgetHeaderPk) {
                    setModalError('Please select a Budget Header before saving.');
                    return;
                }
                await boqBudgetingLineApi.create({
                    boq_budgeting_header: String(budgetHeaderPk),
                    consumption: 0,
                    ...(versionPk ? { version_id: String(versionPk) } : {}),
                    ...payload,
                });
                showToast('Budget item created successfully.', 'success');
            } else {
                const versionPayload = budgetHeaderData?.boq_budget_latest_version_pk
                    ? { version_id: String(budgetHeaderData.boq_budget_latest_version_pk) }
                    : {};
                await boqBudgetingLineApi.update(selected.id, { ...versionPayload, ...payload });
                showToast('Budget item updated successfully.', 'success');
            }
            closeItemModal();
            fetchItems(page, activeBackendSearch.current, pageSize);
        } catch (err) {
            setModalError(err.message || 'Failed to save budget item.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, budgetHeaderData, page, pageSize, fetchItems]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Table actions ─────────────────────────────────────────────────────────
    const { actions: tableActions } = useBudgetItemTableConfig({
        uiPermissions,
        openEditModal,
        openDeleteModal: recordActions.deleteConfirmModal.show,
        openRecordHistory: recordActions.recordHistoryModal.show,
        itemLoading,
        loadingItemId,
    });

    return (
        <PageAccessGuard featureName="budget-items" requiredAction="view">
            <ModuleStateGuard
                apiError={apiError}
                setApiError={setApiError}
                initLoading={permissionsLoading || initLoading}
                subName="Budget Management"
                title="Budget Items"
                message={permissionsLoading ? 'Checking Permissions…' : 'Loading…'}
            >
                <PageTitle title="Budget Items" />

                <Row>
                    <Col xl={12}>
                        <BudgetItemFilters
                            companyOptions={companyOptions}
                            company={selectedCompanyId}
                            onCompanyChange={handleCompanyChange}
                            projectOptions={projectOptions}
                            project={selectedProjectCode}
                            onProjectChange={handleProjectChange}
                            boqHeaderOptions={boqHeaderOptions}
                            boqHeader={selectedBoqHeaderPk}
                            onBoqHeaderChange={handleBoqHeaderChange}
                            boqItemOptions={boqItemOptions}
                            boqItem={selectedBoqItemPk}
                            onBoqItemChange={handleBoqItemChange}
                            budgetHeaderOptions={budgetHeaderOptions}
                            budgetHeader={selectedBudgetHeaderId}
                            onBudgetHeaderChange={handleBudgetHeaderChange}
                            versionOptions={versionOptions}
                            version={selectedVersionId}
                            onVersionChange={handleVersionChange}
                            onClearFilters={handleClearFilters}
                            activeFilterCount={finalActiveFilterCount}
                            canCreate={uiPermissions.canCreate}
                            canAuditViewModel={uiPermissions.canAuditViewModel}
                            onCreateClick={openCreateModal}
                            onHistoryClick={recordActions.modelHistoryModal.show}
                            utilsLoading={initLoading}
                            itemLoading={itemLoading}
                            can={can}
                            onBulkUpload={bulkUploadModal.show}
                            onBulkHistory={bulkHistoryModal.show}
                            canExport={can.export}
                            exportFilters={{
                                project_code: selectedProjectCode || undefined,
                                boq_header_pk: selectedBoqHeaderPk || undefined,
                                boq_header_line_item_pk: selectedBoqItemPk || undefined,
                                boq_budgeting_header_id: selectedBudgetHeaderId || undefined,
                                version_id: selectedVersionId || undefined,
                                search: activeFilters.search || undefined,
                            }}
                        />

                        {/* ── Grand Total Summary ───────────────────────── */}
                        <BudgetGrandTotalCard
                            grandTotal={grandTotal}
                            // totalRecords={pagination.totalRecords}
                            loading={tableLoading}
                        />

                        {/* ── Grouped Smart Table Section ─────────────────── */}
                        <GroupedSmartTableSection
                            sections={filteredSections}
                            renderSectionTable={(typeKey, typeData) => (
                                <BudgetItemsTable
                                    categories={typeData.categories}
                                    typeTotalCost={typeData.total_cost}
                                    typeTotalQuantity={typeData.total_quantity}
                                    actions={tableActions}
                                />
                            )}
                            labelMap={itemTypes}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            searchPlaceholder="Search by BOQ item type, item/category/sub-category name..."
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            pageSize={pageSize}
                            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
                            onPageChange={(p) => patchUrl({ page: String(p) })}
                            company={selectedCompanyId}
                            emptyText="No budget items found."
                            selectCompanyText="Select a company to view budget items."
                            pageTotalComponent={
                                pageTotal && (
                                    <div className="border-top px-3 py-3 d-flex justify-content-end align-items-center gap-4 bg-light" style={{ fontSize: '0.8rem', letterSpacing: '0.06em' }}>
                                        <small className="text-uppercase text-muted fw-semibold">
                                            Page {pagination.currentPage} Total
                                        </small>
                                        <span className="text-muted">Quantity: <strong className="text-dark">{formatQuantity(pageTotal.total_quantity)}</strong></span>
                                        <span className="text-muted">Cost: <strong className="text-primary">{formatCost(pageTotal.total_cost)}</strong></span>
                                    </div>
                                )
                            }
                        />

                        {/* ── Signatory approval (only when a budget header is selected) ── */}
                        {selectedBudgetHeaderId && !budgetHeaderLoading && (
                            <div className="d-flex justify-content-end mt-3">
                                <SignatoryApprovalButton
                                    signatory_details={budgetHeaderData?.signatory_details ?? {}}
                                    signatory_history={budgetHeaderData?.signatory_history || {}}
                                    objectId={budgetHeaderData?.boq_budget_latest_version_pk}
                                    modelName="boqbudgetversion"
                                    status={budgetHeaderData?.status_display}
                                    uiPermissions={uiPermissions}
                                    onActionSuccess={() => {
                                        fetchBudgetHeaderData();
                                        fetchItems(page, activeBackendSearch.current, pageSize);
                                    }}
                                />
                            </div>
                        )}

                    </Col>
                </Row>

                {/* ── Modals ────────────────────────────────────────────────── */}
                <BudgetItemAllModal
                    show={itemModal.open}
                    mode={modalMode}
                    item={selected}
                    canUpdateCheck={canUpdateCheck}
                    onHide={closeItemModal}
                    onSave={handleSave}
                    submitting={submitting}
                    error={modalError}
                    itemTypes={itemTypes}
                    itemCategories={itemCategories}
                    units={units}
                    companyId={selectedCompanyId}
                    initialProjectCode={selectedProjectCode}
                    initialBoqHeaderPk={selectedBoqHeaderPk}
                    initialBoqItemPk={selectedBoqItemPk}
                    initialBudgetHeaderPk={selectedBudgetHeaderId}
                    initialVersionPk={selectedVersionId}
                />

                <BulkUploadModal
                    show={bulkUploadModal.open}
                    onHide={bulkUploadModal.hide}
                    api={boqBudgetingLineBulkApi}
                    company={selectedCompanyId}
                    title="Bulk Upload Budget Items"
                    templateParams={{ budget_header_id: selectedBudgetHeaderId, mode: bulkMode }}
                    settings={(
                        <BudgetBulkUploadSettings
                            headerStatus={budgetHeaderData?.status_display}
                            mode={bulkMode}
                            onModeChange={setBulkMode}
                        />
                    )}
                    onCompleted={() => {
                        fetchBudgetHeaderData();
                        fetchItems(page, activeBackendSearch.current, pageSize);
                    }}
                />

                <BulkJobHistoryModal
                    show={bulkHistoryModal.open}
                    onHide={bulkHistoryModal.hide}
                    api={boqBudgetingLineBulkApi}
                    company={selectedCompanyId}
                    title="Budget Item Bulk Upload History"
                />

                {/* Reusable Action Modals (Delete / History / Model History) */}
                <ModuleActionModals recordActions={recordActions} />
            </ModuleStateGuard>
        </PageAccessGuard>
    );
};

export default BudgetItemsAllPage;
