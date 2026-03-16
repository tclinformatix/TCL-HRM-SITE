'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Badge, Button, Card, CardBody, CardHeader, InputGroup, Col, Form, Row } from 'react-bootstrap';
import IconifyIcon  from '@/components/wrappers/IconifyIcon';
import TableView    from '@/components/TableView';
import PaginationBar from '@/components/PaginationBar';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal   from '@/components/modals/HistoryViewModal';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import { useModal }        from '@/hooks/useModalView';
import { projectWorkApi }  from '@/utils/projectManagementApi';
import formatDateText      from '@/utils/formatDateText';

// ─── Constants ────────────────────────────────────────────────────────────────
const WORK_STATUS = {
    pending:     { bg: 'warning',   label: 'Pending'     },
    planned:     { bg: 'info',      label: 'Planned'     },
    in_progress: { bg: 'primary',   label: 'In Progress' },
    paused:      { bg: 'secondary', label: 'Paused'      },
    delayed:     { bg: 'danger',    label: 'Delayed'     },
    cancelled:   { bg: 'dark',      label: 'Cancelled'   },
    completed:   { bg: 'success',   label: 'Completed'   },
    closed:      { bg: 'success',   label: 'Closed'      },
};

const STATUS_OPTIONS = [
    { value: '',            label: 'All Statuses'  },
    { value: 'pending',     label: 'Pending'       },
    { value: 'planned',     label: 'Planned'       },
    { value: 'in_progress', label: 'In Progress'   },
    { value: 'paused',      label: 'Paused'        },
    { value: 'delayed',     label: 'Delayed'       },
    { value: 'cancelled',   label: 'Cancelled'     },
    { value: 'completed',   label: 'Completed'     },
    { value: 'closed',      label: 'Closed'        },
];

const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 };

