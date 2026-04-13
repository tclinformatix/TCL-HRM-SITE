'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Badge, Button, Card, CardBody, CardHeader, Form, InputGroup, Modal } from 'react-bootstrap';
import IconifyIcon        from '@/components/wrappers/IconifyIcon';
import TableView          from '@/components/TableView';
import PaginationBar      from '@/components/PaginationBar';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal   from '@/components/modals/HistoryViewModal';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import BoqItemModal       from './BoqItemModal';
import { useModal }       from '@/hooks/useModalView';
import { erpStore } from '@/store/erpStore';
import { projectManagementApi } from '@/store/modules/erp/projectManagementEndpoints';
import formatDateText     from '@/utils/formatDateText';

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
    uiPermissions,
    showAlert,
}) => {

    const router = useRouter();

    // ── Table data ────────────────────────────────────────────────────────────
    const [items,        setItems]        = useState([]);
    const [pagination,   setPagination]   = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);

    // ── Search ────────────────────────────────────────────────────────────────
    const [searchText,       setSearchText]       = useState('');
    const searchTimerRef     = useRef(null);
    const activeBackendSearch = useRef('');   // search term used for the current `items`
    const itemsRef           = useRef([]);

    useEffect(() => { itemsRef.current = items; }, [items]);

    const SEARCH_KEYS = ['work_breakdown_code', 'work_breakdown_name', 'work_type',
                         'description', 'unit', 'quantity', 'rate', 'estimated_cost'];

    const displayItems = useMemo(() => {
        if (!searchText) return items;
        const q = searchText.toLowerCase();
        const filtered = items.filter(row =>
            SEARCH_KEYS.some(k => String(row[k] ?? '').toLowerCase().includes(q))
        );
        return filtered.length > 0 ? filtered : items;
    }, [items, searchText]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Utils ─────────────────────────────────────────────────────────────────
    const [workBreakdowns, setWorkBreakdowns] = useState([]);
    const [units,          setUnits]          = useState([]);

    // ── Modal state ───────────────────────────────────────────────────────────
    const [selected,    setSelected]    = useState(null);
    const [modalMode,   setModalMode]   = useState('create');
    const [modalError,  setModalError]  = useState('');
    const [submitting,  setSubmitting]  = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const [deleting,    setDeleting]    = useState(false);
    const [itemLoading, setItemLoading] = useState(false);

    // ── Modal instances ───────────────────────────────────────────────────────
    const itemModal     = useModal();
    const deleteModal   = useModal();
    const historyModal  = useModal();
    const recordHistory = useModal();

    // ── Create Budgeting Header (from BOQ item row) ───────────────────────────
    const [budgetTarget,       setBudgetTarget]       = useState(null);  // row that triggered create
    const [budgetCreateTitle,  setBudgetCreateTitle]  = useState('');
    const [budgetCreateError,  setBudgetCreateError]  = useState('');
    const [budgetCreating,     setBudgetCreating]     = useState(false);
    const budgetCreateModal = useModal();

    const openBudgetCreateModal = (row) => {
        setBudgetTarget(row);
        setBudgetCreateTitle('');
        setBudgetCreateError('');
        budgetCreateModal.show();
    };

    const closeBudgetCreateModal = () => {
        budgetCreateModal.hide();
        setBudgetTarget(null);
        setBudgetCreateTitle('');
        setBudgetCreateError('');
    };

    const handleBudgetCreate = async (e) => {
        e.preventDefault();
        setBudgetCreating(true); setBudgetCreateError('');
        try {
            await erpStore.dispatch(
                projectManagementApi.endpoints.createBoqBudgetHeader.initiate({
                    boq_header_line: String(budgetTarget.id),
                    title: budgetCreateTitle.trim(),
                }),
            ).unwrap();
            showAlert('Budgeting header created successfully.', 'success');
            closeBudgetCreateModal();
            fetchItems(pagination.currentPage, activeBackendSearch.current);
        } catch (err) {
            setBudgetCreateError(err.message || 'Failed to create budgeting header.');
        } finally {
            setBudgetCreating(false);
        }
    };

    // ── Load utils once ───────────────────────────────────────────────────────
    useEffect(() => {
        if (!companyId) return;
        (async () => {
            try {
                const data = await erpStore.dispatch(
                    projectManagementApi.endpoints.getBoqLineItemUtils.initiate({ company_id: companyId }),
                ).unwrap();
                setWorkBreakdowns(data.work_breakdown || []);
                setUnits(data.units || []);
            } catch (err) {
                showAlert(err.message || 'Failed to load item utils.', 'danger');
            }
        })();
    }, [companyId]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Fetch items ───────────────────────────────────────────────────────────
    const fetchItems = useCallback(async (page = 1, search = '') => {
        if (!boqHeaderCode) return;
        setTableLoading(true);
        try {
            const data = await erpStore.dispatch(
                projectManagementApi.endpoints.getBoqLineItems.initiate({
                    boq_header_code: boqHeaderCode,
                    page,
                    search,
                }),
            ).unwrap();
            setItems(data.results || []);
            setPagination({
                currentPage:  data.current_page ?? 1,
                totalPage:    data.total_pages  ?? 1,
                previousPage: data.previous,
                nextPage:     data.next,
                totalRecords: data.count        ?? 0,
            });
        } catch (err) {
            showAlert(err.message || 'Failed to fetch BOQ items.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, [boqHeaderCode, showAlert]);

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
            const full = await erpStore.dispatch(
                projectManagementApi.endpoints.getBoqLineItemById.initiate(row.id),
            ).unwrap();
            setSelected(full);
            setModalMode('edit');
            setModalError('');
            itemModal.show();
        } catch (err) {
            showAlert(err.message || 'Failed to load item details.', 'danger');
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
                await erpStore.dispatch(
                    projectManagementApi.endpoints.createBoqLineItem.initiate({ boq_header: Number(boqHeaderId), ...payload }),
                ).unwrap();
                showAlert('BOQ item created successfully.', 'success');
            } else {
                await erpStore.dispatch(
                    projectManagementApi.endpoints.updateBoqLineItem.initiate({
                        id: selected.id,
                        body: payload,
                    }),
                ).unwrap();
                showAlert('BOQ item updated successfully.', 'success');
            }
            closeItemModal();
            fetchItems(pagination.currentPage);
        } catch (err) {
            setModalError(err.message || 'Failed to save BOQ item.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, boqHeaderId, pagination.currentPage, fetchItems, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Delete ────────────────────────────────────────────────────────────────
    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await erpStore.dispatch(
                projectManagementApi.endpoints.deleteBoqLineItem.initiate(selected.id),
            ).unwrap();
            showAlert('BOQ item deleted successfully.', 'success');
            closeDeleteModal();
            fetchItems(pagination.currentPage);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete BOQ item.');
        } finally {
            setDeleting(false);
        }
    }, [selected, pagination.currentPage, fetchItems, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Columns ───────────────────────────────────────────────────────────────
    const columns = useMemo(() => [
        {
            key: 'work_breakdown_name', label: 'Work Breakdown',
            render: (val, row) => (
                <span className="d-flex align-items-center gap-2">
                    {row.work_breakdown_code && (
                        <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal font-monospace">
                            {row.work_breakdown_code}
                        </Badge>
                    )}
                    {val ?? '—'}
                </span>
            ),
        },
        { key: 'work_type',           label: 'Work Type'      },
        {
            key: 'description', label: 'Description',
            render: val => (
                <div style={{ minWidth: 200, maxWidth: 350, whiteSpace: 'normal', wordBreak: 'break-word' }}>
                    {val ?? '—'}
                </div>
            ),
        },
        {
            key: 'reference_to_client_BOQ', label: 'Reference',
            render: val => (
                <div style={{ minWidth: 100, maxWidth: 200, whiteSpace: 'normal', wordBreak: 'break-word' }}>
                    {val ?? '—'}
                </div>
            ),
        },
        { key: 'unit',                label: 'Unit'           },
        { key: 'quantity',            label: 'Quantity'       },
        { key: 'rate',                label: 'Rate'           },
        {
            key: 'estimated_cost', label: 'Estimated Cost',
            render: (_, row) => ((Number(row.quantity) || 0) * (Number(row.rate) || 0)).toFixed(2),
        },
    ], []);

    // ── Actions ───────────────────────────────────────────────────────────────
    const actions = useMemo(() => [
        { key: 'edit',      label: 'Edit',         icon: 'solar:pen-2-broken',                  variant: 'soft-warning',   visible: uiPermissions.canUpdate,    onClick: openEditModal    },
        {
            key: 'budgeting', label: 'Budget Management', icon: 'solar:dollar-minimalistic-broken', variant: 'soft-info',
            visible: true,
            visibleWhen: row => !!row.boq_budgeting_header_pk,
            onClick: row => router.push(`/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${companyId}`),
        },
        {
            key: 'create-budgeting', label: 'Create Budget', icon: 'solar:add-circle-broken', variant: 'soft-success',
            visible: true,
            visibleWhen: row => !row.boq_budgeting_header_pk,
            onClick: row => openBudgetCreateModal(row),
        },
        { key: 'delete',    label: 'Delete',       icon: 'solar:trash-bin-minimalistic-broken', variant: 'soft-danger',    visible: uiPermissions.canDelete,    onClick: openDeleteModal  },
        { key: 'history',   label: 'View History', icon: 'solar:history-broken',                variant: 'soft-secondary', visible: uiPermissions.canAuditView, onClick: openRecordHistory }
    ], [uiPermissions, companyId]); // eslint-disable-line react-hooks/exhaustive-deps

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <>
            <Card className="mb-3">

                {/* ── Header ───────────────────────────────────── */}
                <CardHeader className="py-2 border-bottom">
                    <div className="d-flex align-items-center justify-content-between">

                        <span className="fw-semibold d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18" />
                            BOQ Items
                            <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                                {pagination.totalRecords}
                            </Badge>
                        </span>

                        <div className="d-flex gap-2">
                            {uiPermissions.canCreate && (
                                <Button variant="primary" size="sm" onClick={openCreateModal} disabled={itemLoading}>
                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Add BOQ Item
                                </Button>
                            )}
                            {uiPermissions.canAuditViewModel && (
                                <Button variant="secondary" size="sm" onClick={historyModal.show}>
                                    <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
                                </Button>
                            )}
                        </div>
                    </div>
                </CardHeader>

                {/* ── Pagination info + search ──────────────────── */}
                <CardBody className="p-0">
                    <div className="d-flex align-items-center justify-content-between px-3 py-2">
                        {!tableLoading ? (
                            <small className="text-muted">
                                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span>
                                {' '}of <span className="fw-semibold text-dark">{pagination.totalPage}</span>
                                {' '}— <span className="fw-semibold text-dark">{pagination.totalRecords}</span>
                                {' '}total record{pagination.totalRecords !== 1 ? 's' : ''}
                            </small>
                        ) : <div />}
                        <InputGroup style={{ width: 280 }}>
                            <InputGroup.Text className="bg-light border-end-0">
                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                            </InputGroup.Text>
                            <Form.Control
                                className="border-start-0 bg-light"
                                placeholder="Search items…"
                                value={searchText}
                                onChange={e => setSearchText(e.target.value)}
                            />
                            {searchText && (
                                <Button variant="outline-secondary" onClick={() => setSearchText('')}>
                                    <IconifyIcon icon="solar:close-circle-broken" />
                                </Button>
                            )}
                        </InputGroup>
                    </div>

                    <TableView
                        data={displayItems}
                        columns={columns}
                        actions={actions}
                        loading={tableLoading || itemLoading}
                        emptyText="No BOQ items found. Add the first item."
                        srStartsFrom={(pagination.currentPage - 1) * 10}
                    />

                    {!tableLoading && (
                        <div className="px-3 pb-3 pt-2">
                            <PaginationBar
                                info={pagination}
                                onPage={page => fetchItems(page, activeBackendSearch.current)}
                            />
                        </div>
                    )}
                </CardBody>
            </Card>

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
            />

            <DeleteConfirmModal
                show={deleteModal.open}
                onHide={closeDeleteModal}
                onConfirm={handleDeleteConfirm}
                title="Delete BOQ Item"
                message="Are you sure you want to delete this BOQ item?"
                itemName={selected?.work_breakdown_name}
                submitting={deleting}
                error={deleteError}
            />

            <HistoryViewModal
                show={historyModal.open}
                fetchData={() => erpStore.dispatch(
                    projectManagementApi.endpoints.getBoqLineItemHistory.initiate(),
                ).unwrap()}
                onHide={historyModal.hide}
            />

            <RecordHistoryModal
                show={recordHistory.open}
                fetchData={() => erpStore.dispatch(
                    projectManagementApi.endpoints.getBoqLineItemHistory.initiate(selected?.id),
                ).unwrap()}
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
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={closeBudgetCreateModal} disabled={budgetCreating}>Cancel</Button>
                        <Button variant="primary" type="submit" disabled={budgetCreating}>
                            {budgetCreating
                                ? <><IconifyIcon icon="solar:refresh-broken" className="me-1" />Creating…</>
                                : <><IconifyIcon icon="solar:diskette-broken" className="me-1" />Create</>
                            }
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </>
    );
};

export default BoqItemsSection;
