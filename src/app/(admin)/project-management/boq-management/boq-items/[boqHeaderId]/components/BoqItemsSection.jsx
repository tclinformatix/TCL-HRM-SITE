'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import CreateBoqItemModal from '../../modals/CreateBoqItemModal';
import EditBoqItemModal from '../../modals/EditBoqItemModal';
import { useModal } from '@/hooks/useModalView';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { boqLineItemApi, boqBudgetingApi, boqLineItemBulkApi } from '../../utils/boqItemApi';
import SmartTableSection from '@/components/table/SmartTableSection';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { useBoqDetailTableConfig } from '../hooks/useBoqDetailTableConfig';
import { showToast } from '@/utils/toast';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';
import BulkUploadModal from '@/components/bulk/BulkUploadModal';
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal';
import { useBulkJobFocus } from '@/hooks/useBulkJobFocus';

const EMPTY_PAGINATION = {
    currentPage: 1,
totalPage: 1,
    previousPage: null,
nextPage: null,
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



    // ── Modal state ───────────────────────────────────────────────────────────
    const [selected, setSelected] = useState(null);
    const [modalMode, setModalMode] = useState('create');
    const [modalError, setModalError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [submittingAction, setSubmittingAction] = useState(null); // 'save' | 'saveAndNew' | null
    const [resetToken, setResetToken] = useState(0);
    const [deleteError, setDeleteError] = useState('');
    const [deleting, setDeleting] = useState(false);
    const [itemLoading, setItemLoading] = useState(false);

    // ── Modal instances ───────────────────────────────────────────────────────
    const itemModal = useModal();
    const deleteModal = useModal();
    const historyModal = useModal();
    const recordHistory = useModal();
    const bulkUploadModal = useModal();
    const bulkHistoryModal = useModal();
    // Nexora AI redirects here with `?bulk_job=<id>` after it hands ERP an
    // import. The job is checked and waiting; opening the history modal on it
    // is what turns "they are being checked in ERP" into a screen.
    const jobFocus = useBulkJobFocus();


    // ── Export PDF (per BOQ item row) ─────────────────────────────────────────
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

    // ── Auto-create Budgeting Header (from BOQ item row) ─────────────────────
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
            router.push(`/project-management/budget-management/budget-items/${created.id}?company_id=${companyId}&from=boq-items&boq_header_id=${boqHeaderId}`);
        } catch (err) {
            showToast(err.message || 'Failed to create budgeting header.', 'danger');
        } finally {
            setCreatingBudgetRowId(null);
        }
    }, [companyId, boqHeaderId, router, creatingBudgetRowId]);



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
        setSelected(null); setModalMode('create'); setModalError(''); setResetToken(0); itemModal.show();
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
        itemModal.hide(); setSelected(null); setModalError(''); setResetToken(0);
    };

    const closeDeleteModal = () => {
        deleteModal.hide(); setSelected(null); setDeleteError('');
    };

    const closeRecordHistory = () => {
        recordHistory.hide(); setSelected(null);
    };

    // ── Save ──────────────────────────────────────────────────────────────────
    const handleSave = useCallback(async (payload, { addNew = false } = {}) => {
        setSubmitting(true); setSubmittingAction(addNew ? 'saveAndNew' : 'save'); setModalError('');
        try {
            if (modalMode === 'create') {
                await boqLineItemApi.create({ boq_header: Number(boqHeaderId), ...payload });
                showToast('BOQ item created successfully.', 'success');
            } else {
                await boqLineItemApi.update(selected.id, payload);
                showToast('BOQ item updated successfully.', 'success');
            }
            if (addNew) {
                setResetToken((t) => t + 1);
            } else {
                closeItemModal();
            }
            fetchItems(pagination.currentPage);
        } catch (err) {
            setModalError(err.message || 'Failed to save BOQ item.');
        } finally {
            setSubmitting(false); setSubmittingAction(null);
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
        onCreateBudget: handleAutoCreateBudget,
        openDeleteModal,
        openRecordHistory,
        onExportPdf: handleExportPdf,
        router,
    });

    const handleRowClick = useCallback((row) => {
        if (row.boq_budgeting_header_pk) {
            router.push(`/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${companyId}&from=boq-items&boq_header_id=${boqHeaderId}`);
        } else {
            handleAutoCreateBudget(row);
        }
    }, [companyId, boqHeaderId, router, handleAutoCreateBudget]);

    const headerActions = useMemo(() => (
        <>
            <ModelHistoryButton
                show={uiPermissions.canAuditViewModel}
                onClick={historyModal.show}
            />
            
            <BulkActionsDropdown
                can={uiPermissions}
                onUpload={bulkUploadModal.show}
                onHistory={bulkHistoryModal.show}
                disabled={!companyId}
            />

            {uiPermissions.canCreate && (
                <AppButton variant="primary" size="sm" onClick={openCreateModal} disabled={itemLoading}>
                    <IconifyIcon icon="solar:add-circle-broken" /> Add BOQ Item
                </AppButton>
            )}
        </>
    ), [uiPermissions, companyId, openCreateModal, itemLoading, bulkUploadModal.show, bulkHistoryModal.show, historyModal.show]);

    return (
        <>
            <SmartTableSection
                title="BOQ Items"
                titleIcon="solar:clipboard-list-broken"
                headerActions={headerActions}
                data={displayItems}
                columns={columns}
                actions={actions}
                pagination={pagination}
                tableLoading={tableLoading || itemLoading}
                searchPlaceholder="Search by Code, Item, Unit name and symbol..."
                searchText={searchText}
                onSearchChange={setSearchText}
                onPageChange={(page) => fetchItems(page, activeBackendSearch.current)}
                company={companyId}
                onRowClick={handleRowClick}
                emptyText="No BOQ items found. Add the first item."
            />

            {/* ── Modals ───────────────────────────────────────── */}
            <CreateBoqItemModal
                show={itemModal.open && modalMode === 'create'}
                onHide={closeItemModal}
                onSubmit={handleSave}
                companyId={companyId}
                preselectedProjectCode={project?.project_code || ''}
                preselectedBoqHeaderPk={boqHeaderId}
                canCreateWorkType={canCreateWorkType}
                canCreateUnit={canCreateUnit}
                submitting={submitting}
                onRefreshUtils={() => {}}
                showSaveAndNew={true}
                resetToken={resetToken}
                submittingAction={submittingAction}
            />

            <EditBoqItemModal
                show={itemModal.open && modalMode === 'edit'}
                onHide={closeItemModal}
                onSubmit={handleSave}
                item={selected}
                companyId={companyId}
                canCreateWorkType={canCreateWorkType}
                canCreateUnit={canCreateUnit}
                submitting={submitting}
                onRefreshUtils={() => {}}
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

            <BulkUploadModal
                show={bulkUploadModal.open}
                onHide={bulkUploadModal.hide}
                api={boqLineItemBulkApi}
                company={companyId}
                title="Bulk Upload BOQ Items"
                templateParams={{ boq_header_id: boqHeaderId }}
                onCompleted={() => fetchItems(pagination.currentPage, activeBackendSearch.current)}
            />

            <BulkJobHistoryModal
                show={bulkHistoryModal.open || Boolean(jobFocus.jobId)}
                onHide={() => { bulkHistoryModal.hide(); jobFocus.clear(); }}
                focusJobId={jobFocus.jobId}
                api={boqLineItemBulkApi}
                company={companyId}
                onCompleted={() => fetchItems(pagination.currentPage, activeBackendSearch.current)}
                title="BOQ Item Bulk Upload History"
            />
        </>
    );
};

export default BoqItemsSection;
