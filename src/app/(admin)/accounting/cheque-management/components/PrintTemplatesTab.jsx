'use client';

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  SmartTableSection,
  normalizePaginatedResponse,
  showToast,
  useUrlFilter,
  useWorkspaceScope,
} from '@/core';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import { usePrintTemplateTableConfig } from '../hooks/usePrintTemplateTableConfig';
import ChequeTemplateModal from '../modals/ChequeTemplateModal';
import { chequePrintApi, openPdfBlob } from '../utils/chequePrintApi';

const PrintTemplatesTab = ({
  companyId: companyIdProp,
  uiPermissions: uiPermissionsProp,
  showAlert = showToast,
}) => {
  const workspace = useWorkspaceScope({ optional: true });
  const companyId = companyIdProp ?? workspace?.companyId ?? '';
  const uiPermissions = uiPermissionsProp ?? workspace?.uiPermissions ?? {};

  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const page = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('page_size') || '20', 10);
  const searchParam = searchParams.get('search') || '';

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [busy, setBusy] = useState(false);

  const validCompany =
    Boolean(companyId) && companyId !== 'undefined' && companyId !== 'null';

  const {
    data: listRes,
    isLoading: loading,
    refetch,
  } = useQuery({
    queryKey: ['cheque-print-templates', companyId, page, pageSize, searchParam],
    enabled: Boolean(validCompany && uiPermissions.canView),
    placeholderData: keepPreviousData,
    staleTime: 20_000,
    queryFn: () =>
      chequePrintApi.templates.list({
        company: companyId,
        page,
        page_size: pageSize,
        search: searchParam || undefined,
      }),
  });

  const normalized = normalizePaginatedResponse(listRes, { page, pageSize });
  const items = normalized.results;
  const pagination = {
    currentPage: normalized.currentPage,
    totalPage: normalized.totalPages,
    previousPage: normalized.previous,
    nextPage: normalized.next,
    totalRecords: normalized.count,
  };

  const setDefault = async (t) => {
    try {
      setBusy(true);
      await chequePrintApi.templates.setDefault(t.id, companyId);
      showAlert('Default set', 'success');
      refetch();
    } catch (e) {
      showAlert(e?.message || 'Failed to set default', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const testPrint = async (t) => {
    try {
      const blob = await chequePrintApi.templates.testPrint(t.id, companyId);
      openPdfBlob(blob);
    } catch (e) {
      showAlert(e?.message || 'Test print failed', 'danger');
    }
  };

  const confirmDelete = async () => {
    try {
      setBusy(true);
      setDeleteError('');
      await chequePrintApi.templates.delete(toDelete.id, companyId);
      showAlert('Template deleted', 'success');
      setToDelete(null);
      refetch();
    } catch (e) {
      setDeleteError(e?.message || 'Delete failed');
    } finally {
      setBusy(false);
    }
  };

  const { columns, actions } = usePrintTemplateTableConfig({
    canUpdate: Boolean(uiPermissions.canUpdate),
    canExport: Boolean(uiPermissions.canExport),
    canDelete: Boolean(uiPermissions.canDelete),
    busy,
    testPrint,
    setEditing,
    setShowModal,
    setDefault,
    setToDelete,
    setDeleteError,
  });

  const tablePermissions = {
    view: Boolean(uiPermissions.canView),
    update: Boolean(uiPermissions.canUpdate),
    delete: Boolean(uiPermissions.canDelete),
    auditView: Boolean(uiPermissions.canAuditView),
    auditViewModel: Boolean(uiPermissions.canAuditViewModel),
  };

  return (
    <div>
      {uiPermissions.canCreate && (
        <div className="d-flex justify-content-end align-items-center gap-2 mb-3">
          <FilterActionButtons
            showCreate={Boolean(uiPermissions.canCreate)}
            onCreate={() => {
              setEditing(null);
              setShowModal(true);
            }}
            createLabel="New Template"
            createIcon="solar:plus-broken"
            showReset={false}
          />
        </div>
      )}

      <SmartTableSection
        title="Print Templates"
        titleIcon="solar:printer-2-broken"
        company={companyId}
        data={items}
        columns={columns}
        actions={actions}
        can={tablePermissions}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchParam}
        onSearchChange={(val) => patchUrl({ search: val, page: '1' })}
        searchPlaceholder="Search Templates…"
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        onRowClick={(r) => {
          if (uiPermissions.canUpdate) {
            setEditing(r);
            setShowModal(true);
          }
        }}
        rowClassName={uiPermissions.canUpdate ? 'cursor-pointer' : ''}
        emptyText="No print templates found."
        guideId="cheque-management.templates"
      />

      <ChequeTemplateModal
        show={showModal}
        template={editing}
        companyId={companyId}
        onHide={() => setShowModal(false)}
        onSaved={() => {
          setShowModal(false);
          refetch();
        }}
        showAlert={showAlert}
      />

      <ActionConfirmModal
        show={Boolean(toDelete)}
        onHide={() => {
          setToDelete(null);
          setDeleteError('');
        }}
        onConfirm={confirmDelete}
        variant="danger"
        actionName="Delete Template"
        title="Delete Print Template"
        message="Delete this cheque print template? Printed cheques keep their audit log."
        itemName={toDelete?.name || ''}
        submitting={busy}
        error={deleteError}
      />
    </div>
  );
};

export default PrintTemplatesTab;
