'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Badge, Button, Card, CardBody, CardHeader, Col, Form, InputGroup, Row, Spinner } from 'react-bootstrap';
import IconifyIcon                  from '@/components/wrappers/IconifyIcon';
import PaginationBar                from '@/components/PaginationBar';
import TableView                    from '@/components/TableView';
import UniversalSearchableDropdown  from '@/components/UniversalSearchableDropdown';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal   from '@/components/modals/HistoryViewModal';
import DeleteConfirmModal  from '@/components/modals/DeleteConfirmModal';
import ActionConfirmModal  from '@/components/modals/ActionConfirmModal';
import BudgetItemModal     from './BudgetItemModal';
import { useModal }       from '@/hooks/useModalView';
import { boqBudgetingApi, boqBudgetingLineApi } from '@/utils/projectManagementApi';
import formatDateText     from '@/utils/formatDateText';

// Keys in the results object that are NOT item type sections
const NON_SECTION_KEYS = new Set(['cost_break_down', 'total_cost']);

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
    currentPage: 1, totalPage: 1,
    previousPage: null, nextPage: null,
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
    uiPermissions,
    showAlert,
    onRefresh,
}) => {

    // ── Utils ─────────────────────────────────────────────────────────────────
    const [itemTypes,      setItemTypes]      = useState({});  // { raw_material: "Raw Material", ... }
    const [itemCategories, setItemCategories] = useState([]);
    const [units,          setUnits]          = useState([]);
    const [labelMap,       setLabelMap]       = useState({});  // { raw_material: "Raw Material", ... }

    // ── Table data ────────────────────────────────────────────────────────────
    const [sections,      setSections]      = useState({});  // { raw_material: [...], ... }
    const [costBreakdown, setCostBreakdown] = useState({});
    const [totalCost,     setTotalCost]     = useState(null);
    const [pagination,    setPagination]    = useState(EMPTY_PAGINATION);
    const [tableLoading,  setTableLoading]  = useState(false);

    // ── Version selector ──────────────────────────────────────────────────────
    const [selectedVersionId, setSelectedVersionId] = useState('');

    const versionOptions = useMemo(
        () => budgetVersions.map(v => ({ value: String(v.id), label: `Version ${v.version_no} (${formatDateText(v.created_at)})` })),
        [budgetVersions]
    );

    // ── Search ────────────────────────────────────────────────────────────────
    const [searchText,        setSearchText]        = useState('');
    const searchTimerRef      = useRef(null);
    const activeBackendSearch = useRef('');
    const allItemsRef         = useRef([]);  // flat list of all items for client-side search

    // ── Submit/Resubmit ───────────────────────────────────────────────────────
    const [canResubmit,      setCanResubmit]      = useState(false);
    const [submitLoading,    setSubmitLoading]    = useState(false);
    const [resubmitChecking, setResubmitChecking] = useState(false);
    const [confirmAction,    setConfirmAction]    = useState(null); // 'submit' | 'resubmit' | null
    const [confirmError,     setConfirmError]     = useState('');

    // ── Modal state ───────────────────────────────────────────────────────────
    const [selected,       setSelected]       = useState(null);
    const [modalMode,      setModalMode]      = useState('create');
    const [modalError,     setModalError]     = useState('');
    const [submitting,     setSubmitting]     = useState(false);
    const [deleteError,    setDeleteError]    = useState('');
    const [deleting,       setDeleting]       = useState(false);
    const [itemLoading,    setItemLoading]    = useState(false);
    const [canUpdateCheck, setCanUpdateCheck] = useState(null);

    const itemModal     = useModal();
    const deleteModal   = useModal();
    const historyModal  = useModal();
    const recordHistory = useModal();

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
                showAlert(err.message || 'Failed to load item utils.', 'danger');
            }
        })();
    }, [companyId]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Check can-resubmit on mount (only if Draft + submit permission exists) ─
    useEffect(() => {
        const isDraft = headerStatus === 'Draft';
        const hasSubmitPerms = uiPermissions.canSubmit || uiPermissions.canResubmit;
        if (!isDraft || !hasSubmitPerms || !budgetHeaderId) return;

        setResubmitChecking(true);
        boqBudgetingApi.canResubmit(budgetHeaderId)
            .then(data => {
                // The API response indicates if resubmission is allowed
                // Truthy response (any non-error) means can resubmit
                setCanResubmit(true);
            })
            .catch(() => {
                setCanResubmit(false);
            })
            .finally(() => setResubmitChecking(false));
    }, [budgetHeaderId, headerStatus]); // eslint-disable-line react-hooks/exhaustive-deps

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
            Object.entries(results).forEach(([key, val]) => {
                if (!NON_SECTION_KEYS.has(key)) sectionData[key] = val;
            });

            setSections(sectionData);
            setCostBreakdown(results.cost_break_down || {});
            setTotalCost(results.total_cost ?? null);
            allItemsRef.current = Object.values(sectionData).flat();

            setPagination({
                currentPage:  data.current_page ?? 1,
                totalPage:    data.total_pages  ?? 1,
                previousPage: data.previous,
                nextPage:     data.next,
                totalRecords: data.count ?? 0,
            });
        } catch (err) {
            showAlert(err.message || 'Failed to fetch budget items.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, [budgetHeaderId, selectedVersionId, showAlert]);

    useEffect(() => { fetchItems(); }, [fetchItems]);

    // ── Debounced backend search ──────────────────────────────────────────────
    const SEARCH_KEYS = ['boq_item_type', 'planned_quantity', 'planned_rate', 'planned_cost', 'consumption'];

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
            if (itemName.toLowerCase().includes(q)) return true;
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
        Object.entries(sections).forEach(([key, rows]) => {
            const filtered = rows.filter(row => {
                const itemName = row.boq_item?.name ?? '';
                if (itemName.toLowerCase().includes(q)) return true;
                return SEARCH_KEYS.some(k => String(row[k] ?? '').toLowerCase().includes(q));
            });
            if (filtered.length > 0) result[key] = filtered;
        });
        // If nothing matched client-side, show original (backend search will handle it)
        return Object.keys(result).length > 0 ? result : sections;
    }, [sections, searchText]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Open modals ───────────────────────────────────────────────────────────
    const openCreateModal = () => {
        setSelected(null); setModalMode('create'); setModalError(''); setCanUpdateCheck(null); itemModal.show();
    };

    const openEditModal = async (row) => {
        setItemLoading(true);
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
        itemModal.hide(); setSelected(null); setModalError(''); setCanUpdateCheck(null);
    };

    const closeDeleteModal = () => {
        deleteModal.hide(); setSelected(null); setDeleteError('');
    };

    // ── Save ──────────────────────────────────────────────────────────────────
    const handleSave = useCallback(async (payload) => {
        setSubmitting(true); setModalError('');
        try {
            const versionPayload = latestVersionId != null ? { version_id: String(latestVersionId) } : {};
            if (modalMode === 'create') {
                await boqBudgetingLineApi.create({
                    boq_budgeting_header: budgetHeaderId,
                    consumption: 0, // default for new items
                    ...versionPayload,
                    ...payload,
                });
                showAlert('Budget item created successfully.', 'success');
            } else {
                await boqBudgetingLineApi.update(selected.id, { ...versionPayload, ...payload });
                showAlert('Budget item updated successfully.', 'success');
            }
            closeItemModal();
            fetchItems(pagination.currentPage);
        } catch (err) {
            setModalError(err.message || 'Failed to save budget item.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, budgetHeaderId, pagination.currentPage, fetchItems, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Delete ────────────────────────────────────────────────────────────────
    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await boqBudgetingLineApi.delete(selected.id);
            showAlert('Budget item deleted successfully.', 'success');
            closeDeleteModal();
            fetchItems(pagination.currentPage);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete budget item.');
        } finally {
            setDeleting(false);
        }
    }, [selected, pagination.currentPage, fetchItems, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Submit / Resubmit ─────────────────────────────────────────────────────
    const handleSubmitAction = async () => {
        setSubmitLoading(true);
        setConfirmError('');
        try {
            if (canResubmit) {
                await boqBudgetingApi.resubmit(budgetHeaderId);
                showAlert('Budgeting header resubmitted for approval.', 'success');
            } else {
                await boqBudgetingApi.submitForApproval(budgetHeaderId);
                showAlert('Budgeting header submitted for approval.', 'success');
            }
            setConfirmAction(null);
            onRefresh();
        } catch (err) {
            setConfirmError(err.message || 'Failed to submit budgeting header.');
        } finally {
            setSubmitLoading(false);
        }
    };

    // ── Computed ──────────────────────────────────────────────────────────────
    const isDraft = headerStatus === 'Draft';
    const showSubmitBtn = isDraft && (
        (canResubmit && uiPermissions.canResubmit) ||
        (!canResubmit && uiPermissions.canSubmit)
    );

    const totalItemCount = Object.values(sections).reduce((acc, arr) => acc + arr.length, 0);

    // ── Table columns ─────────────────────────────────────────────────────────
    const columns = useMemo(() => [
        { key: null, id: 'sku',               label: 'SKU',            render: (_, r) => r.boq_item?.sku
            ? <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal font-monospace">{r.boq_item.sku}</Badge>
            : '—' },
        { key: null, id: 'name',              label: 'Name',           render: (_, r) => r.boq_item?.name ?? '—' },
        // { key: null, id: 'category_code',     label: 'Category Code',  render: (_, r) => r.boq_item?.category_code
        //     ? <Badge bg="info" className="bg-opacity-10 text-info fw-normal font-monospace">{r.boq_item.category_code}</Badge>
        //     : '—' },
        { key: null, id: 'category',          label: 'Category',       render: (_, r) => r.boq_item?.category_name !== null
            ? <div className="d-flex flex-column gap-1 justify-content-start">
                <div className="d-flex flex-row gap-1" style={{minWidth: 140}}>
                    <span>{r.boq_item?.category_name ?? '—'}</span>
                    <Badge bg="info" className="bg-opacity-10 text-primary fw-normal font-monospace align-content-center">{r.boq_item.category_code}</Badge>
                </div>
                <small className="text-muted">{r.boq_item?.sub_category_name ?? ''}</small>
              </div>
            : '—'
        },
        // { key: null, id: 'category_name',     label: 'Category',       render: (_, r) => r.boq_item?.category_name ?? '—' },
        // { key: null, id: 'sub_category_name', label: 'Sub-Category',   render: (_, r) => r.boq_item?.sub_category_name ?? '—' },
        { key: null, id: 'base_uom',          label: 'Base UOM',       render: (_, r) => formatUom(r.boq_item?.base_uom_name, r.boq_item?.base_uom_symbol) },
        { key: null, id: 'purchase_uom',      label: 'Purchase UOM',   render: (_, r) => formatUom(r.boq_item?.purchase_uom_name, r.boq_item?.purchase_uom_symbol) },
        { key: null, id: 'sale_uom',          label: 'Sale UOM',       render: (_, r) => formatUom(r.boq_item?.sale_uom_name, r.boq_item?.sale_uom_symbol) },
        { key: null, id: 'is_stock_item',     label: 'Stock Item',     render: (_, r) => <BoolBadge val={r.boq_item?.is_stock_item} /> },
        { key: null, id: 'is_service',        label: 'Service',        render: (_, r) => <BoolBadge val={r.boq_item?.is_service} /> },
        { key: null, id: 'is_producible',     label: 'Producible',     render: (_, r) => <BoolBadge val={r.boq_item?.is_producible} /> },
        { key: null, id: 'is_tool',           label: 'Tool',           render: (_, r) => <BoolBadge val={r.boq_item?.is_tool} /> },
        { key: null, id: 'min_stock_level',   label: 'Min Stock Level',render: (_, r) => r.boq_item?.min_stock_level ?? '—' },
        { key: null, id: 'reorder_qty',       label: 'Reorder Qty',    render: (_, r) => r.boq_item?.reorder_qty ?? '—' },
        { key: null, id: 'is_batch_tracked',  label: 'Batch Tracked',  render: (_, r) => <BoolBadge val={r.boq_item?.is_batch_tracked} /> },
        { key: null, id: 'is_serial_tracked', label: 'Serial Tracked', render: (_, r) => <BoolBadge val={r.boq_item?.is_serial_tracked} /> },
        { key: null, id: 'is_active',         label: 'Active',         render: (_, r) => <BoolBadge val={r.boq_item?.is_active} /> },
    ], []);

    // ── Table actions ─────────────────────────────────────────────────────────
    const tableActions = useMemo(() => [
        { key: 'edit',    label: 'Edit',         icon: 'solar:pen-2-broken',                  variant: 'soft-warning',   visible: uiPermissions.canUpdate,    onClick: r => openEditModal(r),    disabled: itemLoading },
        { key: 'delete',  label: 'Delete',       icon: 'solar:trash-bin-minimalistic-broken', variant: 'soft-danger',    visible: uiPermissions.canDelete,    onClick: r => openDeleteModal(r) },
        { key: 'history', label: 'View History', icon: 'solar:history-broken',                variant: 'soft-secondary', visible: uiPermissions.canAuditView, onClick: r => openRecordHistory(r) },
    ], [uiPermissions, itemLoading]); // eslint-disable-line react-hooks/exhaustive-deps

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <>
            <Card className="mb-3">

                {/* ── Header toolbar ───────────────────────────────── */}
                <CardHeader className="py-2 border-bottom">
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">

                        <span className="fw-semibold d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18" />
                            Budget Items
                            <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                                {pagination.totalRecords}
                            </Badge>
                        </span>

                        <div className="d-flex gap-2 align-items-center flex-wrap">

                            {uiPermissions.canCreate && (
                                <Button variant="primary" size="sm" onClick={openCreateModal} disabled={itemLoading}>
                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Add Budget Item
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

                <CardBody className="p-0">

                    {/* ── Filters / Search bar ─────────────────────── */}
                    <div className="d-flex align-items-end justify-content-between px-3 py-2 gap-2 flex-wrap">
                        {!tableLoading ? (
                            <small className="text-muted align-self-end">
                                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span>
                                {' '}of <span className="fw-semibold text-dark">{pagination.totalPage}</span>
                                {' '}— <span className="fw-semibold text-dark">{pagination.totalRecords}</span>
                                {' '}total record{pagination.totalRecords !== 1 ? 's' : ''}
                            </small>
                        ) : <div />}

                        <div className="d-flex align-items-end gap-2 flex-wrap">
                            {/* Version selector */}
                            {versionOptions.length > 0 && (
                                <div style={{ minWidth: 220 }}>
                                    <UniversalSearchableDropdown
                                        // label="Version"
                                        options={versionOptions}
                                        value={selectedVersionId}
                                        onChange={e => { setSelectedVersionId(e.target.value || ''); setSearchText(''); }}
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
                        </div>
                    </div>

                    {/* ── Loading ──────────────────────────────────── */}
                    {(tableLoading || itemLoading) && (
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

                    

                    {!tableLoading && Object.entries(filteredSections).map(([typeKey, rows]) => (
                        <div key={typeKey} className="border-top p-2">
                            {/* Section header */}
                            <div className="px-3 py-2 bg-light d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:layers-minimalistic-broken" className="text-muted" />
                                <span className="fw-semibold text-dark" style={{ fontSize: 13 }}>
                                    {labelMap[typeKey] || typeKey}
                                </span>
                                <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal" style={{ fontSize: 11 }}>
                                    {rows.length} item{rows.length !== 1 ? 's' : ''}
                                </Badge>
                            </div>

                            {/* Section table */}
                            <TableView
                                data={rows}
                                columns={columns}
                                actions={tableActions}
                            />
                        </div>
                    ))}

                    {/* ── Cost breakdown ───────────────────────────── */}
                    {!tableLoading && (Object.keys(costBreakdown).length > 0 || totalCost !== null) && (
                        <div className="border-top px-3 py-3 bg-light">
                            <Row className="align-items-center g-2">
                                <Col xs="auto">
                                    <small className="text-uppercase text-muted fw-semibold"
                                        style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                                        Cost Breakdown
                                    </small>
                                </Col>
                                {Object.entries(costBreakdown).map(([key, val]) => (
                                    <Col xs="auto" key={key}>
                                        <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                                            {labelMap[key] || key}: <strong>{val}</strong>
                                        </Badge>
                                    </Col>
                                ))}
                                {totalCost !== null && (
                                    <Col xs="auto" className="ms-auto">
                                        <span className="fw-semibold text-dark">
                                            Total Cost: <span className="text-primary">{totalCost}</span>
                                        </span>
                                    </Col>
                                )}
                            </Row>
                        </div>
                    )}

                    {/* ── Pagination ───────────────────────────────── */}
                    {!tableLoading && (
                        <div className="px-3 pb-3 pt-2">
                            <PaginationBar
                                info={pagination}
                                onPage={page => fetchItems(page, activeBackendSearch.current)}
                            />
                        </div>
                    )}

                    {/* ── Submit / Resubmit button ─────────────────── */}
                    {showSubmitBtn && (
                        <div className="border-top px-3 py-3 d-flex justify-content-end">
                            <Button
                                variant={canResubmit ? 'warning' : 'primary'}
                                onClick={() => { setConfirmError(''); setConfirmAction(canResubmit ? 'resubmit' : 'submit'); }}
                                disabled={submitLoading || resubmitChecking}
                            >
                                {resubmitChecking ? (
                                    <><Spinner animation="border" size="sm" className="me-1" />Checking…</>
                                ) : canResubmit ? (
                                    <><IconifyIcon icon="solar:refresh-broken" className="me-1" />Resubmit for Approval</>
                                ) : (
                                    <><IconifyIcon icon="solar:upload-minimalistic-broken" className="me-1" />Submit for Approval</>
                                )}
                            </Button>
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
                error={modalError}
                itemTypes={itemTypes}
                itemCategories={itemCategories}
                units={units}
                companyId={companyId}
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

            <ActionConfirmModal
                show={!!confirmAction}
                onHide={() => { setConfirmAction(null); setConfirmError(''); }}
                onConfirm={handleSubmitAction}
                icon={confirmAction === 'resubmit' ? 'solar:restart-circle-broken' : 'solar:upload-minimalistic-broken'}
                actionName={confirmAction === 'resubmit' ? 'Resubmit' : 'Submit'}
                actionTimeName={confirmAction === 'resubmit' ? 'Resubmitting' : 'Submitting'}
                variant={confirmAction === 'resubmit' ? 'warning' : 'primary'}
                message={confirmAction === 'resubmit'
                    ? 'Resubmit this budgeting header for re-approval?'
                    : 'Submit this budgeting header for approval?'}
                submitting={submitLoading}
                error={confirmError}
            />
        </>
    );
};

export default BudgetItemsSection;
