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
import { useCostCenterTableConfig } from '../../hooks/useCostCenterTableConfig';
import CostCenterModal from './CostCenterModal';
import CostCenterTypeModal from './CostCenterTypeModal';
import { costCenterApi } from '../../utils/costCenterApi';
import { toArray } from '../../shared/normalize';

const CostCenterStep = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    const [search, setSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Pagination State
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);

    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selected, setSelected] = useState(null);
    const [modalError, setModalError] = useState('');

    const [showTypes, setShowTypes] = useState(false);

    const [showDelete, setShowDelete] = useState(false);
    const [toDelete, setToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');

    const historyModal = useModal();

    const {
        data: ccRes,
        isLoading: loading,
        error: queryError,
        refetch: refetchCostCenters,
    } = useQuery({
        queryKey: ['accounting-config-cost-centers', companyId],
        queryFn: () => costCenterApi.getAll(companyId),
        enabled: Boolean(uiPermissions.canView && companyId),
    });

    const { data: typeRes, refetch: refetchTypes } = useQuery({
        queryKey: ['accounting-config-cost-center-types', companyId],
        queryFn: () => costCenterApi.types.getAll(companyId).catch(() => ({ data: [] })),
        enabled: Boolean(uiPermissions.canView && companyId),
    });

    const fetchData = useCallback(
        () => Promise.all([refetchCostCenters(), refetchTypes()]),
        [refetchCostCenters, refetchTypes]
    );

    useEffect(() => {
        if (queryError) {
            showAlert(`Failed to load cost centers: ${queryError.message}`, 'danger');
        }
    }, [queryError, showAlert]);

    const items = useMemo(() => toArray(ccRes?.data ?? ccRes?.results ?? ccRes), [ccRes]);
    const types = useMemo(() => toArray(typeRes?.data ?? typeRes?.results ?? typeRes), [typeRes]);

    useEffect(() => {
        setPage(1);
    }, [search, companyId]);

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

    const paginatedItems = useMemo(() => {
        const start = (page - 1) * pageSize;
        return filtered.slice(start, start + pageSize);
    }, [filtered, page, pageSize]);

    const totalPages = Math.ceil(filtered.length / pageSize) || 1;

    const paginationInfo = useMemo(() => ({
        currentPage: page,
        totalPage: totalPages,
        totalRecords: filtered.length,
    }), [page, totalPages, filtered.length]);

    const openCreate = () => {
        if (!uiPermissions.canCreate) return showAlert('You do not have permission to create cost centers', 'warning');
        setModalMode('create'); setSelected(null); setModalError(''); setShowModal(true);
    };
    const openEdit = (row) => {
        if (!uiPermissions.canUpdate) return showAlert('You do not have permission to update cost centers', 'warning');
        setModalMode('edit'); setSelected(row); setModalError(''); setShowModal(true);
    };

    const handleSave = async (data, form) => {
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
            const msg = handleFormError(e, form, {
                fallbackMessage: 'Failed to save cost center',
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

    const handleRequestDelete = useCallback((r) => {
        setToDelete(r);
        setDeleteError('');
        setShowDelete(true);
    }, []);

    const { columns, actions } = useCostCenterTableConfig({
        ambiguousLocations,
    });

    return (
        <>
            <StepHeaderActions>
                <ModelHistoryButton show={uiPermissions.canAuditViewModel} onClick={historyModal.show} pill size="sm" />
                <AppButton variant="soft-secondary" size="sm" pill onClick={() => setShowTypes(true)}>
                    <IconifyIcon icon="solar:tag-broken" className="me-1" />Types
                </AppButton>
                {uiPermissions.canCreate && (
                    <AppButton variant="soft-primary" size="sm" pill onClick={openCreate}>
                        <IconifyIcon icon="solar:plus-broken" className="me-1" />Add Cost Center
                    </AppButton>
                )}
            </StepHeaderActions>

            <SmartTableSection
                label="Cost Centers"
                titleIcon="solar:pie-chart-2-broken"
                company={companyId}
                data={paginatedItems}
                columns={columns}
                actions={actions}
                onEdit={openEdit}
                onDelete={handleRequestDelete}
                can={can}
                tableLoading={loading}
                searchText={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search by name, short name or type…"
                pagination={paginationInfo}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
                emptyText="No cost centers yet. Cost centers tag every journal line and cheque for profitability analysis."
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

            <ActionConfirmModal
                show={showDelete}
                onHide={() => { setShowDelete(false); setToDelete(null); setDeleteError(''); }}
                onConfirm={confirmDelete}
                actionName="Delete"
                actionTimeName="Deleting..."
                variant="danger"
                icon="solar:trash-bin-minimalistic-broken"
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
