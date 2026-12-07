'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  IconifyIcon,
  SmartTableSection,
  getDropdownConfig,
  normalizePaginatedResponse,
  parseDropdownOptions,
  showToast,
  useModal,
  useUrlFilter,
} from '@/core';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import BankFilters from './BankFilters';
import BankAccountModal from '../modals/BankAccountModal';
import ChangeStatusModal from '../modals/ChangeStatusModal';
import AccountDetailsModal from '../modals/AccountDetailsModal';
import { bankApi } from '../utils/bankApi';
import { useBankAccountTableConfig } from '../hooks/useBankAccountTableConfig';

const BankAccountTab = ({ companyId, companies = [], onCompanyChange, uiPermissions }) => {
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
      bankApi.accounts.fetch({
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

  const handleSave = async (payload) => {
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
      setModalError(err?.message || 'Failed to save bank account');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async ({ status: to, note }) => {
    setSubmitting(true);
    setModalError('');
    try {
      await bankApi.accounts.changeStatus(selected.id, { status: to, note });
      showToast('Status updated', 'success');
      statusModal.hide();
      refetch();
    } catch (err) {
      setModalError(err?.message || 'Failed to change status');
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
    canUpdate: uiPermissions.canUpdate,
  });

  const tablePermissions = {
    view: uiPermissions.canView,
    update: uiPermissions.canUpdate,
    delete: uiPermissions.canDelete,
    auditView: uiPermissions.canAuditView,
    auditViewModel: uiPermissions.canAuditViewModel,
  };

  return (
    <div className="p-3 pt-2">
      <BankFilters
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
        canCreate={uiPermissions.canCreate}
        canAuditViewModel={uiPermissions.canAuditViewModel}
        onOpenHistory={historyModal.show}
        guideId="bank-management"
      />

      {!companyId && (
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>Select a company to view and manage its bank accounts.</span>
        </div>
      )}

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
