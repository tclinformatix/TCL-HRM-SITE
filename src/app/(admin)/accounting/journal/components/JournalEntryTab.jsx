import { useState, useEffect } from 'react';
import { Button, Table, Spinner, Alert, Badge, Form, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { journalEntryApi, journalApi, journalLineApi } from '../utils/journalApi';
import JournalEntryModal from '../modals/JournalEntryModal';
import JournalLineModal from '../modals/JournalLineModal';
import DeleteConfirmModal from '../modals/DeleteConfirmModal';

const JournalEntryTab = ({ uiPermissions, showAlert }) => {
    const [entries, setEntries] = useState([]);
    const [journals, setJournals] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Filters
    const [filters, setFilters] = useState({
        journal_id: '',
        status: '',
        date_from: '',
        date_to: ''
    });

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

    // Expanded entries (for showing lines)
    const [expandedEntries, setExpandedEntries] = useState(new Set());

    // Fetch journals and entries on component mount
    useEffect(() => {
        fetchJournals();
        fetchEntries();
    }, []);

    const fetchJournals = async () => {
        try {
            const data = await journalApi.getAll();
            setJournals(data);
        } catch (err) {
            console.error('Error fetching journals:', err);
        }
    };

    const fetchEntries = async (filterParams = filters) => {
        setLoading(true);
        setError('');
        try {
            const data = await journalEntryApi.getAll(filterParams);
            setEntries(data);
        } catch (err) {
            setError(err.message || 'Failed to fetch journal entries');
            showAlert(err.message || 'Failed to fetch journal entries', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const handleApplyFilters = () => {
        fetchEntries(filters);
    };

    const handleClearFilters = () => {
        const clearedFilters = {
            journal_id: '',
            status: '',
            date_from: '',
            date_to: ''
        };
        setFilters(clearedFilters);
        fetchEntries(clearedFilters);
    };

    const toggleEntryExpand = (entryId) => {
        setExpandedEntries(prev => {
            const newSet = new Set(prev);
            if (newSet.has(entryId)) {
                newSet.delete(entryId);
            } else {
                newSet.add(entryId);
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
            fetchEntries();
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
            fetchEntries();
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
            fetchEntries(); // Refresh to get updated lines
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
        if (!itemToDelete) return;

        setDeleting(true);
        setDeleteError('');
        try {
            if (deleteType === 'entry') {
                await journalEntryApi.delete(itemToDelete.id);
                showAlert('Journal entry deleted successfully', 'success');
            } else if (deleteType === 'line') {
                await journalLineApi.delete(itemToDelete.id);
                showAlert('Journal line deleted successfully', 'success');
            }
            setShowDeleteModal(false);
            setItemToDelete(null);
            fetchEntries();
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete item');
        } finally {
            setDeleting(false);
        }
    };

    const getStatusBadge = (status) => {
        const badges = {
            'DRAFT': { bg: 'secondary', text: 'Draft' },
            'POSTED': { bg: 'success', text: 'Posted' },
            'REVERSED': { bg: 'danger', text: 'Reversed' }
        };
        const badge = badges[status] || badges['DRAFT'];
        return <Badge bg={badge.bg}>{badge.text}</Badge>;
    };

    if (loading && entries.length === 0) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading journal entries...</p>
            </div>
        );
    }

    return (
        <>
            <div className="p-3">
                {/* Header with Filters */}
                <div className="mb-3">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <h5 className="mb-0">Journal Entries</h5>
                        {uiPermissions.canCreate && (
                            <Button variant="primary" size="sm" onClick={handleCreateEntry}>
                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                Create Entry
                            </Button>
                        )}
                    </div>

                    {/* Filters */}
                    <div className="border rounded p-3 bg-light">
                        <Row className="g-2">
                            <Col md={3}>
                                <Form.Select
                                    size="sm"
                                    name="journal_id"
                                    value={filters.journal_id}
                                    onChange={handleFilterChange}
                                >
                                    <option value="">All Journals</option>
                                    {journals.map(journal => (
                                        <option key={journal.id} value={journal.id}>
                                            {journal.name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Col>
                            <Col md={2}>
                                <Form.Select
                                    size="sm"
                                    name="status"
                                    value={filters.status}
                                    onChange={handleFilterChange}
                                >
                                    <option value="">All Status</option>
                                    <option value="DRAFT">Draft</option>
                                    <option value="POSTED">Posted</option>
                                    <option value="REVERSED">Reversed</option>
                                </Form.Select>
                            </Col>
                            <Col md={2}>
                                <Form.Control
                                    type="date"
                                    size="sm"
                                    name="date_from"
                                    value={filters.date_from}
                                    onChange={handleFilterChange}
                                    placeholder="From Date"
                                />
                            </Col>
                            <Col md={2}>
                                <Form.Control
                                    type="date"
                                    size="sm"
                                    name="date_to"
                                    value={filters.date_to}
                                    onChange={handleFilterChange}
                                    placeholder="To Date"
                                />
                            </Col>
                            <Col md={3}>
                                <div className="d-flex gap-1">
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        onClick={handleApplyFilters}
                                        className="flex-grow-1"
                                    >
                                        <IconifyIcon icon="solar:filter-broken" className="me-1" />
                                        Filter
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={handleClearFilters}
                                    >
                                        <IconifyIcon icon="solar:refresh-broken" />
                                    </Button>
                                </div>
                            </Col>
                        </Row>
                    </div>
                </div>

                {/* Error Alert */}
                {error && (
                    <Alert variant="danger" dismissible onClose={() => setError('')}>
                        {error}
                    </Alert>
                )}

                {/* Entries Table */}
                <div className="table-responsive">
                    <Table hover className="mb-0">
                        <thead>
                            <tr>
                                <th width="40"></th>
                                <th>Doc No</th>
                                <th>Date</th>
                                <th>Journal</th>
                                <th>Reference</th>
                                <th>Status</th>
                                <th className="text-end">Total Debit</th>
                                <th className="text-end">Total Credit</th>
                                <th className="text-end">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {entries.length === 0 ? (
                                <tr>
                                    <td colSpan="9" className="text-center py-4 text-muted">
                                        No journal entries found. Create your first entry to get started.
                                    </td>
                                </tr>
                            ) : (
                                entries.map(entry => (
                                    <>
                                        <tr key={entry.id}>
                                            <td>
                                                <Button
                                                    variant="light"
                                                    size="sm"
                                                    onClick={() => toggleEntryExpand(entry.id)}
                                                >
                                                    <IconifyIcon
                                                        icon={expandedEntries.has(entry.id)
                                                            ? "solar:alt-arrow-down-broken"
                                                            : "solar:alt-arrow-right-broken"}
                                                    />
                                                </Button>
                                            </td>
                                            <td>{entry.doc_no || 'DRAFT'}</td>
                                            <td>{new Date(entry.entry_date).toLocaleDateString()}</td>
                                            <td>{entry.journal_name}</td>
                                            <td>{entry.reference || '-'}</td>
                                            <td>{getStatusBadge(entry.status)}</td>
                                            <td className="text-end">{parseFloat(entry.total_debit || 0).toFixed(2)}</td>
                                            <td className="text-end">{parseFloat(entry.total_credit || 0).toFixed(2)}</td>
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

                                                        {entry.journal_lines && entry.journal_lines.length > 0 ? (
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
                                                                    {entry.journal_lines.map(line => (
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
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </>
                                ))
                            )}
                        </tbody>
                    </Table>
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