'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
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
import { uomApi } from '@/app/(admin)/inventory-management/unit-of-measurement/utils/uomApi';
import { useUomTableConfig } from '@/app/(admin)/inventory-management/unit-of-measurement/hooks/useUomTableConfig';
import CreateUomModal from '@/app/(admin)/inventory-management/unit-of-measurement/modals/CreateUomModal';

const ItemUomsTab = ({ companyId, isActive = true }) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    FEATURE_KEYS.UNIT_OF_MEASUREMENT,
    ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']
  );

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const createModal = useModal();

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchText);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchText]);

  const { data, isLoading } = useQuery({
    queryKey: ['item-tab-uoms', companyId, debouncedSearch, page, pageSize],
    queryFn: () =>
      uomApi.get({
        company_id: companyId,
        search: debouncedSearch || undefined,
        page,
        page_size: pageSize,
      }),
    enabled: Boolean(isActive && companyId && can?.view),
  });

  const uoms = useMemo(() => (Array.isArray(data) ? data : data?.results || []), [data]);

  const pagination = useMemo(() => {
    if (!data || Array.isArray(data)) return EMPTY_PAGINATION;
    return {
      currentPage: data.current_page ?? page,
      totalPage: data.total_pages ?? 1,
      previousPage: data.previous ?? null,
      nextPage: data.next ?? null,
      totalRecords: data.count ?? uoms.length,
    };
  }, [data, page, uoms.length]);

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['item-tab-uoms', companyId] }),
    [companyId, queryClient]
  );

  const recordActions = useRecordActions({
    modelName: 'UOM',
    basePath: '/inventory-management/unit-of-measurement',
    selectedCompany: companyId,
    deleteApiFn: uomApi.delete,
    historyApiFn: uomApi.getHistory,
    modelHistoryApiFn: uomApi.getModelHistory,
    recordLabel: (row) => row?.name || `UOM #${row?.id ?? ''}`,
    onDeleteSuccess: invalidate,
  });

  const { columns } = useUomTableConfig();

  const actions = useMemo(
    () => [
      { key: 'view', onClick: recordActions.handleView },
      { key: 'delete', onClick: recordActions.deleteConfirmModal.show },
      { key: 'history', onClick: recordActions.recordHistoryModal.show },
    ],
    [recordActions]
  );

  const handleCreateUom = useCallback(
    async (payload, form) => {
      setSubmitting(true);
      try {
        const res = await uomApi.create(payload);
        showToast('UOM created successfully.', 'success');
        createModal.hide();
        await invalidate();
        if (res?.id) {
          router.push(
            `/inventory-management/unit-of-measurement/${res.id}?company=${encodeURIComponent(companyId)}`
          );
        }
      } catch (err) {
        const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
        if (!mapped) {
          showToast(err?.message || 'Failed to create UOM.', 'danger');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [companyId, createModal, invalidate, router]
  );

  if (permissionsLoading) {
    return (
      <div className="p-4 text-center">
        <span className="spinner-border spinner-border-sm me-2" role="status" />
        Checking UOM Permissions…
      </div>
    );
  }

  if (!can?.view) {
    return <AccessDeniedView tabName="Unit of Measurement" onBack={() => {}} />;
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
          disabled={!companyId}
        >
          <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
          Create UOM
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
        title="Units of Measurement"
        data={uoms}
        columns={columns}
        actions={actions}
        can={can}
        searchPlaceholder="Search by name or symbol…"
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
        onRowClick={recordActions.handleView}
        emptyText="No UOMs Found."
        selectCompanyText="No Company Selected."
        searchActions={tableSearchActions}
      />

      <CreateUomModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        onSubmit={handleCreateUom}
        submitting={submitting}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default ItemUomsTab;
