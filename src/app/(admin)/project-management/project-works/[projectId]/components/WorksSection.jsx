'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Badge, Card, CardBody, CardHeader, InputGroup, Col, Form, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import useUrlFilter from '@/hooks/useUrlFilter';
import { toPositiveInt } from '@/utils/query';
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import TableView from '@/components/table/TableView';
import PaginationBar from '@/components/table/PaginationBar';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import WorkModal from './WorkModal';
import BoqModal from '@/app/(admin)/project-management/boq-management/components/BoqModal';
import { useModal } from '@/hooks/useModalView';
import { usePagePermissions } from '@/hooks/usePermissions';
import { projectWorkApi } from '../../utils/projectWorkApi';
import { boqApi } from '../../../boq-management/utils/boqApi';
import formatDateText from '@/utils/formatDateText';

// ─── Constants ────────────────────────────────────────────────────────────────
const WORK_STATUS = {
    pending: { bg: 'warning', label: 'Pending' },
    planned: { bg: 'info', label: 'Planned' },
    in_progress: { bg: 'primary', label: 'In Progress' },
    paused: { bg: 'secondary', label: 'Paused' },
    delayed: { bg: 'danger', label: 'Delayed' },
    cancelled: { bg: 'dark', label: 'Cancelled' },
    completed: { bg: 'success', label: 'Completed' },
    closed: { bg: 'success', label: 'Closed' },
};

