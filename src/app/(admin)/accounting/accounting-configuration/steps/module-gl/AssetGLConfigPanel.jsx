import { useState, useEffect, useMemo } from 'react';
import { Alert } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { IconifyIcon, SmartTableSection, handleFormError } from '@/core';
import { useAssetGLConfigTableConfig } from '../../hooks/useAssetGLConfigTableConfig';
import AssetGLConfigModal from './AssetGLConfigModal';
import { assetGLConfigApi } from '../../utils/moduleGLApi';
import { toArray } from '../../shared/normalize';

const AssetGLConfigPanel = ({ uiPermissions, showAlert, companyId, onChanged }) => {
    const [search, setSearch] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [selected, setSelected] = useState(null);
    const [modalError, setModalError] = useState('');

    const { data: items = [], isFetching: loading, error: loadError, refetch: load } = useQuery({
        queryKey: ['accounting-config-asset-gl', companyId],
        queryFn: async () => toArray(await assetGLConfigApi.getConfigs(companyId)),
        enabled: Boolean(companyId),
        staleTime: 60_000,
        retry: false,
    });

    useEffect(() => {
        if (loadError) {
            showAlert(`Failed to load asset GL configs: ${loadError.message}`, 'danger');
        }
    }, [loadError, showAlert]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter((c) => [c.category_name, c.asset_account_name].some((v) => v?.toLowerCase?.().includes(q)));
    }, [items, search]);

    const openEdit = (row) => {
        if (!uiPermissions.canUpdate) return showAlert('You do not have permission to update GL configs', 'warning');
        setSelected(row); setModalError(''); setShowModal(true);
    };

    const handleSave = async (payload, form) => {
        try {
            setSubmitting(true); setModalError('');
            await assetGLConfigApi.update(selected.id, payload, companyId);
            showAlert('Asset GL config updated', 'success');
            setShowModal(false);
            await load();
            onChanged?.();
        } catch (e) {
            const msg = handleFormError(e, form, {
                fallbackMessage: 'Failed to update asset GL config',
                toast: false,
            });
            setModalError(msg);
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

    const { columns, actions } = useAssetGLConfigTableConfig({ onEdit: openEdit });

    return (
        <div className="p-3">
            <Alert variant="info" className="mb-3 d-flex align-items-start gap-2">
                <IconifyIcon icon="solar:info-circle-broken" className="mt-1" />
                <div>GL account mappings per asset category. New categories are created in <strong>Asset Management</strong>; here you map their accounts.</div>
            </Alert>
            <SmartTableSection
                label="Asset GL Configs"
                titleIcon="solar:buildings-3-broken"
                company={companyId}
                data={filtered}
                columns={columns}
                actions={actions}
                can={can}
                tableLoading={loading}
                searchText={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search by category or account…"
                pagination={{ currentPage: 1, totalPage: 1, totalRecords: filtered.length }}
                pageSize={filtered.length || 20}
                emptyText="No asset GL configs. Create asset categories in Asset Management, then map their GL accounts here."
            />
            <AssetGLConfigModal
                show={showModal}
                config={selected}
                companyId={companyId}
                onHide={() => setShowModal(false)}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
            />
        </div>
    );
};

export default AssetGLConfigPanel;
