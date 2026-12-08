'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  AppButton,
  ModelHistoryButton,
  ModuleActionModals,
  SmartTableSection,
  normalizePaginatedResponse,
  showToast,
  useRecordActions,
  useUrlFilter,
  useWorkspaceScope,
} from '@/core';
import { useDepositSlipTableConfig } from '../hooks/useDepositSlipTableConfig';
import { useChequeBankAccounts } from '../hooks/useChequeBankAccounts';
import DepositSlipModal from '../modals/DepositSlipModal';
import DepositSlipChequesModal from '../modals/DepositSlipChequesModal';
import { chequeApi } from '../utils/chequeApi';

const DepositSlipTableSection = ({
  companyId: companyIdProp,
  uiPermissions: uiPermissionsProp,
  showAlert = showToast,
}) => {
  const workspace = useWorkspaceScope({ optional: true });
  const companyId = companyIdProp ?? workspace?.companyId ?? '';
  const uiPermissions = uiPermissionsProp ?? workspace?.uiPermissions ?? {};

  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const bankAccount = searchParams.get('bank') || '';
  const { bankAccounts } = useChequeBankAccounts(companyId);

  const pageNo = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('page_size') || '20', 10);
  const searchText = searchParams.get('search') || '';

  const [showModal, setShowModal] = useState(false);
  const [chequesSlip, setChequesSlip] = useState(null);

  const {
    data: listRes,
    isLoading: loading,
    refetch,
  } = useQuery({
    queryKey: ['cheque-mgmt-slips', companyId, searchText, pageNo, pageSize],
    enabled: Boolean(companyId),
    placeholderData: keepPreviousData,
    staleTime: 20_000,
    queryFn: () =>
      chequeApi.slips.list({
        company: companyId,
        page: pageNo,
        page_size: pageSize,
        search: searchText || undefined,
      }),
  });

  const normalized = normalizePaginatedResponse(listRes, { page: pageNo, pageSize });
  const items = normalized.results;
  const pagination = {
    currentPage: normalized.currentPage,
    totalPage: normalized.totalPages,
    previousPage: normalized.previous,
    nextPage: normalized.next,
    totalRecords: normalized.count,
  };

  useEffect(() => {
    if (searchParams.get('openDeposit') === 'true') {
      setShowModal(true);
      patchUrl({ openDeposit: '' });
    }
  }, [searchParams, patchUrl]);

  useEffect(() => {
    const slipId = searchParams.get('openDepositSlipId');
    if (slipId) {
      (async () => {
        try {
          const res = await chequeApi.slips.get(slipId);
          setChequesSlip(res?.data ?? res);
        } catch (e) {
          showAlert?.(`Failed to load deposit slip: ${e?.message || 'Error'}`, 'danger');
        } finally {
          patchUrl({ openDepositSlipId: '' });
        }
      })();
    }
  }, [searchParams, patchUrl, showAlert]);

  const recordActions = useRecordActions({
    modelName: 'Deposit Slip',
    selectedCompany: companyId,
    urlCompanyKey: 'company',
    historyApiFn: chequeApi.slips.getHistory,
    modelHistoryApiFn: chequeApi.slips.getModelHistory,
  });

  const { columns, actions } = useDepositSlipTableConfig({
    canUpdate: Boolean(uiPermissions.canUpdate),
    canAuditView: Boolean(uiPermissions.canAuditView),
    setChequesSlip,
    handleShowRecordHistory: recordActions.recordHistoryModal.show,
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
      {(uiPermissions.canAuditViewModel || uiPermissions.canCreate) && (
        <div className="d-flex justify-content-end align-items-center gap-2 mb-3">
          <ModelHistoryButton
            show={Boolean(uiPermissions.canAuditViewModel)}
            onClick={recordActions.modelHistoryModal.show}
          />
          {uiPermissions.canCreate && (
            <AppButton
              pill
              variant="primary"
              size="sm"
              onClick={() => setShowModal(true)}
              icon="solar:plus-broken"
            >
              New Deposit Slip
            </AppButton>
          )}
        </div>
      )}

      <SmartTableSection
        title="Deposit Slips"
        titleIcon="solar:bill-check-broken"
        company={companyId}
        data={items}
        columns={columns}
        actions={actions}
        can={tablePermissions}
        pagination={pagination}
        tableLoading={loading}
        searchText={searchText}
        onSearchChange={(val) => patchUrl({ search: val, page: '1' })}
        pageSize={pageSize}
        onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        onRowClick={(r) => uiPermissions.canUpdate && setChequesSlip(r)}
        rowClassName={uiPermissions.canUpdate ? 'cursor-pointer' : ''}
        emptyText="No deposit slips found."
        guideId="cheque-management.slips"
      />

      <DepositSlipModal
        show={showModal}
        companyId={companyId}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => setShowModal(false)}
        onSaved={() => {
          setShowModal(false);
          refetch();
        }}
        showAlert={showAlert}
      />

      <DepositSlipChequesModal
        slip={chequesSlip}
        companyId={companyId}
        autoSelectChequeId={searchParams.get('autoSelectChequeId')}
        onHide={() => {
          setChequesSlip(null);
          patchUrl({ autoSelectChequeId: '' });
        }}
        onSaved={() => {
          setChequesSlip(null);
          patchUrl({ autoSelectChequeId: '' });
          refetch();
        }}
        showAlert={showAlert}
      />

      <ModuleActionModals recordActions={recordActions} />
    </div>
  );
};

export default DepositSlipTableSection;
