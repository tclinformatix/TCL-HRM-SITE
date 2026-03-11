import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Button, Badge, Card, CardBody, CardHeader,
    Form, InputGroup, Row, Col, Alert,
} from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { signatoryApprovalApi } from '@/utils/erpSignatoryApi';
import TableView from '@/components/TableView';
import PaginationBar from '@/components/PaginationBar';
import { useModal } from '@/hooks/useModalView';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';

// ─── Constants ────────────────────────────────────────────────────────────────

const TASK_ID = signatoryApprovalApi.taskTypes.journalentry ?? 36;

const STATUS_OPTIONS = ['Pending', 'Approved', 'Rejected', 'All'];

const STATUS_META = {
    Pending:  { bg: 'warning', icon: 'solar:clock-circle-broken'  },
    Approved: { bg: 'success', icon: 'solar:check-circle-broken'  },
    Rejected: { bg: 'danger',  icon: 'solar:close-circle-broken'  },
};

const DEFAULT_FILTERS = { status: 'Pending', search: '', dateFrom: '', dateTo: '' };
const DEFAULT_PAGE    = { totalData: 0, totalPage: 1, currentPage: 1, nextPage: null, previousPage: null };

const COLUMNS = [
    {
        id:    'doc_info',                      // ← add this
        key:   'content_type_list_details',
        label: 'Document',
        render: (v) => (
            <div>
                <span className="fw-semibold d-block">{v?.journal_doc_no ?? '—'}</span>
                <small className="text-muted">{v?.journal_type ?? '—'}</small>
            </div>
        ),
    },
    {
        id:    'doc_date',                      // ← add this
        key:   'content_type_list_details',
        label: 'Entry Date',
        render: (v) => v?.date
            ? <small className="text-muted">{new Date(v.date).toLocaleDateString()}</small>
            : <span className="text-muted">—</span>,
    },
    {
        key: 'layer_name',
        label: 'Layer',
        render: (v, r) => (
            <div>
                <span className="d-block">{v}</span>
                <small className="text-muted">Seq <strong>#{r.sequence}</strong> · {r.role_type}</small>
            </div>
        ),
    },
    {
        key: 'approvers_count',
        label: 'Approvers',
        align: 'center',
        render: (v) => (
            <Badge bg="light" text="dark" className="border">
                <IconifyIcon icon="solar:users-group-rounded-broken" className="me-1" />{v}
            </Badge>
        ),
    },
    {
        key: 'status',
        label: 'Status',
        render: (v) => (
            <Badge
                bg={STATUS_META[v]?.bg ?? 'secondary'}
                className="d-inline-flex align-items-center gap-1 fw-normal"
            >
                <IconifyIcon icon={STATUS_META[v]?.icon ?? 'solar:question-circle-broken'} />
                {v}
            </Badge>
        ),
    },
    {
        key: 'action_by_name',
        label: 'Actioned By',
        render: (v, r) => v
            ? <div>
                <span className="d-block">{v}</span>
                <small className="text-muted">{new Date(r.action_at).toLocaleString()}</small>
              </div>
            : <span className="text-muted fst-italic small">Awaiting</span>,
    },
    {
        key: 'created_at',
        label: 'Submitted',
        render: (v) => <small className="text-muted">{v ? new Date(v).toLocaleString() : '—'}</small>,
    },
];

// ─── Hook ─────────────────────────────────────────────────────────────────────

const useDebounce = (value, delay = 400) => {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
};

// ─── Component ────────────────────────────────────────────────────────────────

