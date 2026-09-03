import { useState, useEffect, useMemo } from 'react';
import { Badge } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import SmartTableSection from '@/components/table/SmartTableSection';
import { useModal } from '@/hooks/useModalView';
import CostCenterModal from './CostCenterModal';
import CostCenterTypeModal from './CostCenterTypeModal';
import { costCenterApi } from '../../utils/costCenterApi';
import { toArray } from '../../shared/normalize';

const CostCenterStep = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState([]);
    const [types, setTypes] = useState([]);
    const [search, setSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selected, setSelected] = useState(null);
    const [modalError, setModalError] = useState('');

    const [showTypes, setShowTypes] = useState(false);

    const [showDelete, setShowDelete] = useState(false);
    const [toDelete, setToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');

    const historyModal = useModal();

    const fetchData = async () => {
        if (!companyId) return;
        try {
            setLoading(true);
            const [ccRes, typeRes] = await Promise.all([
                costCenterApi.getAll(companyId),
                costCenterApi.types.getAll(companyId).catch(() => ({ data: [] })),
            ]);
            setItems(toArray(ccRes?.data ?? ccRes?.results ?? ccRes));
            setTypes(toArray(typeRes?.data ?? typeRes?.results ?? typeRes));
        } catch (e) {
            showAlert(`Failed to load cost centers: ${e.message}`, 'danger');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (uiPermissions.canView && companyId) fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [uiPermissions.canView, companyId]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter((c) =>
            [c.cost_center_name, c.short_name, c.cost_center_type_name].some((v) => v?.toLowerCase?.().includes(q))
        );
    }, [items, search]);

    // Locations carrying more than one active centre and no payroll default resolve
    // arbitrarily (first by id) when payroll runs. Not an error - the run still posts -
    // but worth surfacing here, since this is the only screen that can fix it.
    const ambiguousLocations = useMemo(() => {
        const byLocation = new Map();
        items
            .filter((c) => c.is_active && c.cost_center_location)
            .forEach((c) => {
                const bucket = byLocation.get(c.cost_center_location) || { count: 0, hasDefault: false };
                bucket.count += 1;
                bucket.hasDefault = bucket.hasDefault || c.is_payroll_default;
                byLocation.set(c.cost_center_location, bucket);
            });
        const result = new Set();
        byLocation.forEach((bucket, locationId) => {
            if (bucket.count > 1 && !bucket.hasDefault) result.add(locationId);
        });
        return result;
    }, [items]);

    const openCreate = () => {
        if (!uiPermissions.canCreate) return showAlert('You do not have permission to create cost centers', 'warning');
        setModalMode('create'); setSelected(null); setModalError(''); setShowModal(true);
    };
    const openEdit = (row) => {
        if (!uiPermissions.canUpdate) return showAlert('You do not have permission to update cost centers', 'warning');
        setModalMode('edit'); setSelected(row); setModalError(''); setShowModal(true);
    };

    const handleSave = async (data) => {
        try {
            setSubmitting(true); setModalError('');
            if (modalMode === 'create') {
                await costCenterApi.create(data, companyId);
                showAlert('Cost center created successfully', 'success');
            } else {
                await costCenterApi.update(selected.id, data, companyId);
                showAlert('Cost center updated successfully', 'success');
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
            await costCenterApi.delete(toDelete.id, companyId);
            showAlert('Cost center deleted', 'success');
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
        { key: 'cost_center_name', label: 'Name', render: (_, r) => <strong>{r.cost_center_name}</strong> },
        { key: 'short_name', label: 'Short', render: (_, r) => r.short_name || '—' },
        {
            key: 'cost_center_type_name',
            label: 'Type',
            render: (_, r) => r.cost_center_type_name ? <Badge bg="info">{r.cost_center_type_name}</Badge> : '—',
        },
        {
            key: 'cost_center_location_name',
            label: 'Location',
            render: (_, r) => {
                if (!r.cost_center_location) return '—';
                const ambiguous = ambiguousLocations.has(r.cost_center_location);
                return (
                    <div className="d-flex align-items-center gap-1">
                        <span>{r.cost_center_location_name || '—'}</span>
                        {r.is_payroll_default && (
                            <Badge bg="primary" title="Payroll charges salary to this centre for this location.">
                                Payroll default
                            </Badge>
                        )}
                        {!r.is_payroll_default && ambiguous && (
                            <IconifyIcon
                                icon="solar:danger-triangle-bold-duotone"
                                className="text-warning"
                                width="16"
                                height="16"
                                title="This location has more than one active cost centre and no payroll default — payroll currently picks one arbitrarily. Set a default here."
                            />
                        )}
                    </div>
                );
            },
        },
        {
            key: 'is_active',
            label: 'Status',
            render: (_, r) => <Badge bg={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Active' : 'Inactive'}</Badge>,
        },
    ];

    const actions = [
        { key: 'edit', onClick: openEdit },
        { key: 'delete', onClick: (r) => { setToDelete(r); setDeleteError(''); setShowDelete(true); } },
    ];

    return (
        <>
            <SmartTableSection
                label="Cost Centers"
                titleIcon="solar:pie-chart-2-broken"
                company={companyId}
                data={filtered}
                columns={columns}
                actions={actions}
                can={can}
                tableLoading={loading}
                searchText={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search by name, short name or type…"
                pagination={{ currentPage: 1, totalPage: 1, totalRecords: filtered.length }}
                pageSize={filtered.length || 20}
                emptyText="No cost centers yet. Cost centers tag every journal line and cheque for profitability analysis."
                headerActions={
                    <div className="d-flex gap-2">
                        <ModelHistoryButton show={uiPermissions.canAuditViewModel} onClick={historyModal.show} size="sm" />
                        <AppButton variant="soft-secondary" size="sm" onClick={() => setShowTypes(true)}>
                            <IconifyIcon icon="solar:tag-broken" className="me-1" />Types
                        </AppButton>
                        {uiPermissions.canCreate && (
                            <AppButton variant="primary" size="sm" onClick={openCreate}>
                                <IconifyIcon icon="solar:plus-broken" className="me-1" />Add Cost Center
                            </AppButton>
                        )}
                    </div>
                }
            />

            <CostCenterModal
                show={showModal}
                mode={modalMode}
                costCenter={selected}
                types={types}
                companyId={companyId}
                onHide={() => setShowModal(false)}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
            />

            <CostCenterTypeModal
                show={showTypes}
                companyId={companyId}
                canEdit={uiPermissions.canCreate}
                onHide={() => setShowTypes(false)}
                onChanged={fetchData}
                showAlert={showAlert}
            />

            <DeleteConfirmModal
                show={showDelete}
                onHide={() => { setShowDelete(false); setToDelete(null); setDeleteError(''); }}
                onConfirm={confirmDelete}
                title="Delete Cost Center"
                message="Are you sure you want to delete this cost center? If it is referenced by transactions, deactivate it instead."
                itemName={toDelete ? toDelete.cost_center_name : ''}
                submitting={submitting}
                error={deleteError}
            />

            <HistoryViewModal
                show={historyModal.open}
                onHide={historyModal.hide}
                fetchData={costCenterApi.getModelHistory}
            />
        </>
    );
};

export default CostCenterStep;
