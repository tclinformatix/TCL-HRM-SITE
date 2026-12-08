'use client';

import React, { useEffect, useState } from 'react';
import { Alert } from 'react-bootstrap';
import {
  AppButton,
  ModelHistoryButton,
  SmartTableSection,
  useModal,
  useWorkspaceScope,
} from '@/core';
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions';
import useModuleFilters from '@/hooks/useModuleFilters';
import useFetchList from '@/hooks/useFetchList';
import { categoryApi } from '../../utils/structureApi';
import CategoryModal from './components/CategoryModal';
import CategoryDetailModal from './components/CategoryDetailModal';
import { useCategoriesTableConfig } from './hooks/useCategoriesTableConfig';

export default function CategoriesTab() {
  const { companyId, can } = useWorkspaceScope();

  const {
    page,
    pageSize,
    searchText,
    setSearchText,
    handlePageChange,
    handlePageSizeChange,
    activeFilters,
  } = useModuleFilters({
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
  });

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchCategories,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) =>
      categoryApi.list(compId, {
        page: pageNum,
        page_size: size,
        search: activeFlts.search || undefined,
      }),
    { errorMessage: 'Failed to load categories.' }
  );

  const [selected, setSelected] = useState(null);
  const editModal = useModal();
  const detailModal = useModal();

  const load = () => fetchCategories(companyId, page, pageSize, activeFilters);

  const recordActions = useRecordActions({
    modelName: 'Category',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: categoryApi.remove,
    historyApiFn: categoryApi.history,
    modelHistoryApiFn: categoryApi.modelHistory,
    onDeleteSuccess: () => load(),
    recordLabel: (r) => r.name || `#${r.id}`,
  });

  useEffect(() => {
    if (companyId) {
      fetchCategories(companyId, page, pageSize, activeFilters);
    }
  }, [companyId, page, pageSize, activeFilters, fetchCategories]);

  const onCreate = () => {
    setSelected(null);
    editModal.show();
  };
  const onEdit = (row) => {
    setSelected(row);
    editModal.show();
  };
  const onViewDetails = (row) => {
    setSelected(row);
    detailModal.show();
  };

  const { columns, actions } = useCategoriesTableConfig({
    onView: onViewDetails,
    onEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  });

  return (
    <>
      {apiError && (
        <Alert variant="danger" dismissible onClose={() => setApiError(null)} className="mb-3">
          {apiError}
        </Alert>
      )}

      <div className="d-flex justify-content-end align-items-center gap-2 mb-2">
        {can.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            disabled={!companyId}
            onClick={onCreate}
          >
            New Category
          </AppButton>
        )}

        {can.auditViewModel && (
          <ModelHistoryButton
            show={can.auditViewModel}
            onClick={recordActions.modelHistoryModal.show}
          />
        )}
      </div>

      <SmartTableSection
        label="Categories List"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={setSearchText}
        searchPlaceholder="Search categories…"
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={companyId}
        onRowClick={onViewDetails}
        emptyText="No categories yet."
        selectCompanyText="Select a company first."
      />

      <CategoryModal
        show={editModal.open}
        onHide={editModal.hide}
        record={selected}
        onSuccess={load}
      />

      <CategoryDetailModal
        show={detailModal.open}
        onHide={detailModal.hide}
        categoryId={selected?.id}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
}
