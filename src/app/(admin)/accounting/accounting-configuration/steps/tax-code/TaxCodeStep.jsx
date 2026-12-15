import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ActionConfirmModal,
  AppButton,
  HistoryViewModal,
  IconifyIcon,
  ModelHistoryButton,
  SmartTableSection,
  handleFormError,
  useModal,
} from '@/core';
import { StepHeaderActions } from '../../shared/ConfigPanel';
import { useTaxCodeTableConfig } from '../../hooks/useTaxCodeTableConfig';
import TaxCodeModal from './TaxCodeModal';
import { taxCodeApi } from '../../utils/taxCodeApi';
import { toArray } from '../../shared/normalize';

const TaxCodeStep = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState([]);
    const [search, setSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Pagination State
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 });

    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selected, setSelected] = useState(null);
    const [modalError, setModalError] = useState('');

    const [showDelete, setShowDelete] = useState(false);
    const [toDelete, setToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');

    const historyModal = useModal();

    const fetchData = useCallback(async () => {
        if (!companyId) return;
        try {
            setLoading(true);
            // tax-codes/fetch returns { data: [...] } (not server-paginated); toArray
            // normalises { data }, { results } or a bare list alike.
            const list = toArray(await taxCodeApi.getAll(companyId, pageSize, page));
            setItems(list);
            setPagination({ currentPage: 1, totalPage: 1, totalRecords: list.length });
        } catch (e) {
            showAlert(`Failed to load tax codes: ${e.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    }, [companyId, pageSize, page, showAlert]);

    useEffect(() => {
        setPage(1);
    }, [companyId]);

    useEffect(() => {
        if (uiPermissions.canView && companyId) fetchData();
    }, [uiPermissions.canView, companyId, fetchData]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter((t) =>
            [t.code, t.name, t.tax_type_display, t.gl_account_name].some((v) => v?.toLowerCase?.().includes(q))
        );
    }, [items, search]);

    const openCreate = () => {
        if (!uiPermissions.canCreate) return showAlert('You do not have permission to create tax codes', 'warning');
        setModalMode('create'); setSelected(null); setModalError(''); setShowModal(true);
    };
    const openEdit = (row) => {
        if (!uiPermissions.canUpdate) return showAlert('You do not have permission to update tax codes', 'warning');
        setModalMode('edit'); setSelected(row); setModalError(''); setShowModal(true);
    };

    const handleSave = async (data, form) => {
        try {
            setSubmitting(true); setModalError('');
            const payload = { ...data, company: companyId };
            if (modalMode === 'create') {
                await taxCodeApi.create(payload, companyId);
                showAlert('Tax code created successfully', 'success');
            } else {
                await taxCodeApi.update(selected.id, payload, companyId);
                showAlert('Tax code updated successfully', 'success');
            }
            setShowModal(false);
            await fetchData();
            onChanged?.();
        } catch (e) {
            const msg = handleFormError(e, form, {
                fallbackMessage: 'Failed to save tax code',
                toast: false,
            });
            setModalError(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const confirmDelete = async () => {
        try {
            setSubmitting(true); setDeleteError('');
            await taxCodeApi.delete(toDelete.id, companyId);
            showAlert('Tax code deleted', 'success');
            setShowDelete(false); setToDelete(null);
            await fetchData();
            onChanged?.();
        } catch (e) {
            setDeleteError(e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const can = {
        view: uiPermissions.canView,
        create: uiPermissions.canCreate,
        update: uiPermissions.canUpdate,
        delete: uiPermissions.canDelete,
        auditView: uiPermissions.canAuditView,
        auditViewModel: uiPermissions.canAuditViewModel,
    };

    const handleRequestDelete = useCallback((r) => {
        setToDelete(r);
        setDeleteError('');
        setShowDelete(true);
    }, []);

    const { columns, actions } = useTaxCodeTableConfig({
        onEdit: openEdit,
        onDelete: handleRequestDelete,
    });

    return (
        <>
            <StepHeaderActions>
                <ModelHistoryButton show={uiPermissions.canAuditViewModel} onClick={historyModal.show} pill size="sm" />
                {uiPermissions.canCreate && (
                    <AppButton variant="soft-primary" size="sm" pill onClick={openCreate}>
                        <IconifyIcon icon="solar:plus-broken" className="me-1" />Add Tax Code
                    </AppButton>
                )}
            </StepHeaderActions>

            <SmartTableSection
                label="Tax Codes"
                titleIcon="solar:tag-price-broken"
                company={companyId}
                data={filtered}
                columns={columns}
                actions={actions}
                can={can}
                tableLoading={loading}
                searchText={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search by code, name, type or account…"
                pagination={pagination}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                emptyText="No tax codes yet. Create VAT and withholding (AIT) codes mapped to GL accounts."
            />

            <TaxCodeModal
                show={showModal}
                mode={modalMode}
                taxCode={selected}
                companyId={companyId}
                onHide={() => setShowModal(false)}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
            />

            <ActionConfirmModal
                show={showDelete}
                onHide={() => { setShowDelete(false); setToDelete(null); setDeleteError(''); }}
                onConfirm={confirmDelete}
                actionName="Delete"
                actionTimeName="Deleting..."
                variant="danger"
                icon="solar:trash-bin-minimalistic-broken"
                title="Delete Tax Code"
                message="Are you sure you want to delete this tax code? If it is in use, deactivate it instead."
                itemName={toDelete ? `${toDelete.code} - ${toDelete.name}` : ''}
                submitting={submitting}
                error={deleteError}
            />

            <HistoryViewModal
                show={historyModal.open}
                onHide={historyModal.hide}
                fetchData={taxCodeApi.getModelHistory}
            />
        </>
    );
};

export default TaxCodeStep;