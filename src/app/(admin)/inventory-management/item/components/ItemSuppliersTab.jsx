'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppButton,
  FEATURE_KEYS,
  IconifyIcon,
  SmartTableSection,
  applyServerErrors,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import { EMPTY_PAGINATION } from '@/utils/pagination';
import { itemApi } from '../utils/itemApi';
import { useItemSupplierTableConfig } from '../hooks/useItemSupplierTableConfig';
import SupplierLinkModal from '../modals/SupplierLinkModal';

const ItemSuppliersTab = ({ companyId, itemId, isActive = true }) => {
  const queryClient = useQueryClient();
  const { can } = useFeaturePermissions(FEATURE_KEYS.ITEM, ['view', 'update', 'delete']);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedLink, setSelectedLink] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const linkModal = useModal();
  const deleteConfirm = useModal();

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchText);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchText]);

  const { data, isLoading } = useQuery({
    queryKey: ['item-suppliers', itemId, debouncedSearch, page, pageSize],
    queryFn: () =>
      itemApi.listSuppliers(itemId, {
        search: debouncedSearch || undefined,
        page,
        page_size: pageSize,
      }),
    enabled: Boolean(isActive && itemId),
  });

  const suppliers = useMemo(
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
      totalRecords: data.count ?? suppliers.length,
    };
  }, [data, page, suppliers.length]);

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['item-suppliers', itemId] }),
    [itemId, queryClient]
  );

  const handleTogglePreferred = useCallback(
    async (record) => {
      if (!can?.update || !record?.id) return;
      try {
        await itemApi.setPreferredSupplier(itemId, record.id);
        showToast(`${record.supplier_name || 'Supplier'} set as preferred.`, 'success');
        await invalidate();
      } catch (err) {
        showToast(err?.message || 'Failed to update preferred supplier.', 'danger');
      }
    },
    [can?.update, itemId, invalidate]
  );

  const { columns } = useItemSupplierTableConfig({
    canUpdate: Boolean(can?.update),
    onTogglePreferred: handleTogglePreferred,
  });

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visibleWhen: () => Boolean(can?.update),
        onClick: (record) => {
          setSelectedLink(record);
          linkModal.show();
        },
      },
      {
        key: 'delete',
        label: 'Remove Supplier',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visibleWhen: () => Boolean(can?.update),
        onClick: (record) => {
          setSelectedLink(record);
          deleteConfirm.show();
        },
      },
    ],
    [can?.update, linkModal, deleteConfirm]
  );

  const handleSaveLink = useCallback(
    async (payload, form) => {
      setSubmitting(true);
      try {
        if (selectedLink?.id) {
          await itemApi.updateSupplier(itemId, payload);
          showToast('Linked supplier updated successfully.', 'success');
        } else {
          await itemApi.addSupplier(itemId, payload);
          showToast('Supplier linked successfully.', 'success');
        }
        linkModal.hide();
        setSelectedLink(null);
        await invalidate();
      } catch (err) {
        const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
        if (!mapped) {
          showToast(err?.message || 'Failed to save supplier link.', 'danger');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [itemId, selectedLink, linkModal, invalidate]
  );

  const handleRemoveLink = useCallback(async () => {
    if (!selectedLink?.id) return;
    setSubmitting(true);
    try {
      await itemApi.removeSupplier(itemId, selectedLink.id);
      showToast('Supplier unlinked successfully.', 'success');
      deleteConfirm.hide();
      setSelectedLink(null);
      await invalidate();
    } catch (err) {
      showToast(err?.message || 'Failed to remove supplier link.', 'danger');
    } finally {
      setSubmitting(false);
    }
  }, [itemId, selectedLink, deleteConfirm, invalidate]);

  const linkSupplierButton = can?.update ? (
    <AppButton
      variant="soft-primary"
      size="sm"
      className="d-inline-flex align-items-center gap-1"
      style={{ height: 32 }}
      onClick={() => {
        setSelectedLink(null);
        linkModal.show();
      }}
    >
      <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
      Link Supplier
    </AppButton>
  ) : null;

  return (
    <>
      <SmartTableSection
        title="Linked Suppliers"
        data={suppliers}
        columns={columns}
        actions={actions}
        can={{ update: Boolean(can?.update), delete: Boolean(can?.update) }}
        searchPlaceholder="Search by supplier name or SKU…"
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
        company={itemId}
        emptyText="No suppliers linked to this item."
        selectCompanyText="No item selected."
        searchActions={linkSupplierButton}
        bordered
      />

      <SupplierLinkModal
        show={linkModal.open}
        onHide={() => {
          linkModal.hide();
          setSelectedLink(null);
        }}
        companyId={companyId}
        editingRecord={selectedLink}
        onSubmit={handleSaveLink}
        submitting={submitting}
      />

      <ActionConfirmModal
        show={deleteConfirm.open}
        onHide={() => {
          deleteConfirm.hide();
          setSelectedLink(null);
        }}
        onConfirm={handleRemoveLink}
        actionName="Remove Link"
        variant="danger"
        icon="solar:close-circle-broken"
        message="Are you sure you want to remove the link to this supplier?"
        itemName={selectedLink?.supplier_name}
        submitting={submitting}
      />
    </>
  );
};

export default ItemSuppliersTab;
