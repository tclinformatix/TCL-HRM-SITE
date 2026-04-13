'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Form, InputGroup, Modal, Row } from 'react-bootstrap';
import IconifyIcon        from '@/components/wrappers/IconifyIcon';
import PageTitle          from '@/components/PageTitle';
import PageAccessGuard    from '@/components/PageAccessGuard';
import LoadingComponent   from '@/components/LoadingComponent';
import TableView          from '@/components/TableView';
import PaginationBar      from '@/components/PaginationBar';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal   from '@/components/modals/HistoryViewModal';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import { usePagePermissions } from '@/hooks/usePermissions';
import { useModal }           from '@/hooks/useModalView';
import { erpStore } from '@/store/erpStore';
import { projectManagementApi } from '@/store/modules/erp/projectManagementEndpoints';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import BoqItemAllModal from './components/BoqItemAllModal';

const EMPTY_PAGINATION = {
    currentPage: 1, totalPage: 1,
    previousPage: null, nextPage: null,
    totalRecords: 0,
};

// ─────────────────────────────────────────────────────────────────────────────
const BoqItemsAllPage = () => {
    const router = useRouter();

    // ── Permissions ───────────────────────────────────────────────────────────
    const { loading: permLoading, hasPermission, isSuperUser } =
        usePagePermissions('boq-items', [
            'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
        ]);

    const uiPermissions = useMemo(() => ({
        canCreate:         hasPermission('create'),
        canUpdate:         hasPermission('update'),
        canDelete:         hasPermission('delete'),
        canAuditView:      hasPermission('audit-view'),
        canAuditViewModel: hasPermission('audit-view-model'),
    }), [hasPermission, isSuperUser]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Alert ─────────────────────────────────────────────────────────────────
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const showAlert = useCallback((message, type) => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert(a => ({ ...a, show: false })), 5000);
    }, []);

    // ── Filter state ──────────────────────────────────────────────────────────
    const [selectedCompanyId,       setSelectedCompanyId]       = useState('');
    const [selectedProjectCode,     setSelectedProjectCode]     = useState('');
    const [selectedBoqHeaderCode,   setSelectedBoqHeaderCode]   = useState('');
    const [selectedWorkBreakdownId, setSelectedWorkBreakdownId] = useState('');

    // ── Utils data ────────────────────────────────────────────────────────────
    const [companies,      setCompanies]      = useState([]);
    const [projects,       setProjects]       = useState([]);
    const [filterBoqHeaders, setFilterBoqHeaders] = useState([]);
    const [workBreakdowns, setWorkBreakdowns] = useState([]);
    const [units,          setUnits]          = useState([]);
    const [utilsLoading,   setUtilsLoading]   = useState(false);

    // ── Table data ────────────────────────────────────────────────────────────
    const [items,        setItems]        = useState([]);
    const [pagination,   setPagination]   = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);

    // ── Search ────────────────────────────────────────────────────────────────
    const [searchText,        setSearchText]        = useState('');
    const searchTimerRef      = useRef(null);
    const activeBackendSearch = useRef('');
    const itemsRef            = useRef([]);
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

    // ── Modal state ───────────────────────────────────────────────────────────
    const [selected,    setSelected]    = useState(null);
    const [modalMode,   setModalMode]   = useState('create');
    const [modalError,  setModalError]  = useState('');
    const [submitting,  setSubmitting]  = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const [deleting,    setDeleting]    = useState(false);
    const [itemLoading, setItemLoading] = useState(false);

    const itemModal     = useModal();
    const deleteModal   = useModal();
    const historyModal  = useModal();
    const recordHistory = useModal();

    // ── Create Budgeting Header modal ─────────────────────────────────────────
    const [budgetTarget,      setBudgetTarget]      = useState(null);
    const [budgetCreateTitle, setBudgetCreateTitle] = useState('');
    const [budgetCreateError, setBudgetCreateError] = useState('');
    const [budgetCreating,    setBudgetCreating]    = useState(false);
    const budgetCreateModal = useModal();

    // ── Tab title ─────────────────────────────────────────────────────────────
        const companyName = useMemo(
            () => companies.find(c => c.id === selectedCompanyId)?.company_name ?? '',
            [companies, selectedCompanyId]
        );
        useEffect(() => {
            document.title = companyName ? `BOQ Items - ${companyName} - NEXORA` : 'BOQ Items - NEXORA';
            return () => { document.title = 'NEXORA'; };
        }, [companyName]);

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

    // ── Step 1: Load companies on mount ───────────────────────────────────────
    useEffect(() => {
        (async () => {
            setUtilsLoading(true);
            try {
                const data = await erpStore.dispatch(
                    projectManagementApi.endpoints.getBoqLineItemUtils.initiate({}),
                ).unwrap();
                const list = data.companies || [];
                setCompanies(list);
                if (list.length > 0) {
                    setSelectedCompanyId(list[0].id);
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
        if (!selectedCompanyId) return;
        let cancelled = false;
        (async () => {
            setUtilsLoading(true);
            try {
                const data = await erpStore.dispatch(
                    projectManagementApi.endpoints.getBoqLineItemUtils.initiate({ company_id: selectedCompanyId }),
                ).unwrap();
                if (cancelled) return;
                setProjects(data.projects           || []);
                setWorkBreakdowns(
                    data.work_breakdowns || data.work_breakdown || []
                );
                setUnits(data.units || []);
            } catch (err) {
                if (!cancelled) showAlert(err.message || 'Failed to load filter options.', 'danger');
            } finally {
                if (!cancelled) setUtilsLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [selectedCompanyId]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Step 3: Load BOQ headers when project changes ─────────────────────────
    useEffect(() => {
        if (!selectedProjectCode || !selectedCompanyId) {
            setFilterBoqHeaders([]);
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const data = await erpStore.dispatch(
                    projectManagementApi.endpoints.getBoqLineItemUtils.initiate({
                        company_id: selectedCompanyId,
                        project_code: selectedProjectCode,
                    }),
                ).unwrap();
                if (!cancelled) setFilterBoqHeaders(data.boq_headers || []);
            } catch {
                // silently ignore
            }
        })();
        return () => { cancelled = true; };
    }, [selectedCompanyId, selectedProjectCode]);

    // ── Fetch items ───────────────────────────────────────────────────────────
    const fetchItems = useCallback(async (page = 1, search = '') => {
        if (!selectedCompanyId) return;
        setTableLoading(true);
        try {
            const data = await erpStore.dispatch(
                projectManagementApi.endpoints.getCompanyBoqLineItems.initiate({
                    company_id: selectedCompanyId,
                    project_code: selectedProjectCode || undefined,
                    boq_header_code: selectedBoqHeaderCode || undefined,
                    work_breakdown_id: selectedWorkBreakdownId || undefined,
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
    }, [selectedCompanyId, selectedProjectCode, selectedBoqHeaderCode, selectedWorkBreakdownId, showAlert]);

    useEffect(() => {
        activeBackendSearch.current = '';
        setSearchText('');
        fetchItems(1, '');
    }, [fetchItems]);

    // ── Debounced backend search ───────────────────────────────────────────────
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

    // ── Filter change handlers ────────────────────────────────────────────────
    const handleCompanyChange = (companyId) => {
        setSelectedCompanyId(companyId);
        setSelectedProjectCode('');
        setSelectedBoqHeaderCode('');
        setSelectedWorkBreakdownId('');
        setProjects([]);
        setFilterBoqHeaders([]);
    };

    const handleProjectChange = (projectCode) => {
        setSelectedProjectCode(projectCode);
        setSelectedBoqHeaderCode('');
        setFilterBoqHeaders([]);
    };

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

    // ── Save ──────────────────────────────────────────────────────────────────
    const handleSave = useCallback(async (payload) => {
        setSubmitting(true); setModalError('');
        try {
            if (modalMode === 'create') {
                await erpStore.dispatch(
                    projectManagementApi.endpoints.createBoqLineItem.initiate(payload),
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
            fetchItems(pagination.currentPage, activeBackendSearch.current);
        } catch (err) {
            setModalError(err.message || 'Failed to save BOQ item.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selected, pagination.currentPage, fetchItems, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Delete ────────────────────────────────────────────────────────────────
    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await erpStore.dispatch(
                projectManagementApi.endpoints.deleteBoqLineItem.initiate(selected.id),
            ).unwrap();
            showAlert('BOQ item deleted successfully.', 'success');
            closeDeleteModal();
            fetchItems(pagination.currentPage, activeBackendSearch.current);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete BOQ item.');
        } finally {
            setDeleting(false);
        }
    }, [selected, pagination.currentPage, fetchItems, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Columns ───────────────────────────────────────────────────────────────
    const columns = useMemo(() => [
        {
            key: 'boq_header_title', label: 'BOQ Header',
            // render: (val, row) => val
            //     ? (
            //         <Badge
            //             bg="info"
            //             className="bg-opacity-10 text-info fw-normal font-monospace"
            //             style={{ cursor: 'pointer' }}
            //             onClick={() => router.push(
            //                 `/project-management/boq-management/boq-items/${row.boq_header_pk ?? row.boq_header}?company_id=${selectedCompanyId}`
            //             )}
            //             title="Go to BOQ Header"
            //         >
            //             {val}
            //         </Badge>
            //     )
            //     : '—',
        },
        {
            key: 'work_breakdown_name', label: 'Work Breakdown',
            render: (val, row) => (
                <span className="d-flex align-items-center gap-2">
                    {row.work_breakdown_code && (
                        <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
                            {row.work_breakdown_code}
                        </Badge>
                    )}
                    {val ?? '—'}
                </span>
            ),
        },
        { key: 'work_type',  label: 'Work Type' },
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
        { key: 'unit',     label: 'Unit'     },
        { key: 'quantity', label: 'Quantity' },
        { key: 'rate',     label: 'Rate'     },
        {
            key: 'estimated_cost', label: 'Estimated Cost',
            render: (_, row) => ((Number(row.quantity) || 0) * (Number(row.rate) || 0)).toFixed(2),
        },
    ], [selectedCompanyId]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Actions ───────────────────────────────────────────────────────────────
    const actions = useMemo(() => [
        { key: 'edit',   label: 'Edit',   icon: 'solar:pen-2-broken',                  variant: 'soft-warning', visible: uiPermissions.canUpdate, onClick: openEditModal },
        {
            key: 'budgeting', label: 'Budget Management', icon: 'solar:dollar-minimalistic-broken', variant: 'soft-info',
            visible: true,
            visibleWhen: row => !!row.boq_budgeting_header_pk,
            onClick: row => router.push(`/project-management/budget-management/budget-items/${row.boq_budgeting_header_pk}?company_id=${selectedCompanyId}`),
        },
        {
            key: 'create-budgeting', label: 'Create Budget', icon: 'solar:add-circle-broken', variant: 'soft-success',
            visible: true,
            visibleWhen: row => !row.boq_budgeting_header_pk,
            onClick: row => openBudgetCreateModal(row),
        },
        { key: 'delete',  label: 'Delete',       icon: 'solar:trash-bin-minimalistic-broken', variant: 'soft-danger',    visible: uiPermissions.canDelete,    onClick: openDeleteModal   },
        { key: 'history', label: 'View History',  icon: 'solar:history-broken',                variant: 'soft-secondary', visible: uiPermissions.canAuditView, onClick: openRecordHistory },
    ], [uiPermissions, selectedCompanyId]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Options ───────────────────────────────────────────────────────────────
    const companyOptions       = useMemo(() => companies.map(c => ({ value: c.id,       label: c.company_name })), [companies]);
    const projectOptions       = useMemo(() => projects.map(p => ({ value: p.code,      label: `${p.name} (${p.code})` })), [projects]);
    const boqHeaderOptions     = useMemo(() => filterBoqHeaders.map(bh => ({ value: bh.code, label: bh.code + (bh.title ? ` — ${bh.title}` : '') })), [filterBoqHeaders]);
    const workBreakdownOptions = useMemo(() => workBreakdowns.map(wb => ({ value: String(wb.pk), label: `${wb.name} (${wb.code})` })), [workBreakdowns]);

    const activeFilterCount = [selectedProjectCode, selectedBoqHeaderCode, selectedWorkBreakdownId].filter(Boolean).length + (searchText ? 1 : 0);
    const clearFilters = () => {
        setSelectedProjectCode('');
        setSelectedBoqHeaderCode('');
        setSelectedWorkBreakdownId('');
        setSearchText('');
        setFilterBoqHeaders([]);
    };

    // ─────────────────────────────────────────────────────────────────────────
    if (permLoading) {
        return <LoadingComponent subName="BOQ Management" title="BOQ Items" message="Checking Permissions…" />;
    }

    return (
        <PageAccessGuard featureName="boq-items" requiredAction="view">
            <>
                <PageTitle subName="BOQ Management" title="Bill Of Quotation (BOQ) Items" />

                {alert.show && (
                    <Row><Col xl={12}>
                        <Alert variant={alert.type} dismissible onClose={() => setAlert(a => ({ ...a, show: false }))}>
                            {alert.message}
                        </Alert>
                    </Col></Row>
                )}

                <Row>
                    <Col xl={12}>

                        {/* ── Company selector ────────────────────────── */}
                        <Card className="mb-3">
                            <CardBody className="py-2">
                                <Row className="align-items-end g-2">
                                    <Col xs={12} sm={6} md={4}>
                                        <UniversalSearchableDropdown
                                            label="Company" required
                                            options={companyOptions} value={selectedCompanyId}
                                            onChange={e => handleCompanyChange(e.target.value)}
                                            placeholder="Select company…" showIcon={false}
                                        />
                                    </Col>
                                    <Col className="d-flex justify-content-end gap-2 pb-1">
                                        {uiPermissions.canCreate && (
                                            <Button variant="primary" size="sm" onClick={openCreateModal} disabled={itemLoading || !selectedCompanyId}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Add BOQ Item
                                            </Button>
                                        )}
                                        {uiPermissions.canAuditViewModel && (
                                            <Button variant="secondary" size="sm" onClick={historyModal.show}>
                                                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
                                            </Button>
                                        )}
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>

                        {/* ── Filters ─────────────────────────────────── */}
                        <Card className="mb-3 border">
                            <CardHeader className="py-2 border-bottom">
                                <div className="d-flex justify-content-between align-items-center">
                                    <span className="fw-medium d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:filter-broken" className="fs-16" /> Filters
                                        {activeFilterCount > 0 && <Badge bg="primary" pill>{activeFilterCount}</Badge>}
                                    </span>
                                    {activeFilterCount > 0 && (
                                        <Button variant="outline-secondary" size="sm" onClick={clearFilters}>
                                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" /> Clear
                                        </Button>
                                    )}
                                </div>
                            </CardHeader>
                            <CardBody className="py-2">
                                <Row className="g-2 align-items-end">
                                    <Col xs={12} sm={6} md={4} lg={3}>
                                        <UniversalSearchableDropdown
                                            label="Project" options={projectOptions} value={selectedProjectCode}
                                            onChange={e => handleProjectChange(e.target.value)}
                                            placeholder={utilsLoading ? 'Loading…' : 'All projects'}
                                            showIcon={false} disabled={!selectedCompanyId || utilsLoading}
                                        />
                                    </Col>

                                    <Col xs={12} sm={6} md={4} lg={3}>
                                        <UniversalSearchableDropdown
                                            label="BOQ Header" options={boqHeaderOptions} value={selectedBoqHeaderCode}
                                            onChange={e => setSelectedBoqHeaderCode(e.target.value)}
                                            placeholder="All BOQ headers"
                                            showIcon={false} disabled={!selectedProjectCode}
                                        />
                                    </Col>

                                    <Col xs={12} sm={6} md={4} lg={3}>
                                        <UniversalSearchableDropdown
                                            label="Work Breakdown" options={workBreakdownOptions} value={selectedWorkBreakdownId}
                                            onChange={e => setSelectedWorkBreakdownId(e.target.value)}
                                            placeholder="All work breakdowns"
                                            showIcon={false} disabled={!selectedCompanyId}
                                        />
                                    </Col>

                                    <Col xs={12} sm={6} md={4} lg={3} className="ms-auto">
                                        <Form.Label>Search</Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text className="bg-light border-end-0">
                                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                className="border-start-0 bg-light"
                                                placeholder="Search items…"
                                                value={searchText}
                                                onChange={e => setSearchText(e.target.value)}
                                                disabled={!selectedCompanyId}
                                            />
                                            {searchText && (
                                                <Button variant="outline-secondary" onClick={() => setSearchText('')}>
                                                    <IconifyIcon icon="solar:close-circle-broken" />
                                                </Button>
                                            )}
                                        </InputGroup>
                                    </Col>
                                </Row>
                            </CardBody>
                        </Card>

                        {/* ── Items Table ──────────────────────────────── */}
                        <Card>
                            <CardHeader className="py-2 border-bottom">
                                <div className="d-flex align-items-center justify-content-between">
                                    <span className="fw-semibold d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18" />
                                        BOQ Items
                                        <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                                            {pagination.totalRecords}
                                        </Badge>
                                    </span>
                                </div>
                            </CardHeader>

                            <CardBody className="p-3">
                                {selectedCompanyId && !tableLoading && (
                                    <div className="d-flex align-items-center justify-content-between mb-2">
                                        <small className="text-muted">
                                            Page <span className="fw-semibold text-dark">{pagination.currentPage}</span>
                                            {' '}of <span className="fw-semibold text-dark">{pagination.totalPage}</span>
                                            {' '}— <span className="fw-semibold text-dark">{pagination.totalRecords}</span>
                                            {' '}total record{pagination.totalRecords !== 1 ? 's' : ''}
                                        </small>
                                    </div>
                                )}

                                <TableView
                                    data={displayItems}
                                    columns={columns}
                                    actions={actions}
                                    loading={tableLoading || itemLoading}
                                    emptyText={selectedCompanyId ? 'No BOQ items found.' : 'Select a company to view BOQ items.'}
                                    srStartsFrom={(pagination.currentPage - 1) * 10}
                                />

                                {selectedCompanyId && !tableLoading && (
                                    <div className="mt-3">
                                        <PaginationBar
                                            info={pagination}
                                            onPage={page => fetchItems(page, activeBackendSearch.current)}
                                        />
                                    </div>
                                )}
                            </CardBody>
                        </Card>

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
        </PageAccessGuard>
    );
};

export default BoqItemsAllPage;
