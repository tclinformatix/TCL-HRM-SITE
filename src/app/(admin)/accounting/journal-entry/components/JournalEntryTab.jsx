import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Button, Alert, Form, Row, Col, InputGroup,
    Card, CardBody, CardHeader, Pagination, Spinner, Badge,
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { journalEntryApi, utilsApi } from '../utils/journalApi';
import JournalEntryModal from '../modals/JournalEntryModal';
import JournalEntryDetailsModal from '../modals/JournalEntryDetailsModal';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import TableView from '@/components/TableView';

// ─── Constants ────────────────────────────────────────────────────────────────
const EMPTY_MESSAGE   = { show: false, text: '', variant: 'success' };
const PAGE_INFO_INIT  = { totalData: 0, totalPage: 1, currentPage: 1, nextPage: null, previousPage: null };
const DEFAULT_FILTERS = { status: '', journal_id: '', start_date: '', end_date: '', search: '' };

// ─── Column Definitions ───────────────────────────────────────────────────────
const ENTRY_COLUMNS = [
    {
        key:    'doc_no',
        label:  'Doc No',
        render: (v) => <strong>{v || 'DRAFT'}</strong>,
    },
    {
        key:    'date',
        label:  'Date',
        render: (v) => v ? new Date(v).toLocaleDateString() : '—',
    },
    {
        key:    'journal_name',
        label:  'Journal',
        render: (v, r) => <small className="text-muted">{v || r.journal_code || '—'}</small>,
    },
    {
        key:    'period_name',
        label:  'Period',
        render: (v) => <small className="text-muted">{v || '—'}</small>,
    },
    {
        key:    'status',
        label:  'Status',
        render: (v) => {
            const colors = { DRAFT: 'secondary', SUBMITTED: 'info', POSTED: 'success', REVERSED: 'danger', ARCHIVED: 'dark' };
            return <Badge bg={colors[v] ?? 'secondary'}>{v}</Badge>;
        },
    },
    {
        key:    'total_debit',
        label:  'Debit',
        align:  'end',
        render: (v) => <span>{parseFloat(v || 0).toFixed(2)}</span>,
    },
    {
        key:    'total_credit',
        label:  'Credit',
        align:  'end',
        render: (v) => <span>{parseFloat(v || 0).toFixed(2)}</span>,
    },
];

