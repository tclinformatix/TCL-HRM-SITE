'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  FEATURE_KEYS,
  ModuleActionModals,
  SmartTableSection,
  UniversalSearchableDropdown,
  applyServerErrors,
  showToast,
  useFeaturePermissions,
  useModal,
  useRecordActions,
} from '@/core';
import ExportButtons from '@/components/ui/ExportButtons';
import { EMPTY_PAGINATION } from '@/utils/pagination';
import { binLocationApi } from '../../utils/binLocationApi';
import { useBinLocationTableConfig } from '../../hooks/useBinLocationTableConfig';
import CreateBinLocationModal from '../../modals/CreateBinLocationModal';
import BinLocationDetailModal from './BinLocationDetailModal';

const STATUS_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

const WarehouseBinLocationsSection = ({
  warehouseId,
  companyId,
  warehouseCode = '',
  warehouseName = '',
}) => {
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [selectedBin, setSelectedBin] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const createModal = useModal();
  const editModal = useModal();
  const detailModal = useModal();

  const { loading: permissionsLoading, can } = useFeaturePermissions(FEATURE_KEYS.BIN_LOCATION, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ]);
  const { can: reportsCan } = useFeaturePermissions(FEATURE_KEYS.INVENTORY_REPORTS, ['export']);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchText]);

  const { data, isLoading } = useQuery({
    queryKey: [
      'warehouse-bin-locations',
      companyId,
      warehouseId,
      status,
      debouncedSearch,
      page,
      pageSize,
    ],
    queryFn: () =>
      binLocationApi.get({
        company_id: companyId,
        warehouse_id: warehouseId,
        is_active: status || undefined,
        search: debouncedSearch || undefined,
        page,
        page_size: pageSize,
      }),
    enabled: Boolean(!permissionsLoading && can?.view && companyId && warehouseId),
  });

  const binLocations = useMemo(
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
      totalRecords: data.count ?? binLocations.length,
    };
  }, [data, page, binLocations.length]);

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({
      queryKey: ['warehouse-bin-locations', companyId, warehouseId],
    });
    if (selectedBin?.id) {
      queryClient.invalidateQueries({ queryKey: ['bin-location-detail', selectedBin.id] });
    }
  }, [companyId, warehouseId, selectedBin?.id, queryClient]);

  const recordActions = useRecordActions({
    modelName: 'Bin Location',
    basePath: '/inventory-management/warehouse-management',
    selectedCompany: companyId,
    deleteApiFn: binLocationApi.delete,
    historyApiFn: binLocationApi.getHistory,
    modelHistoryApiFn: binLocationApi.getModelHistory,
    recordLabel: (row) => row?.name || `Bin #${row?.id ?? ''}`,
    onDeleteSuccess: invalidate,
  });

  const openBinDetail = useCallback(
    (row) => {
      setSelectedBin(row);
      detailModal.show();
    },
    [detailModal]
  );

  const { columns } = useBinLocationTableConfig();

  const actions = useMemo(
    () => [
      { key: 'view', onClick: openBinDetail },
      {
        key: 'edit',
        onClick: (row) => {
          setSelectedBin(row);
          editModal.show();
        },
      },
      { key: 'delete', onClick: recordActions.deleteConfirmModal.show },
      { key: 'history', onClick: recordActions.recordHistoryModal.show },
    ],
    [openBinDetail, editModal, recordActions]
  );

  const handleCreateBin = useCallback(
    async (payload, form) => {
      setSubmitting(true);
      try {
        await binLocationApi.create(payload);
        showToast('Bin Location created successfully.', 'success');
        createModal.hide();
        setPage(1);
        invalidate();
      } catch (err) {
        const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
        if (!mapped) {
          showToast(err?.message || 'Failed to create bin location.', 'danger');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [createModal, invalidate]
  );

  const handleUpdateBin = useCallback(
    async (payload, form) => {
      if (!selectedBin?.id) return;
      setSubmitting(true);
      try {
        await binLocationApi.update(selectedBin.id, payload);
        showToast('Bin Location updated successfully.', 'success');
        editModal.hide();
        invalidate();
      } catch (err) {
        const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
        if (!mapped) {
          showToast(err?.message || 'Failed to update bin location.', 'danger');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [selectedBin, editModal, invalidate]
  );

  if (permissionsLoading || !can?.view) return null;

  return (
    <div className="mt-3">
      <SmartTableSection
        title="Bin Locations"
        data={binLocations}
        columns={columns}
        actions={actions}
        can={can}
        searchPlaceholder="Search by bin name or code…"
        pagination={pagination}
        tableLoading={isLoading}
        searchText={searchText}
        onSearchChange={setSearchText}
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(Number(size));
          setPage(1);
        }}
        onPageChange={setPage}
        company={companyId}
        onRowClick={openBinDetail}
        emptyText="No Bin Locations Found."
        selectCompanyText="No Company Selected."
        headerActions={
          <div className="d-flex gap-2">
            <ExportButtons
              slug="bin"
              companyId={companyId}
              filters={{ warehouse_id: warehouseId }}
              canExport={Boolean(reportsCan?.export)}
              disabled={!companyId || !warehouseId}
            />
            {can?.create && (
              <AppButton
                variant="primary"
                size="sm"
                icon="solar:add-circle-broken"
                onClick={createModal.show}
                disabled={!companyId || !warehouseId}
              >
                Create Bin Location
              </AppButton>
            )}
          </div>
        }
        searchActions={
          <div style={{ width: 150 }}>
            <UniversalSearchableDropdown
              options={STATUS_OPTIONS}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              placeholder="All Statuses"
              showIcon={false}
              size="md"
              searchable={false}
            />
          </div>
        }
      />

      <CreateBinLocationModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateBin}
        warehouseId={warehouseId}
        warehouseCode={warehouseCode}
        warehouseName={warehouseName}
        submitting={submitting}
      />

      <CreateBinLocationModal
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          setSelectedBin(null);
        }}
        record={selectedBin}
        onSubmit={handleUpdateBin}
        warehouseId={warehouseId}
        warehouseCode={warehouseCode}
        warehouseName={warehouseName}
        submitting={submitting}
      />

      <BinLocationDetailModal
        show={detailModal.open}
        onHide={() => {
          detailModal.hide();
        }}
        binId={selectedBin?.id}
        can={can}
        onEdit={(bin) => {
          detailModal.hide();
          if (bin) setSelectedBin(bin);
          editModal.show();
        }}
        onHistory={(bin) => {
          if (bin) recordActions.recordHistoryModal.show(bin);
        }}
      />

      <ModuleActionModals recordActions={recordActions} />
    </div>
  );
};

export default WarehouseBinLocationsSection;
