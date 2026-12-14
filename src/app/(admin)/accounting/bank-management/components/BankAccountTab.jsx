'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  HistoryViewModal,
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
import BankAccountModal from '../modals/BankAccountModal';
import ChangeStatusModal from '../modals/ChangeStatusModal';
import AccountDetailsModal from '../modals/AccountDetailsModal';
import { bankApi } from '../utils/bankApi';
import { useBankAccountTableConfig } from '../hooks/useBankAccountTableConfig';

const BankAccountTab = ({
  companyId: companyIdProp,
  companies: companiesProp,
  onCompanyChange: onCompanyChangeProp,
  uiPermissions: uiPermissionsProp,
}) => {
  const workspace = useWorkspaceScope({ optional: true });
  const companyId = companyIdProp ?? workspace?.companyId ?? '';
  const companies = companiesProp ?? workspace?.companies ?? [];
  const onCompanyChange = onCompanyChangeProp ?? workspace?.setCompanyId;
  const uiPermissions = uiPermissionsProp ?? workspace?.uiPermissions ?? {};

  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const pageNo = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('page_size') || '10', 10);
  const searchText = searchParams.get('search') || '';
  const bankFilter = searchParams.get('bank') || '';
  const statusFilter = searchParams.get('status') || '';

  const { data: utilsRes } = useQuery({
    queryKey: ['bank-account-utils', companyId],
    enabled: Boolean(companyId),
    staleTime: 60_000,
    queryFn: () => bankApi.getBankAccountUtils(companyId),
  });

  const bankOptions = useMemo(
    () =>
      (utilsRes?.banks || []).map((b) => ({
        value: String(b.id),
        label: b.name,
      })),
    [utilsRes?.banks]
  );

  const statusOptions = useMemo(() => {
    const parsed = parseDropdownOptions(utilsRes?.status);
    return parsed.length
      ? parsed
      : getDropdownConfig('erp_acc_bank_account_status')?.options || [];
  }, [utilsRes?.status]);

  const {
    data: listRes,
    isLoading: tableLoading,
    refetch,
  } = useQuery({
    queryKey: [
      'bank-management-accounts',
      companyId,
      pageNo,
      pageSize,
      searchText,
      bankFilter,
      statusFilter,
    ],
    enabled: Boolean(companyId),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: () =>
      bankApi.accounts.list({
        company: companyId,
        bank: bankFilter,
        status: statusFilter,
        page: pageNo,
        pageSize,
        search: searchText,
      }),
  });

  const normalized = normalizePaginatedResponse(listRes, { page: pageNo, pageSize });
  const accounts = normalized.results;
  const pagination = {
    currentPage: normalized.currentPage,
    totalPage: normalized.totalPages,
    previousPage: normalized.previous,
    nextPage: normalized.next,
    totalRecords: normalized.count,
  };

  const accountModal = useModal();
  const statusModal = useModal();
  const detailsModal = useModal();
  const historyModal = useModal();

  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState('create');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const openCreate = useCallback(() => {
    setSelected(null);
    setMode('create');
    setModalError('');
    accountModal.show();
  }, [accountModal]);

  const openEdit = useCallback(
    async (row) => {
      setModalError('');
      setMode('edit');
      try {
        const detail = await bankApi.accounts.get(row.id);
        setSelected(detail);
        accountModal.show();
      } catch (err) {
        showToast(err?.message || 'Failed to load account', 'danger');
      }
    },
    [accountModal]
  );

  const handleSave = async (payload, form) => {
    setSubmitting(true);
    setModalError('');
    try {
      if (mode === 'create') {
        await bankApi.accounts.create(payload);
        showToast('Bank account created', 'success');
      } else {
        await bankApi.accounts.update(selected.id, payload);
        showToast('Bank account updated', 'success');
      }
      accountModal.hide();
      refetch();
    } catch (err) {
      const msg = handleFormError(err, form, {
        fallbackMessage: 'Failed to save bank account',
        toast: false,
      });
      setModalError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async ({ status: to, note }, form) => {
    setSubmitting(true);
    setModalError('');
    try {
      await bankApi.accounts.changeStatus(selected.id, { status: to, note });
      showToast('Status updated', 'success');
      statusModal.hide();
      refetch();
    } catch (err) {
      const msg = handleFormError(err, form, {
        fallbackMessage: 'Failed to change status',
        toast: false,
      });
      setModalError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const onViewDetails = useCallback(
    (row) => {
      setSelected(row);
      detailsModal.show();
    },
    [detailsModal]
  );

  const onChangeStatus = useCallback(
    (row) => {
      setSelected(row);
      setModalError('');
      statusModal.show();
    },
    [statusModal]
  );

  const { columns, actions } = useBankAccountTableConfig({
    openEdit,
    onViewDetails,
    onChangeStatus,
    canUpdate: Boolean(uiPermissions.canUpdate),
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
      <BankFilters
        showCompany={false}
        companies={companies}
        company={companyId}
        onCompanyChange={onCompanyChange}
        bankOptions={bankOptions}
        bank={bankFilter}
        onBankChange={(val) => patchUrl({ bank: val, page: '1' })}
        statusOptions={statusOptions}
        status={statusFilter}
        onStatusChange={(val) => patchUrl({ status: val, page: '1' })}
        onResetFilters={() => patchUrl({ bank: '', status: '', search: '', page: '1' })}
        createLabel="Add Bank Account"
        onCreate={openCreate}
        canCreate={Boolean(uiPermissions.canCreate)}
        canAuditViewModel={Boolean(uiPermissions.canAuditViewModel)}
        onOpenHistory={historyModal.show}
        guideId="bank-management"
      />

      <SmartTableSection
        title="Bank Accounts"
        titleIcon="solar:card-2-broken"
        company={companyId}
        data={accounts}
        columns={columns}
        actions={actions}
        can={tablePermissions}
        pagination={pagination}
        tableLoading={tableLoading}
        searchPlaceholder="Search by Account Name, Number, Branch, Status…"
        searchText={searchText}
        onSearchChange={(val) => patchUrl({ search: val, page: '1' })}
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        onRowClick={onViewDetails}
        rowClassName="entity-list-row cursor-pointer"
        guideId="bank-management.accounts"
      />

      <BankAccountModal
        show={accountModal.open}
        mode={mode}
        account={selected}
        companyId={companyId}
        onHide={accountModal.hide}
        onSave={handleSave}
        submitting={submitting}
        error={modalError}
        showAlert={showToast}
      />

      <ChangeStatusModal
        show={statusModal.open}
        account={selected}
        onHide={statusModal.hide}
        onConfirm={handleStatusChange}
        submitting={submitting}
        error={modalError}
      />

      <AccountDetailsModal
        show={detailsModal.open}
        account={selected}
        onHide={detailsModal.hide}
        showAlert={showToast}
      />

      <HistoryViewModal
        show={historyModal.open}
        fetchData={() => bankApi.accounts.getModelHistory()}
        onHide={historyModal.hide}
        modelName="Bank Account"
      />
    </div>
  );
};

export default BankAccountTab;
