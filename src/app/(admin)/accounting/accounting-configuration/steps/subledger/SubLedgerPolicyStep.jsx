import { useState, useEffect, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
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
import { accountLabel, useSubLedgerPolicyTableConfig } from '../../hooks/useSubLedgerPolicyTableConfig';
import SubLedgerPolicyModal from './SubLedgerPolicyModal';
import { subLedgerApi } from '../../utils/subLedgerApi';
import { keepSameCompanyData, toArray } from '../../shared/normalize';

const SubLedgerPolicyStep = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    const [search, setSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Pagination State
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);

    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selected, setSelected] = useState(null);
    const [modalError, setModalError] = useState('');

    const [showDelete, setShowDelete] = useState(false);
    const [toDelete, setToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');

    const historyModal = useModal();

    const {
        data: items = [],
        isLoading: loading,
        error: queryError,
        refetch: refetchData,
    } = useQuery({
        queryKey: ['accounting-config-subledger-policies', companyId, page, pageSize],
        queryFn: async () => toArray(await subLedgerApi.getAll(companyId, pageSize, page)),
        enabled: Boolean(uiPermissions.canView && companyId),
        placeholderData: keepSameCompanyData(companyId),
    });

    useEffect(() => {
        if (queryError) {
            showAlert(`Failed to load sub-ledger policies: ${queryError.message}`, 'danger');
        }
    }, [queryError, showAlert]);

    const pagination = useMemo(() => ({
        currentPage: 1,
        totalPage: 1,
        totalRecords: items.length,
    }), [items]);

    useEffect(() => {
        setPage(1);
    }, [companyId]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter((p) => accountLabel(p).toLowerCase().includes(q) || p.strictness?.toLowerCase().includes(q));
    }, [items, search]);

    const openCreate = () => {
        if (!uiPermissions.canCreate) return showAlert('You do not have permission to create policies', 'warning');
        setModalMode('create'); setSelected(null); setModalError(''); setShowModal(true);
    };
    const openEdit = (row) => {
        if (!uiPermissions.canUpdate) return showAlert('You do not have permission to update policies', 'warning');
        setModalMode('edit'); setSelected(row); setModalError(''); setShowModal(true);
    };

    const handleSave = async (data, form) => {
        try {
            setSubmitting(true); setModalError('');
            const payload = { ...data, company: companyId };
            if (modalMode === 'create') {
                await subLedgerApi.create(payload, companyId);
                showAlert('Policy created successfully', 'success');
            } else {
                await subLedgerApi.update(selected.id, payload, companyId);
                showAlert('Policy updated successfully', 'success');
            }
            setShowModal(false);
            await refetchData();
            onChanged?.();
        } catch (e) {
            const msg = handleFormError(e, form, {
                fallbackMessage: 'Failed to save policy',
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
            await subLedgerApi.deactivate(toDelete.id, companyId);
            showAlert('Policy deactivated', 'success');
            setShowDelete(false); setToDelete(null);
            await refetchData();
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

    const { columns, actions } = useSubLedgerPolicyTableConfig();

    return (
        <>
            <StepHeaderActions>
                <ModelHistoryButton show={uiPermissions.canAuditViewModel} onClick={historyModal.show} pill size="sm" />
                {uiPermissions.canCreate && (
                    <AppButton variant="soft-primary" size="sm" pill onClick={openCreate}>
                        <IconifyIcon icon="solar:plus-broken" className="me-1" />Add Policy
                    </AppButton>
                )}
            </StepHeaderActions>

            <SmartTableSection
                label="Sub-ledger Policies"
                titleIcon="solar:shield-check-broken"
                company={companyId}
                data={filtered}
                columns={columns}
                actions={actions}
                onEdit={openEdit}
                onDelete={handleRequestDelete}
                can={can}
                tableLoading={loading}
                searchText={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search by account or strictness…"
                pagination={pagination}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                emptyText="No sub-ledger policies yet. Define which control accounts must be tagged with a supplier, customer, etc."
            />

            <SubLedgerPolicyModal
                show={showModal}
                mode={modalMode}
                policy={selected}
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
                actionName="Deactivate"
                actionTimeName="Deactivating..."
                variant="danger"
                icon="solar:close-circle-broken"
                title="Deactivate Policy"
                message="Deactivate this sub-ledger policy? Existing postings are unaffected."
                itemName={toDelete ? accountLabel(toDelete) : ''}
                submitting={submitting}
                error={deleteError}
            />

            <HistoryViewModal
                show={historyModal.open}
                onHide={historyModal.hide}
                fetchData={subLedgerApi.getModelHistory}
            />
        </>
    );
};

export default SubLedgerPolicyStep;