// ─── Component ────────────────────────────────────────────────────────────────
const JournalEntryTab = ({ uiPermissions, showAlert, onRecordClick }) => {

    // ── Data ─────────────────────────────────────────────────────────────────
    const [entries,         setEntries]         = useState([]);
    const [companies,       setCompanies]       = useState([]);
    const [statuses,        setStatuses]        = useState([]);
    const [journals,        setJournals]        = useState([]);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [filters,         setFilters]         = useState(DEFAULT_FILTERS);  // all filter fields in one object
    const [pageInfo,        setPageInfo]        = useState(PAGE_INFO_INIT);
    const [selectedEntry,   setSelectedEntry]   = useState(null);

    // ── UI ───────────────────────────────────────────────────────────────────
    const [loading,                setLoading]                = useState(false);
    const [utilsLoading,           setUtilsLoading]           = useState(false);
    const [submitting,             setSubmitting]             = useState(false);
    const [message,                setMessage]                = useState(EMPTY_MESSAGE);
    const [searchView,             setSearchView]             = useState('');   // raw input (debounced → filters.search)
    const [modalMode,              setModalMode]              = useState('create');
    const [showEntryModal,         setShowEntryModal]         = useState(false);
    const [showDetailsModal,       setShowDetailsModal]       = useState(false);
    const [showDeleteModal,        setShowDeleteModal]        = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showHistoryModal,       setShowHistoryModal]       = useState(false);
    const [modalError,             setModalError]             = useState('');

    // ── Debounce search input → filters.search ────────────────────────────────
    useEffect(() => {
        const t = setTimeout(() => setFilters(f => ({ ...f, search: searchView })), 500);
        return () => clearTimeout(t);
    }, [searchView]);

    // ── Re-fetch whenever filters change (if company is set) ──────────────────
    useEffect(() => {
        if (selectedCompany) fetchEntries(selectedCompany, 1, filters);
    }, [filters]);     // eslint-disable-line react-hooks/exhaustive-deps

    // ── Load companies + statuses on mount ────────────────────────────────────
    useEffect(() => { fetchStatusAndCompanies(); }, []);

    // ─── API helpers ──────────────────────────────────────────────────────────
    const fetchStatusAndCompanies = async () => {
        setUtilsLoading(true);
        try {
            const data       = await utilsApi.getJournalUtils();
            const statusList = data.journal_entry_statuses || [];
            setStatuses(statusList);
            setCompanies(data.companies || []);
        } catch {
            showAlert('Failed to load filter options', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    };

    const fetchCompanyUtils = async (companyId) => {
        try {
            const data = await utilsApi.getCompanyCurrencies(companyId);
            setJournals(Array.isArray(data.company_journals) ? data.company_journals : []);
        } catch {
            showAlert('Failed to load journals', 'danger');
        }
    };

    // Single canonical fetchEntries — all params via one object
    const fetchEntries = async (companyId, pageNo = 1, activeFilters = filters) => {
        if (!companyId) return;
        setLoading(true);
        try {
            const data = await journalEntryApi.getAll(companyId, {
                ...activeFilters,
                pageNo,
            });
            setEntries(data.results || []);
            setPageInfo({
                totalData:    data.count,
                totalPage:    data.total_pages,
                currentPage:  data.current_page,
                nextPage:     data.next,
                previousPage: data.previous,
            });
        } catch (err) {
            showAlert(err.message || 'Failed to fetch journal entries', 'danger');
        } finally {
            setLoading(false);
        }
    };

    // ─── Handlers ─────────────────────────────────────────────────────────────
    const handleCompanyChange = (id) => {
        setSelectedCompany(id);
        setFilters(DEFAULT_FILTERS);
        setSearchView('');
        setJournals([]);
        if (id) {
            fetchCompanyUtils(id);
            fetchEntries(id, 1, DEFAULT_FILTERS);
        } else{
            setEntries([]);
        }
    };

    const handleFilterChange = (key, value) => {
        setFilters(f => ({ ...f, [key]: value }));
    };

    const handleClearFilters = () => {
        setFilters(DEFAULT_FILTERS);
        setSearchView('');
    };

    const handleSaveEntry = async (data) => {
        setSubmitting(true);
        setModalError('');
        try {
            if (modalMode === 'create') {
                await journalEntryApi.create(data);
                showAlert('Journal entry created successfully');
            } else {
                await journalEntryApi.update(selectedEntry.id, data);
                showAlert('Journal entry updated successfully');
            }
            setShowEntryModal(false);
            fetchEntries(selectedCompany, pageInfo.currentPage);
        } catch (err) {
            setModalError(err.message || 'Failed to save journal entry');
        } finally {
            setSubmitting(false);
        }
    };

    const handleSubmitEntry = async (entry) => {
        if (!window.confirm(`Post entry "${entry.doc_no || 'DRAFT'}"?`)) return;
        try {
            setSubmitting(true);
            await journalEntryApi.submitJournal(entry.id);
            showAlert('Journal entry posted successfully');
            fetchEntries(selectedCompany, pageInfo.currentPage);
        } catch (err) {
            showAlert(err.message || 'Failed to post journal entry', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleResubmitEntry = async (entry) => {
        if (!window.confirm(`Resubmit entry "${entry.doc_no || 'DRAFT'}"?`)) return;
        try {
            setSubmitting(true);
            await journalEntryApi.resubmit(entry.id);
            showAlert('Journal entry resubmitted successfully');
            fetchEntries(selectedCompany, pageInfo.currentPage);
        } catch (err) {
            showAlert(err.message || 'Failed to resubmit journal entry', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteConfirm = async () => {
        if (!selectedEntry) return;
        setSubmitting(true);
        try {
            const message = await journalEntryApi.archive(selectedEntry.id);
            showAlert(message || 'Journal entry archived successfully');
            setShowDeleteModal(false);
            setSelectedEntry(null);
            fetchEntries(selectedCompany, pageInfo.currentPage);
        } catch (err) {
            showAlert(err.message || 'Failed to archive journal entry', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ─── Derived ──────────────────────────────────────────────────────────────
    const activeFilterCount = useMemo(() =>
        Object.entries(filters).filter(([k, v]) => k !== 'search' && v).length,
    [filters]);

    const companyOptions = useMemo(() => companies.map(c => ({ value: c.id,    label: c.company_name })),              [companies]);
    const statusOptions  = useMemo(() => statuses.map(s  => ({ value: s.toUpperCase(),       label: s })),                          [statuses]);
    const journalOptions = useMemo(() => journals.map(j  => ({ value: j.id,    label: `${j.name} (${j.code})` })),    [journals]);

    // ─── Table actions ────────────────────────────────────────────────────────
    const tableActions = useMemo(() => [
        {
            key:     'view',
            label:   'View Details',
            icon:    'solar:eye-broken',
            variant: 'soft-info',
            visible: true,
            onClick: (r) => { setSelectedEntry(r); setShowDetailsModal(true); },
        },
        {
            key:         'add-lines',
            label:       'Add / Edit Lines',
            icon:        'solar:add-circle-broken',
            variant:     'soft-primary',
            visible:     uiPermissions.canCreate,
            visibleWhen: (r) => r.status === 'DRAFT',
            onClick:     (r) => { setSelectedEntry(r); setModalMode('lines'); setModalError(''); setShowEntryModal(true); },
        },
        {
            key:         'edit',
            label:       'Edit Entry',
            icon:        'solar:pen-2-broken',
            variant:     'soft-warning',
            visible:     uiPermissions.canUpdate,
            visibleWhen: (r) => r.status === 'DRAFT',
            onClick:     (r) => { setSelectedEntry(r); setModalMode('edit'); setModalError(''); setShowEntryModal(true); },
        },
        {
            key:         'submit',
            label:       'Submit Entry',
            icon:        'solar:check-circle-broken',
            variant:     'soft-success',
            visible:     uiPermissions.canUpdate,
            visibleWhen: (r) => r.status === 'DRAFT',
            onClick:     handleSubmitEntry,
        },
        {
            key:         'resubmit',
            label:       'Resubmit Entry',
            icon:        'solar:restart-broken',
            variant:     'soft-teal',
            visible:     uiPermissions.canUpdate,
            visibleWhen: (r) => r.can_be_resubmitted,
            onClick:     handleResubmitEntry,
        },
        {
            key:         'delete',
            label:       'Delete Entry',
            icon:        'solar:trash-bin-minimalistic-broken',
            variant:     'soft-danger',
            visible:     uiPermissions.canDelete,
            visibleWhen: (r) => r.status !== 'ARCHIVED',
            onClick:     (r) => { setSelectedEntry(r); setShowDeleteModal(true); },
        },
        {
            key:     'history',
            label:   'Audit History',
            icon:    'solar:history-broken',
            variant: 'soft-secondary',
            visible: uiPermissions.canAuditView,
            onClick: (r) => { setSelectedEntry(r); setShowRecordHistoryModal(true); },
        },
    ].filter(a => a.visible), [uiPermissions]);   // eslint-disable-line react-hooks/exhaustive-deps

    // ─── Loading screen ───────────────────────────────────────────────────────
    if (utilsLoading) return (
        <div className="text-center py-5">
            <Spinner animation="border" variant="primary" />
            <p className="mt-2 text-muted small">Loading…</p>
        </div>
    );

    // ─── Render ───────────────────────────────────────────────────────────────
    return (
        <>
            <div className="p-3">

                {/* ── Flash message ────────────────────────────────── */}
                {message.show && (
                    <Alert
                        variant={message.variant}
                        dismissible
                        onClose={() => setMessage(EMPTY_MESSAGE)}
                        className="d-flex align-items-center gap-2"
                    >
                        <IconifyIcon
                            icon={message.variant === 'danger' ? 'solar:danger-circle-broken' : 'solar:check-circle-broken'}
                            className="fs-18 flex-shrink-0"
                        />
                        {message.text}
                    </Alert>
                )}

                {/* ── Filter Card ───────────────────────────────────── */}
                <Card className="mb-3 border">
                    <CardHeader className="py-2 border-bottom">
                        <div className="d-flex justify-content-between align-items-center">
                            <span className="fw-medium d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:filter-broken" className="fs-16" />
                                Filters
                                {activeFilterCount > 0 && (
                                    <Badge bg="primary" pill>{activeFilterCount}</Badge>
                                )}
                            </span>
                            <div className="d-flex gap-2 align-items-center">
                                {(activeFilterCount > 0 || searchView) && (
                                    <Button
                                        variant="outline-secondary"
                                        size="sm"
                                        onClick={handleClearFilters}
                                    >
                                        <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                        Clear Filters
                                    </Button>
                                )}
                                {uiPermissions.canAuditView && (
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => setShowHistoryModal(true)}
                                        disabled={submitting}
                                    >
                                        <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                                        History
                                    </Button>
                                )}
                            </div>
                        </div>
                    </CardHeader>
                    <CardBody className="py-2">
                        <Row className="g-2 align-items-end">

                            {/* Company — required */}
                            <Col xs={12} sm={6} md={4} lg={3} className='h-100'>
                                <UniversalSearchableDropdown
                                    options={companyOptions}
                                    value={selectedCompany}
                                    label={"Company"}
                                    required
                                    onChange={(e) => handleCompanyChange(e.target.value)}
                                    placeholder="Select company…"
                                    showIcon={false}
                                />
                            </Col>

                            {/* Journal */}
                            <Col xs={6} sm={4} md={3} lg={2} className='h-100'>
                                <UniversalSearchableDropdown
                                    options={journalOptions}
                                    value={filters.journal_id}
                                    onChange={(e) => handleFilterChange('journal_id', e.target.value)}
                                    label={"Journal"}
                                    placeholder="All journals"
                                    showIcon={false}
                                    disabled={!selectedCompany}
                                />
                            </Col>

                            {/* Date From */}
                            <Col xs={6} sm={4} md={2} lg={2} className='h-100'>
                                <Form.Label className="small text-muted mb-1">Date From</Form.Label>
                                <Form.Control
                                    type="date"
                                    size="sm"
                                    value={filters.start_date}
                                    onChange={(e) => handleFilterChange('start_date', e.target.value)}
                                    disabled={!selectedCompany}
                                />
                            </Col>

                            {/* Date To */}
                            <Col xs={6} sm={4} md={2} lg={2} className='h-100'>
                                <Form.Label className="small text-muted mb-1">Date To</Form.Label>
                                <Form.Control
                                    type="date"
                                    size="sm"
                                    value={filters.end_date}
                                    onChange={(e) => handleFilterChange('end_date', e.target.value)}
                                    disabled={!selectedCompany}
                                />
                            </Col>

                            {/* Status */}
                            <Col xs={6} sm={4} md={3} lg={2} className='h-100'>
                                <UniversalSearchableDropdown
                                    options={statusOptions}
                                    value={filters.status}
                                    onChange={(e) => handleFilterChange('status', e.target.value)}
                                    label={"Status"}
                                    placeholder="All statuses"
                                    showIcon={false}
                                    disabled={!selectedCompany}
                                />
                            </Col>

                        </Row>
                    </CardBody>
                </Card>

                {/* ── Toolbar row ───────────────────────────────────── */}
                <div className="d-flex justify-content-between align-items-center mb-2 gap-3">
                    <div>
                        <span className="fw-medium">
                            {filters.status || 'All'} Entries
                        </span>
                        <span className="text-muted ms-2 small">
                            ({pageInfo.totalData || 0} total records · page {pageInfo.currentPage}/{pageInfo.totalPage})
                        </span>
                    </div>

                    <div className="d-flex gap-2">
                        {/* Search */}
                        <InputGroup style={{ width: 280 }}>
                            <InputGroup.Text className="bg-light border-end-0">
                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                            </InputGroup.Text>
                            <Form.Control
                                className="border-start-0 bg-light"
                                placeholder="Search doc no, journal…"
                                value={searchView}
                                onChange={(e) => setSearchView(e.target.value)}
                                disabled={!selectedCompany}
                            />
                            {searchView && (
                                <Button
                                    variant="outline-secondary"
                                    onClick={() => { setSearchView(''); setFilters(f => ({ ...f, search: '' })); }}
                                >
                                    <IconifyIcon icon="solar:close-circle-broken" />
                                </Button>
                            )}
                        </InputGroup>

                        {/* Create — only when company is selected */}
                        {uiPermissions.canCreate && (
                            <Button
                                variant="primary"
                                size="sm"
                                disabled={!selectedCompany}
                                onClick={() => { setModalMode('create'); setSelectedEntry(null); setModalError(''); setShowEntryModal(true); }}
                            >
                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                Create Entry
                            </Button>
                        )}
                    </div>
                </div>

                {/* ── Table ─────────────────────────────────────────── */}
                <Card className="border mb-2">
                    <CardBody className="p-0">
                        <TableView
                            data={entries}
                            columns={ENTRY_COLUMNS}
                            actions={tableActions}
                            loading={loading}
                            bordered
                            emptyText={
                                !selectedCompany
                                    ? 'Select a company to load entries.'
                                    : filters.search
                                        ? `No entries match "${filters.search}".`
                                        : 'No entries found for the selected filters.'
                            }
                            onRowClick={(record) => onRecordClick(record.id, selectedCompany)}
                            // rowClassName={(record) => {
                            //     if(record.total_debit == 0 && record.total_credit == 0 && record.status !== 'ARCHIVED') return "table-warning"
                            // }}
                        />
                    </CardBody>
                </Card>

                {/* ── Pagination ────────────────────────────────────── */}
                <Pagination className="d-flex justify-content-end mb-0" size="sm">
                    <Pagination.Prev
                        disabled={!pageInfo.previousPage}
                        onClick={() => fetchEntries(selectedCompany, pageInfo.currentPage - 1)}
                    />

                    <Pagination.Item
                        active={pageInfo.currentPage === 1}
                        onClick={() => fetchEntries(selectedCompany, 1)}
                    >1</Pagination.Item>

                    {pageInfo.currentPage > 4 && <Pagination.Ellipsis disabled />}

                    {Array.from({ length: pageInfo.totalPage }, (_, i) => i + 1)
                        .filter(p => p !== 1 && p !== pageInfo.totalPage && Math.abs(p - pageInfo.currentPage) <= 2)
                        .map(p => (
                            <Pagination.Item
                                key={p}
                                active={pageInfo.currentPage === p}
                                onClick={() => fetchEntries(selectedCompany, p)}
                            >{p}</Pagination.Item>
                        ))}

                    {pageInfo.currentPage + 2 < pageInfo.totalPage - 1 && <Pagination.Ellipsis disabled />}

                    {pageInfo.totalPage > 1 && (
                        <Pagination.Item
                            active={pageInfo.currentPage === pageInfo.totalPage}
                            onClick={() => fetchEntries(selectedCompany, pageInfo.totalPage)}
                        >{pageInfo.totalPage}</Pagination.Item>
                    )}

                    <Pagination.Next
                        disabled={!pageInfo.nextPage}
                        onClick={() => fetchEntries(selectedCompany, pageInfo.currentPage + 1)}
                    />
                </Pagination>
            </div>

            {/* ── Modals ────────────────────────────────────────────── */}
            <JournalEntryModal
                show={showEntryModal}
                mode={modalMode}
                entry={selectedEntry}
                onHide={() => { setShowEntryModal(false); setSelectedEntry(null); }}
                onSave={handleSaveEntry}
                submitting={submitting}
                error={modalError}
                companies={companies}
            />

            <JournalEntryDetailsModal
                show={showDetailsModal}
                fetchEntry={() => journalEntryApi.get(selectedEntry?.id)}
                onHide={() => { setShowDetailsModal(false); setSelectedEntry(null); }}
            />

            <DeleteConfirmModal
                show={showDeleteModal}
                onHide={() => { setShowDeleteModal(false); setSelectedEntry(null); }}
                onConfirm={handleDeleteConfirm}
                title="Delete Journal Entry"
                message="Are you sure you want to delete this journal entry?"
                itemName={selectedEntry?.doc_no || 'DRAFT'}
                submitting={submitting}
                error={modalError}
            />

            <HistoryViewModal
                show={showHistoryModal}
                fetchData={() => journalEntryApi.getHistory()}
                onHide={() => setShowHistoryModal(false)}
                modelName="Journal Entry History"
            />

            <RecordHistoryModal
                show={showRecordHistoryModal}
                fetchData={() => journalEntryApi.getHistory(selectedEntry?.id)}
                onHide={() => { setShowRecordHistoryModal(false); setSelectedEntry(null); }}
                modelName="Journal Entry"
            />
        </>
    );
};

export default JournalEntryTab;