const JournalApprovalTab = ({ uiPermissions, showAlert, initialApprovalId = null }) => {
    const router = useRouter();

    const [approvals, setApprovals] = useState([]);
    const [approvalId, setApprovalId] = useState(null);
    const [filters,   setFilters]   = useState(DEFAULT_FILTERS);
    const [page,      setPage]      = useState(DEFAULT_PAGE);
    const [loading,   setLoading]   = useState(false);
    const [searchRaw, setSearchRaw] = useState('');   // uncontrolled raw input → debounced → filters.search

    const debouncedSearch = useDebounce(searchRaw);

    const historyModal       = useModal();
    const recordHistoryModal = useModal();

    // Sync debounced search into filters
    useEffect(() => {
        setFilters(f => ({ ...f, search: debouncedSearch }));
    }, [debouncedSearch]);

    // Re-fetch whenever server-side filter (status) or page changes
    useEffect(() => {
        fetchApprovals(filters.status, page.currentPage);
    }, [filters.status, page.currentPage]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── API ───────────────────────────────────────────────────────────────────

    const fetchApprovals = useCallback(async (status = filters.status, pageNo = 1) => {
        setLoading(true);
        try {
            const data = await signatoryApprovalApi.getEmployeeApprovals(TASK_ID, { status, pageNo });
            setApprovals(data.results ?? []);
            setPage({
                totalData:    data.count,
                totalPage:    data.total_pages,
                currentPage:  data.current_page,
                nextPage:     data.next,
                previousPage: data.previous,
            });
        } catch (err) {
            showAlert(err.message || 'Failed to load approvals', 'danger');
        } finally {
            setLoading(false);
        }
    }, [filters.status, showAlert]);

    // ── Helpers ───────────────────────────────────────────────────────────────

    const setFilter = (key, value) => setFilters(f => ({ ...f, [key]: value }));

    const clearFilters = () => {
        setFilters(DEFAULT_FILTERS);
        setSearchRaw('');
        setPage(p => ({ ...p, currentPage: 1 }));
    };

    const handlePageChange = (pageNo) => setPage(p => ({ ...p, currentPage: pageNo }));

    const goToDetail = useCallback((entryId, actionId) => {
        router.push(`/accounting/voucher-details/${entryId}/?action=${actionId}`);
    }, [router]);

    // ── Client-side filtering: search + date range ────────────────────────────
    
    const filtered = useMemo(() => {
        const q         = filters.search.toLowerCase().trim();
        const fromDate  = filters.dateFrom ? new Date(filters.dateFrom) : null;
        const toDate    = filters.dateTo   ? new Date(filters.dateTo)   : null;
        // Set toDate to end of day for inclusive range
        if (toDate) toDate.setHours(23, 59, 59, 999);

        return approvals.filter(({ content_type_list_details: d }) => {
            const matchSearch = !q || (
                d?.journal_doc_no?.toLowerCase().includes(q) ||
                d?.journal_type?.toLowerCase().includes(q)
            );
            const entryDate   = d?.date ? new Date(d.date) : null;
            const matchFrom   = !fromDate || (entryDate && entryDate >= fromDate);
            const matchTo     = !toDate   || (entryDate && entryDate <= toDate);
            return matchSearch && matchFrom && matchTo;
        });
    }, [approvals, filters.search, filters.dateFrom, filters.dateTo]);
    console.log(filtered);

    const activeClientFilterCount = useMemo(
        () => [filters.search, filters.dateFrom, filters.dateTo].filter(Boolean).length,
        [filters.search, filters.dateFrom, filters.dateTo]
    );

    // ── Table ─────────────────────────────────────────────────────────────────

    const tableActions = useMemo(() => [
        {
            key:     'review',
            label:   'Approve / Reject',
            icon:    'solar:circle-top-up-outline',
            variant: 'soft-primary',
            onClick: (r) => goToDetail(r.task_object_id, r.id),
        },
        {
            key:     'history',
            label:   'Record History',
            icon:    'solar:history-broken',
            variant: 'soft-secondary',
            onClick: (r) => {recordHistoryModal.show(); setApprovalId(r.id)},
        },
    ], [goToDetail]);

    // ─── Render ───────────────────────────────────────────────────────────────

    return (
        <>
            <div className="p-3">

                {/* ── Instruction ───────────────────────────────────────── */}
                <Alert variant="info" className="d-flex align-items-start gap-2 mb-3 py-2">
                    <IconifyIcon icon="solar:shield-check-broken" className="fs-18 mt-1 flex-shrink-0" />
                    <small>
                        Journal entries assigned to you for approval are listed here.
                        Use the <strong>Status</strong> filter to switch views, narrow results
                        by <strong>date range</strong> or <strong>search</strong> by doc number
                        or journal type, then click any row or <strong>Review</strong> to take action.
                    </small>
                </Alert>

                {/* ── Filters ───────────────────────────────────────────── */}
                <Card className="mb-3 border shadow-none">
                    <CardHeader className="py-2 border-bottom">
                        <div className="d-flex justify-content-between align-items-center">
                            <span className="fw-medium d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:filter-broken" className="fs-16" />
                                Filters
                                {activeClientFilterCount > 0 && (
                                    <Badge bg="primary" pill>{activeClientFilterCount}</Badge>
                                )}
                            </span>
                            <span className='d-flex gap-2'>
                                {(activeClientFilterCount > 0 ) && (
                                    <Button variant="outline-secondary" size="sm" onClick={clearFilters}>
                                        <IconifyIcon icon="solar:close-circle-broken" className="me-1" /> Clear
                                    </Button>
                                )}
                                {uiPermissions.canAuditViewModel && (
                                    <Button
                                        variant="secondary"
                                        onClick={historyModal.show}
                                        disabled={loading}
                                    >
                                        <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                                        History
                                    </Button>
                                )}
                            </span>
                        </div>
                    </CardHeader>
                    <CardBody className="py-2">
                        <Row className="g-2 align-items-end">
                            {/* Status — server-side */}
                            <Col xs={7} sm={4} md={3} lg={2}>
                                <Form.Label className="small mb-1 text-muted">Status</Form.Label>
                                <Form.Select
                                    value={filters.status}
                                    onChange={e => {
                                        setFilter('status', e.target.value);
                                        setPage(p => ({ ...p, currentPage: 1 }));
                                    }}
                                >
                                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                                </Form.Select>
                            </Col>

                            {/* Date From — client-side */}
                            <Col xs={6} sm={4} md={2} lg={3}>
                                <Form.Label className="small mb-1 text-muted">Date From</Form.Label>
                                <Form.Control
                                    type="date"
                                    value={filters.dateFrom}
                                    max={filters.dateTo || undefined}
                                    onChange={e => setFilter('dateFrom', e.target.value)}
                                />
                            </Col>

                            {/* Date To — client-side */}
                            <Col xs={6} sm={4} md={2} lg={3}>
                                <Form.Label className="small mb-1 text-muted">Date To</Form.Label>
                                <Form.Control
                                    type="date"
                                    value={filters.dateTo}
                                    min={filters.dateFrom || undefined}
                                    onChange={e => setFilter('dateTo', e.target.value)}
                                />
                            </Col>

                            {/* Search — client-side */}
                            <Col xs={12} sm={6} md={4} lg={4}>
                                <Form.Label className="small mb-1 text-muted">Search</Form.Label>
                                <InputGroup>
                                    <InputGroup.Text className="bg-light border-end-0">
                                        <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        className="border-start-0 bg-light"
                                        placeholder="Voucher no. or journal type…"
                                        value={searchRaw}
                                        onChange={e => setSearchRaw(e.target.value)}
                                    />
                                    {searchRaw && (
                                        <Button variant="outline-secondary" onClick={() => setSearchRaw('')}>
                                            <IconifyIcon icon="solar:close-circle-broken" />
                                        </Button>
                                    )}
                                </InputGroup>
                            </Col>
                        </Row>
                    </CardBody>
                </Card>

                {/* ── Table ─────────────────────────────────────────────── */}
                <Card className="border shadow-none mb-2">
                    <CardHeader className="bg-light py-2 d-flex justify-content-between align-items-center">
                        <span className="fw-medium">
                            {filters.status === 'All' ? 'All Entries' : `${filters.status} Approvals`}
                            <Badge bg="secondary" pill className="ms-2 fw-normal">{filtered.length}</Badge>
                            {filtered.length !== approvals.length && (
                                <Badge bg="info" pill className="ms-1 fw-normal">
                                    filtered from {approvals.length}
                                </Badge>
                            )}
                        </span>
                        <small className="text-muted">
                            page {page.currentPage}/{page.totalPage} · {page.totalData} total
                        </small>
                    </CardHeader>
                    <CardBody className="p-0">
                        <TableView
                            data={filtered}
                            columns={COLUMNS}
                            actions={uiPermissions.canView ? tableActions : []}
                            loading={loading}
                            bordered
                            emptyText={
                                activeClientFilterCount
                                    ? 'No entries match the current filters.'
                                    : `No ${filters.status.toLowerCase()} approvals found.`
                            }
                            onRowClick={uiPermissions.canView ? (r) => goToDetail(r.task_object_id, r.id) : undefined}
                            srStartsFrom={Number((page.currentPage - 1)*20)}
                        />
                    </CardBody>
                </Card>

                <PaginationBar info={page} onPage={handlePageChange} />

            </div>
            {/* History View Modal*/}
            <HistoryViewModal
                show={historyModal.open}
                fetchData = {signatoryApprovalApi.getHistory}
                onHide={historyModal.hide}
                modelName="Accounting Configuration"
            />

            {/* Record Wise History View Modal */}
            <RecordHistoryModal
                show={recordHistoryModal.open}
                fetchData = {() => signatoryApprovalApi.getHistory(approvalId)}
                onHide={() => {
                    recordHistoryModal.hide();
                    setApprovalId(null);
                }}
                modelName="Currency Configuration"
            />
        </>
    );
};

export default JournalApprovalTab;