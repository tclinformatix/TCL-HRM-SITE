'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Alert, Col, Row, Modal } from 'react-bootstrap';
import PageTitle from '@/components/ui/PageTitle';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import LoadingComponent from '@/components/ui/LoadingComponent';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import { usePagePermissions, useBulkPagePermissions } from '@/hooks/usePermissions';
import { useModal } from '@/hooks/useModalView';
import useUrlFilter from '@/hooks/useUrlFilter';
import { toPositiveInt } from '@/utils/query';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';
import { boqLineItemApi, boqBudgetingApi } from './utils/boqItemApi';
import BoqItemAllModal from './components/BoqItemAllModal';
import BoqItemFilters from './components/BoqItemFilters';
import BoqItemTableSection from './components/BoqItemTableSection';
import { useBoqItemTableConfig } from './hooks/useBoqItemTableConfig';
import { showToast } from '@/utils/toast';

// ─────────────────────────────────────────────────────────────────────────────
const BoqItemsAllPage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const patchUrl = useUrlFilter();

    // ── URL Synchronization ───────────────────────────────────────────────────
    const selectedCompanyId = searchParams.get('company') || '';
    const selectedProjectCode = searchParams.get('project') || '';
    const selectedBoqHeaderCode = searchParams.get('boq_header') || '';
    const selectedWorkBreakdownId = searchParams.get('work_breakdown') || '';
    const currentPage = useMemo(() => Number(searchParams.get('page') || 1), [searchParams]);
    const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams]);
    const urlSearch = searchParams.get('search') || '';

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permLoading, hasPermission } =
        usePagePermissions('boq-items', [
            'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
        ]);

    const uiPermissions = useMemo(() => ({
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canAuditView: hasPermission('audit-view'),
        canAuditViewModel: hasPermission('audit-view-model'),
    }), [hasPermission]);

    // ── Alert ─────────────────────────────────────────────────────────────────
    const showAlert = useCallback((message, type) => {
        showToast(message, type);
    }, []);

    // ── Feature permissions for inline create ────────────────────────────────
    const { hasPermission: hasFeaturePermission } = useBulkPagePermissions({
        'work-breakdown': ['create'],
        'work-type':      ['create'],
    });
    const canCreateWorkBreakdown = hasFeaturePermission('work-breakdown', 'create');
    const canCreateWorkType      = hasFeaturePermission('work-type',      'create');

    // ── Utils data ────────────────────────────────────────────────────────────
    const [companies, setCompanies] = useState([]);
    const [projects, setProjects] = useState([]);
    const [filterBoqHeaders, setFilterBoqHeaders] = useState([]);
    const [workBreakdowns, setWorkBreakdowns] = useState([]);
    const [units, setUnits] = useState([]);
    const [workTypes, setWorkTypes] = useState([]);
    const [utilsLoading, setUtilsLoading] = useState(false);

    // ── Table data ────────────────────────────────────────────────────────────
    const [items, setItems] = useState([]);
    const [pagination, setPagination] = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);

    // ── Search ────────────────────────────────────────────────────────────────
    const [searchText, setSearchText] = useState(urlSearch);
    const searchTimerRef = useRef(null);
    const itemsRef = useRef([]);
    useEffect(() => { itemsRef.current = items; }, [items]);

    const SEARCH_KEYS = [
        'boq_header_code', 'work_breakdown_code', 'work_breakdown_name',
        'work_type', 'description', 'unit', 'quantity', 'rate', 'estimated_cost',
    ];

    const displayItems = useMemo(() => {
        if (!searchText) return items;
        const q = searchText.toLowerCase();
        const filtered = items.filter(row =>
            SEARCH_KEYS.some(k => String(row[k] ?? '').toLowerCase().includes(q))
        );
        return filtered.length > 0 ? filtered : items;
    }, [items, searchText]); // eslint-disable-line react-hooks/exhaustive-deps

    // Sync input field value to URL search param
    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    // ── Modal state ───────────────────────────────────────────────────────────
    const [selected, setSelected] = useState(null);
    const [modalMode, setModalMode] = useState('create');
    const [modalError, setModalError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const [deleting, setDeleting] = useState(false);
    const [itemLoading, setItemLoading] = useState(false);

    const itemModal = useModal();
    const deleteModal = useModal();
    const historyModal = useModal();
    const recordHistory = useModal();

    // ── Create Budgeting Header modal ─────────────────────────────────────────
    const [budgetTarget, setBudgetTarget] = useState(null);
    const [budgetCreateTitle, setBudgetCreateTitle] = useState('');
    const [budgetCreateVat, setBudgetCreateVat] = useState('');
    const [budgetCreateError, setBudgetCreateError] = useState('');
    const [budgetCreating, setBudgetCreating] = useState(false);
    const budgetCreateModal = useModal();

    // ── Tab title ─────────────────────────────────────────────────────────────
    const companyName = useMemo(
        () => companies.find(c => String(c.id) === String(selectedCompanyId))?.company_name ?? '',
        [companies, selectedCompanyId]
    );

    useEffect(() => {
        document.title = companyName ? `BOQ Items - ${companyName} - NEXORA` : 'BOQ Items - NEXORA';
        return () => { document.title = 'NEXORA'; };
    }, [companyName]);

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
            showAlert('Budgeting header created successfully.', 'success');
            closeBudgetCreateModal();
            router.push(`/project-management/budget-management/budget-items/${created.id}?company_id=${selectedCompanyId}&from=boq-items`);
        } catch (err) {
            setBudgetCreateError(err.message || 'Failed to create budgeting header.');
        } finally {
            setBudgetCreating(false);
        }
    };

    // ── Step 1: Load companies on mount ───────────────────────────────────────
    useEffect(() => {
        (async () => {
            setUtilsLoading(true);
            try {
                const data = await boqLineItemApi.getUtils({});
                const list = data.companies || [];
                setCompanies(list);

                // Auto-select logic if not specified
                const companyIdFromUrl = searchParams.get('company');
                if (!companyIdFromUrl && list.length > 0) {
                    const firstCompany = list[0].id.toString();
                    patchUrl({ company: firstCompany });
                }
            } catch (err) {
                showAlert(err.message || 'Failed to load companies.', 'danger');
            } finally {
                setUtilsLoading(false);
            }
        })();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Step 2: Load projects + utils when company changes ────────────────────
    useEffect(() => {
        if (!selectedCompanyId) {
            setProjects([]);
            setWorkBreakdowns([]);
            return;
        }
        let cancelled = false;
        (async () => {
            setUtilsLoading(true);
            try {
                const data = await boqLineItemApi.getUtils({ companyId: selectedCompanyId });
                if (cancelled) return;
                setProjects(data.projects || []);
                setWorkBreakdowns(data.work_breakdowns || data.work_breakdown || []);
                setUnits(data.units || []);
                setWorkTypes(data.work_types || []);
            } catch (err) {
                if (!cancelled) showAlert(err.message || 'Failed to load filter options.', 'danger');
            } finally {
                if (!cancelled) setUtilsLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [selectedCompanyId]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Refresh item utils on demand (after inline WB/WT creates) ────────────
    const refreshItemUtils = useCallback(async () => {
        if (!selectedCompanyId) return;
        try {
            const data = await boqLineItemApi.getUtils({ companyId: selectedCompanyId });
            setWorkBreakdowns(data.work_breakdowns || data.work_breakdown || []);
            setUnits(data.units || []);
            setWorkTypes(data.work_types || []);
        } catch (err) {
            showAlert(err.message || 'Failed to refresh utils.', 'danger');
        }
    }, [selectedCompanyId, showAlert]);

    // ── Step 3: Load BOQ headers when project changes ─────────────────────────
    useEffect(() => {
        if (!selectedProjectCode || !selectedCompanyId) {
            setFilterBoqHeaders([]);
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const data = await boqLineItemApi.getUtils({
                    companyId: selectedCompanyId,
                    projectCode: selectedProjectCode,
                });
                if (!cancelled) setFilterBoqHeaders(data.boq_headers || []);
            } catch {
                // silently ignore
            }
        })();
        return () => { cancelled = true; };
    }, [selectedCompanyId, selectedProjectCode]);

    // ── Fetch items ───────────────────────────────────────────────────────────
    const fetchItems = useCallback(async (page = 1, size = DEFAULT_PAGE_SIZE, search = '') => {
        if (!selectedCompanyId) return;
        setTableLoading(true);
        try {
            const data = await boqLineItemApi.getAllCompany({
                companyId: selectedCompanyId,
                projectCode: selectedProjectCode || undefined,
                boqHeaderCode: selectedBoqHeaderCode || undefined,
                workBreakdownId: selectedWorkBreakdownId || undefined,
                page,
                pageSize: size,
                search,
            });
            setItems(data.results || []);
            setPagination({
                currentPage: data.current_page ?? 1,
                totalPage: data.total_pages ?? 1,
                previousPage: data.previous,
                nextPage: data.next,
                totalRecords: data.count ?? 0,
            });
        } catch (err) {
            showAlert(err.message || 'Failed to fetch BOQ items.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, [selectedCompanyId, selectedProjectCode, selectedBoqHeaderCode, selectedWorkBreakdownId, showAlert]);

    useEffect(() => {
        fetchItems(currentPage, pageSize, urlSearch);
    }, [fetchItems, currentPage, pageSize, urlSearch]);

    const handlePageSizeChange = useCallback((size) => {
        patchUrl({ page_size: String(size), page: '1' });
    }, [patchUrl]);

    // Debounced URL search sync
    useEffect(() => {
        clearTimeout(searchTimerRef.current);

        if (!searchText) {
            if (urlSearch) {
                patchUrl({ search: '', page: '1' });
            }
            return;
        }

        const q = searchText.toLowerCase();
        const clientHasMatch = itemsRef.current.some(row =>
            SEARCH_KEYS.some(k => String(row[k] ?? '').toLowerCase().includes(q))
        );

        if (clientHasMatch) return;

        searchTimerRef.current = setTimeout(() => {
            patchUrl({ search: searchText, page: '1' });
        }, 500);

        return () => clearTimeout(searchTimerRef.current);
    }, [searchText, urlSearch, patchUrl]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Filter change handlers ────────────────────────────────────────────────
    const handleCompanyChange = (companyId) => {
        patchUrl({
            company: companyId,
            project: '',
            boq_header: '',
            work_breakdown: '',
            page: '1',
        });
    };

    const handleProjectChange = (projectCode) => {
        patchUrl({
            project: projectCode,
            boq_header: '',
            page: '1',
        });
    };

    const handleBoqHeaderChange = (val) => {
        patchUrl({
            boq_header: val,
            page: '1',
        });
    };

    const handleWorkBreakdownChange = (val) => {
        patchUrl({
            work_breakdown: val,
            page: '1',
        });
    };

    const handleClearFilters = () => {
        setSearchText('');
        patchUrl({
            project: '',
            boq_header: '',
            work_breakdown: '',
            search: '',
            page: '1',
        });
    };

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

    // ── Save ──────────────────────────────────────────────────────────────────
    const handleSave = useCallback(async (payload) => {
        setSubmitting(true); setModalError('');
        try {
            if (modalMode === 'create') {
                await boqLineItemApi.create(payload);
                showAlert('BOQ item created successfully.', 'success');
            } else {
                await boqLineItemApi.update(selected.id, payload);
                showAlert('BOQ item updated successfully.', 'success');
            }
            closeItemModal();
            fetchItems(currentPage, pageSize, urlSearch);
        } catch (err) {
            setModalError(err.message || 'Failed to save BOQ item.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, currentPage, pageSize, urlSearch, fetchItems, showAlert]);

    // ── Delete ────────────────────────────────────────────────────────────────
    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await boqLineItemApi.delete(selected.id);
            showAlert('BOQ item deleted successfully.', 'success');
            closeDeleteModal();
            fetchItems(currentPage, pageSize, urlSearch);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete BOQ item.');
        } finally {
            setDeleting(false);
        }
    }, [selected, currentPage, pageSize, urlSearch, fetchItems, showAlert]);

    // ── Table Config ──────────────────────────────────────────────────────────
    const { columns, actions } = useBoqItemTableConfig({
        uiPermissions,
        selectedCompanyId,
        openEditModal,
        openBudgetCreateModal,
        openDeleteModal,
        openRecordHistory,
        router,
    });

    const handleRowClick = useCallback((row) => {
        if (row.boq_budgeting_header_pk) {
            router.push(`/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${selectedCompanyId}&from=boq-items`);
        } else {
            openBudgetCreateModal(row);
        }
    }, [selectedCompanyId, router]);

    const companyOptions = useMemo(() => companies.map(c => ({ value: c.id, label: c.company_name })), [companies]);
    const projectOptions = useMemo(() => projects.map(p => ({ value: p.code, label: `${p.name} (${p.code})` })), [projects]);
    const boqHeaderOptions = useMemo(() => filterBoqHeaders.map(bh => ({ value: bh.code, label: bh.code + (bh.title ? ` — ${bh.title}` : '') })), [filterBoqHeaders]);
    const workBreakdownOptions = useMemo(() => workBreakdowns.map(wb => ({ value: String(wb.pk), label: `${wb.name} (${wb.code})` })), [workBreakdowns]);

    const activeFilterCount = [selectedProjectCode, selectedBoqHeaderCode, selectedWorkBreakdownId].filter(Boolean).length + (searchText ? 1 : 0);

    if (permLoading) {
        return <LoadingComponent subName="BOQ Management" title="BOQ Items" message="Checking Permissions…" />;
    }

    return (
        <PageAccessGuard featureName="boq-items" requiredAction="view">
            <>
                <PageTitle title="Bill Of Quotation (BOQ) Items" />

                <Row>
                    <Col xl={12}>
                        <BoqItemFilters
                            companyOptions={companyOptions}
                            company={selectedCompanyId}
                            onCompanyChange={handleCompanyChange}
                            projectOptions={projectOptions}
                            project={selectedProjectCode}
                            onProjectChange={handleProjectChange}
                            boqHeaderOptions={boqHeaderOptions}
                            boqHeader={selectedBoqHeaderCode}
                            onBoqHeaderChange={handleBoqHeaderChange}
                            workBreakdownOptions={workBreakdownOptions}
                            workBreakdown={selectedWorkBreakdownId}
                            onWorkBreakdownChange={handleWorkBreakdownChange}
                            onClearFilters={handleClearFilters}
                            activeFilterCount={activeFilterCount}
                            canCreate={uiPermissions.canCreate}
                            canAuditViewModel={uiPermissions.canAuditViewModel}
                            onCreateClick={openCreateModal}
                            onHistoryClick={historyModal.show}
                            utilsLoading={utilsLoading}
                        />

                        <BoqItemTableSection
                            company={selectedCompanyId}
                            displayItems={displayItems}
                            columns={columns}
                            actions={actions}
                            pagination={pagination}
                            tableLoading={tableLoading}
                            itemLoading={itemLoading}
                            searchText={searchText}
                            onSearchChange={setSearchText}
                            onClearSearch={() => patchUrl({ search: '', page: '1' })}
                            onPageChange={(page) => patchUrl({ page: String(page) })}
                            pageSize={pageSize}
                            onPageSizeChange={handlePageSizeChange}
                            onRowClick={handleRowClick}
                        />
                    </Col>
                </Row>

                {/* ── Modals ───────────────────────────────────────────────── */}
                <BoqItemAllModal
                    show={itemModal.open}
                    mode={modalMode}
                    item={selected}
                    onHide={closeItemModal}
                    onSave={handleSave}
                    submitting={submitting}
                    error={modalError}
                    workBreakdowns={workBreakdowns}
                    units={units}
                    projects={projects}
                    companyId={selectedCompanyId}
                    initialProjectCode={selectedProjectCode}
                    initialBoqHeaderPk={
                        filterBoqHeaders.find(bh => bh.code === selectedBoqHeaderCode)?.pk ?? ''
                    }
                    workTypes={workTypes}
                    canCreateWorkBreakdown={canCreateWorkBreakdown}
                    canCreateWorkType={canCreateWorkType}
                    onRefreshUtils={refreshItemUtils}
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
                    fetchData={boqLineItemApi.getHistory}
                    onHide={historyModal.hide}
                />

                <RecordHistoryModal
                    show={recordHistory.open}
                    fetchData={() => boqLineItemApi.getHistory(selected?.id)}
                    onHide={() => { recordHistory.hide(); setSelected(null); }}
                    modelName="BOQ Item"
                />

                {/* ── Create Budgeting Header modal ─────────────────────── */}
                <Modal show={budgetCreateModal.open} onHide={closeBudgetCreateModal} centered backdrop="static">
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />Create Budgeting Header
                        </Modal.Title>
                    </Modal.Header>
                    <form onSubmit={handleBudgetCreate}>
                        <Modal.Body>
                            {budgetCreateError && (
                                <Alert variant="danger" className="mb-3">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />{budgetCreateError}
                                </Alert>
                            )}
                            <div className="mb-3">
                                <label className="form-label">Title <span className="text-danger">*</span></label>
                                <input
                                    type="text"
                                    className="form-control"
                                    value={budgetCreateTitle}
                                    onChange={e => setBudgetCreateTitle(e.target.value)}
                                    placeholder="e.g. Phase 1 Budget"
                                    required
                                    autoFocus
                                />
                            </div>
                            <div className="mb-3">
                                <label className="form-label">VAT (%)</label>
                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="any"
                                    className="form-control"
                                    value={budgetCreateVat}
                                    onChange={e => setBudgetCreateVat(e.target.value)}
                                    placeholder="e.g. 15"
                                />
                            </div>
                        </Modal.Body>
                        <Modal.Footer>
                            <button type="button" className="btn btn-secondary" onClick={closeBudgetCreateModal} disabled={budgetCreating}>Cancel</button>
                            <button type="submit" className="btn btn-primary" disabled={budgetCreating}>
                                {budgetCreating ? 'Creating…' : 'Create'}
                            </button>
                        </Modal.Footer>
                    </form>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default BoqItemsAllPage;
