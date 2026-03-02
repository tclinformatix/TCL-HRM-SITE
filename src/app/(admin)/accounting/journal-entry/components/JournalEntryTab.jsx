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
import { STATUS_COLORS } from '../utils/helper';
import LoadingComponent from '@/components/LoadingComponent';

// ─── Constants ────────────────────────────────────────────────────────────────

const COLUMNS = [
    { key: 'doc_no',       label: 'Doc No',   render: (v)    => <strong>{v || 'DRAFT'}</strong> },
    { key: 'date',         label: 'Date',     render: (v)    => v ? new Date(v).toLocaleDateString() : '—' },
    { key: 'journal_name', label: 'Journal',  render: (v, r) => <small className="text-muted">{v || r.journal_code || '—'}</small> },
    { key: 'period_name',  label: 'Period',   render: (v)    => <small className="text-muted">{v || '—'}</small> },
    { key: 'status',       label: 'Status',   render: (v)    => <Badge bg={STATUS_COLORS[v] ?? 'secondary'}>{v}</Badge> },
    { key: 'total_debit',  label: 'Debit',    align: 'end',  render: (v) => parseFloat(v || 0).toFixed(2) },
    { key: 'total_credit', label: 'Credit',   align: 'end',  render: (v) => parseFloat(v || 0).toFixed(2) },
];

const DEFAULT_FILTERS  = { status: '', journal_id: '', start_date: '', end_date: '', search: '' };
const DEFAULT_PAGE     = { totalData: 0, totalPage: 1, currentPage: 1, nextPage: null, previousPage: null };

// ─── Custom Hooks ─────────────────────────────────────────────────────────────

/** Debounces a value by `delay` ms. */
const useDebounce = (value, delay = 500) => {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
};

/** Manages a simple boolean modal flag. */
const useModal = (init = false) => {
    const [open, setOpen] = useState(init);
    return { open, show: () => setOpen(true), hide: () => setOpen(false) };
};

// ─── Pagination Bar ───────────────────────────────────────────────────────────

