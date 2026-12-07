'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Col, Row } from 'react-bootstrap';
import {
  AppButton,
  GlobalDropdown,
  ModuleActionModals,
  SmartTableSection,
  UniversalSearchableDropdown,
  normalizePaginatedResponse,
  useRecordActions,
  useUrlFilter,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import ResetButton from '@/components/ui/buttons/ResetButton';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { useDepositSlipTableConfig } from '../hooks/useDepositSlipTableConfig';
import DepositSlipModal from '../modals/DepositSlipModal';
import DepositSlipChequesModal from '../modals/DepositSlipChequesModal';
import { chequeApi } from '../utils/chequeApi';
import { readDropdownVal } from '../../_shared/accountingApiUtils';

const DepositSlipTableSection = ({
  companyId,
  companies = [],
  onCompany,
  bankAccount,
  bankAccounts = [],
  bankAccountOptions = [],
  onBank,
  uiPermissions,
  showAlert,
}) => {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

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
      chequeApi.slips.fetch({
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
          showAlert?.(`Failed to fetch deposit slip: ${e?.message || 'Error'}`, 'danger');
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
    canUpdate: uiPermissions.canUpdate,
    canAuditView: uiPermissions.canAuditView,
    setChequesSlip,
    handleShowRecordHistory: recordActions.recordHistoryModal.show,
  });

  const tablePermissions = {
    view: uiPermissions.canView,
    update: uiPermissions.canUpdate,
    delete: uiPermissions.canDelete,
    auditView: uiPermissions.canAuditView,
    auditViewModel: uiPermissions.canAuditViewModel,
  };

  const handleClearFilters = useCallback(() => {
    patchUrl({ bank: '', search: '', page: '1' });
  }, [patchUrl]);

  return (
    <>
      <div className="px-3 pt-2">
        <FilterContainer
          sticky={false}
          activeFilterCount={bankAccount ? 1 : 0}
          appliedFilters={
            bankAccount
              ? [
                  {
                    key: 'bank',
                    label: 'Bank Account',
                    value:
                      bankAccountOptions.find((o) => String(o.value) === String(bankAccount))
                        ?.label ?? bankAccount,
                  },
                ]
              : []
          }
          onRemoveFilter={() => onBank?.('')}
          onClearFilters={handleClearFilters}
        >
          <Row className="g-2 align-items-end">
            <Col md={4}>
              <GlobalDropdown
                dropdownKey="company"
                staticOptions={companies}
                value={companyId}
                isHrm={false}
                onChange={(e) => onCompany?.(readDropdownVal(e))}
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Bank Account"
                options={bankAccountOptions}
                value={bankAccount}
                onChange={(e) => onBank?.(readDropdownVal(e))}
                placeholder="All bank accounts"
                showIcon={false}
              />
            </Col>
          </Row>
          <Row className="mt-2" data-filter-actions="true">
            <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 pb-1">
              <ResetButton
                onClick={handleClearFilters}
                disabled={!bankAccount}
              />
              <ModelHistoryButton
                show={uiPermissions.canAuditViewModel}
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
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <div className="px-3 pb-3">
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
      </div>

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
    </>
  );
};

export default DepositSlipTableSection;
