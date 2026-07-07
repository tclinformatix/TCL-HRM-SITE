'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Modal, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import BoqItemModal from './BoqItemModal';
import { useModal } from '@/hooks/useModalView';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { boqLineItemApi, boqBudgetingApi } from '../../utils/boqItemApi';
import SmartTableSection from '@/components/table/SmartTableSection';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { useBoqDetailTableConfig } from '../hooks/useBoqDetailTableConfig';
import { showToast } from '@/utils/toast';

const EMPTY_PAGINATION = {
    currentPage: 1, totalPage: 1,
    previousPage: null, nextPage: null,
    totalRecords: 0,
};

// ─────────────────────────────────────────────────────────────────────────────
const BoqItemsSection = ({
    boqHeaderId,
    boqHeaderCode,
    companyId,
    project,
    projectWork,
    uiPermissions,
}) => {
    const router = useRouter();

    // ── Table data ────────────────────────────────────────────────────────────
    const [items, setItems] = useState([]);
    const [pagination, setPagination] = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);

    // ── Search ────────────────────────────────────────────────────────────────
    const [searchText, setSearchText] = useState('');
    const searchTimerRef = useRef(null);
    const activeBackendSearch = useRef('');   // search term used for the current `items`
    const itemsRef = useRef([]);

    useEffect(() => { itemsRef.current = items; }, [items]);

    const SEARCH_KEYS = ['item_name', 'work_breakdown_code', 'work_breakdown_name', 'work_type',
        'description', 'unit', 'quantity', 'rate', 'estimated_cost'];

    const displayItems = useMemo(() => {
        if (!searchText) return items;
        const q = searchText.toLowerCase();
        const filtered = items.filter(row =>
            SEARCH_KEYS.some(k => String(row[k] ?? '').toLowerCase().includes(q))
        );
        return filtered.length > 0 ? filtered : items;
    }, [items, searchText]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Feature permissions for inline create ────────────────────────────────
    const { hasPermission: hasFeaturePermission } = useBulkPagePermissions({
        'work-breakdown': ['create'],
        'work-type': ['create'],
        'unit-of-measurement': ['create'],
    });
    const canCreateWorkBreakdown = hasFeaturePermission('work-breakdown', 'create');
    const canCreateWorkType = hasFeaturePermission('work-type', 'create');
    const canCreateUnit = hasFeaturePermission('unit-of-measurement', 'create');

    // ── Utils ─────────────────────────────────────────────────────────────────
    const [workBreakdowns, setWorkBreakdowns] = useState([]);
    const [units, setUnits] = useState([]);
    const [workTypes, setWorkTypes] = useState([]);

    // ── Modal state ───────────────────────────────────────────────────────────
    const [selected, setSelected] = useState(null);
    const [modalMode, setModalMode] = useState('create');
    const [modalError, setModalError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const [deleting, setDeleting] = useState(false);
    const [itemLoading, setItemLoading] = useState(false);

    // ── Modal instances ───────────────────────────────────────────────────────
    const itemModal = useModal();
    const deleteModal = useModal();
    const historyModal = useModal();
    const recordHistory = useModal();

    // ── Create Budgeting Header (from BOQ item row) ───────────────────────────
    const [budgetTarget, setBudgetTarget] = useState(null);  // row that triggered create
    const [budgetCreateTitle, setBudgetCreateTitle] = useState('');
    const [budgetCreateVat, setBudgetCreateVat] = useState('');
    const [budgetCreateError, setBudgetCreateError] = useState('');
    const [budgetCreating, setBudgetCreating] = useState(false);
    const budgetCreateModal = useModal();

    const openBudgetCreateModal = (row) => {
        setBudgetTarget(row);
        setBudgetCreateTitle('');
        setBudgetCreateVat('');
        setBudgetCreateError('');
        budgetCreateModal.show();
    };

    const closeBudgetCreateModal = () => {
        budgetCreateModal.hide();
        setBudgetTarget(null);
        setBudgetCreateTitle('');
        setBudgetCreateVat('');
        setBudgetCreateError('');
    };

    const handleBudgetCreate = async (e) => {
        e.preventDefault();
        setBudgetCreating(true); setBudgetCreateError('');
        try {
            const created = await boqBudgetingApi.create({
                boq_header_line: String(budgetTarget.id),
                title: budgetCreateTitle.trim(),
                vat: budgetCreateVat !== '' ? Number(budgetCreateVat) : 0,
            });
            showToast('Budgeting header created successfully.', 'success');
            closeBudgetCreateModal();
            router.push(`/project-management/budget-management/budget-items/${created.id}?company_id=${companyId}&from=boq-items&boq_header_id=${boqHeaderId}`);
        } catch (err) {
            setBudgetCreateError(err.message || 'Failed to create budgeting header.');
        } finally {
            setBudgetCreating(false);
        }
    };

    // ── Load utils (callable on demand to refresh after inline creates) ───────
    const refreshUtils = useCallback(async () => {
        if (!companyId) return;
        try {
            const data = await boqLineItemApi.getUtils({ companyId });
            setWorkBreakdowns(data.work_breakdown || []);
            setUnits(data.units || []);
            setWorkTypes(data.work_types || []);
        } catch (err) {
            showToast(err.message || 'Failed to load item utils.', 'danger');
        }
    }, [companyId]);

    useEffect(() => { refreshUtils(); }, [refreshUtils]);

    // ── Fetch items ───────────────────────────────────────────────────────────
    const fetchItems = useCallback(async (page = 1, search = '') => {
        if (!boqHeaderCode) return;
        setTableLoading(true);
        try {
            const data = await boqLineItemApi.getAll({ boqHeaderCode, page, search });
            setItems(data.results || []);
            setPagination({
                currentPage: data.current_page ?? 1,
                totalPage: data.total_pages ?? 1,
                previousPage: data.previous,
                nextPage: data.next,
                totalRecords: data.count ?? 0,
            });
        } catch (err) {
            showToast(err.message || 'Failed to fetch BOQ items.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, [boqHeaderCode]);

    useEffect(() => { fetchItems(); }, [fetchItems]);

    // ── Debounced backend search fallback ─────────────────────────────────────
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
        const clientHasMatch = itemsRef.current.some(row =>
            SEARCH_KEYS.some(k => String(row[k] ?? '').toLowerCase().includes(q))
        );

        if (clientHasMatch) return;

        searchTimerRef.current = setTimeout(() => {
            activeBackendSearch.current = searchText;
            fetchItems(1, searchText);
        }, 500);

        return () => clearTimeout(searchTimerRef.current);
    }, [searchText, fetchItems]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Open modals ───────────────────────────────────────────────────────────
    const openCreateModal = () => {
        setSelected(null); setModalMode('create'); setModalError(''); itemModal.show();
    };

    const openEditModal = async (row) => {
        setItemLoading(true);
        try {
            const full = await boqLineItemApi.getById(row.id);
            setSelected(full);
            setModalMode('edit');
            setModalError('');
            itemModal.show();
        } catch (err) {
            showToast(err.message || 'Failed to load item details.', 'danger');
        } finally {
            setItemLoading(false);
        }
    };

    const openDeleteModal = (row) => {
        setSelected(row); setDeleteError(''); deleteModal.show();
    };

    const openRecordHistory = (row) => {
        setSelected(row); recordHistory.show();
    };

    const closeItemModal = () => {
        itemModal.hide(); setSelected(null); setModalError('');
    };

    const closeDeleteModal = () => {
        deleteModal.hide(); setSelected(null); setDeleteError('');
    };

    const closeRecordHistory = () => {
        recordHistory.hide(); setSelected(null);
    };

    // ── Save ──────────────────────────────────────────────────────────────────
    const handleSave = useCallback(async (payload) => {
        setSubmitting(true); setModalError('');
        try {
            if (modalMode === 'create') {
                await boqLineItemApi.create({ boq_header: Number(boqHeaderId), ...payload });
                showToast('BOQ item created successfully.', 'success');
            } else {
                await boqLineItemApi.update(selected.id, payload);
                showToast('BOQ item updated successfully.', 'success');
            }
            closeItemModal();
            fetchItems(pagination.currentPage);
        } catch (err) {
            setModalError(err.message || 'Failed to save BOQ item.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, boqHeaderId, pagination.currentPage, fetchItems]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Delete ────────────────────────────────────────────────────────────────
    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await boqLineItemApi.delete(selected.id);
            showToast('BOQ item deleted successfully.', 'success');
            closeDeleteModal();
            fetchItems(pagination.currentPage);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete BOQ item.');
        } finally {
            setDeleting(false);
        }
    }, [selected, pagination.currentPage, fetchItems]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Config hook ───────────────────────────────────────────────────────────
    const { columns, actions } = useBoqDetailTableConfig({
        uiPermissions,
        companyId,
        boqHeaderId,
        openEditModal,
        openBudgetCreateModal,
        openDeleteModal,
        openRecordHistory,
        router,
    });

    const handleRowClick = useCallback((row) => {
        if (row.boq_budgeting_header_pk) {
            router.push(`/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${companyId}&from=boq-items&boq_header_id=${boqHeaderId}`);
        } else {
            openBudgetCreateModal(row);
        }
    }, [companyId, boqHeaderId, router]);

    const headerActions = useMemo(() => (
        <>
            {uiPermissions.canCreate && (
                <AppButton variant="primary" size="sm" onClick={openCreateModal} disabled={itemLoading}>
                    <IconifyIcon icon="solar:add-circle-broken" /> Add BOQ Item
                </AppButton>
            )}
            <ModelHistoryButton
                show={uiPermissions.canAuditViewModel}
                onClick={historyModal.show}
            />
        </>
    ), [uiPermissions.canCreate, uiPermissions.canAuditViewModel, openCreateModal, itemLoading, historyModal.show]);

    return (
        <>
            <SmartTableSection
                title="BOQ Items"
                titleIcon="solar:clipboard-list-broken"
                titleBadge={pagination.totalRecords}
                headerActions={headerActions}
                data={displayItems}
                columns={columns}
                actions={actions}
                pagination={pagination}
                tableLoading={tableLoading || itemLoading}
                searchText={searchText}
                onSearchChange={setSearchText}
                onPageChange={(page) => fetchItems(page, activeBackendSearch.current)}
                company={companyId}
                onRowClick={handleRowClick}
                emptyText="No BOQ items found. Add the first item."
            />

            {/* ── Modals ───────────────────────────────────────── */}
            <BoqItemModal
                show={itemModal.open}
                mode={modalMode}
                item={selected}
                onHide={closeItemModal}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
                workBreakdowns={workBreakdowns}
                units={units}
                workTypes={workTypes}
                companyId={companyId}
                project={project}
                projectWork={projectWork}
                canCreateWorkBreakdown={canCreateWorkBreakdown}
                canCreateWorkType={canCreateWorkType}
                canCreateUnit={canCreateUnit}
                onRefreshUtils={refreshUtils}
            />

            <DeleteConfirmModal
                show={deleteModal.open}
                onHide={closeDeleteModal}
                onConfirm={handleDeleteConfirm}
                title="Delete BOQ Item"
                message="Are you sure you want to delete this BOQ item?"
                itemName={selected?.item_name || selected?.work_breakdown_name}
                submitting={deleting}
                error={deleteError}
            />

            <HistoryViewModal
                show={historyModal.open}
                fetchData={boqLineItemApi.getHistory}
                onHide={historyModal.hide}
            />

            <RecordHistoryModal
                show={recordHistory.open}
                fetchData={() => boqLineItemApi.getHistory(selected?.id)}
                onHide={closeRecordHistory}
                modelName="BOQ Item"
            />

            {/* ── Create Budgeting Header modal ─────────────── */}
            <Modal show={budgetCreateModal.open} onHide={closeBudgetCreateModal} centered backdrop="static">
                <Modal.Header closeButton>
                    <Modal.Title>
                        <IconifyIcon icon="solar:add-circle-broken" className="me-2" />Create Budgeting Header
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleBudgetCreate}>
                    <Modal.Body>
                        {budgetCreateError && (
                            <Alert variant="danger" className="mb-3">
                                <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{budgetCreateError}
                            </Alert>
                        )}
                        <Form.Group>
                            <Form.Label>Title <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                value={budgetCreateTitle}
                                onChange={e => setBudgetCreateTitle(e.target.value)}
                                placeholder="e.g. Phase 1 Budget"
                                required
                                autoFocus
                            />
                        </Form.Group>
                        <Form.Group className="mt-3">
                            <Form.Label>VAT (%)</Form.Label>
                            <Form.Control
                                type="number"
                                min="0"
                                max="100"
                                step="any"
                                value={budgetCreateVat}
                                onChange={e => setBudgetCreateVat(e.target.value)}
                                placeholder="e.g. 15"
                            />
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={closeBudgetCreateModal} disabled={budgetCreating}>Cancel</AppButton>
                        <AppButton variant="primary" type="submit" disabled={budgetCreating}>
                            {budgetCreating
                                ? <><IconifyIcon icon="solar:refresh-broken" className="" />Creating…</>
                                : <><IconifyIcon icon="solar:diskette-broken" className="" />Create</>
                            }
                        </AppButton>
                    </Modal.Footer>
                </Form>
            </Modal>
        </>
    );
};

export default BoqItemsSection;
