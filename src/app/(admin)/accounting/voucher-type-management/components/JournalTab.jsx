import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Card, CardBody } from 'react-bootstrap';
import { voucherTypeApi, utilsApi } from '../utils/voucherTypeApi';
import JournalModal from '../modals/JournalModal';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import LoadingComponent from '@/components/LoadingComponent';
import TableView from '@/components/TableView';
import { useVoucherTypeTableConfig } from '../hooks/useVoucherTypeTableConfig';
import VoucherTypeFilters from './VoucherTypeFilters';

// ─── Local hook: debounce value ───────────────────────────────────────────────
const useDebounce = (value, delay = 500) => {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
};

// ─── Local hook: stable modal open/close refs ─────────────────────────────────
const useModal = () => {
    const [open, setOpen] = useState(false);
    const show = useCallback(() => setOpen(true),  []);
    const hide = useCallback(() => setOpen(false), []);
    return { open, show, hide };
};

// ─── Main Component ───────────────────────────────────────────────────────────
const JournalTab = ({ uiPermissions, showAlert }) => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // ── Data ──────────────────────────────────────────────────────────────────
    const [journals,          setJournals]          = useState([]);
    const [companies,         setCompanies]         = useState([]);
    const [journalCategories, setJournalCategories] = useState([]);
    const [selectedCompany,   setSelectedCompany]   = useState(() => searchParams.get('company') || searchParams.get('company_id') || '');
    const [searchInput,       setSearchInput]       = useState(() => searchParams.get('search') || '');
    const debouncedSearch = useDebounce(searchInput);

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

    // ── Sync debounced search to URL query parameters ────────────────────────
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (debouncedSearch) {
            params.set('search', debouncedSearch);
        } else {
            params.delete('search');
        }

        const currentParams = new URLSearchParams(window.location.search);
        if (params.toString() !== currentParams.toString()) {
            router.replace(`${pathname}?${params.toString()}`);
        }
    }, [debouncedSearch, pathname, router]);

    // ── Sync searchParams to selectedCompany and searchInput on change ────────
    useEffect(() => {
        const urlCompanyId = searchParams.get('company') || searchParams.get('company_id') || '';
        const urlSearch = searchParams.get('search') || '';

        if (urlCompanyId) {
            setSelectedCompany((prev) => (urlCompanyId !== prev ? urlCompanyId : prev));
        }
        setSearchInput((prev) => (urlSearch !== prev ? urlSearch : prev));
    }, [searchParams]);

    // ── Fetch journals whenever selectedCompany changes ───────────────────────
    useEffect(() => {
        if (selectedCompany) {
            fetchJournals(selectedCompany);
        }
    }, [selectedCompany]);

    // ── Initial load ──────────────────────────────────────────────────────────
    useEffect(() => { fetchUtils(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // ─── API ──────────────────────────────────────────────────────────────────

    const fetchUtils = async () => {
        setUtilsLoading(true);
        try {
            const data = await utilsApi.getJournalUtils();
            const list = data.companies || [];
            setCompanies(list);
            
            // URL as source of truth
            const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
            let targetCompanyId = urlCompanyId;

            if (!targetCompanyId || !list.some(c => String(c.id) === String(targetCompanyId))) {
                if (list.length > 0) {
                    targetCompanyId = list[0].id.toString();
                }
            }

            if (targetCompanyId) {
                handleCompanySelection(targetCompanyId);
                
                // Sync URL if it wasn't there or was invalid
                if (urlCompanyId !== targetCompanyId) {
                    const params = new URLSearchParams(searchParams.toString());
                    params.set('company', targetCompanyId);
                    router.replace(`${pathname}?${params.toString()}`);
                }
            }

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
            const data = await voucherTypeApi.getAll(companyId);
            setJournals(data);
        } catch (err) {
            showAlert(err.message || 'Failed to fetch journals', 'danger');
        } finally {
            setLoading(false);
        }
    }, [showAlert]);

    // ─── Handlers ─────────────────────────────────────────────────────────────

    const handleCompanySelection = useCallback((id) => {
        setSelectedCompany(id);
        setJournals([]);
    }, []);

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
                await voucherTypeApi.create(data);
                showAlert('Voucher type created successfully', 'success');
            } else {
                await voucherTypeApi.update(selectedJournal.id, data);
                showAlert('Voucher type updated successfully', 'success');
            }
            journalModal.hide();
            fetchJournals(selectedCompany);
        } catch (err) {
            setModalError(err.message || 'Failed to save voucher type');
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
            await voucherTypeApi.delete(selectedJournal.id);
            showAlert('Voucher type deleted successfully', 'success');
            deleteModal.hide();
            setSelectedJournal(null);
            fetchJournals(selectedCompany);
        } catch (err) {
            setDeleteError(err.message || 'Failed to delete voucher type');
        } finally {
            setDeleting(false);
        }
    }, [selectedJournal, selectedCompany, deleteModal, fetchJournals, showAlert]);

    const handleShowRecordHistory = useCallback((journal) => {
        setSelectedJournal(journal);
        recordHistory.show();
    }, [recordHistory]);

    // ─── Derived ──────────────────────────────────────────────────────────────

    const filteredJournals = useMemo(() => {
        if (!searchInput.trim()) return journals;
        const q = searchInput.toLowerCase();
        return journals.filter(j =>
            j.name?.toLowerCase().includes(q) ||
            j.category?.toLowerCase().includes(q)
        );
    }, [journals, searchInput]);

    const companyOptions = useMemo(
        () => companies.map(c => ({ value: c.id, label: c.company_name })),
        [companies]
    );

    // ─── Table View Configuration ─────────────────────────────────────────────
    const { columns, actions } = useVoucherTypeTableConfig({
        uiPermissions,
        selectedCompany,
        openJournalModal,
        handleDeleteClick,
        handleShowRecordHistory,
    });

    // ─── Guards ───────────────────────────────────────────────────────────────

    if (utilsLoading) {
        return <LoadingComponent subName="Accounting" title="Voucher Types" message="Loading..." />;
    }

    // ─── Render ───────────────────────────────────────────────────────────────
    return (
        <>
            <div className="p-3">

                {/* ── Filters & Header ────────────────────────────────── */}
                <VoucherTypeFilters
                    companyOptions={companyOptions}
                    selectedCompany={selectedCompany}
                    onCompanyChange={e => { 
                        const value = e.target.value;
                        handleCompanySelection(value); 
                        setSearchInput(''); 
                        
                        // Sync URL
                        const params = new URLSearchParams(searchParams.toString());
                        if (value) params.set('company', value);
                        else params.delete('company');
                        router.replace(`${pathname}?${params.toString()}`);
                    }}
                    uiPermissions={uiPermissions}
                    openJournalModal={openJournalModal}
                    onHistoryShow={historyModal.show}
                    searchInput={searchInput}
                    onSearchChange={e => setSearchInput(e.target.value)}
                />

                {/* ── Table ───────────────────────────────────────────── */}
                <Card className="border mb-2">
                    <CardBody className="p-0 voucher-type-table">
                        <TableView
                            data={filteredJournals}
                            columns={columns}
                            actions={actions}
                            loading={loading}
                            bordered
                            showSerial={false}
                            onRowClick={(record) => router.push(`/accounting/voucher-management?company=${selectedCompany}&journal_id=${record.id}`)}
                            emptyText={
                                !selectedCompany
                                    ? 'Select a company to load voucher types.'
                                    : searchInput
                                    ? `No voucher types match "${searchInput}".`
                                    : 'No types found for this company. Create the first one.'
                            }
                        />
                    </CardBody>
                </Card>

                <style jsx global>{`
                    .voucher-type-table tbody tr:hover .voucher-name-link {
                        text-decoration: underline;
                    }
                `}</style>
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
                preselectedCompany={selectedCompany}
                journalCategories={journalCategories}
                utilsLoading={utilsLoading}
            />

            <DeleteConfirmModal
                show={deleteModal.open}
                onHide={() => { deleteModal.hide(); setSelectedJournal(null); setDeleteError(''); }}
                onConfirm={handleDeleteConfirm}
                title="Delete Voucher Type"
                message="Are you sure you want to delete this Type?"
                itemName={selectedJournal?.name}
                submitting={deleting}
                error={deleteError}
            />

            <HistoryViewModal
                show={historyModal.open}
                fetchData={voucherTypeApi.getHistory}
                onHide={historyModal.hide}
            />

            <RecordHistoryModal
                show={recordHistory.open}
                fetchData={() => voucherTypeApi.getHistory(selectedJournal?.id)}
                onHide={() => { recordHistory.hide(); setSelectedJournal(null); }}
                modelName="Voucher Type"
            />
        </>
    );
};

export default JournalTab;