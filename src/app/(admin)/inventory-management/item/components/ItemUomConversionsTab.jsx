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
import { uomConversionApi } from '@/app/(admin)/inventory-management/uom-conversion/utils/uomConversionApi';
import { useUomConversionTableConfig } from '@/app/(admin)/inventory-management/uom-conversion/hooks/useUomConversionTableConfig';
import CreateUomConversionModal from '@/app/(admin)/inventory-management/uom-conversion/modals/CreateUomConversionModal';

const ItemUomConversionsTab = ({ companyId, isActive = true }) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    FEATURE_KEYS.UOM_CONVERSION,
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
    queryKey: ['item-tab-uom-conversions', companyId, debouncedSearch, page, pageSize],
    queryFn: () =>
      uomConversionApi.get({
        company_id: companyId,
        search: debouncedSearch || undefined,
        page,
        page_size: pageSize,
      }),
    enabled: Boolean(isActive && companyId && can?.view),
  });

  const conversions = useMemo(
    () => (Array.isArray(data) ? data : data?.results || []),
    [data]
  );

  const pagination = useMemo(() => {
    if (!data || Array.isArray(data)) return EMPTY_PAGINATION;
    return {
      currentPage: data.current_page ?? page,
      totalPage: data.total_pages ?? 1,
      previousPage: data.previous ?? null,
      nextPage: data.next ?? null,
      totalRecords: data.count ?? conversions.length,
    };
  }, [data, page, conversions.length]);

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['item-tab-uom-conversions', companyId] }),
    [companyId, queryClient]
  );

  const recordActions = useRecordActions({
    modelName: 'UOM Conversion',
    basePath: '/inventory-management/uom-conversion',
    selectedCompany: companyId,
    deleteApiFn: uomConversionApi.delete,
    historyApiFn: uomConversionApi.getHistory,
    modelHistoryApiFn: uomConversionApi.getModelHistory,
    recordLabel: (row) =>
      row?.from_uom_name && row?.to_uom_name
        ? `${row.from_uom_name} → ${row.to_uom_name}`
        : `Conversion #${row?.id ?? ''}`,
    onDeleteSuccess: invalidate,
  });

  const { columns } = useUomConversionTableConfig();

  const actions = useMemo(
    () => [
      { key: 'view', onClick: recordActions.handleView },
      { key: 'delete', onClick: recordActions.deleteConfirmModal.show },
      { key: 'history', onClick: recordActions.recordHistoryModal.show },
    ],
    [recordActions]
  );

  const handleCreateConversion = useCallback(
    async (payload, form) => {
      setSubmitting(true);
      try {
        const res = await uomConversionApi.create(payload);
        showToast('UOM conversion created successfully.', 'success');
        createModal.hide();
        await invalidate();
        if (res?.id) {
          router.push(
            `/inventory-management/uom-conversion/${res.id}?company=${encodeURIComponent(companyId)}`
          );
        }
      } catch (err) {
        const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
        if (!mapped) {
          showToast(err?.message || 'Failed to create UOM conversion.', 'danger');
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
        Checking UOM Conversion Permissions…
      </div>
    );
  }

  if (!can?.view) {
    return <AccessDeniedView tabName="UOM Conversion" onBack={() => {}} />;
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
          Create Conversion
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
        title="UOM Conversions"
        data={conversions}
        columns={columns}
        actions={actions}
        can={can}
        searchPlaceholder="Search by UOM name…"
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
        emptyText="No UOM Conversions Found."
        selectCompanyText="No Company Selected."
        searchActions={tableSearchActions}
      />

      <CreateUomConversionModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        onSubmit={handleCreateConversion}
        submitting={submitting}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default ItemUomConversionsTab;
