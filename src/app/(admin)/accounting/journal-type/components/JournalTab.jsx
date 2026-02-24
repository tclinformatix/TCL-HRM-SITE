import { useState, useEffect, useMemo } from 'react';
import { Button, Table, Spinner, Alert } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { journalApi, utilsApi } from '../utils/journalApi';
import JournalModal from '../modals/JournalModal';
import DeleteConfirmModal from '../modals/DeleteConfirmModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';

const JournalTab = ({ uiPermissions, showAlert }) => {
    const [journals, setJournals] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Utils data (fetched once)
    const [companies, setCompanies] = useState([]);
    const [selectedCompany, setSelectedComapany] = useState();
    const [journalCategories, setJournalCategories] = useState([]);
    const [utilsLoading, setUtilsLoading] = useState(false);

    // Modal states
    const [showJournalModal, setShowJournalModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
    const [selectedJournal, setSelectedJournal] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [modalError, setModalError] = useState('');

    // Delete modal states
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [journalToDelete, setJournalToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    //History modal states
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);

    // Fetch utils and journals on component mount
    useEffect(() => {
        fetchUtils();
    }, []);

    const fetchUtils = async () => {
        setUtilsLoading(true);
        try {
            const data = await utilsApi.getJournalUtils();
            setCompanies(data.companies || []);
            setJournalCategories(data.journal_categories || ['General', 'Sales', 'Purchase', 'Cash', 'Bank', 'Payroll']);
        } catch (err) {
            console.error('Error fetching utils:', err);
        } finally {
            setUtilsLoading(false);
        }
    };

    const fetchJournals = async (companyId) => {
        setLoading(true);
        setError('');
        try {
            let data = [];
            if(companyId) data = await journalApi.getAll(companyId);
            setJournals(data);
        } catch (err) {
            setError(err.message || 'Failed to fetch journals');
            showAlert(err.message || 'Failed to fetch journals', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchHistory = async (id = null) => {
        return (id) ? 
            await journalApi.getHistory(id) :
            await journalApi.getHistory();
    }

    const handleCreateJournal = () => {
        setModalMode('create');
        setSelectedJournal(null);
        setModalError('');
        setShowJournalModal(true);
    };

    // Hnadle History Modal
    const handleShowHistoryModal = ()=>{
        if(!uiPermissions.canAuditView){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setShowHistoryModal(true);
    }

    const handleShowRecordHistoryModal = (journal = null) => {
        if(!uiPermissions.canAuditView){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setSelectedJournal(journal);
        setModalError('');
        setShowRecordHistoryModal(true);
    }

    const handleEditJournal = (journal) => {
        setModalMode('edit');
        setSelectedJournal(journal);
        setModalError('');
        setShowJournalModal(true);
    };

    const handleViewJournal = (journal) => {
        setModalMode('view');
        setSelectedJournal(journal);
        setModalError('');
        setShowJournalModal(true);
    };

    const handleSaveJournal = async (data) => {
        setSubmitting(true);
        setModalError('');
        try {
            if (modalMode === 'create') {
                await journalApi.create(data);
                showAlert('Journal created successfully', 'success');
            } else if (modalMode === 'edit') {
                await journalApi.update(selectedJournal.id, data);
                showAlert('Journal updated successfully', 'success');
            }
            setShowJournalModal(false);
            if(selectedCompany) fetchJournals(selectedCompany);
        } catch (err) {
            setModalError(err.message || 'Failed to save journal');
        } finally {
            setSubmitting(false);
        }
    };

    const handleCompanySelection = async (id) => {
        setSelectedComapany(id);
        await fetchJournals(id);
    }

    const handleDeleteClick = (journal) => {
        setJournalToDelete(journal);
        setDeleteError('');
        setShowDeleteModal(true);
    };

    const handleDeleteConfirm = async () => {
        if (!journalToDelete) return;

        setDeleting(true);
        setDeleteError('');
        try {
            await journalApi.delete(journalToDelete.id);
            showAlert('Journal deleted successfully', 'success');
            setShowDeleteModal(false);
            setJournalToDelete(null);
            if(selectedCompany) fetchJournals(selectedCompany);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete journal');
        } finally {
            setDeleting(false);
        }
    };

    const companyOptions = useMemo(()=>(companies.map(comp => ({value: comp.id, label: comp.company_name}))), [companies]);

    if (loading && journals.length === 0) {
        return (
            <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-2">Loading journals...</p>
            </div>
        );
    }


    return (
        <>
            <div className="p-3">
                {/* Header */}
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <div style={{ minWidth: "250px" }}>
                        <h5 className="mb-2">Journal Types</h5>
                        <UniversalSearchableDropdown 
                            required
                            options={companyOptions}
                            value={selectedCompany || ""}
                            onChange={(e) => handleCompanySelection(e.target.value)}
                            placeholder="Select Company…"
                            showIcon={false}
                        />
                    </div>
                    <div className='d-flex gap-2'>
                        {uiPermissions.canCreate && (
                            <Button variant="primary" size="sm" onClick={handleCreateJournal}>
                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                Create Journal
                            </Button>
                        )}
                        {uiPermissions.canAuditView && (
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={handleShowHistoryModal}
                                disabled={submitting}
                            >
                                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                                History
                            </Button>
                        )}
                    </div>
                </div>

                {/* Error Alert */}
                {error && (
                    <Alert variant="danger" dismissible onClose={() => setError('')}>
                        {error}
                    </Alert>
                )}

                {/* Journals Table */}
                <div className="table-responsive">
                    <Table hover className="mb-0">
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Name</th>
                                <th>Type</th>
                                <th>Company</th>
                                <th>Currency</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {journals.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="text-center py-4 text-muted">
                                        {selectedCompany ? 
                                            "No Types found for the selected company. Create the first one. " :
                                            "Select Company to load Types." 
                                        }
                                    </td>
                                </tr>
                            ) : (
                                journals.map(journal => (
                                    <tr key={journal.id}>
                                        <td>{journal.code}</td>
                                        <td>{journal.name}</td>
                                        <td>
                                            <span className="badge bg-primary-subtle text-primary">
                                                {journal.category}
                                            </span>
                                        </td>
                                        <td>{journal.company_name}</td>
                                        <td>{journal.default_currency_name}</td>
                                        <td className="text-end">
                                            <div className="d-flex gap-1">
                                                <Button
                                                    variant="soft-primary"
                                                    onClick={() => handleViewJournal(journal)}
                                                    title="View"
                                                >
                                                    <IconifyIcon icon="solar:eye-broken" />
                                                </Button>
                                                {uiPermissions.canUpdate && (
                                                    <Button
                                                        variant="soft-warning"
                                                        onClick={() => handleEditJournal(journal)}
                                                        title="Edit"
                                                    >
                                                        <IconifyIcon icon="solar:pen-2-broken" />
                                                    </Button>
                                                )}
                                                {uiPermissions.canDelete && (
                                                    <Button
                                                        variant="soft-danger"
                                                        onClick={() => handleDeleteClick(journal)}
                                                        title="Delete"
                                                    >
                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                    </Button>
                                                )}
                                                {uiPermissions.canAuditView && (
                                                    <Button
                                                        variant='soft-secondary'
                                                        onClick={()=>handleShowRecordHistoryModal(journal)}
                                                        disabled={submitting}
                                                        title="View Edit Hostory"
                                                    >
                                                        <IconifyIcon icon="solar:history-broken" />
                                                    </Button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </Table>
                </div>
            </div>

            {/* Journal Modal */}
            <JournalModal
                show={showJournalModal}
                mode={modalMode}
                journal={selectedJournal}
                onHide={() => setShowJournalModal(false)}
                onSave={handleSaveJournal}
                submitting={submitting}
                error={modalError}
                companies={companies}
                journalCategories={journalCategories}
                utilsLoading={utilsLoading}
            />

            {/* Delete Confirmation Modal */}
            <DeleteConfirmModal
                show={showDeleteModal}
                onHide={() => {
                    setShowDeleteModal(false);
                    setJournalToDelete(null);
                    setDeleteError('');
                }}
                onConfirm={handleDeleteConfirm}
                title="Delete Journal"
                message="Are you sure you want to delete this journal?"
                itemName={journalToDelete?.name}
                submitting={deleting}
                error={deleteError}
            />

            {/* History View Modal*/}
            <HistoryViewModal
                show={showHistoryModal}
                fetchData = {fetchHistory}
                onHide={() => setShowHistoryModal(false)}
            />

            <RecordHistoryModal
                show={showRecordHistoryModal}
                fetchData = {() => fetchHistory(selectedJournal.id)}
                onHide={() => {
                    setShowRecordHistoryModal(false);
                    setSelectedJournal(null);
                }}
                modelName="Currency Configuration"
            />
        </>
    );
};

export default JournalTab;