const FALLBACK_STATUS_OPTIONS = [
    { value: '', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'planned', label: 'Planned' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'paused', label: 'Paused' },
    { value: 'delayed', label: 'Delayed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'completed', label: 'Completed' },
    { value: 'closed', label: 'Closed' },
];


// ─────────────────────────────────────────────────────────────────────────────
const WorksSection = ({
    uiPermissions,
    projectCode,    // used in API calls and passed to WorkModal for the create payload
    projectName,    // display only — shown in the disabled Project field inside WorkModal
    companyId,
    showAlert,
}) => {

    const router = useRouter();
    const searchParams = useSearchParams();

    // ── BOQ permissions ───────────────────────────────────────────────────────
    const { hasPermission: hasBoqItemsPerm } = usePagePermissions('boq-items', ['view']);
    const { hasPermission: hasBoqMgmtPerm } = usePagePermissions('boq-management', ['create']);

    // ── URL synchronized filters ──────────────────────────────────────────────
    const patchUrl = useUrlFilter();

    const urlStatus = searchParams.get('status') || '';
    const urlSearch = searchParams.get('search') || '';
    const page = toPositiveInt(searchParams.get('page'), 1);
    const pageSize = toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE);

    // ── Search State (Local mirror for debouncing) ────────────────────────────
    const [searchText, setSearchText] = useState(urlSearch);

    useEffect(() => {
        setSearchText(urlSearch);
    }, [urlSearch]);

    useEffect(() => {
        const handler = setTimeout(() => {
            if (searchText !== urlSearch) {
                patchUrl({ search: searchText, page: '1' });
            }
        }, 450);
        return () => clearTimeout(handler);
    }, [searchText, patchUrl, urlSearch]);

    // ── Status options (fetched from utils API) ───────────────────────────────
    const [statusOptions, setStatusOptions] = useState(FALLBACK_STATUS_OPTIONS);

    useEffect(() => {
        if (!companyId) return;
        projectWorkApi.getUtils({ companyId }).then(data => {
            if (data.project_work_status) {
                setStatusOptions([
                    { value: '', label: 'All Statuses' },
                    ...Object.entries(data.project_work_status).map(([value, label]) => ({ value, label })),
                ]);
            }
        }).catch(() => { });
    }, [companyId]);

    // ── Table data ────────────────────────────────────────────────────────────
    const [works, setWorks] = useState([]);
    const [pagination, setPagination] = useState(EMPTY_PAGINATION);
    const [tableLoading, setTableLoading] = useState(false);

    const activeFilterCount = [urlStatus, urlSearch].filter(Boolean).length;
    const clearFilters = () => {
        setSearchText('');
        patchUrl({}, ['status', 'search', 'page']);
    };

    // ── Work modal state ──────────────────────────────────────────────────────
    const [selectedWork, setSelectedWork] = useState(null);
    const [modalMode, setModalMode] = useState('create');   // 'create' | 'edit'
    const [modalError, setModalError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // ── Delete modal state ────────────────────────────────────────────────────
    const [deleteError, setDeleteError] = useState('');
    const [deleting, setDeleting] = useState(false);

    // ── Modal instances ───────────────────────────────────────────────────────
    const workModal = useModal();
    const deleteModal = useModal();
    const historyModal = useModal();   // model-level history
    const recordHistory = useModal();   // single-record history
    const boqCreateModal = useModal();

    // ── BOQ create modal state ────────────────────────────────────────────────
    const [boqCreateWork, setBoqCreateWork] = useState(null);
    const [boqModalError, setBoqModalError] = useState('');
    const [boqSubmitting, setBoqSubmitting] = useState(false);

    // ── Helpers: open modals cleanly ──────────────────────────────────────────
    const openCreateModal = () => {
        setSelectedWork(null);
        setModalMode('create');
        setModalError('');
        workModal.show();
    };

    const openEditModal = (work) => {
        setSelectedWork(work);
        setModalMode('edit');
        setModalError('');
        workModal.show();
    };

    const openDeleteModal = (work) => {
        setSelectedWork(work);
        setDeleteError('');
        deleteModal.show();
    };

    const openRecordHistory = (work) => {
        setSelectedWork(work);
        recordHistory.show();
    };

    const closeWorkModal = () => {
        workModal.hide();
        setSelectedWork(null);
        setModalError('');
    };

    const closeDeleteModal = () => {
        deleteModal.hide();
        setSelectedWork(null);
        setDeleteError('');
    };

    const closeRecordHistory = () => {
        recordHistory.hide();
        setSelectedWork(null);
    };

    // ── Fetch works ───────────────────────────────────────────────────────────
    const fetchWorks = useCallback(async (status, search, pg, size) => {
        if (!companyId) return;
        setTableLoading(true);
        try {
            const data = await projectWorkApi.getAll({
                companyId,
                projectCode,
                status: status || undefined,
                search: search || undefined,
                page: pg,
                pageSize: size,
            });
            setWorks(data.results || []);
            setPagination({
                currentPage: data.current_page ?? 1,
                totalPage: data.total_pages ?? 1,
                previousPage: data.previous,
                nextPage: data.next,
                totalRecords: data.count ?? 0,
            });
        } catch (err) {
            showAlert(err.message || 'Failed to fetch works.', 'danger');
        } finally {
            setTableLoading(false);
        }
    }, [companyId, projectCode, showAlert]);

    useEffect(() => {
        fetchWorks(urlStatus, urlSearch, page, pageSize);
    }, [fetchWorks, urlStatus, urlSearch, page, pageSize]);

    // ── Save (create / edit) ──────────────────────────────────────────────────
    const handleSaveWork = useCallback(async ({ payload }) => {
        setSubmitting(true); setModalError('');
        try {
            if (modalMode === 'create') {
                await projectWorkApi.create(payload);
                showAlert('Work created successfully.', 'success');
            } else {
                await projectWorkApi.update(selectedWork.project_work_id, payload);
                showAlert('Work updated successfully.', 'success');
            }
            closeWorkModal();
            fetchWorks(urlStatus, urlSearch, page, pageSize);
        } catch (err) {
            setModalError(err.message || 'Failed to save work.');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selectedWork, urlStatus, urlSearch, page, pageSize, fetchWorks, showAlert]);

    // ── Delete ────────────────────────────────────────────────────────────────
    const handleDeleteConfirm = useCallback(async () => {
        setDeleting(true); setDeleteError('');
        try {
            await projectWorkApi.delete(selectedWork.project_work_id);
            showAlert('Work deleted successfully.', 'success');
            closeDeleteModal();
            fetchWorks(urlStatus, urlSearch, page, pageSize);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete work.');
        } finally {
            setDeleting(false);
        }
    }, [selectedWork, urlStatus, urlSearch, page, pageSize, fetchWorks, showAlert]);

    // ── Create BOQ Header from this page ─────────────────────────────────────
    const handleCreateBoq = useCallback(async (data) => {
        setBoqSubmitting(true); setBoqModalError('');
        try {
            const created = await boqApi.create(data);
            boqCreateModal.hide();
            setBoqCreateWork(null);
            router.push(`/project-management/boq-management/boq-items/${created.id}?company_id=${companyId}`);
        } catch (err) {
            setBoqModalError(err.message || 'Failed to create BOQ Header.');
        } finally {
            setBoqSubmitting(false);
        }
    }, [companyId, boqCreateModal, router]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Row click handler (navigate or open create BOQ modal) ────────────────
    const handleRowClick = useCallback((row) => {
        if (row.boq_header_pk != null) {
            router.push(
                `/project-management/boq-management/boq-items/${row.boq_header_pk}?company_id=${companyId}`
            );
        } else {
            setBoqCreateWork(row);
            setBoqModalError('');
            boqCreateModal.show();
        }
    }, [companyId, router, boqCreateModal]);

    // ── Table columns ─────────────────────────────────────────────────────────
    const columns = useMemo(() => [
        {
            key: 'project_work_id', label: 'Work ID',
            underlineOnHover: true,
            copyable: true,
            render: val => (
                <span style={{ minWidth: 100 }} className="text-secondary text-wrap d-block fw-normal font-monospace fs-14">
                    {val ?? '—'}
                </span>
            ),
        },
        {
            key: 'project_work_name',
            label: 'Work Name',
            underlineOnHover: true,
            render: val => (
                <span style={{ minWidth: 160 }} className="text-wrap d-block">
                    {val ?? '—'}
                </span>
            )
        },
        {
            key: 'parent_work_name',
            label: 'Parent Work Name',
            render: val => (
                <span>
                    {val ?? '—'}
                </span>
            )
        },
        { key: 'expected_delivery_date', label: 'Expected Delivery', render: formatDateText },
        { key: 'created_at', label: 'Created', render: formatDateText },
        {
            key: 'project_work_status', label: 'Status',
            render: val => {
                const s = WORK_STATUS[val] ?? { bg: 'secondary', label: val ?? '—' };
                return (
                    <Badge
                        bg={s.bg}
                        className="bg-opacity-10 fw-normal"
                        style={{ color: `var(--bs-${s.bg})`, cursor: 'pointer' }}
                        onClick={(e) => {
                            e.stopPropagation();
                            patchUrl({ status: val || '', page: '1' });
                        }}
                        title={`Filter by ${s.label}`}
                    >
                        {s.label}
                    </Badge>
                );
            },
        },
    ], [patchUrl]);

    // ── Table row actions ─────────────────────────────────────────────────────
    const actions = useMemo(() => [
        { key: 'edit', label: 'Edit', icon: 'solar:pen-2-broken', variant: 'soft-warning', visible: uiPermissions.canUpdate, onClick: openEditModal },
        {
            key: 'boq-item-view', label: 'BOQ Items', icon: 'solar:document-text-broken', variant: 'soft-info',
            visible: hasBoqItemsPerm('view'),
            visibleWhen: row => row.boq_header_pk != null,
            onClick: row => router.push(
                `/project-management/boq-management/boq-items/${row.boq_header_pk}?company_id=${companyId}`
            ),
        },
        {
            key: 'boq-item-create', label: 'Create BOQ', icon: 'solar:add-square-broken', variant: 'soft-success',
            visible: hasBoqMgmtPerm('create'),
            visibleWhen: row => row.boq_header_pk == null,
            onClick: row => { setBoqCreateWork(row); setBoqModalError(''); boqCreateModal.show(); },
        },
        { key: 'delete', label: 'Delete', icon: 'solar:trash-bin-minimalistic-broken', variant: 'soft-danger', visible: uiPermissions.canDelete, onClick: openDeleteModal },
        { key: 'history', label: 'View History', icon: 'solar:history-broken', variant: 'soft-secondary', visible: uiPermissions.canAuditView, onClick: openRecordHistory }
    ], [uiPermissions, companyId, router, boqCreateModal, hasBoqItemsPerm, hasBoqMgmtPerm]); // eslint-disable-line react-hooks/exhaustive-deps

    // ─────────────────────────────────────────────────────────────────────────
    return (
        <>
            <Card className="mb-3">

                {/* ── Header ───────────────────────────────────── */}
                <CardHeader className="py-2 border-bottom">
                    <div className="d-flex align-items-center justify-content-between">

                        {/* Left — title + total count badge */}
                        <span className="fw-semibold d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18" />
                            Works
                            <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                                {pagination.totalRecords}
                            </Badge>
                        </span>

                        {/* Right — primary actions */}
                        <div className="d-flex gap-2">
                            {uiPermissions.canCreate && (
                                <AppButton variant="primary" size="sm" onClick={openCreateModal}>
                                    <IconifyIcon icon="solar:add-circle-broken" className="" /> Add Work
                                </AppButton>
                            )}
                            <ModelHistoryButton
                                show={uiPermissions.canAuditViewModel}
                                onClick={historyModal.show}
                            />
                        </div>
                    </div>
                </CardHeader>

                {/* ── Filters ──────────────────────────────────── */}
                <CardBody className="py-2 border-bottom">
                    <Row className="g-2 align-items-end justify-content-end">

                        {/* Status filter */}
                        <Col xs="auto">
                            <UniversalSearchableDropdown
                                label="Status"
                                options={statusOptions}
                                value={urlStatus}
                                onChange={e => patchUrl({ status: e.target.value || '', page: '1' })}
                                placeholder="All statuses"
                                showIcon={false}
                            />
                        </Col>

                        {/* Search filter */}
                        <Col xs="auto">
                            <Form.Label>Search</Form.Label>
                            <InputGroup style={{ width: 280 }}>
                                <InputGroup.Text className="bg-light border-end-0">
                                    <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                </InputGroup.Text>
                                <Form.Control
                                    className="border-start-0 bg-light"
                                    placeholder="Search work name…"
                                    value={searchText}
                                    onChange={e => setSearchText(e.target.value)}
                                />
                                {/* Clear search only when search has a value */}
                                {searchText && (
                                    <AppButton variant="outline-secondary" onClick={() => { setSearchText(''); patchUrl({ search: '', page: '1' }); }}>
                                        <IconifyIcon icon="solar:close-circle-broken" />
                                    </AppButton>
                                )}
                            </InputGroup>
                        </Col>

                        {/* Clear all filters — only visible when any filter is active */}
                        {activeFilterCount > 0 && (
                            <Col xs="auto">
                                <AppButton variant="outline-secondary" size="sm" onClick={clearFilters}
                                    style={{ marginBottom: 1 }}  // visually aligns with inputs
                                >
                                    <IconifyIcon icon="solar:close-circle-broken" className="" />
                                    Clear
                                    <Badge bg="primary" pill className="ms-1">{activeFilterCount}</Badge>
                                </AppButton>
                            </Col>
                        )}

                    </Row>
                </CardBody>

                {/* ── Pagination info + table ───────────────────── */}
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
                                    Showing{' '}
                                    <span className="fw-semibold text-dark">{works.length}</span>
                                    {' '}filtered result{works.length !== 1 ? 's' : ''}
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
                        srStartsFrom={(pagination.currentPage - 1) * pageSize}
                        onRowClick={handleRowClick}
                    />

                    {!tableLoading && (
                        <div className="px-3 pb-3 pt-2">
                            <PaginationBar
                                info={pagination}
                                onPage={pg => patchUrl({ page: String(pg) })}
                                pageSize={pageSize}
                                onPageSizeChange={size => patchUrl({ page_size: String(size), page: '1' })}
                            />
                        </div>
                    )}
                </CardBody>
            </Card>

            {/* ── Modals ───────────────────────────────────────── */}
            <WorkModal
                show={workModal.open}
                mode={modalMode}
                work={selectedWork}
                projectCode={projectCode}
                projectName={projectName}
                companyId={companyId}
                onHide={closeWorkModal}
                onSave={handleSaveWork}
                submitting={submitting}
                error={modalError}
            />

            <DeleteConfirmModal
                show={deleteModal.open}
                onHide={closeDeleteModal}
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
                onHide={closeRecordHistory}
                modelName="Project Work"
            />

            <BoqModal
                show={boqCreateModal.open}
                mode="create"
                item={null}
                onHide={() => { boqCreateModal.hide(); setBoqCreateWork(null); setBoqModalError(''); }}
                onSave={handleCreateBoq}
                submitting={boqSubmitting}
                error={boqModalError}
                prefilledWork={boqCreateWork ? {
                    project_code: boqCreateWork.project_code,
                    project_name: boqCreateWork.project_name,
                    project_work_id: boqCreateWork.project_work_id,
                    project_work_name: boqCreateWork.project_work_name,
                } : null}
            />
        </>
    );
};

export default WorksSection;