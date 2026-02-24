import { useState, useEffect, useMemo } from 'react';
import { Button, Table, Spinner, Alert, Form, Row, Col, Pagination, Nav, InputGroup } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { journalEntryApi, journalApi, journalLineApi, utilsApi } from '../utils/journalApi';
import JournalEntryModal from '../modals/JournalEntryModal';
import JournalLineModal from '../modals/JournalLineModal';
import DeleteConfirmModal from '../modals/DeleteConfirmModal';
import JournalHistoryModal from '../modals/JournalHistoryModal';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';

const PAGE_INFO_INIT = {totalData: 0, totalPage: 1, currentPage: 1, nextPage: null, previousPage: null}

const JournalEntryTab = ({ uiPermissions, showAlert }) => {
    const [entries, setEntries] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Data
    const [companies, setCompanies] = useState([]);
    const [selectedCompany, setSelectedComapny] = useState();

    // Status tabs
    const [statuses, setStatuses] = useState([]);
    const [activeStatus, setActiveStatus] = useState('');
    const [utilsLoading, setUtilsLoading] = useState(false);

    // Search filter
    const [searchView, setSearchView] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [pageInfo, setPageInfo] = useState(PAGE_INFO_INIT);

    // Journal lines storage (keyed by entry ID)
    const [entryLines, setEntryLines] = useState({});
    const [loadingLines, setLoadingLines] = useState({});

    // Entry Modal states
    const [showEntryModal, setShowEntryModal] = useState(false);
    const [entryModalMode, setEntryModalMode] = useState('create');
    const [selectedEntry, setSelectedEntry] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [modalError, setModalError] = useState('');

    // Line Modal states
    const [showLineModal, setShowLineModal] = useState(false);
    const [lineModalMode, setLineModalMode] = useState('create');
    const [selectedLine, setSelectedLine] = useState(null);
    const [lineSubmitting, setLineSubmitting] = useState(false);
    const [lineError, setLineError] = useState('');

    // Delete modal states
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteType, setDeleteType] = useState(''); // 'entry' or 'line'
    const [itemToDelete, setItemToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    // History modal states
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [historyEntry, setHistoryEntry] = useState(null);

    // Expanded entries (for showing lines)
    const [expandedEntries, setExpandedEntries] = useState(new Set());

    // Fetch utils and journals on component mount
    useEffect(() => {
        fetchUtils();
    }, []);

    useEffect(() => {
        const a = setTimeout(()=>setSearchTerm(searchView), 500);
        return ()=>clearTimeout(a);
    }, [searchView])

    useEffect(()=>{fetchEntries(selectedCompany, 0, searchTerm)}, [searchTerm])

    // Fetch entries when status changes
    useEffect(() => {
        if (activeStatus) {
            fetchEntries(selectedCompany);
        }
    }, [activeStatus]);

    const fetchUtils = async () => {
        setUtilsLoading(true);
        try {
            const data = await utilsApi.getJournalUtils();
            const statusList = data.journal_entry_statuses || [];
            const companyList = data.companies || [];

            setStatuses(statusList);
            setCompanies(companyList);

            // Set first status (Draft) as default
            if (statusList.length > 0) {
                setActiveStatus(statusList[0].toUpperCase());
            }
        } catch (err) {
            console.error('Error fetching utils:', err);
            showAlert('Failed to load status options', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    };

    const fetchEntries = async (comapnyId, pageNo=null, search=null) => {
        setLoading(true);
        try {
            const filterParams = {
                status: activeStatus,
                pageNo: pageNo || 1,
                search: search || ""
            };

            const data = !comapnyId ? [] : await journalEntryApi.getAll(comapnyId, filterParams);
            
            setEntries(data.results || []);
            // Clear lines cache when fetching new entries
            console.log(data);
            setPageInfo(() => ({
                totalData: data.count, 
                totalPage: data.total_pages, 
                currentPage: data.current_page, 
                nextPage: data.next, 
                previousPage: data.previous
            }));
            setEntryLines({});
        } catch (err) {
            showAlert(err.message || 'Failed to fetch journal entries', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchEntryLines = async (entryId) => {
        // If already loading or already have lines, don't fetch again
        if (loadingLines[entryId] || entryLines[entryId]) {
            return;
        }

        setLoadingLines(prev => ({ ...prev, [entryId]: true }));

        try {
            const lines = await journalEntryApi.getLines(entryId);
            setEntryLines(prev => ({ ...prev, [entryId]: lines }));
        } catch (err) {
            console.error('Error fetching entry lines:', err);
            showAlert('Failed to load journal lines', 'danger');
            setEntryLines(prev => ({ ...prev, [entryId]: [] }));
        } finally {
            setLoadingLines(prev => ({ ...prev, [entryId]: false }));
        }
    };

    // const filteredEntries = useMemo(() => {
    //     if (!searchTerm.trim()) {
    //         return entries;
    //     }

    //     const term = searchTerm.toLowerCase();
    //     const filtered = entries.filter(entry => {
    //         return (
    //             (entry.doc_no && entry.doc_no.toLowerCase().includes(term)) ||
    //             (entry.reference && entry.reference.toLowerCase().includes(term)) ||
    //             (entry.narration && entry.narration.toLowerCase().includes(term)) ||
    //             (entry.journal_name && entry.journal_name.toLowerCase().includes(term)) ||
    //             (entry.journal_code && entry.journal_code.toLowerCase().includes(term)) ||
    //             (entry.journal_entry_history?.company &&
    //                 entry.journal_entry_history.company.toLowerCase().includes(term))
    //         );
    //     });
    //     return filtered;
    // }, [searchTerm, entries]);

    const handleStatusChange = (status) => {
        setActiveStatus(status);
        setSearchTerm(''); // Clear search when changing status
        // Clear expanded entries when changing status
        setExpandedEntries(new Set());
        // Clear lines cache
        setEntryLines({});
    };

    const handleClearSearch = () => {
        setSearchTerm('');
    };

    const toggleEntryExpand = async (entryId) => {
        setExpandedEntries(prev => {
            const newSet = new Set(prev);
            if (newSet.has(entryId)) {
                // Collapsing
                newSet.delete(entryId);
            } else {
                // Expanding - fetch lines
                newSet.add(entryId);
                fetchEntryLines(entryId);
            }
            return newSet;
        });
    };

    // Entry operations
    const handleCreateEntry = () => {
        setEntryModalMode('create');
        setSelectedEntry(null);
        setModalError('');
        setShowEntryModal(true);
    };

    const handleEditEntry = (entry) => {
        setEntryModalMode('edit');
        setSelectedEntry(entry);
        setModalError('');
        setShowEntryModal(true);
    };

    const handleViewEntry = (entry) => {
        setEntryModalMode('view');
        setSelectedEntry(entry);
        setModalError('');
        setShowEntryModal(true);
    };

    const handleViewHistory = (entry) => {
        setHistoryEntry(entry);
        setShowHistoryModal(true);
    };

    const handleSaveEntry = async (data) => {
        setSubmitting(true);
        setModalError('');
        try {
            if (entryModalMode === 'create') {
                await journalEntryApi.create(data);
                showAlert('Journal entry created successfully', 'success');
            } else if (entryModalMode === 'edit') {
                await journalEntryApi.update(selectedEntry.id, data);
                showAlert('Journal entry updated successfully', 'success');
            }
            setShowEntryModal(false);
            fetchEntries(selectedCompany);
        } catch (err) {
            setModalError(err.message || 'Failed to save journal entry');
        } finally {
            setSubmitting(false);
        }
    };

    const handlePostEntry = async (entry) => {
        if (!window.confirm(`Are you sure you want to post entry ${entry.doc_no || 'DRAFT'}?`)) {
            return;
        }

        try {
            await journalEntryApi.post(entry.id);
            showAlert('Journal entry posted successfully', 'success');
            fetchEntries(selectedCompany);
        } catch (err) {
            showAlert(err.message || 'Failed to post journal entry', 'danger');
        }
    };

    const handleDeleteEntry = (entry) => {
        setDeleteType('entry');
        setItemToDelete(entry);
        setDeleteError('');
        setShowDeleteModal(true);
    };

    // Line operations
    const handleAddLine = (entry) => {
        setLineModalMode('create');
        setSelectedEntry(entry);
        setSelectedLine(null);
        setLineError('');
        setShowLineModal(true);
    };

    const handleEditLine = (entry, line) => {
        setLineModalMode('edit');
        setSelectedEntry(entry);
        setSelectedLine(line);
        setLineError('');
        setShowLineModal(true);
    };

    const handleSaveLine = async (data) => {
        setLineSubmitting(true);
        setLineError('');
        try {
            if (lineModalMode === 'create') {
                await journalLineApi.create(data);
                showAlert('Journal line added successfully', 'success');
            } else if (lineModalMode === 'edit') {
                await journalLineApi.update(selectedLine.id, data);
                showAlert('Journal line updated successfully', 'success');
            }
            setShowLineModal(false);

            // Refresh lines for the entry
            const entryId = selectedEntry.id;
            setEntryLines(prev => ({ ...prev, [entryId]: null })); // Clear cache
            await fetchEntryLines(entryId);

            // Also refresh entries to update totals
            fetchEntries(selectedCompany);
        } catch (err) {
            setLineError(err.message || 'Failed to save journal line');
        } finally {
            setLineSubmitting(false);
        }
    };

    const handleDeleteLine = (line) => {
        setDeleteType('line');
        setItemToDelete(line);
        setDeleteError('');
        setShowDeleteModal(true);
    };

    const handleDeleteConfirm = async () => {
        setDeleting(true);
        setDeleteError('');
        try {
            if (deleteType === 'entry') {
                await journalEntryApi.delete(itemToDelete.id);
                showAlert('Journal entry deleted successfully', 'success');
            } else if (deleteType === 'line') {
                await journalLineApi.delete(itemToDelete.id);
                showAlert('Journal line deleted successfully', 'success');

                // Refresh lines for the entry if we deleted a line
                if (selectedEntry) {
                    const entryId = selectedEntry.id;
                    setEntryLines(prev => ({ ...prev, [entryId]: null })); // Clear cache
                    await fetchEntryLines(entryId);
                }
            }
            setShowDeleteModal(false);
            setItemToDelete(null);
            fetchEntries(selectedCompany);
        } catch (err) {
            setDeleteError(err.message || `Failed to delete ${deleteType}`);
        } finally {
            setDeleting(false);
        }
    };

    const getStatusBadge = (status) => {
        const statusColors = {
            'DRAFT': 'secondary',
            'SUBMITTED': 'info',
            'POSTED': 'success',
            'REVERSED': 'danger',
            'ARCHIVED': 'dark'
        };
        return statusColors[status] || 'secondary';
    };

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
                <div className='mb-2' style={{ width: 300 }}> 
                    <Form.Label className="small text-muted mb-1">
                        Company <span className="text-danger">*</span>
                    </Form.Label>
                    <UniversalSearchableDropdown
                        required
                        options={companyOptions}
                        value={selectedCompany || ""}
                        onChange={(e) => {
                            setSelectedComapny(e.target.value);
                            fetchEntries(e.target.value);
                        }}
                        placeholder="Select Company First"
                        showIcon={false}
                    />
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
                                        onClick={handleClearSearch}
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
                                onClick={handleCreateEntry}
                            >
                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                Create Entry
                            </Button>
                        )}
                    </div>
                </div>

                {/* Entries Table */}
                <div className="table-responsive">
                    <Table hover className="mb-0">
                        <thead className="table-light">
                            <tr>
                                <th style={{ width: '40px' }}></th>
                                <th>Doc No</th>
                                <th>Date</th>
                                <th>Journal</th>
                                <th>Period Name</th>
                                <th className="text-end">Total Debit</th>
                                <th className="text-end">Total Credit</th>
                                <th className="text-end">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {/* Loading State */}
                            {loading && (
                                <tr>
                                    <td colSpan="9" className="text-center py-4">
                                        <div className="text-center py-4">
                                            <Spinner animation="border" variant="primary" />
                                            <p className="mt-2">Loading entries...</p>
                                        </div>
                                    </td>
                                </tr>
                            )}

                            {!loading &&  entries.length === 0 && (
                                <tr>
                                    <td colSpan="9" className="text-center py-4">
                                        <IconifyIcon icon="solar:inbox-broken" className="fs-1 text-muted mb-2" />
                                        <p className="text-muted mb-0">
                                            {!selectedCompany ? 
                                            "Select Company First to load Entry" :
                                                searchTerm
                                                    ? `No entries found matching "${searchTerm}"`
                                                    : `No ${activeStatus.toLowerCase()} entries found`
                                            }
                                        </p>
                                    </td>
                                </tr>
                            )}

                            {!loading &&  entries.map(entry => (
                                <>
                                    <tr key={entry.id}>
                                        <td>
                                            <Button
                                                variant="link"
                                                size="sm"
                                                onClick={() => toggleEntryExpand(entry.id)}
                                                className="p-0"
                                            >
                                                <IconifyIcon
                                                    icon={expandedEntries.has(entry.id)
                                                        ? 'solar:alt-arrow-down-broken'
                                                        : 'solar:alt-arrow-right-broken'
                                                    }
                                                />
                                            </Button>
                                        </td>
                                        <td>
                                            <strong>{entry.doc_no || 'DRAFT'}</strong>
                                        </td>
                                        <td>{new Date(entry.date).toLocaleDateString()}</td>
                                        <td>
                                            <small>{entry.journal_name || entry.journal_code}</small>
                                        </td>
                                        <td>
                                            <small>{entry.period_name || '-'}</small>
                                        </td>
                                        <td className="text-end">
                                            {parseFloat(entry.total_debit || 0).toFixed(2)}
                                        </td>
                                        <td className="text-end">
                                            {parseFloat(entry.total_credit || 0).toFixed(2)}
                                        </td>
                                        <td className="text-end">
                                            <div className="btn-group btn-group-sm">
                                                <Button
                                                    variant="light"
                                                    size="sm"
                                                    onClick={() => handleViewEntry(entry)}
                                                    title="View"
                                                >
                                                    <IconifyIcon icon="solar:eye-broken" />
                                                </Button>
                                                <Button
                                                    variant="light"
                                                    size="sm"
                                                    onClick={() => handleViewHistory(entry)}
                                                    title="View History"
                                                >
                                                    <IconifyIcon icon="solar:history-broken" />
                                                </Button>
                                                {uiPermissions.canUpdate && entry.status === 'DRAFT' && (
                                                    <>
                                                        <Button
                                                            variant="light"
                                                            size="sm"
                                                            onClick={() => handleEditEntry(entry)}
                                                            title="Edit"
                                                        >
                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                        </Button>
                                                        <Button
                                                            variant="light"
                                                            size="sm"
                                                            onClick={() => handlePostEntry(entry)}
                                                            title="Post Entry"
                                                        >
                                                            <IconifyIcon icon="solar:check-circle-broken" />
                                                        </Button>
                                                    </>
                                                )}
                                                {uiPermissions.canDelete && entry.status === 'DRAFT' && (
                                                    <Button
                                                        variant="light"
                                                        size="sm"
                                                        onClick={() => handleDeleteEntry(entry)}
                                                        title="Delete"
                                                    >
                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                    </Button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>

                                    {/* Expanded Lines */}
                                    {expandedEntries.has(entry.id) && (
                                        <tr>
                                            <td colSpan="9" className="p-0">
                                                <div className="bg-light p-3">
                                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                                        <h6 className="mb-0">Journal Lines</h6>
                                                        {uiPermissions.canCreate && entry.status === 'DRAFT' && (
                                                            <Button
                                                                variant="success"
                                                                size="sm"
                                                                onClick={() => handleAddLine(entry)}
                                                            >
                                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                                Add Line
                                                            </Button>
                                                        )}
                                                    </div>

                                                    {/* Loading lines */}
                                                    {loadingLines[entry.id] && (
                                                        <div className="text-center py-3">
                                                            <Spinner animation="border" size="sm" variant="primary" />
                                                            <small className="ms-2">Loading lines...</small>
                                                        </div>
                                                    )}

                                                    {/* Display lines */}
                                                    {!loadingLines[entry.id] && entryLines[entry.id] && (
                                                        <>
                                                            {entryLines[entry.id].length > 0 ? (
                                                                <Table size="sm" className="mb-0 bg-white">
                                                                    <thead>
                                                                        <tr>
                                                                            <th>Account</th>
                                                                            <th>Description</th>
                                                                            <th className="text-end">Debit</th>
                                                                            <th className="text-end">Credit</th>
                                                                            {entry.status === 'DRAFT' && <th className="text-end">Actions</th>}
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {entryLines[entry.id].map(line => (
                                                                            <tr key={line.id}>
                                                                                <td>{line.account_code} - {line.account_name}</td>
                                                                                <td>{line.description}</td>
                                                                                <td className="text-end">
                                                                                    {parseFloat(line.debit || 0).toFixed(2)}
                                                                                </td>
                                                                                <td className="text-end">
                                                                                    {parseFloat(line.credit || 0).toFixed(2)}
                                                                                </td>
                                                                                {entry.status === 'DRAFT' && (
                                                                                    <td className="text-end">
                                                                                        <div className="btn-group btn-group-sm">
                                                                                            {uiPermissions.canUpdate && (
                                                                                                <Button
                                                                                                    variant="light"
                                                                                                    size="sm"
                                                                                                    onClick={() => handleEditLine(entry, line)}
                                                                                                >
                                                                                                    <IconifyIcon icon="solar:pen-2-broken" />
                                                                                                </Button>
                                                                                            )}
                                                                                            {uiPermissions.canDelete && (
                                                                                                <Button
                                                                                                    variant="light"
                                                                                                    size="sm"
                                                                                                    onClick={() => handleDeleteLine(line)}
                                                                                                >
                                                                                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                                                                </Button>
                                                                                            )}
                                                                                        </div>
                                                                                    </td>
                                                                                )}
                                                                            </tr>
                                                                        ))}
                                                                    </tbody>
                                                                </Table>
                                                            ) : (
                                                                <Alert variant="info" className="mb-0">
                                                                    <small>No journal lines yet. Add lines to complete this entry.</small>
                                                                </Alert>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </>
                            ))}
                        </tbody>
                    </Table>

                    <Pagination className="mb-2 me-2 d-flex justify-content-end" size="sm">
                        {/* Previous Button */}
                        <Pagination.Prev
                            disabled={!pageInfo.previousPage}
                            onClick={() => fetchEntries(selectedCompany, pageInfo.currentPage - 1)}
                        />

                        {/* First Page */}
                        <Pagination.Item
                            active={pageInfo.currentPage === 1}
                            onClick={() => fetchEntries(selectedCompany, 1)}
                        >
                            1
                        </Pagination.Item>

                        {/* Ellipsis before last page */}
                        {pageInfo.currentPage  >  4 && (
                            <Pagination.Ellipsis disabled />
                        )}

                        {/* Show pages around current page */}
                        {Array.from({ length: pageInfo.totalPage }, (_, index) => index + 1)
                            .filter(page =>
                                page !== 1 &&
                                page !== pageInfo.totalPage &&
                                page >= pageInfo.currentPage - 2 &&
                                page <= pageInfo.currentPage + 2
                            )
                            .map(page => (console.log(page) ||
                                <Pagination.Item
                                    key={page}
                                    active={pageInfo.currentPage === page}
                                    onClick={() => fetchEntries(selectedCompany, page)}
                                >
                                    {page}
                                </Pagination.Item>
                            ))}

                        {/* Ellipsis before last page */}
                        {pageInfo.currentPage + 2 < pageInfo.totalPage - 1 && (
                            <Pagination.Ellipsis disabled />
                        )}

                        {/* Last Page */}
                        {pageInfo.totalPage > 1 && (
                            <Pagination.Item
                                active={pageInfo.currentPage === pageInfo.totalPage}
                                onClick={() => fetchEntries(selectedCompany, pageInfo.totalPage)}
                            >
                                {pageInfo.totalPage}
                            </Pagination.Item>
                        )}

                        {/* Next Button */}
                        <Pagination.Next
                            disabled={!pageInfo.nextPage}
                            onClick={() => fetchEntries(selectedCompany, pageInfo.currentPage + 1)}
                        />

                    </Pagination>
                </div>
            </div>

            {/* Entry Modal */}
            <JournalEntryModal
                show={showEntryModal}
                mode={entryModalMode}
                entry={selectedEntry}
                onHide={() => setShowEntryModal(false)}
                onSave={handleSaveEntry}
                submitting={submitting}
                error={modalError}
                companies={companies}
            />

            {/* Line Modal */}
            <JournalLineModal
                show={showLineModal}
                mode={lineModalMode}
                line={selectedLine}
                entry={selectedEntry}
                onHide={() => setShowLineModal(false)}
                onSave={handleSaveLine}
                submitting={lineSubmitting}
                error={lineError}
            />

            {/* History Modal */}
            <JournalHistoryModal
                show={showHistoryModal}
                onHide={() => {
                    setShowHistoryModal(false);
                    setHistoryEntry(null);
                }}
                entry={historyEntry}
            />

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                show={showDeleteModal}
                onHide={() => {
                    setShowDeleteModal(false);
                    setItemToDelete(null);
                    setDeleteError('');
                }}
                onConfirm={handleDeleteConfirm}
                title={`Delete ${deleteType === 'entry' ? 'Journal Entry' : 'Journal Line'}`}
                message={`Are you sure you want to delete this ${deleteType}?`}
                itemName={deleteType === 'entry' ? itemToDelete?.doc_no : itemToDelete?.description}
                submitting={deleting}
                error={deleteError}
            />
        </>
    );
};

export default JournalEntryTab;