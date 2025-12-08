import { useState, useEffect } from 'react';
import {
    Button, Table, Spinner, InputGroup, Form, Col, Row, Badge, Card, Modal
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { journalEntryApi, journalLineApi } from '../utils/journalApi';
import JournalEntryModal from '../modals/JournalEntryModal';
import JournalLineModal from '../modals/JournalLineModal';
import DeleteConfirmModal from '../modals/DeleteConfirmModal';
import formatDate from '@/utils/formatDate';

const JournalEntryTab = ({ uiPermissions, showAlert }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [entries, setEntries] = useState([]);
    const [filteredEntries, setFilteredEntries] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [modalError, setModalError] = useState('');

    const [showPostModal, setShowPostModal] = useState(false);
    const [showReverseModal, setShowReverseModal] = useState(false);
    const [entryToPost, setEntryToPost] = useState(null);
    const [entryToReverse, setEntryToReverse] = useState(null);
    const [reverseDate, setReverseDate] = useState('');

    // Modal States - Entry
    const [showEntryModal, setShowEntryModal] = useState(false);
    const [entryModalMode, setEntryModalMode] = useState('create');
    const [selectedEntry, setSelectedEntry] = useState(null);

    // Modal States - Line
    const [showLineModal, setShowLineModal] = useState(false);
    const [lineModalMode, setLineModalMode] = useState('create');
    const [selectedLine, setSelectedLine] = useState(null);
    const [currentEntry, setCurrentEntry] = useState(null);

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteType, setDeleteType] = useState('entry'); // 'entry' or 'line'

    // Expanded rows for showing lines
    const [expandedRows, setExpandedRows] = useState(new Set());

    const [companies, setCompanies] = useState([]);
    const [journals, setJournals] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedJournal, setSelectedJournal] = useState('');

    const fetchCompanies = async () => {
        try {
            const token = secureTokenManager.getToken('access_token');
            const response = await fetch(
                `${ERP_BASE_URL}/api/accounting/accounting-utils/journal/utils/`,
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            if (response.ok) {
                const data = await response.json();
                setCompanies(data.companies || []);
                if (data.companies?.length > 0) {
                    setSelectedCompany(data.companies[0].id);
                }
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
    };

    const fetchJournalsByCompany = async (companyId) => {
        if (!companyId) {
            setJournals([]);
            return;
        }
        try {
            const data = await journalApi.getAll();
            const filtered = data.filter(j => j.company === companyId);
            setJournals(filtered);
            if (filtered.length > 0) {
                setSelectedJournal(filtered[0].id);
            } else {
                setSelectedJournal('');
            }
        } catch (error) {
            console.error('Error fetching journals:', error);
        }
    };

    const fetchEntries = async () => {
        if (!selectedJournal) {
            setEntries([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const params = {
                journal_id: selectedJournal,
                ...(filters.status && { status: filters.status }),
                ...(filters.dateFrom && { date_from: filters.dateFrom }),
                ...(filters.dateTo && { date_to: filters.dateTo })
            };
            const data = await journalEntryApi.getAll(params);
            setEntries(data);
        } catch (error) {
            showAlert(`Failed to load entries: ${error.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (uiPermissions.canView) {
            fetchCompanies();
        }
    }, [uiPermissions.canView]);

    useEffect(() => {
        if (selectedCompany) {
            fetchJournalsByCompany(selectedCompany);
        }
    }, [selectedCompany]);

    useEffect(() => {
        if (selectedJournal) {
            fetchEntries();
        }
    }, [selectedJournal]);

    // Filter entries
    useEffect(() => {
        let filtered = entries;

        // Filter by status
        if (filterStatus) {
            filtered = filtered.filter(entry => entry.status === filterStatus);
        }

        // Filter by search
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(entry =>
                entry.doc_no?.toLowerCase().includes(searchLower) ||
                entry.reference?.toLowerCase().includes(searchLower) ||
                entry.journal_code?.toLowerCase().includes(searchLower)
            );
        }

        setFilteredEntries(filtered);
    }, [entries, searchTerm, filterStatus]);

    // Toggle row expansion
    const toggleRow = (entryId) => {
        const newExpanded = new Set(expandedRows);
        if (newExpanded.has(entryId)) {
            newExpanded.delete(entryId);
        } else {
            newExpanded.add(entryId);
        }
        setExpandedRows(newExpanded);
    };

    // Entry Modal Handlers
    const handleShowEntryModal = (mode, entry = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create journal entries', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update journal entries', 'warning');
            return;
        }

        setEntryModalMode(mode);
        setSelectedEntry(entry);
        setModalError('');
        setShowEntryModal(true);
    };

    const handleCloseEntryModal = () => {
        setShowEntryModal(false);
        setSelectedEntry(null);
        setEntryModalMode('create');
        setModalError('');
    };

    const handleSaveEntry = async (formData) => {
        try {
            setSubmitting(true);
            setModalError('');

            if (entryModalMode === 'create') {
                await journalEntryApi.create(formData);
                showAlert('Journal entry created successfully', 'success');
            } else if (entryModalMode === 'edit') {
                await journalEntryApi.update(selectedEntry.id, formData);
                showAlert('Journal entry updated successfully', 'success');
            }
            await fetchEntries();
            handleCloseEntryModal();
        } catch (error) {
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Line Modal Handlers
    const handleShowLineModal = (mode, entry, line = null) => {
        if (!uiPermissions.canCreate && mode === 'create') {
            showAlert('You do not have permission to add journal lines', 'warning');
            return;
        }
        if (!uiPermissions.canUpdate && mode === 'edit') {
            showAlert('You do not have permission to update journal lines', 'warning');
            return;
        }

        setLineModalMode(mode);
        setCurrentEntry(entry);
        setSelectedLine(line);
        setModalError('');
        setShowLineModal(true);
    };

    const handleCloseLineModal = () => {
        setShowLineModal(false);
        setCurrentEntry(null);
        setSelectedLine(null);
        setLineModalMode('create');
        setModalError('');
    };

    const handleSaveLine = async (formData) => {
        try {
            setSubmitting(true);
            setModalError('');

            if (lineModalMode === 'create') {
                await journalLineApi.create({
                    ...formData,
                    entry: currentEntry.id
                });
                showAlert('Journal line added successfully', 'success');
            } else if (lineModalMode === 'edit') {
                await journalLineApi.update(selectedLine.id, formData);
                showAlert('Journal line updated successfully', 'success');
            }
            await fetchEntries();
            handleCloseLineModal();
        } catch (error) {
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleShowPostModal = (entry) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to post entries', 'warning');
            return;
        }
        setEntryToPost(entry);
        setShowPostModal(true);
    };

    const handleClosePostModal = () => {
        setShowPostModal(false);
        setEntryToPost(null);
    };

    const handleConfirmPost = async () => {
        try {
            setSubmitting(true);
            await journalEntryApi.post(entryToPost.id);
            showAlert('Journal entry posted successfully', 'success');
            await fetchEntries();
            handleClosePostModal();
        } catch (error) {
            showAlert(`Failed to post entry: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Reverse Entry handler
    const handleShowReverseModal = (entry) => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to reverse entries', 'warning');
            return;
        }
        setEntryToReverse(entry);
        setReverseDate(new Date().toISOString().split('T')[0]);
        setShowReverseModal(true);
    };

    const handleCloseReverseModal = () => {
        setShowReverseModal(false);
        setEntryToReverse(null);
        setReverseDate('');
    };

    const handleConfirmReverse = async () => {
        if (!reverseDate) {
            showAlert('Please select a reversal date', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            await journalEntryApi.reverse(entryToReverse.id, { reversal_date: reverseDate });
            showAlert('Journal entry reversed successfully', 'success');
            await fetchEntries();
            handleCloseReverseModal();
        } catch (error) {
            showAlert(`Failed to reverse entry: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Handlers
    const handleShowDeleteModal = (type, target) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete', 'warning');
            return;
        }
        setDeleteType(type);
        setDeleteTarget(target);
        setShowDeleteModal(true);
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setDeleteTarget(null);
        setDeleteType('entry');
    };

    const handleConfirmDelete = async () => {
        try {
            setSubmitting(true);
            if (deleteType === 'entry') {
                await journalEntryApi.delete(deleteTarget.id);
                showAlert('Journal entry deleted successfully', 'success');
            } else if (deleteType === 'line') {
                await journalLineApi.delete(deleteTarget.id);
                showAlert('Journal line deleted successfully', 'success');
            }
            await fetchEntries();
            handleCloseDeleteModal();
        } catch (error) {
            showAlert(`Failed to delete: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Post Entry
    const handlePostEntry = async (entry) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to post journal entries', 'warning');
            return;
        }

        if (!window.confirm(`Are you sure you want to post entry ${entry.doc_no}? This action cannot be undone.`)) {
            return;
        }

        try {
            setSubmitting(true);
            await journalEntryApi.post(entry.id);
            showAlert('Journal entry posted successfully', 'success');
            await fetchEntries();
        } catch (error) {
            showAlert(`Failed to post entry: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Reverse Entry
    const handleReverseEntry = async (entry) => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to reverse journal entries', 'warning');
            return;
        }

        const reversalDate = window.prompt('Enter reversal date (YYYY-MM-DD):', new Date().toISOString().split('T')[0]);
        if (!reversalDate) return;

        const reason = window.prompt('Enter reason for reversal (optional):');

        try {
            setSubmitting(true);
            await journalEntryApi.reverse(entry.id, {
                reversal_date: reversalDate,
                reason: reason || undefined
            });
            showAlert('Journal entry reversed successfully', 'success');
            await fetchEntries();
        } catch (error) {
            showAlert(`Failed to reverse entry: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusBadge = (status) => {
        const badges = {
            'DRAFT': <Badge bg="secondary">Draft</Badge>,
            'POSTED': <Badge bg="success">Posted</Badge>,
            'REVERSED': <Badge bg="danger">Reversed</Badge>
        };
        return badges[status] || <Badge bg="info">{status}</Badge>;
    };

    const calculateTotals = (lines) => {
        const debit = lines.reduce((sum, line) => sum + parseFloat(line.debit || 0), 0);
        const credit = lines.reduce((sum, line) => sum + parseFloat(line.credit || 0), 0);
        return { debit, credit };
    };

    if (loading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading journal entries...</p>
            </div>
        );
    }

    return (
        <>
            {/* Filters and Actions */}
            <div className="p-3 border-bottom">
                <Row className="g-3 align-items-center">
                    <Col md={3}>
                        <Form.Group>
                            <Form.Label className="mb-1">Company</Form.Label>
                            <Form.Select
                                value={selectedCompany}
                                onChange={(e) => setSelectedCompany(e.target.value)}
                            >
                                <option value="">Select Company</option>
                                {companies.map(company => (
                                    <option key={company.id} value={company.id}>
                                        {company.company_short_name}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    </Col>
                    <Col md={3}>
                        <Form.Group>
                            <Form.Label className="mb-1">Journal</Form.Label>
                            <Form.Select
                                value={selectedJournal}
                                onChange={(e) => setSelectedJournal(e.target.value)}
                                disabled={!selectedCompany}
                            >
                                <option value="">Select Journal</option>
                                {journals.map(journal => (
                                    <option key={journal.id} value={journal.id}>
                                        {journal.code} - {journal.name}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    </Col>
                    <Col md={3}>
                        <Form.Group>
                            <Form.Select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                            >
                                <option value="">All Status</option>
                                <option value="DRAFT">Draft</option>
                                <option value="POSTED">Posted</option>
                                <option value="REVERSED">Reversed</option>
                            </Form.Select>
                        </Form.Group>
                    </Col>
                    <Col md={5}>
                        <Form.Group>
                            <InputGroup>
                                <InputGroup.Text>
                                    <IconifyIcon icon="solar:magnifer-broken" />
                                </InputGroup.Text>
                                <Form.Control
                                    type="text"
                                    placeholder="Search by doc no, reference, or journal..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </InputGroup>
                        </Form.Group>
                    </Col>
                    <Col md={4} className="text-end">
                        {uiPermissions.canCreate && (
                            <Button
                                variant="primary"
                                onClick={() => handleShowEntryModal('create')}
                                disabled={submitting}
                            >
                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                Add Journal Entry
                            </Button>
                        )}
                    </Col>
                </Row>
            </div>

            {/* Journal Entry Table */}
            {filteredEntries.length === 0 ? (
                <div className="text-center py-5">
                    <IconifyIcon icon="solar:document-add-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">No Journal Entries Found</h5>
                    <p className="text-muted">
                        {entries.length === 0
                            ? 'No journal entries have been created yet.'
                            : 'No entries match your search criteria.'
                        }
                    </p>
                    {uiPermissions.canCreate && entries.length === 0 && (
                        <Button variant="primary" onClick={() => handleShowEntryModal('create')}>
                            <IconifyIcon icon="solar:plus-broken" className="me-1" />
                            Add First Entry
                        </Button>
                    )}
                </div>
            ) : (
                <div className="table-responsive">
                    <Table className="align-middle text-nowrap mb-0">
                        <thead className="bg-light-subtle">
                            <tr>
                                <th style={{ width: '50px' }}></th>
                                <th>#</th>
                                <th>Doc No</th>
                                <th>Date</th>
                                <th>Journal</th>
                                <th>Reference</th>
                                <th>Status</th>
                                <th>Currency</th>
                                <th style={{ width: '150px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredEntries.map((entry, idx) => (
                                <>
                                    <tr key={entry.id} className="table-row">
                                        <td>
                                            <Button
                                                variant="link"
                                                size="sm"
                                                onClick={() => toggleRow(entry.id)}
                                                className="p-0"
                                            >
                                                <IconifyIcon
                                                    icon={expandedRows.has(entry.id)
                                                        ? "solar:alt-arrow-down-bold"
                                                        : "solar:alt-arrow-right-bold"
                                                    }
                                                />
                                            </Button>
                                        </td>
                                        <td>{idx + 1}</td>
                                        <td>
                                            <Badge bg="primary">{entry.doc_no || 'DRAFT'}</Badge>
                                        </td>
                                        <td>{formatDate(entry.date)}</td>
                                        <td>
                                            <small className="text-muted">
                                                {entry.journal_code} - {entry.journal_name}
                                            </small>
                                        </td>
                                        <td>{entry.reference || '-'}</td>
                                        <td>{getStatusBadge(entry.status)}</td>
                                        <td>
                                            <small className="text-muted">{entry.currency_code}</small>
                                        </td>
                                        <td>
                                            <div className="d-flex gap-1">
                                                <Button
                                                    variant="soft-info"
                                                    size="sm"
                                                    onClick={() => handleShowEntryModal('view', entry)}
                                                    title="View Details"
                                                >
                                                    <IconifyIcon icon="solar:eye-broken" />
                                                </Button>
                                                {uiPermissions.canUpdate && entry.status === 'DRAFT' && (
                                                    <>
                                                        <Button
                                                            variant="soft-primary"
                                                            size="sm"
                                                            onClick={() => handleShowEntryModal('edit', entry)}
                                                            disabled={submitting}
                                                            title="Edit Entry"
                                                        >
                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                        </Button>
                                                        <Button
                                                            variant="soft-success"
                                                            size="sm"
                                                            onClick={() => handleShowPostModal(entry)}
                                                            disabled={submitting}
                                                            title="Post Entry"
                                                        >
                                                            <IconifyIcon icon="solar:check-circle-broken" />
                                                        </Button>
                                                    </>
                                                )}
                                                {uiPermissions.canCreate && entry.status === 'POSTED' && (
                                                    <Button
                                                        variant="soft-warning"
                                                        size="sm"
                                                        onClick={() => handleShowReverseModal(entry)}
                                                        disabled={submitting}
                                                        title="Reverse Entry"
                                                    >
                                                        <IconifyIcon icon="solar:refresh-broken" />
                                                    </Button>
                                                )}
                                                {uiPermissions.canDelete && entry.status === 'DRAFT' && (
                                                    <Button
                                                        variant="soft-danger"
                                                        size="sm"
                                                        onClick={() => handleShowDeleteModal('entry', entry)}
                                                        disabled={submitting}
                                                        title="Delete Entry"
                                                    >
                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                    </Button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                    {expandedRows.has(entry.id) && (
                                        <tr>
                                            <td colSpan="9" className="p-0">
                                                <Card className="m-2 border">
                                                    <Card.Header className="bg-light py-2">
                                                        <div className="d-flex justify-content-between align-items-center">
                                                            <strong>Journal Lines</strong>
                                                            {entry.status === 'DRAFT' && uiPermissions.canCreate && (
                                                                <Button
                                                                    variant="success"
                                                                    size="sm"
                                                                    onClick={() => handleShowLineModal('create', entry)}
                                                                >
                                                                    <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                                                    Add Line
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </Card.Header>
                                                    <Card.Body className="p-0">
                                                        {entry.lines && entry.lines.length > 0 ? (
                                                            <Table size="sm" className="mb-0">
                                                                <thead className="bg-light-subtle">
                                                                    <tr>
                                                                        <th>Line</th>
                                                                        <th>Account</th>
                                                                        <th>Description</th>
                                                                        <th>Debit</th>
                                                                        <th>Credit</th>
                                                                        <th>Actions</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {entry.lines.map((line) => (
                                                                        <tr key={line.id}>
                                                                            <td>{line.line_no}</td>
                                                                            <td>
                                                                                <small>
                                                                                    {line.account_code} - {line.account_name}
                                                                                </small>
                                                                            </td>
                                                                            <td>{line.description}</td>
                                                                            <td className="text-end">
                                                                                {parseFloat(line.debit).toFixed(2)}
                                                                            </td>
                                                                            <td className="text-end">
                                                                                {parseFloat(line.credit).toFixed(2)}
                                                                            </td>
                                                                            <td>
                                                                                {entry.status === 'DRAFT' && (
                                                                                    <div className="d-flex gap-1">
                                                                                        {uiPermissions.canUpdate && (
                                                                                            <Button
                                                                                                variant="soft-primary"
                                                                                                size="sm"
                                                                                                onClick={() => handleShowLineModal('edit', entry, line)}
                                                                                            >
                                                                                                <IconifyIcon icon="solar:pen-2-broken" />
                                                                                            </Button>
                                                                                        )}
                                                                                        {uiPermissions.canDelete && (
                                                                                            <Button
                                                                                                variant="soft-danger"
                                                                                                size="sm"
                                                                                                onClick={() => handleShowDeleteModal('line', line)}
                                                                                            >
                                                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                                                            </Button>
                                                                                        )}
                                                                                    </div>
                                                                                )}
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                    <tr className="table-active">
                                                                        <td colSpan="3" className="text-end">
                                                                            <strong>Total:</strong>
                                                                        </td>
                                                                        <td className="text-end">
                                                                            <strong>
                                                                                {calculateTotals(entry.lines).debit.toFixed(2)}
                                                                            </strong>
                                                                        </td>
                                                                        <td className="text-end">
                                                                            <strong>
                                                                                {calculateTotals(entry.lines).credit.toFixed(2)}
                                                                            </strong>
                                                                        </td>
                                                                        <td></td>
                                                                    </tr>
                                                                </tbody>
                                                            </Table>
                                                        ) : (
                                                            <div className="text-center py-3 text-muted">
                                                                No lines added yet
                                                            </div>
                                                        )}
                                                    </Card.Body>
                                                </Card>
                                            </td>
                                        </tr>
                                    )}
                                </>
                            ))}
                        </tbody>
                    </Table>
                </div>
            )}

            {/* Footer */}
            <div className="p-3 border-top">
                <span className="text-muted">
                    Showing {filteredEntries.length} of {entries.length} journal entries
                </span>
            </div>

            {/* Entry Modal */}
            <JournalEntryModal
                show={showModal}
                mode={modalMode}
                entry={selectedEntry}
                onHide={handleCloseModal}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
                uiPermissions={uiPermissions}
                preselectedJournal={selectedJournal}
                preselectedCompany={selectedCompany}
                journals={journals}
            />

            {/* Line Modal */}
            <JournalLineModal
                show={showLineModal}
                mode={lineModalMode}
                line={selectedLine}
                entry={currentEntry}
                onHide={handleCloseLineModal}
                onSave={handleSaveLine}
                submitting={submitting}
                error={modalError}
            />

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                show={showDeleteModal}
                onHide={handleCloseDeleteModal}
                onConfirm={handleConfirmDelete}
                title={`Delete Journal ${deleteType === 'entry' ? 'Entry' : 'Line'}`}
                message={`Are you sure you want to delete this journal ${deleteType}?`}
                itemName={deleteTarget
                    ? (deleteType === 'entry'
                        ? `${deleteTarget.doc_no || 'DRAFT'} - ${deleteTarget.reference || 'No reference'}`
                        : `Line ${deleteTarget.line_no}`)
                    : ''
                }
                submitting={submitting}
            />


            {/* Post Confirmation Modal */}
            <DeleteConfirmModal
                show={showPostModal}
                onHide={handleClosePostModal}
                onConfirm={handleConfirmPost}
                title="Post Journal Entry"
                message="Are you sure you want to post this journal entry? Once posted, it cannot be edited."
                itemName={entryToPost ? `${entryToPost.doc_no || 'DRAFT'} - ${entryToPost.narration || 'No description'}` : ''}
                submitting={submitting}
            />

            {/* Reverse Confirmation Modal */}
            <Modal show={showReverseModal} onHide={handleCloseReverseModal} centered>
                <Modal.Header closeButton className="border-0 pb-0">
                    <Modal.Title className="text-warning">
                        <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                        Reverse Journal Entry
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body className="pt-2">
                    <p className="mb-2">
                        Are you sure you want to reverse this journal entry? This will create a reversing entry.
                    </p>
                    {entryToReverse && (
                        <div className="bg-light p-3 rounded mb-3">
                            <strong>{entryToReverse.doc_no || 'DRAFT'}</strong>
                            <br />
                            <small className="text-muted">{entryToReverse.narration || 'No description'}</small>
                        </div>
                    )}

                    <Form.Group className="mb-3">
                        <Form.Label>
                            Reversal Date <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="date"
                            value={reverseDate}
                            onChange={(e) => setReverseDate(e.target.value)}
                            required
                        />
                        <Form.Text className="text-muted">
                            The date for the reversing entry
                        </Form.Text>
                    </Form.Group>

                    <p className="text-muted mb-0">
                        <small>This action will create a new reversing entry.</small>
                    </p>
                </Modal.Body>
                <Modal.Footer className="border-0">
                    <Button
                        variant="secondary"
                        onClick={handleCloseReverseModal}
                        disabled={submitting}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="warning"
                        onClick={handleConfirmReverse}
                        disabled={submitting || !reverseDate}
                    >
                        {submitting ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" />
                                Reversing...
                            </>
                        ) : (
                            <>
                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                Reverse Entry
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default JournalEntryTab;