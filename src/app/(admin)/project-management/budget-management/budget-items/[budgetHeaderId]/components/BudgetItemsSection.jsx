'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Badge, Card, CardBody, CardHeader, Collapse, Form, InputGroup, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon                  from '@/components/wrappers/IconifyIcon';
import PaginationBar                from '@/components/table/PaginationBar';
import BudgetItemsTable             from './BudgetItemsTable';
import UniversalSearchableDropdown  from '@/components/form/UniversalSearchableDropdown';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal   from '@/components/modals/HistoryViewModal';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import DeleteConfirmModal  from '@/components/modals/DeleteConfirmModal';
import ActionConfirmModal  from '@/components/modals/ActionConfirmModal';
import BudgetItemModal     from './BudgetItemModal';
import RecordConsumptionModal from './RecordConsumptionModal';
import { useModal }       from '@/hooks/useModalView';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { boqBudgetingApi, boqBudgetingLineApi, boqBudgetingLineBulkApi } from '../../../utils/budgetApi';
import formatDateText     from '@/utils/formatDateText';
import { showToast }       from '@/utils/toast';
import { formatNumber } from '@/utils/numberFormatter'
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';
import { useBulkJobFocus } from '@/hooks/useBulkJobFocus';
import BudgetBulkUploadSettings from '../../components/BudgetBulkUploadSettings';

const formatCost = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })

const formatUom = (name, symbol) => {
    if (!name && !symbol) return '—';
    return symbol ? `${name} (${symbol})` : name;
};

const BoolBadge = ({ val }) => (
    <Badge
        bg={val ? 'success' : 'secondary'}
        className={`bg-opacity-10 text-${val ? 'success' : 'secondary'} fw-normal`}
    >
        {val ? 'Yes' : 'No'}
    </Badge>
);

const EMPTY_PAGINATION = {
    currentPage: 1,
totalPage: 1,
    previousPage: null,
nextPage: null,
    totalRecords: 0,
};

// Convert display label → snake_case key for reverse lookup
const labelToKey = (label) => label.toLowerCase().replace(/\s+/g, '_');

