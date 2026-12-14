'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  FEATURE_KEYS,
  HistoryViewModal,
  IconifyIcon,
  SmartTableSection,
  getDropdownConfig,
  handleFormError,
  normalizePaginatedResponse,
  parseDropdownOptions,
  showToast,
  useModal,
  useUrlFilter,
  useWorkspaceScope,
} from '@/core';
import BankFilters from './BankFilters';
import BankModal from '../modals/BankModal';
import BranchesModal from '../modals/BranchesModal';
import { bankApi } from '../utils/bankApi';
import { useBankTableConfig } from '../hooks/useBankTableConfig';

const BankTab = ({
  companyId: companyIdProp,
  companies: companiesProp,
  onCompanyChange: onCompanyChangeProp,
  uiPermissions: uiPermissionsProp,
  canByFeature: canByFeatureProp,
  navigateTab: navigateTabProp,
}) => {
  const workspace = useWorkspaceScope({ optional: true });
  const companyId = companyIdProp ?? workspace?.companyId ?? '';
  const companies = companiesProp ?? workspace?.companies ?? [];
  const onCompanyChange = onCompanyChangeProp ?? workspace?.setCompanyId;
  const uiPermissions = uiPermissionsProp ?? workspace?.uiPermissions ?? {};
  const canByFeature = canByFeatureProp ?? workspace?.canByFeature ?? {};
  const navigateTab = navigateTabProp ?? workspace?.navigateTab;

  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const queryClient = useQueryClient();

  const pageNo = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('page_size') || '10', 10);
  const searchText = searchParams.get('search') || '';
  const statusFilter = searchParams.get('status') || '';

  const { data: utilsRes } = useQuery({
    queryKey: ['bank-management-utils', companyId],
    enabled: Boolean(companyId),
    staleTime: 60_000,
    queryFn: () => bankApi.getBankUtils(companyId),
  });

  const statusOptions = useMemo(() => {
    const parsed = parseDropdownOptions(utilsRes?.status);
    return parsed.length ? parsed : getDropdownConfig('erp_acc_bank_status')?.options || [];
  }, [utilsRes?.status]);

  const {
    data: listRes,
    isLoading: tableLoading,
    refetch,
  } = useQuery({
    queryKey: ['bank-management-banks', companyId, pageNo, pageSize, searchText, statusFilter],
    enabled: Boolean(companyId),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: () =>
      bankApi.banks.list({
        company: companyId,
        status: statusFilter,
        page: pageNo,
        pageSize,
        search: searchText,
      }),
  });

  const normalized = normalizePaginatedResponse(listRes, { page: pageNo, pageSize });
  const banks = normalized.results;
  const pagination = {
    currentPage: normalized.currentPage,
    totalPage: normalized.totalPages,
    previousPage: normalized.previous,
    nextPage: normalized.next,
    totalRecords: normalized.count,
  };

  const bankModal = useModal();
  const branchesModal = useModal();
  const historyModal = useModal();
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState('create');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const openCreate = useCallback(() => {
    setSelected(null);
    setMode('create');
    setModalError('');
    bankModal.show();
  }, [bankModal]);

  const openEdit = useCallback(
    (row) => {
      setSelected(row);
      setMode('edit');
      setModalError('');
      bankModal.show();
    },
    [bankModal]
  );

  const handleSave = async (payload, form) => {
    setSubmitting(true);
    setModalError('');
    try {
      if (mode === 'create') {
        await bankApi.banks.create(payload);
        showToast('Bank created', 'success');
      } else {
        await bankApi.banks.update(selected.id, payload);
        showToast('Bank updated', 'success');
      }
      bankModal.hide();
      queryClient.invalidateQueries({ queryKey: ['bank-management-utils', companyId] });
      refetch();
    } catch (err) {
      const msg = handleFormError(err, form, {
        fallbackMessage: 'Failed to save bank',
        toast: false,
      });
      setModalError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const onManageBranches = useCallback(
    (row) => {
      setSelected(row);
      branchesModal.show();
    },
    [branchesModal]
  );

  const canViewAccounts = Boolean(canByFeature?.[FEATURE_KEYS.BANK_ACCOUNTS]?.view && navigateTab);

  const openAccounts = useCallback(
    (row) => {
      if (canViewAccounts && row?.id) {
        navigateTab('accounts', {
          params: { bank: String(row.id), page: '1' },
          clearParams: ['page_size', 'search', 'status'],
        });
      } else {
        onManageBranches(row);
      }
    },
    [canViewAccounts, navigateTab, onManageBranches]
  );

  const { columns, actions } = useBankTableConfig({
    openEdit,
    onOpenAccounts: canViewAccounts ? openAccounts : null,
    onManageBranches,
    canManageBranches: Boolean(uiPermissions.canView),
    canAddBranches: Boolean(uiPermissions.canCreate),
  });

  const banksMissingBranches = useMemo(
    () =>
      uiPermissions.canCreate
        ? banks.filter((bank) => Number(bank?.branch_count ?? 0) === 0).length
        : 0,
    [banks, uiPermissions.canCreate]
  );

  const tablePermissions = {
    view: Boolean(uiPermissions.canView),
    update: Boolean(uiPermissions.canUpdate),
    delete: Boolean(uiPermissions.canDelete),
    auditView: Boolean(uiPermissions.canAuditView),
    auditViewModel: Boolean(uiPermissions.canAuditViewModel),
  };

  return (
    <div>
      <BankFilters
        showCompany={false}
        companies={companies}
        company={companyId}
        onCompanyChange={onCompanyChange}
        statusOptions={statusOptions}
        status={statusFilter}
        onStatusChange={(val) => patchUrl({ status: val, page: '1' })}
        onResetFilters={() => patchUrl({ status: '', search: '', page: '1' })}
        createLabel="Add Bank"
        onCreate={openCreate}
        canCreate={Boolean(uiPermissions.canCreate)}
        canAuditViewModel={Boolean(uiPermissions.canAuditViewModel)}
        onOpenHistory={historyModal.show}
        guideId="bank-management"
      />

      {banksMissingBranches > 0 && (
        <div className="bg-warning bg-opacity-10 text-body p-2 rounded mb-3 small d-flex align-items-start">
          <IconifyIcon
            icon="solar:map-point-add-broken"
            className="me-2 mt-1 fs-16 flex-shrink-0 text-warning"
          />
          <span>
            <span className="fw-semibold">{banksMissingBranches}</span>
            {banksMissingBranches === 1 ? ' bank has ' : ' banks have '}
            no branches registered yet. Adding them is optional, but it lets bank accounts be tied
            to a real branch and routing number instead of a typed-in name.
          </span>
        </div>
      )}

      <SmartTableSection
        title="Banks"
        titleIcon="solar:buildings-2-broken"
        company={companyId}
        data={banks}
        columns={columns}
        actions={actions}
        can={tablePermissions}
        pagination={pagination}
        tableLoading={tableLoading}
        searchPlaceholder="Search by Name, Short Name, Country, Status…"
        searchText={searchText}
        onSearchChange={(val) => patchUrl({ search: val, page: '1' })}
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        onRowClick={openAccounts}
        rowClassName="entity-list-row cursor-pointer"
        guideId="bank-management.banks"
      />

      <BankModal
        show={bankModal.open}
        mode={mode}
        bank={selected}
        companyId={companyId}
        onHide={bankModal.hide}
        onSave={handleSave}
        submitting={submitting}
        error={modalError}
      />

      <BranchesModal
        show={branchesModal.open}
        bank={selected}
        onHide={branchesModal.hide}
        showAlert={showToast}
        canCreate={Boolean(uiPermissions.canCreate)}
        onBranchAdded={() => refetch()}
      />

      <HistoryViewModal
        show={historyModal.open}
        fetchData={() => bankApi.banks.getModelHistory()}
        onHide={historyModal.hide}
        modelName="Bank"
      />
    </div>
  );
};

export default BankTab;
