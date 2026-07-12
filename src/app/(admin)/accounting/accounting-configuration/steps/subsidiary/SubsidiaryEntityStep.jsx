import { useState, useEffect, useMemo } from 'react';
import { Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import DataTablePanel from '../../shared/DataTablePanel';
import SubsidiaryEntityModal from './SubsidiaryEntityModal';
import { subsidiaryEntityApi } from '../../utils/subsidiaryEntityApi';
import { toArray } from '../../shared/normalize';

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
    const [pagination, setPagination] = useState({
 currentPage: 1,
totalPage: 1,
totalRecords: 0 
});

    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selected, setSelected] = useState(null);
    const [modalError, setModalError] = useState('');

    const [showDelete, setShowDelete] = useState(false);
    const [toDelete, setToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');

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
                currentPage: entitiesRes?.current_page || 1,
                totalPage: entitiesRes?.total_pages || 1,
                totalRecords: entitiesRes?.count || 0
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
            const payload = {
 ...data,
company: companyId 
};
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

    const columns = [
        {
            key: 'entity_type',
header: 'Type',
            render: (r) => <Badge bg={TYPE_BADGE[r.entity_type] || 'secondary'}>{r.entity_type_display || typeLabel(r.entity_type)}</Badge>,
        },
        {
 key: 'code',
header: 'Code' 
},
        {
 key: 'display_name',
header: 'Name',
render: (r) => <span className="fw-medium">{r.display_name}</span> 
},
        {
            key: 'is_active',
header: 'Status',
            render: (r) => <Badge bg={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Active' : 'Inactive'}</Badge>,
        },
        {
            key: 'actions',
header: 'Actions',
style: { width: 110 },
            render: (r) => (
                <div className="d-flex gap-1">
                    {uiPermissions.canUpdate && (
                        <AppButton variant="soft-primary" size="sm" title="Edit" onClick={() => openEdit(r)}>
                            <IconifyIcon icon="solar:pen-2-broken" />
                        </AppButton>
                    )}
                    {uiPermissions.canDelete && r.is_active && (
                        <AppButton variant="soft-danger" size="sm" title="Deactivate"
                            onClick={() => { setToDelete(r); setDeleteError(''); setShowDelete(true); }}>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                        </AppButton>
                    )}
                </div>
            ),
        },
    ];

    return (
        <>
            <DataTablePanel
                loading={loading}
                items={filtered}
                columns={columns}
                search={search}
                onSearch={setSearch}
                searchPlaceholder="Search by code, name or type…"
                canCreate={uiPermissions.canCreate}
                onCreate={openCreate}
                createLabel="Add Entity"
                emptyIcon="solar:users-group-rounded-broken"
                emptyTitle="No subsidiary entities"
                emptySubtitle="Suppliers/customers register automatically; add manual entries here when needed."
                footerNote={`Showing ${filtered.length} of ${pagination.totalRecords} entities`}
                pagination={pagination}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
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
        </>
    );
};

export default SubsidiaryEntityStep;