// ─────────────────────────────────────────────────────────────────────────────
const BudgetItemsSection = ({
    budgetHeaderId,
    budgetVersions,       // boq_budget_versions array from header
    latestVersionId,      // boq_budget_latest_version — id of the latest version
    headerStatus,         // status_display string e.g. "Draft"
    companyId,
    can,
    onRefresh,
    remainingAmount,
    onGrandTotalChange,
    selectedVersionId,
    onVersionChange,
}) => {

    // ── Utils ─────────────────────────────────────────────────────────────────
    const [itemTypes,      setItemTypes]      = useState({});  // { raw_material: "Raw Material", ... }
    const [itemCategories, setItemCategories] = useState([]);
    const [units,          setUnits]          = useState([]);
    const [labelMap,       setLabelMap]       = useState({});  // { raw_material: "Raw Material", ... }

    // ── Inline-create permissions for the cascade dropdowns ───────────────────
    const { hasPermission: hasFeaturePermission } = useBulkPagePermissions({
        'item-category': ['create'],
        'item-sub-category': ['create'],
        'item': ['create'],
    });
    const canCreateCategory = hasFeaturePermission('item-category', 'create');
    const canCreateSubCategory = hasFeaturePermission('item-sub-category', 'create');
    const canCreateItem = hasFeaturePermission('item', 'create');

    // Reload categories after an inline category create.
    const refreshCategories = useCallback(async () => {
        if (!companyId) return;
        const data = await boqBudgetingLineApi.getUtils({ companyId });
        setItemCategories(data.item_category || []);
    }, [companyId]);

    // ── Table data ────────────────────────────────────────────────────────────
    const [sections,   setSections]   = useState({});  // { raw_material: { categories: [...], total_cost, total_quantity } }
    const [grandTotal, setGrandTotal] = useState(null); // { total_cost, total_quantity }
    const [pageTotal,  setPageTotal]  = useState(null);
    const [pagination, setPagination] = useState(EMPTY_PAGINATION);
    const [tableLoading,  setTableLoading]  = useState(false);

    // ── Version selector ──────────────────────────────────────────────────────
    const versionOptions = useMemo(
        () => budgetVersions.map(v => ({ value: String(v.id), label: `Version ${v.version_no} (${formatDateText(v.created_at)})` })),
        [budgetVersions]
    );

    // ── Search ────────────────────────────────────────────────────────────────
    const [searchText,        setSearchText]        = useState('');
    const searchTimerRef      = useRef(null);
    const activeBackendSearch = useRef('');
    const allItemsRef         = useRef([]);  // flat list of all items for client-side search

    // ── Collapsible sections ──────────────────────────────────────────────────
    const [collapsedSections, setCollapsedSections] = useState(new Set());

    const toggleSection = (key) => {
        setCollapsedSections(prev => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
    };

    // ── Modal state ───────────────────────────────────────────────────────────
    const [selected,       setSelected]       = useState(null);
    const [modalMode,      setModalMode]      = useState('create');
    const [modalError,     setModalError]     = useState('');
    const [submitting,     setSubmitting]     = useState(false);
    const [submittingAction, setSubmittingAction] = useState(null); // 'save' | 'saveAndNew' | null
    const [resetToken,     setResetToken]     = useState(0);
    const [deleteError,    setDeleteError]    = useState('');
    const [deleting,       setDeleting]       = useState(false);
    const [loadingItemId,  setLoadingItemId]  = useState(null);
    const itemLoading =    loadingItemId !== null;
    const [canUpdateCheck, setCanUpdateCheck] = useState(null);

    const itemModal     = useModal();
    const deleteModal   = useModal();
    const historyModal  = useModal();
    const recordHistory = useModal();
    const consumptionModal = useModal();
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();
    // Nexora AI redirects here with `?bulk_job=<id>` after it hands ERP an
    // import. The job is checked and waiting; opening the history modal on it
    // is what turns "they are being checked in ERP" into a screen.
    const jobFocus = useBulkJobFocus();

    const [bulkMode, setBulkMode] = useState('');

    useEffect(() => {
        const status = String(headerStatus || '').toLowerCase();
        if (status === 'draft') setBulkMode('update');
        else if (status === 'approved') setBulkMode('revision');
        else setBulkMode('');
    }, [headerStatus]);

    // ── Record-consumption modal state ─────────────────────────────────────────
    const [consumptionError, setConsumptionError] = useState('');
    const [recordingConsumption, setRecordingConsumption] = useState(false);

    // ── Load utils on mount ───────────────────────────────────────────────────
    useEffect(() => {
        if (!companyId) return;
        (async () => {
            try {
                const data = await boqBudgetingLineApi.getUtils({ companyId });
                const types = data.boq_item_types || {};
                setItemTypes(types);
                setItemCategories(data.item_category || []);
                setUnits(data.units || []);
                setLabelMap(types);  // already { raw_material: "Raw Material", ... }
            } catch (err) {
                showToast(err.message || 'Failed to load item utils.', 'danger');
            }
        })();
    }, [companyId]); // eslint-disable-line react-hooks/exhaustive-deps



    // ── Fetch items ───────────────────────────────────────────────────────────
    const fetchItems = useCallback(async (page = 1, search = '') => {
        if (!budgetHeaderId) return;
        setTableLoading(true);
        try {
            const data = await boqBudgetingLineApi.getAll({
                budgetHeaderId,
                page,
                versionId: selectedVersionId || undefined,
                search:    search || undefined,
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

            if (onGrandTotalChange) {
                onGrandTotalChange({
                    total_cost: Number(results.grand_total?.total_cost || 0),
                    total_quantity: Number(results.grand_total?.total_quantity || 0),
                    grand_total_before_vat_addition: Number(results.grand_total_before_vat_addition || 0),
                    grand_total_after_vat_addition: Number(results.grand_total_after_vat_addition || 0),
                });
            }

            setPagination({
                currentPage:  data.current_page ?? 1,
                totalPage:    data.total_pages  ?? 1,
                previousPage: data.previous,
                nextPage:     data.next,
                totalRecords: data.count ?? 0,
            });
        } catch (err) {
            showToast(err.message || 'Failed to fetch budget items.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, [budgetHeaderId, selectedVersionId, onGrandTotalChange]);

    useEffect(() => { fetchItems(); }, [fetchItems]);

    // ── Debounced backend search ──────────────────────────────────────────────
    // const SEARCH_KEYS = ['boq_item_type', 'planned_quantity', 'planned_rate', 'planned_cost', 'consumption'];
    const SEARCH_KEYS = ['boq_item_type'];

    useEffect(() => {
        clearTimeout(searchTimerRef.current);

        if (!searchText) {
            if (activeBackendSearch.current !== '') {
                activeBackendSearch.current = '';
                fetchItems(1, '');
            }
            return;
        }

        const q = searchText.toLowerCase();
        const clientHasMatch = allItemsRef.current.some(row => {
            const itemName = row.boq_item?.name ?? '';
            const itemCategory = row.boq_item?.category_name ?? '';
            const itemSubCategory = row.boq_item?.sub_category_name ?? '';
            if (itemName.toLowerCase().includes(q)) return true;
            if (itemCategory.toLowerCase().includes(q)) return true;
            if (itemSubCategory.toLowerCase().includes(q)) return true;
            return SEARCH_KEYS.some(k => String(row[k] ?? '').toLowerCase().includes(q));
        });

        if (clientHasMatch) return;

        searchTimerRef.current = setTimeout(() => {
            activeBackendSearch.current = searchText;
            fetchItems(1, searchText);
        }, 500);

        return () => clearTimeout(searchTimerRef.current);
    }, [searchText, fetchItems]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Filter items client-side based on search ──────────────────────────────
    const filteredSections = useMemo(() => {
        if (!searchText) return sections;
        const q = searchText.toLowerCase();
        const result = {};
        Object.entries(sections).forEach(([typeKey, typeData]) => {
            const filteredCats = typeData.categories.map(cat => ({
                ...cat,
                data: cat.data.filter(row => {
                    const name = row.boq_item?.name ?? '';
                    if (name.toLowerCase().includes(q)) return true;
                    return SEARCH_KEYS.some(k => String(row[k] ?? '').toLowerCase().includes(q));
                })
            })).filter(cat => cat.data.length > 0);
            if (filteredCats.length > 0) result[typeKey] = { ...typeData, categories: filteredCats };
        });
        // If nothing matched client-side, show original (backend search will handle it)
        return Object.keys(result).length > 0 ? result : sections;
    }, [sections, searchText]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Open modals ───────────────────────────────────────────────────────────
    const openCreateModal = () => {
        setSelected(null); setModalMode('create'); setModalError(''); setCanUpdateCheck(null); setResetToken(0); itemModal.show();
    };

    const openEditModal = async (row) => {
        setLoadingItemId(row.id);
        try {
            // Check if update is allowed
            const check = await boqBudgetingLineApi.canUpdate(row.id);
            setCanUpdateCheck(check);

            // If allowed, fetch full item details
            if (check?.can_update !== false) {
                const full = await boqBudgetingLineApi.getById(row.id);
                setSelected(full);
            } else {
                setSelected(row);
            }
            setModalMode('edit');
            setModalError('');
            itemModal.show();
        } catch (err) {
            showToast(err.message || 'Failed to load item details.', 'danger');
        } finally {
            setLoadingItemId(null);
        }
    };

    const openDeleteModal = (row) => {
        setSelected(row); setDeleteError(''); deleteModal.show();
    };

    const openRecordHistory = (row) => {
        setSelected(row); recordHistory.show();
    };

    const openRecordConsumption = (row) => {
        setSelected(row); setConsumptionError(''); consumptionModal.show();
    };

    const closeConsumptionModal = () => {
        consumptionModal.hide(); setSelected(null); setConsumptionError('');
    };

    const closeItemModal = () => {
        itemModal.hide(); setSelected(null); setModalError(''); setCanUpdateCheck(null); setResetToken(0);
    };

    const closeDeleteModal = () => {
        deleteModal.hide(); setSelected(null); setDeleteError('');
    };

    // ── Save ──────────────────────────────────────────────────────────────────
    const handleSave = useCallback(async (payload, { addNew = false } = {}) => {
        setSubmitting(true); setSubmittingAction(addNew ? 'saveAndNew' : 'save'); setModalError('');
        try {
            const versionPayload = latestVersionId != null ? { version_id: String(latestVersionId) } : {};
            if (modalMode === 'create') {
                await boqBudgetingLineApi.create({
                    boq_budgeting_header: budgetHeaderId,
                    consumption: 0, // default for new items
                    ...versionPayload,
                    ...payload,
                });
                showToast('Budget item created successfully.', 'success');
            } else {
                await boqBudgetingLineApi.update(selected.id, { ...versionPayload, ...payload });
                showToast('Budget item updated successfully.', 'success');
            }
            if (addNew) {
                setResetToken((t) => t + 1);
            } else {
                closeItemModal();
            }
            fetchItems(pagination.currentPage);
        } catch (err) {
            setModalError(err.message || 'Failed to save budget item.');
        } finally {
            setSubmitting(false); setSubmittingAction(null);
        }
    }, [modalMode, selected, budgetHeaderId, pagination.currentPage, fetchItems]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Delete ────────────────────────────────────────────────────────────────
    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await boqBudgetingLineApi.delete(selected.id);
            showToast('Budget item deleted successfully.', 'success');
            closeDeleteModal();
            fetchItems(pagination.currentPage);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete budget item.');
        } finally {
            setDeleting(false);
        }
    }, [selected, pagination.currentPage, fetchItems]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Record consumption ────────────────────────────────────────────────────
    const handleRecordConsumption = useCallback(async (payload) => {
        if (!selected) return;
        setRecordingConsumption(true); setConsumptionError('');
        try {
            const res = await boqBudgetingLineApi.recordConsumption(selected.id, payload);
            showToast(
                res?.over_budget
                    ? 'Consumption recorded (over budget).'
                    : 'Consumption recorded successfully.',
                res?.over_budget ? 'warning' : 'success',
            );
            closeConsumptionModal();
            fetchItems(pagination.currentPage);
        } catch (err) {
            setConsumptionError(err.message || 'Failed to record consumption.');
        } finally {
            setRecordingConsumption(false);
        }
    }, [selected, pagination.currentPage, fetchItems]); // eslint-disable-line react-hooks/exhaustive-deps

    const isDraft = headerStatus === 'Draft';

    const totalItemCount = Object.values(sections).reduce((acc, t) =>
        acc + t.categories.reduce((a, c) => a + c.data.length, 0), 0);

    // ── Table actions ─────────────────────────────────────────────────────────
    const tableActions = useMemo(() => [
        { key: 'edit',    label: 'Edit',         icon: 'solar:pen-2-broken',                  variant: 'soft-warning',   visible: can?.update && isDraft,    onClick: r => openEditModal(r),    disabled: itemLoading, loading: r => loadingItemId === r.id },
        { key: 'delete',  label: 'Delete',       icon: 'solar:trash-bin-minimalistic-broken', variant: 'soft-danger',    visible: can?.delete && isDraft,    onClick: r => openDeleteModal(r) },
        { key: 'record-consumption', label: 'Record Consumption', icon: 'solar:cart-large-minimalistic-broken', variant: 'soft-primary', visible: can?.update, onClick: r => openRecordConsumption(r) },
        { key: 'history', label: 'View History', icon: 'solar:history-broken',                variant: 'soft-secondary', visible: can?.auditView, onClick: r => openRecordHistory(r) },
    ], [can, itemLoading, loadingItemId, isDraft]); // eslint-disable-line react-hooks/exhaustive-deps

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <>
            <Card className="mb-3">

                {/* ── Header toolbar ───────────────────────────────── */}
                <CardHeader className="py-2 border-bottom">
                    <div className="d-flex align-items-center justify-content-end flex-wrap gap-2">
                        <div className="d-flex gap-2 align-items-center flex-wrap">

                            {can?.create && isDraft && (
                                <AppButton variant="primary" size="sm" onClick={openCreateModal} disabled={tableLoading}>
                                    <IconifyIcon icon="solar:add-circle-broken" className="" /> Add Budget Item
                                </AppButton>
                            )}
                            <BulkActionsDropdown
                                can={can}
                                onUpload={bulkUploadModal.show}
                                onHistory={bulkHistoryModal.show}
                                disabled={!companyId}
                            />
                            <ModelHistoryButton
                                show={can?.auditViewModel}
                                onClick={historyModal.show}
                            />
                        </div>
                    </div>
                </CardHeader>

                <CardBody className="p-0">

                    {/* ── Filters / Search bar ─────────────────────── */}
                    <div className="d-flex align-items-center justify-content-between px-3 py-2 gap-2 flex-wrap">
                        <span className="d-flex align-items-center gap-2 fw-semibold text-dark">
                            <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18 text-primary" />
                            Budget Items
                            <Badge bg="primary" className="bg-opacity-10 text-primary fs-12 fw-normal">
                                {pagination.totalRecords} record{pagination.totalRecords !== 1 ? 's' : ''}
                            </Badge>
                        </span>

                        <div className="d-flex align-items-center gap-2 flex-wrap">
                            {/* Version selector */}
                            {versionOptions.length > 0 && (
                                <div style={{ minWidth: 220 }}>
                                    <UniversalSearchableDropdown
                                        // label="Version"
                                        options={versionOptions}
                                        value={selectedVersionId}
                                        onChange={e => { onVersionChange?.(e.target.value || ''); setSearchText(''); }}
                                        placeholder="All Versions"
                                        showIcon={false}
                                    />
                                </div>
                            )}

                            {/* Search */}
                            <div>
                                {/* <Form.Label>Search</Form.Label> */}
                                <InputGroup style={{ width: 280 }}>
                                    <InputGroup.Text className="bg-light border-end-0">
                                        <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        className="border-start-0 bg-light"
                                        placeholder="Search BOQ item type, item/category/sub-category name…"
                                        value={searchText}
                                        onChange={e => setSearchText(e.target.value)}
                                    />
                                    {searchText && (
                                        <AppButton variant="outline-secondary" onClick={() => setSearchText('')}>
                                            <IconifyIcon icon="solar:close-circle-broken" />
                                        </AppButton>
                                    )}
                                </InputGroup>
                            </div>
                        </div>
                    </div>

                    {/* ── Loading ──────────────────────────────────── */}
                    {tableLoading && (
                        <div className="text-center py-4">
                            <Spinner animation="border" size="sm" className="me-2" />
                            <small className="text-muted">Loading…</small>
                        </div>
                    )}

                    {/* ── Grouped sections ─────────────────────────── */}
                    {!tableLoading && Object.keys(filteredSections).length === 0 && !itemLoading && (
                        <div className="text-center py-5 text-muted">
                            <IconifyIcon icon="solar:clipboard-remove-broken" className="fs-2 mb-2 d-block mx-auto" />
                            No budget items found. Add the first item.
                        </div>
                    )}

                    

                    {!tableLoading && Object.entries(filteredSections).map(([typeKey, typeData]) => {
                        const itemCount = typeData.categories.reduce((a, c) => a + c.data.length, 0);
                        const isCollapsed = collapsedSections.has(typeKey);
                        return (
                            <div key={typeKey} className="border-top">
                                {/* Section header */}
                                <div
                                    className="px-3 py-2 bg-light d-flex align-items-center gap-2"
                                    onClick={() => toggleSection(typeKey)}
                                    style={{ cursor: 'pointer', userSelect: 'none' }}
                                >
                                    <IconifyIcon
                                        icon={isCollapsed ? 'solar:alt-arrow-right-bold' : 'solar:alt-arrow-down-bold'}
                                        className="text-muted"
                                        style={{ fontSize: '0.85rem' }}
                                    />
                                    <IconifyIcon icon="solar:layers-minimalistic-broken" className="text-muted" />
                                    <span className="fw-semibold text-dark" style={{ fontSize: 13 }}>
                                        {labelMap[typeKey] || typeKey}
                                    </span>
                                    <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal" style={{ fontSize: 11 }}>
                                        {itemCount} item{itemCount !== 1 ? 's' : ''}
                                    </Badge>
                                </div>

                                {/* Section table */}
                                <Collapse in={!isCollapsed}>
                                    <div>
                                        <BudgetItemsTable
                                            categories={typeData.categories}
                                            typeTotalCost={typeData.total_cost}
                                            typeTotalQuantity={typeData.total_quantity}
                                            actions={tableActions}
                                        />
                                    </div>
                                </Collapse>
                            </div>
                        );
                    })}

                    {/* ── Page Total ──────────────────────────────────── */}
                    {!tableLoading && pageTotal && (
                        <div className="border-top px-3 py-3 d-flex justify-content-end align-items-center gap-4 bg-light" style={{ fontSize: '0.8rem', letterSpacing: '0.06em' }}>
                            <small className="text-uppercase text-muted fw-semibold">
                                Page {pagination.currentPage} Total
                            </small>
                            <span className="text-muted">Quantity: <strong className="text-dark">{formatCost(pageTotal.total_quantity)}</strong></span>
                            <span className="text-muted">Cost: <strong className="text-primary">{formatCost(pageTotal.total_cost)}</strong></span>
                        </div>
                    )}

                    {/* ── Pagination ───────────────────────────────── */}
                    {!tableLoading && (
                        <div className="px-2 px-sm-3 pb-3 pt-2 d-flex align-items-center justify-content-center justify-content-sm-between flex-wrap gap-3 gap-sm-2">
                            <small className="text-muted">
                                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                                <span className="fw-semibold text-dark">{pagination.totalPage}</span>
                            </small>
                            <PaginationBar
                                info={pagination}
                                onPage={page => fetchItems(page, activeBackendSearch.current)}
                            />
                        </div>
                    )}


                </CardBody>
            </Card>

            {/* ── Modals ───────────────────────────────────────────── */}
            <BudgetItemModal
                show={itemModal.open}
                mode={modalMode}
                item={selected}
                canUpdateCheck={canUpdateCheck}
                onHide={closeItemModal}
                onSave={handleSave}
                submitting={submitting}
                submittingAction={submittingAction}
                resetToken={resetToken}
                error={modalError}
                itemTypes={itemTypes}
                itemCategories={itemCategories}
                units={units}
                companyId={companyId}
                remainingAmount={remainingAmount}
                canCreateCategory={canCreateCategory}
                canCreateSubCategory={canCreateSubCategory}
                canCreateItem={canCreateItem}
                refreshCategories={refreshCategories}
            />

            <RecordConsumptionModal
                show={consumptionModal.open}
                item={selected}
                onHide={closeConsumptionModal}
                onSave={handleRecordConsumption}
                submitting={recordingConsumption}
                error={consumptionError}
            />

            <DeleteConfirmModal
                show={deleteModal.open}
                onHide={closeDeleteModal}
                onConfirm={handleDeleteConfirm}
                title="Delete Budget Item"
                message="Are you sure you want to delete this budget item?"
                itemName={selected?.boq_item?.name}
                submitting={deleting}
                error={deleteError}
            />

            <HistoryViewModal
                show={historyModal.open}
                fetchData={boqBudgetingLineApi.getHistory}
                onHide={historyModal.hide}
            />

            <RecordHistoryModal
                show={recordHistory.open}
                fetchData={() => boqBudgetingLineApi.getHistory(selected?.id)}
                onHide={() => { recordHistory.hide(); setSelected(null); }}
                modelName="Budget Item"
            />

            <BulkUploadModal
                show={bulkUploadModal.open}
                onHide={bulkUploadModal.hide}
                api={boqBudgetingLineBulkApi}
                company={companyId}
                title="Bulk Upload Budget Items"
                templateParams={{ budget_header_id: budgetHeaderId, mode: bulkMode }}
                settings={(
                    <BudgetBulkUploadSettings
                        headerStatus={headerStatus}
                        mode={bulkMode}
                        onModeChange={setBulkMode}
                    />
                )}
                onCompleted={() => {
                    fetchItems(pagination.currentPage, activeBackendSearch.current);
                    if (onRefresh) onRefresh();
                }}
            />

            <BulkJobHistoryModal
                show={bulkHistoryModal.open || Boolean(jobFocus.jobId)}
                onHide={() => { bulkHistoryModal.hide(); jobFocus.clear(); }}
                focusJobId={jobFocus.jobId}
                api={boqBudgetingLineBulkApi}
                company={companyId}
                title="Budget Item Bulk Upload History"
                onCompleted={() => {
                    fetchItems(pagination.currentPage, activeBackendSearch.current);
                    if (onRefresh) onRefresh();
                }}
            />

        </>
    );
};

export default BudgetItemsSection;
