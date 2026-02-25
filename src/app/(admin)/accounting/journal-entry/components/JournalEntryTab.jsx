import { useState, useEffect, useMemo, useCallback } from 'react';
import { Button, Alert, Form, Row, Col, Nav, InputGroup, Card, CardBody, CardHeader, Pagination, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { journalEntryApi, utilsApi } from '../utils/journalApi';
import JournalEntryModal from '../modals/JournalEntryModal';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import TableView from '@/components/TableView';
import JournalEntryDetailsModal from '../modals/JournalEntryDetailsModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';

// ─── Constants ────────────────────────────────────────────────────────────────
const EMPTY_MESSAGE = { show: false, text: '', variant: 'success' };
const PAGE_INFO_INIT = { totalData: 0, totalPage: 1, currentPage: 1, nextPage: null, previousPage: null };

// ─── Column Definitions ───────────────────────────────────────────────────────
const ENTRY_COLUMNS = [
    {
        key:   'doc_no',
        label: 'Doc No',
        render: (value) => <strong>{value || 'DRAFT'}</strong>,
    },
    {
        key:   'date',
        label: 'Date',
        render: (value) => value ? new Date(value).toLocaleDateString() : '—',
    },
    {
        key:   'journal_name',
        label: 'Journal',
        render: (value, record) => <small>{value || record.journal_code || '—'}</small>,
    },
    {
        key:   'period_name',
        label: 'Period',
        render: (value) => <small>{value || '—'}</small>,
    },
    {
        key:   'total_debit',
        label: 'Total Debit',
        render: (value, record) => <span className={`text-end d-block`}>{parseFloat(value || 0).toFixed(2)}</span>,
    },
    {
        key:   'total_credit',
        label: 'Total Credit',
        render: (value) => <span className="text-end d-block">{parseFloat(value || 0).toFixed(2)}</span>,
    },
];

const JournalEntryTab = ({ uiPermissions, showAlert }) => {
    // ── Data state ────────────────────────────────────────────────────────────
    const [entries,                setEntries]         = useState([]);
    const [companies,              setCompanies]       = useState([]);
    const [statuses,               setStatuses]        = useState([]);
    const [entityTypesForMultiCOA, setEntityTypesForMultiCOA] = useState(null);
    const [selectedCompany,        setSelectedCompany] = useState('');
    const [activeStatus,           setActiveStatus]    = useState('');
    const [pageInfo,               setPageInfo]        = useState(PAGE_INFO_INIT);
    const [selectedEntry,          setSelectedEntry]   = useState(null);

    // ── UI state ──────────────────────────────────────────────────────────────
    const [loading,                setLoading]                = useState(false);
    const [utilsLoading,           setUtilsLoading]           = useState(false);
    const [submitting,             setSubmitting]             = useState(false);
    const [message,                setMessage]                = useState(EMPTY_MESSAGE);
    const [searchView,             setSearchView]             = useState('');
    const [searchTerm,             setSearchTerm]             = useState('');
    const [modalMode,              setModalMode]              = useState('create');
    const [showEntryModal,         setShowEntryModal]         = useState(false);
    const [showDetailsModal,       setShowDetailsModal]       = useState(false);
    const [showDeleteModal,        setShowDeleteModal]        = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showHistoryModal,       setShowHistoryModal]       = useState(false);
    const [modalError,             setModalError]             = useState('');

    // ── Flash message ─────────────────────────────────────────────────────────
    const showMessage = useCallback((text, variant = 'success') => {
        setMessage({ show: true, text, variant });
        const id = setTimeout(() => setMessage(EMPTY_MESSAGE), 4000);
        return () => clearTimeout(id);
    }, []);

    // ── Debounced search ─────────────────────────────────────────────────────
    useEffect(() => {
        const timer = setTimeout(() => setSearchTerm(searchView), 500);
        return () => clearTimeout(timer);
    }, [searchView]);

    useEffect(() => {
        if (selectedCompany) fetchEntries(selectedCompany, 1, searchTerm);
    }, [searchTerm]);

    // ── On mount: load utils ──────────────────────────────────────────────────
    useEffect(() => { fetchUtils(); }, []);

    // ── Re-fetch on status change ─────────────────────────────────────────────
    useEffect(() => {
        if (activeStatus && selectedCompany) fetchEntries(selectedCompany);
    }, [activeStatus]);

    // ─── API Calls ────────────────────────────────────────────────────────────
    const fetchUtils = async () => {
        setUtilsLoading(true);
        try {
            const data = await utilsApi.getJournalUtils();
            const statusList  = data.journal_entry_statuses || [];
            const companyList = data.companies || [];
            setStatuses(statusList);
            setCompanies(companyList);
            if (statusList.length > 0) setActiveStatus(statusList[0].toUpperCase());

            if(data) setEntityTypesForMultiCOA(data.entity_types);
        } catch (err) {
            showMessage('Failed to load status options', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    };

    const fetchEntityTypeForMultiCOA = async (companyId) => {
        try {
            const data = await utilsApi.getCompanyCurrencies(companyId);
            if(data.accounting_condigurations &&
                data.accounting_condigurations.coa_type != "Single COA" &&
                Array.isArray(data.accounting_condigurations.entity_types)
            ) setEntityTypesForMultiCOA(data.accounting_condigurations.entity_types);
            console.log(data.accounting_condigurations.entity_types);
        } catch (err) {
            showMessage('Failed to load status options', 'danger');
        }
    }

    const fetchEntries = async (companyId, pageNo = 1, search = '') => {
        if (!companyId) return;
        setLoading(true);
        try {
            const data = await journalEntryApi.getAll(companyId, { status: activeStatus, pageNo, search });
            setEntries(data.results || []);
            setPageInfo({
                totalData:   data.count,
                totalPage:   data.total_pages,
                currentPage: data.current_page,
                nextPage:    data.next,
                previousPage: data.previous,
            });
        } catch (err) {
            showMessage(err.message || 'Failed to fetch journal entries', 'danger');
        } finally {
            setLoading(false);
        }
    };

    // ─── Handlers ─────────────────────────────────────────────────────────────
    const handleCompanyChange = (id) => {
        setSelectedCompany(id);
        if(id) fetchEntityTypeForMultiCOA(id);
        fetchEntries(id);
    };

    const handleStatusChange = (status) => {
        setActiveStatus(status);
        setSearchView('');
        setSearchTerm('');
    };

    const handleSaveEntry = async (data) => {
        setSubmitting(true);
        setModalError('');
        try {
            if (modalMode === 'create') {
                await journalEntryApi.create(data);
                showMessage('Journal entry created successfully');
            } else {
                await journalEntryApi.update(selectedEntry.id, data);
                showMessage('Journal entry updated successfully');
            }
            setShowEntryModal(false);
            fetchEntries(selectedCompany, pageInfo.currentPage, searchTerm);
        } catch (err) {
            setModalError(err.message || 'Failed to save journal entry');
        } finally {
            setSubmitting(false);
        }
    };

    const handlePostEntry = async (entry) => {
        if (!window.confirm(`Post entry ${entry.doc_no || 'DRAFT'}?`)) return;
        try {
            await journalEntryApi.post(entry.id);
            showMessage('Journal entry posted successfully');
            fetchEntries(selectedCompany, pageInfo.currentPage, searchTerm);
        } catch (err) {
            showMessage(err.message || 'Failed to post journal entry', 'danger');
        }
    };

    const handleDeleteConfirm = async () => {
        if (!selectedEntry) return;
        setSubmitting(true);
        try {
            await journalEntryApi.delete(selectedEntry.id);
            showMessage('Journal entry deleted successfully');
            setShowDeleteModal(false);
            setSelectedEntry(null);
            fetchEntries(selectedCompany, pageInfo.currentPage, searchTerm);
        } catch (err) {
            showMessage(err.message || 'Failed to delete journal entry', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const tableActions = useMemo(() => [
        {
            key:         'view',
            label:       'View Details',
            icon:        'solar:eye-broken',
            variant:     'soft-info',
            visible:     true,
            onClick:     (record) => { setSelectedEntry(record); setShowDetailsModal(true); },
        },
        {
            key:         'add-lines',
            label:       'Add / Edit Lines',
            icon:        'solar:add-circle-broken',
            variant:     'soft-primary',
            visible:     uiPermissions.canCreate,
            visibleWhen: (record) => record.status === 'DRAFT',
            onClick:     (record) => { setSelectedEntry(record); setModalMode('lines'); setModalError(''); setShowEntryModal(true); },
        },
        {
            key:         'edit',
            label:       'Edit Entry',
            icon:        'solar:pen-2-broken',
            variant:     'soft-warning',
            visible:     uiPermissions.canUpdate,
            visibleWhen: (record) => record.status === 'DRAFT',
            onClick:     (record) => { setSelectedEntry(record); setModalMode('edit'); setModalError(''); setShowEntryModal(true); },
        },
        {
            key:         'post',
            label:       'Post Entry',
            icon:        'solar:check-circle-broken',
            variant:     'soft-success',
            visible:     uiPermissions.canUpdate,
            visibleWhen: (record) => record.status === 'DRAFT',
            onClick:     handlePostEntry,
        },
        {
            key:         'resubmite',
            label:       'Resubmit Entry',
            icon:        'solar:restart-broken',
            variant:     'soft-teal',
            visible:     uiPermissions.canUpdate,
            visibleWhen: (record) => record.can_be_resubmitted,
            onClick:     (record) => { handlePostEntry(record); },
        },
        {
            key:         'delete',
            label:       'Delete Entry',
            icon:        'solar:trash-bin-minimalistic-broken',
            variant:     'soft-danger',
            visible:     uiPermissions.canDelete,
            visibleWhen: (record) => record.status === 'DRAFT',
            onClick:     (record) => { setSelectedEntry(record); setShowDeleteModal(true); },
        },
        {
            key:         'history',
            label:       'Audit History',
            icon:        'solar:history-broken',
            variant:     'soft-secondary',
            visible:     uiPermissions.canAuditView,
            onClick:     (record) => { setSelectedEntry(record); setShowRecordHistoryModal(true); },
        },
    ].filter((a) => a.visible), [uiPermissions]);

    const companyOptions = useMemo(()=>companies.map(comp => ({value: comp.id, label: comp.company_name})), [companies]);

    if (utilsLoading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading status options...</p>
            </div>
        );
    }

    return (
        <>
            <div className="p-3">
                {/* Flash message */}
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
                <div className={`d-flex align-items-center ${uiPermissions.canAuditView && "justify-content-between"}`}>
                    <div className='mb-2' style={{ width: 300 }}> 
                        <Form.Label className="small text-muted mb-1">
                            Company <span className="text-danger">*</span>
                        </Form.Label>
                        <UniversalSearchableDropdown
                            required
                            options={companyOptions}
                            value={selectedCompany}
                            onChange={(e) => handleCompanyChange(e.target.value)}
                            placeholder="Select Company First"
                            showIcon={false}
                        />
                    </div>
                    <div>
                    {uiPermissions.canAuditView &&  (
                    <Button
                        variant="secondary"
                        onClick={()=>setShowHistoryModal(true)}
                        disabled={submitting}
                    >
                        <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                        History
                    </Button>
                    )}
                    </div>
                </div>

                {/* Status Tabs */}
                <Nav variant="pills" className="mb-3">
                    
                    {statuses.map(status => (
                        <Nav.Item key={status}>
                            <Nav.Link
                                active={activeStatus === status.toUpperCase()}
                                onClick={() => handleStatusChange(status.toUpperCase())}
                                className="cursor-pointer"
                                disabled= {!selectedCompany}
                            >
                                {status}
                            </Nav.Link>
                        </Nav.Item>
                    ))}
                </Nav>

                {/* Action Bar with Search */}
                <div className="d-flex justify-content-between align-items-center mb-3 gap-3">
                    <div>
                        <h5 className="mb-2">
                            {activeStatus} Entries ({pageInfo.totalData || 0})
                        </h5>

                        <span className="text-muted me-3 small">
                            Page <strong>{pageInfo.currentPage}</strong> out of <strong>{pageInfo.totalPage}</strong>
                        </span>
                    </div>

                    <div className='d-flex gap-2'>
                        {/* Search Filter */}
                        <div style={{ flex: '1', maxWidth: '400px' }}>
                            <InputGroup>
                                <InputGroup.Text>
                                    <IconifyIcon icon="solar:magnifer-broken" />
                                </InputGroup.Text>
                                <Form.Control
                                    type="text"
                                    placeholder="Search by doc no, journal ..."
                                    value={searchView}
                                    onChange={(e) => 
                                        setSearchView(e.target.value)
                                    }
                                />
                                {searchTerm && (
                                    <Button
                                        variant="outline-secondary"
                                        onClick={() => { setSearchView(''); setSearchTerm(''); }}
                                    >
                                        <IconifyIcon icon="solar:close-circle-broken" />
                                    </Button>
                                )}
                            </InputGroup>
                        </div>

                        {/* Show Create button only in Draft tab */}
                        {uiPermissions.canCreate && activeStatus === 'DRAFT' && (
                            <Button
                                variant="primary"
                                disabled={!selectedCompany}
                                onClick={() => { setModalMode('create'); setSelectedEntry(null); setModalError(''); setShowEntryModal(true); }}
                            >
                                <IconifyIcon icon="solar:add-circle-broken" className="me-1 fs-16" />
                                Create Entry
                            </Button>
                        )}
                    </div>
                </div>

                {/* Entries Table */}
                <CardBody className="p-0 overflow-auto">
                    <TableView
                        data={entries}
                        columns={ENTRY_COLUMNS}
                        actions={tableActions}
                        loading={loading}
                        emptyText={
                            !selectedCompany
                                ? 'Select a company to load entries.'
                                : searchTerm
                                    ? `No entries match "${searchTerm}".`
                                    : `No ${activeStatus.toLowerCase()} entries found.`
                        }
                    />
                </CardBody>
                {/* Pagination */}
                <Pagination className="mt-2 d-flex justify-content-end" size="sm">
                    <Pagination.Prev
                        disabled={!pageInfo.previousPage}
                        onClick={() => fetchEntries(selectedCompany, pageInfo.currentPage - 1, searchTerm)}
                    />
                    <Pagination.Item 
                        active={pageInfo.currentPage === 1} 
                        onClick={() =>  fetchEntries(selectedCompany, 1, searchTerm)}
                    >1</Pagination.Item>

                    {pageInfo.currentPage > 4 && <Pagination.Ellipsis disabled />}

                    {Array.from({ length: pageInfo.totalPage }, (_, i) => i + 1)
                        .filter(p => p !== 1 && p !== pageInfo.totalPage && p >= pageInfo.currentPage - 2 && p <= pageInfo.currentPage + 2)
                        .map(p => (
                            <Pagination.Item key={p} active={pageInfo.currentPage === p} onClick={() => fetchEntries(selectedCompany, p, searchTerm)}>
                                {p}
                            </Pagination.Item>
                        ))}

                    {pageInfo.currentPage + 2 < pageInfo.totalPage - 1 && <Pagination.Ellipsis disabled />}

                    {pageInfo.totalPage > 1 && (
                        <Pagination.Item
                            active={pageInfo.currentPage === pageInfo.totalPage}
                            onClick={() => fetchEntries(selectedCompany, pageInfo.totalPage, searchTerm)}
                        >
                            {pageInfo.totalPage}
                        </Pagination.Item>
                    )}

                    <Pagination.Next
                        disabled={!pageInfo.nextPage}
                        onClick={() => fetchEntries(selectedCompany, pageInfo.currentPage + 1, searchTerm)}
                    />
                </Pagination>
            </div>

            {/* Entry Modal */}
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

            {/* Entry Details Modal (view) */}
            <JournalEntryDetailsModal
                show={showDetailsModal}
                fetchEntry={()=> journalEntryApi.get(selectedEntry.id)}
                onHide={() => { setShowDetailsModal(false); setSelectedEntry(null); }}
            />

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                show={showDeleteModal}
                onHide={() => { setShowDeleteModal(false); setSelectedEntry(null); }}
                onConfirm={handleDeleteConfirm}
                title="Delete Journal Entry"
                message="Are you sure you want to delete this journal entry?"
                itemName={selectedEntry?.doc_no || 'DRAFT'}
                submitting={submitting}
            />

            <HistoryViewModal
                show={showHistoryModal}
                fetchData={() => journalEntryApi.getHistory()}
                onHide={() => setShowHistoryModal(false)}
                modelName="Journal Entry History"
            />

            {/* Single-record Audit History */}
            <RecordHistoryModal
                show={showRecordHistoryModal}
                fetchData={() => journalEntryApi.getHistory(selectedEntry.id)}
                onHide={() => {
                    setShowRecordHistoryModal(false);
                    setSelectedEntry(null);
                }}
                modelName="Journal Entry"
            />
        </>
    );
};

export default JournalEntryTab;