// ─────────────────────────────────────────────────────────────────────────────
const WorksSection = ({ uiPermissions, projectCode, companyId, showAlert }) => {

    // ── Modals ────────────────────────────────────────────────────────────────
    const [selectedWork, setSelectedWork] = useState(null);
    const [deleteError,  setDeleteError]  = useState('');
    const [deleting,     setDeleting]     = useState(false);

    const deleteModal   = useModal();
    const historyModal  = useModal();
    const recordHistory = useModal();

    // ── Filters ───────────────────────────────────────────────────────────────
    const [filters, setFilters] = useState({ status: '', search: '' });
    const setFilter = (key, val) => setFilters(f => ({ ...f, [key]: val }));

    // ── Table data ────────────────────────────────────────────────────────────
    const [works,       setWorks]       = useState([]);
    const [pagination,  setPagination]  = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);

    // ── Fetch ─────────────────────────────────────────────────────────────────
    const fetchWorks = useCallback(async (f = filters, page = 1) => {
        if (!companyId) return;
        setTableLoading(true);
        try {
            const data = await projectWorkApi.getAll({
                companyId,
                projectCode,
                status: f.status  || undefined,
                search: f.search  || undefined,
                page,
            });
            setWorks(data.results || []);
            setPagination({
                currentPage:  data.current_page ?? 1,
                totalPage:    data.total_pages  ?? 1,
                previousPage: data.previous,
                nextPage:     data.next,
                totalRecords: data.count        ?? 0,
            });
        } catch (err) {
            showAlert(err.message || 'Failed to fetch works.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, [companyId, projectCode, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    // Initial load
    useEffect(() => { fetchWorks(); }, [fetchWorks]);

    // Re-fetch on filter changes — debounce search only
    const searchDebounce = useRef(null);
    useEffect(() => {
        if (searchDebounce.current) clearTimeout(searchDebounce.current);
        searchDebounce.current = setTimeout(() => {
            fetchWorks(filters, 1);
        }, filters.search ? 400 : 0);
        return () => clearTimeout(searchDebounce.current);
    }, [filters.status, filters.search]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Delete ────────────────────────────────────────────────────────────────
    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await projectWorkApi.delete(selectedWork.project_work_id);
            showAlert('Work deleted successfully.', 'success');
            deleteModal.hide(); setSelectedWork(null);
            fetchWorks(filters, pagination.currentPage);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete work.');
        } finally {
            setDeleting(false);
        }
    }, [selectedWork, filters, pagination.currentPage, deleteModal, fetchWorks, showAlert]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Derived ───────────────────────────────────────────────────────────────
    const activeFilterCount = Object.values(filters).filter(Boolean).length;
    const clearFilters = () => setFilters({ status: '', search: '' });

    // ── Columns ───────────────────────────────────────────────────────────────
    const columns = useMemo(() => [
        {
            key: 'project_work_id', label: 'Work ID',
            render: val => (
                <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal font-monospace">
                    {val ?? '—'}
                </Badge>
            ),
        },
        { key: 'project_work_name', label: 'Work Name' },
        {
            key: 'project_work_status', label: 'Status',
            render: val => {
                const s = WORK_STATUS[val] ?? { bg: 'secondary', label: val ?? '—' };
                return (
                    <Badge bg={s.bg} className="bg-opacity-10 fw-normal" style={{ color: `var(--bs-${s.bg})` }}>
                        {s.label}
                    </Badge>
                );
            },
        },
        { key: 'expected_delivery_date', label: 'Expected Delivery', render: formatDateText },
        { key: 'created_at',             label: 'Created',           render: formatDateText },
    ], []);

    // ── Actions ───────────────────────────────────────────────────────────────
    const actions = useMemo(() => [
        { key: 'edit',    label: 'Edit',         icon: 'solar:pen-2-broken',                  variant: 'soft-warning',   visible: uiPermissions.canUpdate,      onClick: w => { setSelectedWork(w); /* workModal.show() */ } },
        { key: 'delete',  label: 'Delete',       icon: 'solar:trash-bin-minimalistic-broken', variant: 'soft-danger',    visible: uiPermissions.canDelete,      onClick: w => { setSelectedWork(w); setDeleteError(''); deleteModal.show(); } },
        { key: 'history', label: 'View History', icon: 'solar:history-broken',                variant: 'soft-secondary', visible: uiPermissions.canAuditView,   onClick: w => { setSelectedWork(w); recordHistory.show(); } },
    ], [uiPermissions, deleteModal, recordHistory]); // eslint-disable-line react-hooks/exhaustive-deps

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <>
            {/* ── Works Card ───────────────────────────────────── */}
            <Card className="mb-3">

                {/* ── Header ───────────────────────────────────── */}
                <CardHeader className="py-2 border-bottom">
                    <div className="d-flex align-items-center justify-content-between">

                        {/* Left — title + count */}
                        <span className="fw-semibold d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18" />
                            Works
                            <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                                {pagination.totalRecords}
                            </Badge>
                        </span>

                        {/* Right — action buttons */}
                        <div className="d-flex gap-2">
                            {uiPermissions.canCreate && (
                                <Button variant="primary" size="sm"
                                    onClick={() => { /* workModal.show() */ }}>
                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Add Work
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

                {/* ── Filters ──────────────────────────────────── */}
                <CardBody className="py-2 border-bottom">
                    <Row className="d-flex align-content-center justify-content-end">
                        <Col xs="auto">
                            <UniversalSearchableDropdown
                                label="Status" options={STATUS_OPTIONS} value={filters.status}
                                onChange={e => setFilter('status', e.target.value)}
                                placeholder="All statuses" showIcon={false}
                            />
                        </Col>
                        <Col xs="auto">
                            <Form.Label>Search</Form.Label>
                            <InputGroup style={{ width: 280 }}>
                                <InputGroup.Text className="bg-light border-end-0">
                                    <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                </InputGroup.Text>
                                <Form.Control
                                    className="border-start-0 bg-light" placeholder="Search voucher no, voucher type…"
                                    value={filters.search} onChange={e => setFilter('search', e.target.value)} //disabled={!company}
                                />
                                {activeFilterCount > 0 && (
                                    <Button variant="outline-secondary" onClick={() => setFilter('search', '')}>
                                        <IconifyIcon icon="solar:close-circle-broken" />
                                    </Button>
                                )}
                            </InputGroup>
                        </Col>
                    </Row>
                </CardBody>

                {/* ── Table ────────────────────────────────────── */}
                <CardBody className="p-0">
                    {!tableLoading && (
                        <div className="d-flex align-items-center justify-content-between px-3 pt-2 pb-0">
                            <small className="text-muted">
                                Page <span className="fw-semibold text-dark">{pagination.currentPage}</span>
                                {' '}of <span className="fw-semibold text-dark">{pagination.totalPage}</span>
                                {' '}— <span className="fw-semibold text-dark">{pagination.totalRecords}</span>
                                {' '}total record{pagination.totalRecords !== 1 ? 's' : ''}
                            </small>
                            {activeFilterCount > 0 && (
                                <small className="text-muted fst-italic">
                                    Showing <span className="fw-semibold text-dark">{works.length}</span> filtered result{works.length !== 1 ? 's' : ''}
                                </small>
                            )}
                        </div>
                    )}

                    <TableView
                        data={works}
                        columns={columns}
                        actions={actions}
                        loading={tableLoading}
                        emptyText={
                            activeFilterCount
                                ? 'No works match the selected filters.'
                                : 'No works have been added to this project yet.'
                        }
                        srStartsFrom={(pagination.currentPage - 1) * 10}
                    />

                    {!tableLoading && (
                        <div className="px-3 pb-3 pt-2">
                            <PaginationBar
                                info={pagination}
                                onPage={page => fetchWorks(filters, page)}
                            />
                        </div>
                    )}
                </CardBody>
            </Card>

            {/* ── Modals ───────────────────────────────────────── */}
            {/* <WorkModal
                show={workModal.open}
                work={selectedWork}
                projectCode={projectCode}
                companyId={companyId}
                onHide={() => { workModal.hide(); setSelectedWork(null); }}
                onSave={handleSaveWork}
            /> */}

            <DeleteConfirmModal
                show={deleteModal.open}
                onHide={() => { deleteModal.hide(); setSelectedWork(null); setDeleteError(''); }}
                onConfirm={handleDeleteConfirm}
                title="Delete Work"
                message="Are you sure you want to delete this work item?"
                itemName={selectedWork?.project_work_name}
                submitting={deleting}
                error={deleteError}
            />

            <HistoryViewModal
                show={historyModal.open}
                fetchData={projectWorkApi.getHistory}
                onHide={historyModal.hide}
            />

            <RecordHistoryModal
                show={recordHistory.open}
                fetchData={() => projectWorkApi.getHistory(selectedWork?.project_work_id)}
                onHide={() => { recordHistory.hide(); setSelectedWork(null); }}
                modelName="Project Work"
            />
        </>
    );
};

export default WorksSection;