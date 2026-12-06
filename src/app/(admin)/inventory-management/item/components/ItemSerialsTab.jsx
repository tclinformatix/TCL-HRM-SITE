'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  FEATURE_KEYS,
  IconifyIcon,
  ModuleActionModals,
  SmartTableSection,
  applyServerErrors,
  showToast,
  useFeaturePermissions,
  useModal,
  useRecordActions,
} from '@/core';
import AccessDeniedView from '@/components/guards/AccessDeniedView';
import { EMPTY_PAGINATION } from '@/utils/pagination';
import { serialApi } from '@/app/(admin)/inventory-management/serial/utils/serialApi';
import { useSerialTableConfig } from '@/app/(admin)/inventory-management/serial/hooks/useSerialTableConfig';
import CreateSerialModal from '@/app/(admin)/inventory-management/serial/modals/CreateSerialModal';

const ItemSerialsTab = ({ companyId, itemId, isActive = true }) => {
  const queryClient = useQueryClient();

  const { loading: permissionsLoading, can } = useFeaturePermissions(FEATURE_KEYS.SERIAL, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ]);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedSerial, setSelectedSerial] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const createModal = useModal();
  const editModal = useModal();

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchText);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchText]);

  const { data, isLoading } = useQuery({
    queryKey: ['item-serials', companyId, itemId, debouncedSearch, page, pageSize],
    queryFn: () =>
      serialApi.get({
        company_id: companyId,
        item_id: itemId,
        search: debouncedSearch || undefined,
        page,
        page_size: pageSize,
      }),
    enabled: Boolean(isActive && companyId && itemId && can?.view),
  });

  const serials = useMemo(() => (Array.isArray(data) ? data : data?.results || []), [data]);

  const pagination = useMemo(() => {
    if (!data || Array.isArray(data)) return EMPTY_PAGINATION;
    return {
      currentPage: data.current_page ?? page,
      totalPage: data.total_pages ?? 1,
      previousPage: data.previous ?? null,
      nextPage: data.next ?? null,
      totalRecords: data.count ?? serials.length,
    };
  }, [data, page, serials.length]);

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['item-serials', companyId, itemId] }),
    [companyId, itemId, queryClient]
  );

  const recordActions = useRecordActions({
    modelName: 'Serial Number',
    basePath: '/inventory-management/serial',
    selectedCompany: companyId,
    deleteApiFn: serialApi.delete,
    historyApiFn: serialApi.getHistory,
    modelHistoryApiFn: serialApi.getModelHistory,
    recordLabel: (row) => row?.serial_no || `Serial #${row?.id ?? ''}`,
    onDeleteSuccess: invalidate,
  });

  const { columns } = useSerialTableConfig({ hideItemColumn: true });

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        onClick: (row) => {
          setSelectedSerial(row);
          editModal.show();
        },
      },
      { key: 'delete', onClick: recordActions.deleteConfirmModal.show },
      { key: 'history', onClick: recordActions.recordHistoryModal.show },
    ],
    [editModal, recordActions]
  );

  const handleCreateSerial = useCallback(
    async (payload, form) => {
      setSubmitting(true);
      try {
        await serialApi.create(payload);
        showToast('Serial number created successfully.', 'success');
        createModal.hide();
        await invalidate();
      } catch (err) {
        const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
        if (!mapped) {
          showToast(err?.message || 'Failed to create serial number.', 'danger');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [createModal, invalidate]
  );

  const handleUpdateSerial = useCallback(
    async (payload, form) => {
      if (!selectedSerial?.id) return;
      setSubmitting(true);
      try {
        await serialApi.update(selectedSerial.id, payload);
        showToast('Serial number updated successfully.', 'success');
        editModal.hide();
        setSelectedSerial(null);
        await invalidate();
      } catch (err) {
        const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
        if (!mapped) {
          showToast(err?.message || 'Failed to update serial number.', 'danger');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [selectedSerial, editModal, invalidate]
  );

  if (permissionsLoading) {
    return (
      <div className="p-4 text-center">
        <span className="spinner-border spinner-border-sm me-2" role="status" />
        Checking Serial Permissions…
      </div>
    );
  }

  if (!can?.view) {
    return <AccessDeniedView tabName="Serial Number" onBack={() => {}} />;
  }

  const tableSearchActions = (
    <div className="d-flex align-items-center gap-2">
      {can?.create && (
        <AppButton
          variant="soft-primary"
          size="sm"
          onClick={createModal.show}
          className="d-inline-flex align-items-center gap-1"
          style={{ height: 32 }}
          disabled={!companyId || !itemId}
        >
          <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
          Create Serial
        </AppButton>
      )}
      {can?.auditViewModel && (
        <AppButton
          variant="soft-secondary"
          size="sm"
          onClick={recordActions.modelHistoryModal.show}
          className="d-inline-flex align-items-center gap-1"
          style={{ height: 32 }}
          disabled={!companyId}
        >
          <IconifyIcon icon="solar:history-broken" className="fs-16" />
          History
        </AppButton>
      )}
    </div>
  );

  return (
    <>
      <SmartTableSection
        title="Serial Numbers"
        data={serials}
        columns={columns}
        actions={actions}
        can={can}
        searchPlaceholder="Search by serial number or status…"
        pagination={pagination}
        tableLoading={isLoading}
        searchText={searchText}
        onSearchChange={setSearchText}
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        onPageChange={setPage}
        company={companyId}
        emptyText="No Serial Numbers Found."
        selectCompanyText="No Company Selected."
        searchActions={tableSearchActions}
      />

      <CreateSerialModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        fixedItemId={itemId}
        onSubmit={handleCreateSerial}
        submitting={submitting}
      />

      <CreateSerialModal
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          setSelectedSerial(null);
        }}
        record={selectedSerial}
        companyId={companyId}
        fixedItemId={itemId}
        onSubmit={handleUpdateSerial}
        submitting={submitting}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default ItemSerialsTab;
