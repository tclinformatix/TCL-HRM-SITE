import { useState, useEffect, useCallback } from 'react';
import { ActionConfirmModal, HistoryViewModal, RecordHistoryModal, handleFormError } from '@/core';
import { currencyApi } from '../utils/accountingConfigApi';
import CurrencyModal from '../modals/CurrencyModal';
import { useCurrencyTableConfig } from '../hooks/useCurrencyTableConfig';
import CurrencyTableSection from './CurrencyTableSection';

const CurrencyTab = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    // State Management
    const [loading, setLoading] = useState(true);
    const [currencies, setCurrencies] = useState([]);
    const [filteredCurrencies, setFilteredCurrencies] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [modalError, setModalError] = useState('');

    // Pagination State
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 });

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'view'
    const [selectedCurrency, setSelectedCurrency] = useState(null);

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [currencyToDelete, setCurrencyToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState(''); // Add this line

    // History Modal States
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);

    // Fetch currencies
    const fetchCurrencies = useCallback(async () => {
        if (!companyId) return;

        try {
            setLoading(true);
            const data = await currencyApi.getAll(companyId, pageSize, page);
            const list = data?.results || [];
            setCurrencies(list);
            setPagination({
                currentPage: data?.current_page || 1,
                totalPage: data?.total_pages || 1,
                totalRecords: data?.count || 0
            });
        } catch (error) {
            showAlert(`Failed to load currencies: ${error.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    }, [companyId, pageSize, page, showAlert]);

    const fetchHistory = async (currId = null) => {
        return (currId) ? 
            await currencyApi.getHistory(currId) :
            await currencyApi.getHistory();
    }

    useEffect(() => {
        setPage(1);
    }, [companyId]);

    useEffect(() => {
        if (uiPermissions.canView && companyId) {
            fetchCurrencies();
        }
    }, [uiPermissions.canView, companyId, fetchCurrencies]);

    // Filter currencies based on search
    useEffect(() => {
        let filtered = currencies;

        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(currency =>
                currency.code?.toLowerCase().includes(searchLower) ||
                currency.name?.toLowerCase().includes(searchLower) ||
                currency.symbol?.toLowerCase().includes(searchLower) ||
                currency.company_name?.toLowerCase().includes(searchLower)
            );
        }

        setFilteredCurrencies(filtered);
    }, [currencies, searchTerm]);

    // Modal Handlers
    const handleShowModal = (mode, currency = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create currencies', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update currencies', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedCurrency(currency);
        setModalError('');
        setShowModal(true);
    };

    const handleShowRecordHistoryModal = (currency = null) => {
        if(!uiPermissions.canAuditView){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setSelectedCurrency(currency);
        setModalError('');
        setShowRecordHistoryModal(true);
    }

    const handleShowHistoryModal = ()=>{
        if(!uiPermissions.canAuditViewModel){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setShowHistoryModal(true);
    }

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedCurrency(null);
        setModalMode('create');
        setModalError('');
    };

    const handleSave = async (formData, form) => {
        try {
            setSubmitting(true);
            setModalError('');

            // Add company_id to formData
            const dataWithCompany = {
                ...formData,
                company: companyId
            };

            if (modalMode === 'create') {
                await currencyApi.create(dataWithCompany);
                showAlert('Currency created successfully', 'success');
            } else if (modalMode === 'edit') {
                await currencyApi.update(selectedCurrency.id, dataWithCompany);
                showAlert('Currency updated successfully', 'success');
            }
            await fetchCurrencies();
            onChanged?.();
            handleCloseModal();
        } catch (error) {
            const msg = handleFormError(error, form, {
                fallbackMessage: 'Failed to save currency',
                toast: false,
            });
            setModalError(msg);
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Modal Handlers
    const handleShowDeleteModal = (currency) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete currencies', 'warning');
            return;
        }
        setCurrencyToDelete(currency);
        setShowDeleteModal(true);
    };

    const handleCloseDeleteModal = () => {
        setShowDeleteModal(false);
        setCurrencyToDelete(null);
        setDeleteError('');
    };

    const handleConfirmDelete = async () => {
        try {
            setSubmitting(true);
            setDeleteError('');
            await currencyApi.delete(currencyToDelete.id);
            showAlert('Currency deleted successfully', 'success');
            await fetchCurrencies();
            onChanged?.();
            handleCloseDeleteModal();
        } catch (error) {
            setDeleteError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const { columns, actions } = useCurrencyTableConfig({
        canUpdate: uiPermissions.canUpdate,
        canDelete: uiPermissions.canDelete,
        canAuditView: uiPermissions.canAuditView,
        submitting,
        handleShowModal,
        handleShowDeleteModal,
        handleShowRecordHistoryModal
    });

    const tablePermissions = {
        view: uiPermissions.canView,
        create: uiPermissions.canCreate,
        update: uiPermissions.canUpdate,
        delete: uiPermissions.canDelete,
        auditView: uiPermissions.canAuditView,
        auditViewModel: uiPermissions.canAuditViewModel,
    };

    return (
        <>
            <CurrencyTableSection
                data={filteredCurrencies}
                columns={columns}
                actions={actions}
                loading={loading}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                onClearSearch={() => setSearchTerm('')}
                can={tablePermissions}
                submitting={submitting}
                onAddClick={() => handleShowModal('create')}
                onHistoryClick={handleShowHistoryModal}
                totalRecords={pagination.totalRecords}
                companyId={companyId}
                pagination={pagination}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
            />

            {/* Currency Modal */}
            <CurrencyModal
                show={showModal}
                mode={modalMode}
                currency={selectedCurrency}
                onHide={handleCloseModal}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
            />

            {/* Delete Confirmation Modal */}
            <ActionConfirmModal
                show={showDeleteModal}
                onHide={handleCloseDeleteModal}
                onConfirm={handleConfirmDelete}
                actionName="Delete"
                actionTimeName="Deleting..."
                variant="danger"
                icon="solar:trash-bin-minimalistic-broken"
                title="Delete Currency"
                message="Are you sure you want to delete this currency?"
                itemName={currencyToDelete ? `${currencyToDelete.code} - ${currencyToDelete.name}` : ''}
                submitting={submitting}
                error={deleteError} // Add this line
            />

            {/* History View Modal*/}
            <HistoryViewModal
                show={showHistoryModal}
                fetchData = {fetchHistory}
                onHide={() => setShowHistoryModal(false)}
                
            />

            <RecordHistoryModal
                show={showRecordHistoryModal}
                fetchData = {() => fetchHistory(selectedCurrency.id)}
                onHide={() => {
                    setShowRecordHistoryModal(false);
                    setSelectedCurrency(null);
                }}
                modelName="Currency Configuration"
            />
        </>
    );
};

export default CurrencyTab;