const PaginationBar = ({ info, onPage }) => {
    const { currentPage, totalPage, previousPage, nextPage } = info;
    const pages = Array.from({ length: totalPage }, (_, i) => i + 1)
        .filter(p => p !== 1 && p !== totalPage && Math.abs(p - currentPage) <= 2);

    return (
        <Pagination className="d-flex justify-content-end mb-0" size="sm">
            <Pagination.Prev disabled={!previousPage} onClick={() => onPage(currentPage - 1)} />

            <Pagination.Item active={currentPage === 1} onClick={() => onPage(1)}>1</Pagination.Item>
            {currentPage > 4 && <Pagination.Ellipsis disabled />}
            {pages.map(p => (
                <Pagination.Item key={p} active={currentPage === p} onClick={() => onPage(p)}>{p}</Pagination.Item>
            ))}
            {currentPage + 2 < totalPage - 1 && <Pagination.Ellipsis disabled />}
            {totalPage > 1 && (
                <Pagination.Item active={currentPage === totalPage} onClick={() => onPage(totalPage)}>{totalPage}</Pagination.Item>
            )}

            <Pagination.Next disabled={!nextPage} onClick={() => onPage(currentPage + 1)} />
        </Pagination>
    );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const JournalEntryTab = ({ uiPermissions, showAlert, onRecordClick }) => {

    // ── State ─────────────────────────────────────────────────────────────────
    const [entries,         setEntries]         = useState([]);
    const [companies,       setCompanies]       = useState([]);
    const [statuses,        setStatuses]        = useState([]);
    const [journals,        setJournals]        = useState([]);
    const [company,         setCompany]         = useState('');
    const [filters,         setFilters]         = useState(DEFAULT_FILTERS);
    const [page,            setPage]            = useState(DEFAULT_PAGE);
    const [entry,           setEntry]           = useState(null);   // currently selected row
    const [modalMode,       setModalMode]       = useState('create');
    const [modalError,      setModalError]      = useState('');
    const [loading,         setLoading]         = useState(false);
    const [utilsLoading,    setUtilsLoading]    = useState(false);
    const [submitting,      setSubmitting]      = useState(false);
    const [searchInput,     setSearchInput]     = useState('');     // raw; debounced → filters.search

    // Modal visibility
    const entryModal    = useModal();
    const detailsModal  = useModal();
    const deleteModal   = useModal();
    const historyModal  = useModal();
    const recordHistory = useModal();

    const debouncedSearch = useDebounce(searchInput);

    // ── Sync debounced search → filters ──────────────────────────────────────
    useEffect(() => {
        setFilters(f => ({ ...f, search: debouncedSearch }));
    }, [debouncedSearch]);

    // ── Fetch on filter change ────────────────────────────────────────────────
    useEffect(() => {
        if (company) fetchEntries(company, 1, filters);
    }, [filters]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Initial load ──────────────────────────────────────────────────────────
    useEffect(() => { loadUtils(); }, []);

    // ─── API ──────────────────────────────────────────────────────────────────

    const loadUtils = async () => {
        setUtilsLoading(true);
        try {
            const data = await utilsApi.getJournalUtils();
            setStatuses(data.journal_entry_statuses || []);
            setCompanies(data.companies || []);
        } catch (error) {
            showAlert( error || 'Failed to load filter options', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    };

    const loadJournals = async (companyId) => {
        try {
            const data = await utilsApi.getCompanyCurrencies(companyId);
            setJournals(Array.isArray(data.company_journals) ? data.company_journals : []);
        } catch {
            showAlert('Failed to load journals', 'danger');
        }
    };

    const fetchEntries = async (companyId, pageNo = 1, activeFilters = filters) => {
        if (!companyId) return;
        setLoading(true);
        try {
            const data = await journalEntryApi.getAll(companyId, { ...activeFilters, pageNo });
            setEntries(data.results || []);
            setPage({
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
        setCompany(id);
        setFilters(DEFAULT_FILTERS);
        setSearchInput('');
        setJournals([]);
        if (id) { loadJournals(id); fetchEntries(id, 1, DEFAULT_FILTERS); }
        else    { setEntries([]); }
    };

    const setFilter = (key, value) => setFilters(f => ({ ...f, [key]: value }));

    const clearFilters = () => { setFilters(DEFAULT_FILTERS); setSearchInput(''); };

    // Open modals helpers
    const openModal = useCallback((mode, row = null) => {
        console.log(row);
        setEntry(row);
        setModalMode(mode);
        setModalError('');
        entryModal.show();
    }, [entryModal]);

    const handleSave = async (data) => {
        setSubmitting(true);
        setModalError('');
        try {
            if (modalMode === 'create') {
                await journalEntryApi.create(data);
                showAlert('Journal entry created successfully');
            } else {
                await journalEntryApi.update(entry.id, data);
                showAlert('Journal entry updated successfully');
            }
            entryModal.hide();
            fetchEntries(company, page.currentPage);
        } catch (err) {
            setModalError(err.message || 'Failed to save journal entry');
        } finally {
            setSubmitting(false);
        }
    };

    const handleAction = useCallback(async (action, row) => {
        const confirmMsg = { submit: `Post entry "${row.doc_no || 'DRAFT'}"?`, resubmit: `Resubmit entry "${row.doc_no || 'DRAFT'}"?` };
        if (confirmMsg[action] && !window.confirm(confirmMsg[action])) return;

        const apiCall = { submit: () => journalEntryApi.submitJournal(row.id), resubmit: () => journalEntryApi.resubmit(row.id) }[action]; //object lookup pattern
        const label   = { submit: 'posted', resubmit: 'resubmitted' }[action];

        setLoading(true);
        try {
            await apiCall();
            showAlert(`Journal entry ${label} successfully`);
            fetchEntries(company, page.currentPage);
        } catch (err) {
            showAlert(err.message || `Failed to ${action} journal entry`, 'danger');
        } finally {
            setLoading(false);
        }
    }, [company, page.currentPage]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleDeleteConfirm = async () => {
        if (!entry) return;
        setSubmitting(true);
        try {
            const msg = await journalEntryApi.archive(entry.id);
            showAlert(msg || 'Journal entry archived successfully');
            deleteModal.hide();
            setEntry(null);
            fetchEntries(company, page.currentPage);
        } catch (err) {
            showAlert(err.message || 'Failed to archive journal entry', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ─── Derived ──────────────────────────────────────────────────────────────

    const activeFilterCount = useMemo(
        () => Object.entries(filters).filter(([k, v]) => k !== 'search' && v).length,
        [filters]
    );

    const toOptions = (arr, getVal, getLabel) => arr.map(i => ({ value: getVal(i), label: getLabel(i) }));

    const companyOptions = useMemo(() => toOptions(companies, c => c.id,            c => c.company_name),           [companies]);
    const statusOptions  = useMemo(() => toOptions(statuses,  s => s.toUpperCase(), s => s),                        [statuses]);
    const journalOptions = useMemo(() => toOptions(journals,  j => j.id,            j => `${j.name} (${j.code})`), [journals]);

    // ─── Table action definitions ─────────────────────────────────────────────

    const tableActions = useMemo(() => [
        {
            key: 'view',       
            label: 'View Details',     
            icon: 'solar:eye-broken',
            variant: 'soft-info',
            onClick: (r) => { setEntry(r); detailsModal.show(); },
        },
        {
            key: 'edit',       
            label: 'Edit Entry',       
            icon: 'solar:pen-2-broken',
            variant: 'soft-warning',   
            visible: uiPermissions.canUpdate,
            visibleWhen: r => r.status === 'DRAFT',
            onClick: r => openModal('edit', r),
        },
        {
            key: 'submit',     
            label: 'Submit Entry',     
            icon: 'solar:check-circle-broken',
            variant: 'soft-success',   
            visible: uiPermissions.canUpdate,
            visibleWhen: r => r.status === 'DRAFT',
            onClick: r => handleAction('submit', r),
        },
        {
            key: 'resubmit',   
            label: 'Resubmit Entry',   
            icon: 'solar:restart-broken',
            variant: 'soft-teal',      
            visible: uiPermissions.canUpdate,
            visibleWhen: r => r.can_be_resubmitted,
            onClick: r => handleAction('resubmit', r),
        },
        {
            key: 'delete',     
            label: 'Delete Entry',     
            icon: 'solar:trash-bin-minimalistic-broken',
            variant: 'soft-danger',    
            visible: uiPermissions.canDelete,
            visibleWhen: r => r.status !== 'ARCHIVED',
            onClick: r => { setEntry(r); deleteModal.show(); },
        },
        {
            key: 'history',    
            label: 'Audit History',    
            icon: 'solar:history-broken',
            variant: 'soft-secondary', 
            visible: uiPermissions.canAuditView,
            onClick: r => { setEntry(r); recordHistory.show(); },
        },
    ].filter(a => a.visible !== false), [uiPermissions, openModal, handleAction]); // eslint-disable-line react-hooks/exhaustive-deps

    // ─── Early returns ────────────────────────────────────────────────────────

    if (utilsLoading) return <LoadingComponent pageTitle="Journal Entry" pageSubName="Accounting" message="Loading filters…" />;

    // ─── Render ───────────────────────────────────────────────────────────────

    return (
        <>
            <div className="p-3">

                {/* ── Filters ───────────────────────────────────────── */}
                <Card className="mb-3 border">
                    <CardHeader className="py-2 border-bottom">
                        <div className="d-flex justify-content-between align-items-center">
                            <span className="fw-medium d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:filter-broken" className="fs-16" /> Filters
                                {activeFilterCount > 0 && <Badge bg="primary" pill>{activeFilterCount}</Badge>}
                            </span>
                            <div className="d-flex gap-2">
                                {(activeFilterCount > 0 || searchInput) && (
                                    <Button variant="outline-secondary" size="sm" onClick={clearFilters}>
                                        <IconifyIcon icon="solar:close-circle-broken" className="me-1" /> Clear
                                    </Button>
                                )}
                                {uiPermissions.canAuditView && (
                                    <Button variant="secondary" size="sm" onClick={historyModal.show}>
                                        <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
                                    </Button>
                                )}
                            </div>
                        </div>
                    </CardHeader>
                    <CardBody className="py-2">
                        <Row className="g-2 align-items-stretch">
                            <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                                <UniversalSearchableDropdown
                                    className="h-100 d-flex flex-column"
                                    options={companyOptions} value={company} label="Company" required
                                    onChange={e => handleCompanyChange(e.target.value)}
                                    placeholder="Select company…" showIcon={false}
                                />
                            </Col>
                            <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
                                <UniversalSearchableDropdown
                                    className="h-100 d-flex flex-column"
                                    options={journalOptions} value={filters.journal_id} label="Journal"
                                    onChange={e => setFilter('journal_id', e.target.value)}
                                    placeholder="All journals" showIcon={false} disabled={!company}
                                />
                            </Col>
                            {[['start_date', 'Date From'], ['end_date', 'Date To']].map(([key, label]) => (
                                <Col key={key} xs={6} sm={6} md={2} lg={2} className="d-flex">
                                    <div className="w-100 d-flex flex-column h-100">
                                        <Form.Label>{label}</Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={filters[key]}
                                            onChange={e => setFilter(key, e.target.value)}
                                            disabled={!company}
                                            style={{ minHeight: 42 }}
                                        />
                                    </div>
                                </Col>
                            ))}
                            <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
                                <UniversalSearchableDropdown
                                    className="h-100 d-flex flex-column"
                                    options={statusOptions} value={filters.status} label="Status"
                                    onChange={e => setFilter('status', e.target.value)}
                                    placeholder="All statuses" showIcon={false} disabled={!company}
                                />
                            </Col>
                        </Row>
                    </CardBody>
                </Card>

                {/* ── Toolbar ───────────────────────────────────────── */}
                <div className="d-flex justify-content-between align-items-center mb-2 gap-3">
                    <span className="fw-medium">
                        {filters.status || 'All'} Entries
                        <span className="text-muted ms-2 small">
                            ({page.totalData || 0} records · page {page.currentPage}/{page.totalPage})
                        </span>
                    </span>
                    <div className="d-flex gap-2">
                        <InputGroup style={{ width: 280 }}>
                            <InputGroup.Text className="bg-light border-end-0">
                                <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                            </InputGroup.Text>
                            <Form.Control
                                className="border-start-0 bg-light" placeholder="Search doc no, journal…"
                                value={searchInput} onChange={e => setSearchInput(e.target.value)} disabled={!company}
                            />
                            {searchInput && (
                                <Button variant="outline-secondary" onClick={() => setSearchInput('')}>
                                    <IconifyIcon icon="solar:close-circle-broken" />
                                </Button>
                            )}
                        </InputGroup>
                        {uiPermissions.canCreate && (
                            <Button variant="primary" size="sm" disabled={!company} onClick={() => openModal('create')}>
                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Entry
                            </Button>
                        )}
                    </div>
                </div>

                {/* ── Table ─────────────────────────────────────────── */}
                <Card className="border mb-2">
                    <CardBody className="p-0">
                        <TableView
                            data={entries} columns={COLUMNS} actions={tableActions}
                            loading={loading} bordered
                            emptyText={
                                !company           ? 'Select a company to load entries.'
                                : filters.search   ? `No entries match "${filters.search}".`
                                :                    'No entries found for the selected filters.'
                            }
                            onRowClick={r => onRecordClick(r.id, company)}
                        />
                    </CardBody>
                </Card>

                <PaginationBar info={page} onPage={p => fetchEntries(company, p)} />
            </div>

            {/* ── Modals ────────────────────────────────────────────── */}
            <JournalEntryModal
                show={entryModal.open} mode={modalMode} entry={entry} companies={companies}
                onHide={() => { entryModal.hide(); setEntry(null); }}
                onSave={handleSave} submitting={submitting} error={modalError}
            />
            <JournalEntryDetailsModal
                show={detailsModal.open}
                fetchEntry={() => journalEntryApi.get(entry?.id)}
                onHide={() => { detailsModal.hide(); setEntry(null); }}
            />
            <DeleteConfirmModal
                show={deleteModal.open} title="Delete Journal Entry" submitting={submitting} error={modalError}
                message="Are you sure you want to delete this journal entry?"
                itemName={entry?.doc_no || 'DRAFT'}
                onHide={() => { deleteModal.hide(); setEntry(null); }}
                onConfirm={handleDeleteConfirm}
            />
            <HistoryViewModal
                show={historyModal.open} modelName="Journal Entry History"
                fetchData={() => journalEntryApi.getHistory()}
                onHide={historyModal.hide}
            />
            <RecordHistoryModal
                show={recordHistory.open} modelName="Journal Entry"
                fetchData={() => journalEntryApi.getHistory(entry?.id)}
                onHide={() => { recordHistory.hide(); setEntry(null); }}
            />
        </>
    );
};

export default JournalEntryTab;