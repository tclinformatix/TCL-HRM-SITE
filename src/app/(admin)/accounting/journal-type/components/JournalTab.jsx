import { useState, useEffect, useMemo, useCallback } from 'react';
import { Button, Table, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { journalApi, utilsApi } from '../utils/journalApi';
import JournalModal from '../modals/JournalModal';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import LoadingComponent from '@/components/LoadingComponent';

// ─── Local hook: stable modal open/close refs ─────────────────────────────────
const useModal = () => {
    const [open, setOpen] = useState(false);
    const show = useCallback(() => setOpen(true),  []);
    const hide = useCallback(() => setOpen(false), []);
    return { open, show, hide };
};

// ─── Main Component ───────────────────────────────────────────────────────────
const JournalTab = ({ uiPermissions, showAlert }) => {

    // ── Data ──────────────────────────────────────────────────────────────────
    const [journals,          setJournals]          = useState([]);
    const [companies,         setCompanies]         = useState([]);
    const [journalCategories, setJournalCategories] = useState([]);
    const [selectedCompany,   setSelectedCompany]   = useState('');   // fixed typo: setSelectedComapany

    // ── Loading ───────────────────────────────────────────────────────────────
    const [loading,      setLoading]      = useState(false);
    const [utilsLoading, setUtilsLoading] = useState(false);
    const [submitting,   setSubmitting]   = useState(false);
    const [deleting,     setDeleting]     = useState(false);

    // ── Selected row + modal mode ─────────────────────────────────────────────
    const [selectedJournal, setSelectedJournal] = useState(null);
    const [modalMode,       setModalMode]       = useState('create');
    const [modalError,      setModalError]      = useState('');
    const [deleteError,     setDeleteError]     = useState('');

    // ── Modals (stable refs — no re-render on open/close) ─────────────────────
    const journalModal  = useModal();
    const deleteModal   = useModal();
    const historyModal  = useModal();
    const recordHistory = useModal();

    // ── Initial load ──────────────────────────────────────────────────────────
    useEffect(() => { fetchUtils(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ─── API ──────────────────────────────────────────────────────────────────

    const fetchUtils = async () => {
        setUtilsLoading(true);
        try {
            const data = await utilsApi.getJournalUtils();
            setCompanies(data.companies || []);
            setJournalCategories(data.journal_categories || ['General', 'Sales', 'Purchase', 'Cash', 'Bank', 'Payroll']);
        } catch (err) {
            showAlert(err.message || 'Failed to load filter options', 'danger');
        } finally {
            setUtilsLoading(false);
        }
    };

    const fetchJournals = useCallback(async (companyId) => {
        if (!companyId) return;
        setLoading(true);
        try {
            const data = await journalApi.getAll(companyId);
            setJournals(data);
        } catch (err) {
            showAlert(err.message || 'Failed to fetch journals', 'danger');
        } finally {
            setLoading(false);
        }
    }, [showAlert]);

    // ─── Handlers ─────────────────────────────────────────────────────────────

    const handleCompanySelection = useCallback(async (id) => {
        setSelectedCompany(id);
        setJournals([]);
        await fetchJournals(id);
    }, [fetchJournals]);

    // Open modal helpers — consolidated into one function per pattern
    const openJournalModal = useCallback((mode, journal = null) => {
        setModalMode(mode);
        setSelectedJournal(journal);
        setModalError('');
        journalModal.show();
    }, [journalModal]);

    const handleSaveJournal = useCallback(async (data) => {
        setSubmitting(true);
        setModalError('');
        try {
            if (modalMode === 'create') {
                await journalApi.create(data);
                showAlert('Journal created successfully', 'success');
            } else {
                await journalApi.update(selectedJournal.id, data);
                showAlert('Journal updated successfully', 'success');
            }
            journalModal.hide();
            fetchJournals(selectedCompany);
        } catch (err) {
            setModalError(err.message || 'Failed to save journal');
        } finally {
            setSubmitting(false);
        }
    }, [modalMode, selectedJournal, selectedCompany, journalModal, fetchJournals, showAlert]);

    const handleDeleteClick = useCallback((journal) => {
        setSelectedJournal(journal);
        setDeleteError('');
        deleteModal.show();
    }, [deleteModal]);

    const handleDeleteConfirm = useCallback(async () => {
        if (!selectedJournal) return;
        setDeleting(true);
        setDeleteError('');
        try {
            await journalApi.delete(selectedJournal.id);
            showAlert('Journal deleted successfully', 'success');
            deleteModal.hide();
            setSelectedJournal(null);
            fetchJournals(selectedCompany);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete journal');
        } finally {
            setDeleting(false);
        }
    }, [selectedJournal, selectedCompany, deleteModal, fetchJournals, showAlert]);

    const handleShowRecordHistory = useCallback((journal) => {
        setSelectedJournal(journal);
        recordHistory.show();
    }, [recordHistory]);

    // ─── Derived ──────────────────────────────────────────────────────────────

    const companyOptions = useMemo(
        () => companies.map(c => ({ value: c.id, label: c.company_name })),
        [companies]
    );

    // ─── Guards ───────────────────────────────────────────────────────────────

    if (utilsLoading) {
        return <LoadingComponent subName="Accounting" title="Journal Types" message="Loading..." />;
    }

    // ─── Render ───────────────────────────────────────────────────────────────
    return (
        <>
            <div className="p-3">

                {/* ── Header ──────────────────────────────────────────── */}
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <div style={{ minWidth: 250 }}>
                        <h5 className="mb-2">Journal Types</h5>
                        <UniversalSearchableDropdown
                            required
                            options={companyOptions}
                            value={selectedCompany}
                            onChange={e => handleCompanySelection(e.target.value)}
                            placeholder="Select Company…"
                            showIcon={false}
                        />
                    </div>
                    <div className="d-flex gap-2">
                        {uiPermissions.canCreate && (
                            <Button variant="primary" size="sm" onClick={() => openJournalModal('create')} disabled={!selectedCompany}>
                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                Create Journal
                            </Button>
                        )}
                        {uiPermissions.canAuditViewModel && (
                            <Button variant="secondary" size="sm" onClick={historyModal.show}>
                                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                                History
                            </Button>
                        )}
                    </div>
                </div>

                {/* ── Table ───────────────────────────────────────────── */}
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
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className="text-center py-4 text-muted">
                                        Loading…
                                    </td>
                                </tr>
                            ) : journals.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="text-center py-4 text-muted">
                                        {selectedCompany
                                            ? 'No types found for this company. Create the first one.'
                                            : 'Select a company to load journal types.'}
                                    </td>
                                </tr>
                            ) : (
                                journals.map(journal => (
                                    <tr key={journal.id}>
                                        <td>{journal.code}</td>
                                        <td>{journal.name}</td>
                                        <td>
                                            <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                                                {journal.category}
                                            </Badge>
                                        </td>
                                        <td>{journal.company_name}</td>
                                        <td>{journal.default_currency_name}</td>
                                        <td>
                                            <div className="d-flex gap-1">
                                                <Button variant="soft-primary" size="sm" title="View"
                                                    onClick={() => openJournalModal('view', journal)}>
                                                    <IconifyIcon icon="solar:eye-broken" />
                                                </Button>
                                                {uiPermissions.canUpdate && (
                                                    <Button variant="soft-warning" size="sm" title="Edit"
                                                        onClick={() => openJournalModal('edit', journal)}>
                                                        <IconifyIcon icon="solar:pen-2-broken" />
                                                    </Button>
                                                )}
                                                {uiPermissions.canDelete && (
                                                    <Button variant="soft-danger" size="sm" title="Delete"
                                                        onClick={() => handleDeleteClick(journal)}>
                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                    </Button>
                                                )}
                                                {uiPermissions.canAuditView && (
                                                    <Button variant="soft-secondary" size="sm" title="View History"
                                                        onClick={() => handleShowRecordHistory(journal)}>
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

            {/* ── Modals ──────────────────────────────────────────────── */}
            <JournalModal
                show={journalModal.open}
                mode={modalMode}
                journal={selectedJournal}
                onHide={() => { journalModal.hide(); setSelectedJournal(null); }}
                onSave={handleSaveJournal}
                submitting={submitting}
                error={modalError}
                showAlert={showAlert}
                companies={companies}
                journalCategories={journalCategories}
                utilsLoading={utilsLoading}
            />

            <DeleteConfirmModal
                show={deleteModal.open}
                onHide={() => { deleteModal.hide(); setSelectedJournal(null); setDeleteError(''); }}
                onConfirm={handleDeleteConfirm}
                title="Delete Journal"
                message="Are you sure you want to delete this journal?"
                itemName={selectedJournal?.name}
                submitting={deleting}
                error={deleteError}
            />

            <HistoryViewModal
                show={historyModal.open}
                fetchData={journalApi.getHistory}
                onHide={historyModal.hide}
            />

            <RecordHistoryModal
                show={recordHistory.open}
                fetchData={() => journalApi.getHistory(selectedJournal?.id)}
                onHide={() => { recordHistory.hide(); setSelectedJournal(null); }}
                modelName="Journal Type"
            />
        </>
    );
};

export default JournalTab;