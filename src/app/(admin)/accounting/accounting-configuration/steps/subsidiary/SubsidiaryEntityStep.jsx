import { useState, useEffect, useMemo } from 'react';
import { Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useModal } from '@/hooks/useModalView';
import { StepHeaderActions } from '../../shared/ConfigPanel';
import StatusBadge from '@/components/ui/StatusBadge';
import SubsidiaryEntityModal from './SubsidiaryEntityModal';
import { subsidiaryEntityApi } from '../../utils/subsidiaryEntityApi';
import { toArray } from '../../shared/normalize';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const TYPE_BADGE = {
    SUPPLIER: 'primary',
    CUSTOMER: 'success',
    EMPLOYEE: 'info',
    PROJECT: 'warning',
    EQUIPMENT: 'secondary',
    FIXED_ASSET: 'dark',
};

const SubsidiaryEntityStep = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState([]);
    const [entityTypes, setEntityTypes] = useState([]);
    const [search, setSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Pagination State
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 });

    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selected, setSelected] = useState(null);
    const [modalError, setModalError] = useState('');

    const [showDelete, setShowDelete] = useState(false);
    const [toDelete, setToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');

    const historyModal = useModal();

    const fetchData = async () => {
        if (!companyId) return;
        try {
            setLoading(true);
            const [entitiesRes, types] = await Promise.all([
                subsidiaryEntityApi.getAll(companyId, pageSize, page),
                subsidiaryEntityApi.getEntityTypes().catch(() => []),
            ]);
            const entities = entitiesRes?.results || [];
            setItems(toArray(entities));
            setPagination({
                currentPage: entitiesRes?.pagination?.current_page || 1,
                totalPage: entitiesRes?.pagination?.total_pages || 1,
                previousPage: entitiesRes?.pagination?.has_previous ? page - 1 : null,
                nextPage: entitiesRes?.pagination?.has_next ? page + 1 : null,
                totalRecords: entitiesRes?.pagination?.total_count || 0,
            });
            setEntityTypes(toArray(types));
        } catch (e) {
            showAlert(`Failed to load subsidiary entities: ${e.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setPage(1);
    }, [companyId]);

    useEffect(() => {
        if (uiPermissions.canView && companyId) fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [uiPermissions.canView, companyId, pageSize, page]);

    const typeLabel = (val) => entityTypes.find((t) => t.value === val)?.label || val;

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

    const handleSave = async (data) => {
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
            await fetchData();
            onChanged?.();
        } catch (e) {
            setModalError(e.message);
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

    const columns = [
        {
            key: 'entity_type',
            label: 'Type',
            render: (_, r) => {
                const bg = TYPE_BADGE[r.entity_type] || 'secondary';
                return (
                    <Badge className={`badge-soft-${bg} border border-${bg} border-opacity-25 px-2 py-1 fs-12 fw-medium`}>
                        {r.entity_type_display || typeLabel(r.entity_type)}
                    </Badge>
                );
            },
        },
        { key: 'code', label: 'Code', render: (_, r) => <span className="font-monospace text-secondary">{r.code}</span> },
        { key: 'display_name', label: 'Name', render: (_, r) => <span className="fw-semibold text-dark">{r.display_name}</span> },
        {
            key: 'is_active',
            label: 'Status',
            render: (_, r) => <StatusBadge value={r.is_active ? 'active' : 'inactive'} />,
        },
    ];

    const actions = [
        {
            key: 'edit',
            label: 'Edit',
            icon: 'solar:pen-2-broken',
            variant: 'soft-primary',
            onClick: openEdit,
        },
        {
            key: 'delete',
            label: 'Deactivate',
            title: 'Deactivate',
            icon: 'solar:trash-bin-trash-broken',
            variant: 'soft-danger',
            visibleWhen: (r) => !!r.is_active,
            onClick: (r) => { setToDelete(r); setDeleteError(''); setShowDelete(true); },
        },
    ];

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
                titleIcon="solar:users-group-rounded-broken"
                company={companyId}
                data={filtered}
                columns={columns}
                actions={actions}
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

            <DeleteConfirmModal
                show={showDelete}
                onHide={() => { setShowDelete(false); setToDelete(null); setDeleteError(''); }}
                onConfirm={confirmDelete}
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