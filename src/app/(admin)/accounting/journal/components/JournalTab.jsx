import { useState, useEffect } from 'react';
import {
    Button, Table, Spinner, InputGroup, Form, Col, Row, Badge
} from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { journalApi } from '../utils/journalApi';
import JournalModal from '../modals/JournalModal';
import DeleteConfirmModal from '../modals/DeleteConfirmModal';
import { ERP_BASE_URL } from '@/components/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import formatDate from '@/utils/formatDate';

const JournalTab = ({ uiPermissions, showAlert }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [journals, setJournals] = useState([]);
    const [filteredJournals, setFilteredJournals] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [modalError, setModalError] = useState('');

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedJournal, setSelectedJournal] = useState(null);

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [journalToDelete, setJournalToDelete] = useState(null);

    const [companies, setCompanies] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState('');

    // Fetch journals
    const fetchJournals = async (companyId = selectedCompany) => {
        if (!companyId) {
            setJournals([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const data = await journalApi.getAll();
            // Filter journals by company
            const filtered = data.filter(j => j.company === companyId);
            setJournals(filtered);
        } catch (error) {
            showAlert(`Failed to load journals: ${error.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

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
                // Auto-select first company if available
                if (data.companies?.length > 0) {
                    setSelectedCompany(data.companies[0].id);
                }
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
    };

    useEffect(() => {
        if (uiPermissions.canView) {
            fetchCompanies();
        }
    }, [uiPermissions.canView]);

    useEffect(() => {
        if (selectedCompany) {
            fetchJournals(selectedCompany);
        }
    }, [selectedCompany]);

    // Filter journals based on search
    useEffect(() => {
        let filtered = journals;

        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(journal =>
                journal.code?.toLowerCase().includes(searchLower) ||
                journal.name?.toLowerCase().includes(searchLower) ||
                journal.type?.toLowerCase().includes(searchLower)
            );
        }

        setFilteredJournals(filtered);
    }, [journals, searchTerm]);

    // Modal Handlers
    const handleShowModal = (mode, journal = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create journals', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update journals', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedJournal(journal);
        setModalError('');
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedJournal(null);
        setModalMode('create');
        setModalError('');
    };

    const handleSave = async (formData) => {
        try {
            setSubmitting(true);
            setModalError('');

            if (modalMode === 'create') {
                await journalApi.create(formData);
                showAlert('Journal created successfully', 'success');
            } else if (modalMode === 'edit') {
                await journalApi.update(selectedJournal.id, formData);
                showAlert('Journal updated successfully', 'success');
            }
            await fetchJournals();
            handleCloseModal();
        } catch (error) {
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Modal Handlers
    const handleShowDeleteModal = (journal) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete journals', 'warning');
            return;
        }
        setJournalToDelete(journal);
        setShowDeleteModal(true);
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setJournalToDelete(null);
    };

    const handleConfirmDelete = async () => {
        try {
            setSubmitting(true);
            await journalApi.delete(journalToDelete.id);
            showAlert('Journal deleted successfully', 'success');
            await fetchJournals();
            handleCloseDeleteModal();
        } catch (error) {
            showAlert(`Failed to delete journal: ${error.message}`, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading journals...</p>
            </div>
        );
    }

    return (
        <>
            {/* Filters and Actions */}
            <div className="p-3 border-bottom">
                <Row className="g-3 align-items-center">
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="mb-1">Company</Form.Label>
                            <Form.Select
                                value={selectedCompany}
                                onChange={(e) => setSelectedCompany(e.target.value)}
                            >
                                <option value="">Select Company</option>
                                {companies.map(company => (
                                    <option key={company.id} value={company.id}>
                                        {company.company_short_name} - {company.company_name}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    </Col>
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="mb-1">Search</Form.Label>
                            <InputGroup>
                                <InputGroup.Text>
                                    <IconifyIcon icon="solar:magnifer-broken" />
                                </InputGroup.Text>
                                <Form.Control
                                    type="text"
                                    placeholder="Search by code, name, or type..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </InputGroup>
                        </Form.Group>
                    </Col>
                    <Col md={4} className="text-end" style={{ marginTop: '28px' }}>
                        {uiPermissions.canCreate && selectedCompany && (
                            <Button
                                variant="primary"
                                onClick={() => handleShowModal('create')}
                                disabled={submitting}
                            >
                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                Add Journal
                            </Button>
                        )}
                    </Col>
                </Row>
            </div>

            {/* Journal Table */}
            {filteredJournals.length === 0 ? (
                <div className="text-center py-5">
                    <IconifyIcon icon="solar:book-broken" className="fs-48 text-muted mb-3" />
                    <h5 className="text-muted">No Journals Found</h5>
                    <p className="text-muted">
                        {journals.length === 0
                            ? 'No journals have been configured yet.'
                            : 'No journals match your search criteria.'
                        }
                    </p>
                    {uiPermissions.canCreate && journals.length === 0 && (
                        <Button variant="primary" onClick={() => handleShowModal('create')}>
                            <IconifyIcon icon="solar:plus-broken" className="me-1" />
                            Add First Journal
                        </Button>
                    )}
                </div>
            ) : (
                <div className="table-responsive">
                    <Table className="align-middle text-nowrap table-hover mb-0">
                        <thead className="bg-light-subtle">
                            <tr>
                                <th>#</th>
                                <th>Code</th>
                                <th>Name</th>
                                <th>Type</th>
                                <th>Currency</th>
                                <th>Prefix</th>
                                <th style={{ width: '120px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredJournals.map((journal, idx) => (
                                <tr key={journal.id}>
                                    <td>{idx + 1}</td>
                                    <td>
                                        <Badge bg="primary">{journal.code}</Badge>
                                    </td>
                                    <td><strong>{journal.name}</strong></td>
                                    <td>
                                        <Badge bg="info">{journal.type}</Badge>
                                    </td>
                                    <td>
                                        <small className="text-muted">
                                            {journal.default_currency_code || 'N/A'}
                                        </small>
                                    </td>
                                    <td>
                                        <code>{journal.sequence_prefix || 'AUTO'}</code>
                                    </td>
                                    <td>
                                        <div className="d-flex gap-1">
                                            <Button
                                                variant="soft-info"
                                                size="sm"
                                                onClick={() => handleShowModal('view', journal)}
                                                title="View Details"
                                            >
                                                <IconifyIcon icon="solar:eye-broken" />
                                            </Button>
                                            {uiPermissions.canUpdate && (
                                                <Button
                                                    variant="soft-primary"
                                                    size="sm"
                                                    onClick={() => handleShowModal('edit', journal)}
                                                    disabled={submitting}
                                                    title="Edit Journal"
                                                >
                                                    <IconifyIcon icon="solar:pen-2-broken" />
                                                </Button>
                                            )}
                                            {uiPermissions.canDelete && (
                                                <Button
                                                    variant="soft-danger"
                                                    size="sm"
                                                    onClick={() => handleShowDeleteModal(journal)}
                                                    disabled={submitting}
                                                    title="Delete Journal"
                                                >
                                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                </Button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                </div>
            )}

            {/* Footer */}
            <div className="p-3 border-top">
                <span className="text-muted">
                    Showing {filteredJournals.length} of {journals.length} journals
                </span>
            </div>

            {/* Journal Modal */}
            <JournalModal
                show={showModal}
                mode={modalMode}
                journal={selectedJournal}
                onHide={handleCloseModal}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
                uiPermissions={uiPermissions}
                preselectedCompany={selectedCompany}
            />

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                show={showDeleteModal}
                onHide={handleCloseDeleteModal}
                onConfirm={handleConfirmDelete}
                title="Delete Journal"
                message="Are you sure you want to delete this journal? This action cannot be undone."
                itemName={journalToDelete ? `${journalToDelete.code} - ${journalToDelete.name}` : ''}
                submitting={submitting}
            />
        </>
    );
};

export default JournalTab;