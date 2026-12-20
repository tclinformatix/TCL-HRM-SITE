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
import { useSubsidiaryEntityTableConfig } from '../../hooks/useSubsidiaryEntityTableConfig';
import SubsidiaryEntityModal from './SubsidiaryEntityModal';
import { subsidiaryEntityApi } from '../../utils/subsidiaryEntityApi';
import { keepSameCompanyData, normalizeChoices, toArray } from '../../shared/normalize';

const SubsidiaryEntityStep = ({ uiPermissions, showAlert, companyId, onChanged }) => {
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
        data: entitiesRes,
        isLoading: loading,
        error: queryError,
        refetch: refetchEntities,
    } = useQuery({
        queryKey: ['accounting-config-subsidiary-entities', companyId, page, pageSize],
        queryFn: () => subsidiaryEntityApi.getAll(companyId, pageSize, page),
        enabled: Boolean(uiPermissions.canView && companyId),
        placeholderData: keepSameCompanyData(companyId),
    });

    const { data: entityTypesData } = useQuery({
        queryKey: ['accounting-config-subsidiary-entity-types'],
        queryFn: () => subsidiaryEntityApi.getUtils({ static: 'true' }).catch(() => null),
        enabled: Boolean(uiPermissions.canView && companyId),
        staleTime: 5 * 60 * 1000,
    });

    useEffect(() => {
        if (queryError) {
            showAlert(`Failed to load subsidiary entities: ${queryError.message}`, 'danger');
        }
    }, [queryError, showAlert]);

    const items = useMemo(() => toArray(entitiesRes?.results || []), [entitiesRes]);
    const entityTypes = useMemo(
        () => normalizeChoices(entityTypesData?.entity_types, toArray(entityTypesData)),
        [entityTypesData]
    );
    const pagination = useMemo(() => {
        const currentPage = Number(entitiesRes?.pagination?.current_page) || 1;
        return {
            currentPage,
            totalPage: entitiesRes?.pagination?.total_pages || 1,
            previousPage: entitiesRes?.pagination?.has_previous ? currentPage - 1 : null,
            nextPage: entitiesRes?.pagination?.has_next ? currentPage + 1 : null,
            totalRecords: entitiesRes?.pagination?.total_count || 0,
        };
    }, [entitiesRes]);

    useEffect(() => {
        setPage(1);
    }, [companyId]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter((e) =>
            [e.code, e.display_name, e.entity_type].some((v) => v?.toLowerCase?.().includes(q))
        );
    }, [items, search]);

    const openCreate = () => {
        if (!uiPermissions.canCreate) return showAlert('You do not have permission to create entities', 'warning');
        setModalMode('create'); setSelected(null); setModalError(''); setShowModal(true);
    };
    const openEdit = (row) => {
        if (!uiPermissions.canUpdate) return showAlert('You do not have permission to update entities', 'warning');
        setModalMode('edit'); setSelected(row); setModalError(''); setShowModal(true);
    };

    const handleSave = async (data, form) => {
        try {
            setSubmitting(true); setModalError('');
            const payload = { ...data, company: companyId };
            if (modalMode === 'create') {
                await subsidiaryEntityApi.create(payload, companyId);
                showAlert('Subsidiary entity created successfully', 'success');
            } else {
                await subsidiaryEntityApi.update(selected.id, payload, companyId);
                showAlert('Subsidiary entity updated successfully', 'success');
            }
            setShowModal(false);
            await refetchEntities();
            onChanged?.();
        } catch (e) {
            const msg = handleFormError(e, form, {
                fallbackMessage: 'Failed to save subsidiary entity',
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
            await subsidiaryEntityApi.deactivate(toDelete.id, companyId);
            showAlert('Subsidiary entity deactivated', 'success');
            setShowDelete(false); setToDelete(null);
            await refetchEntities();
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

    const { columns, actions } = useSubsidiaryEntityTableConfig({
        entityTypes,
    });

    return (
        <>
            <StepHeaderActions>
                <ModelHistoryButton show={uiPermissions.canAuditViewModel} onClick={historyModal.show} pill size="sm" />
                {uiPermissions.canCreate && (
                    <AppButton variant="soft-primary" size="sm" pill onClick={openCreate}>
                        <IconifyIcon icon="solar:plus-broken" className="me-1" />Add Entity
                    </AppButton>
                )}
            </StepHeaderActions>

            <SmartTableSection
                label="Subsidiary Entities"
                hideTitle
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
                searchPlaceholder="Search by code, name or type…"
                pagination={pagination}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                emptyText="No subsidiary entities yet. Suppliers/customers register automatically; add manual entries here when needed."
                emptyAction={uiPermissions.canCreate ? { label: 'Add Entity', icon: 'solar:plus-broken', variant: 'primary', onClick: openCreate } : null}
            />

            <SubsidiaryEntityModal
                show={showModal}
                mode={modalMode}
                entity={selected}
                entityTypes={entityTypes}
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
                title="Deactivate Entity"
                message="Deactivate this subsidiary entity? It can no longer be used to tag new postings."
                itemName={toDelete ? `${toDelete.code} - ${toDelete.display_name}` : ''}
                submitting={submitting}
                error={deleteError}
            />

            <HistoryViewModal
                show={historyModal.open}
                onHide={historyModal.hide}
                fetchData={subsidiaryEntityApi.getModelHistory}
            />
        </>
    );
};

export default SubsidiaryEntityStep;