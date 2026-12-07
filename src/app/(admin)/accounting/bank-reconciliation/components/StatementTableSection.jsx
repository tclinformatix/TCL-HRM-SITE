'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Col, Row } from 'react-bootstrap';
import {
  AppButton,
  GlobalDropdown,
  IconifyIcon,
  SmartTableSection,
  UniversalSearchableDropdown,
  getDropdownConfig,
  normalizePaginatedResponse,
  parseDropdownOptions,
  useModal,
  useUrlFilter,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import ResetButton from '@/components/ui/buttons/ResetButton';
import ImportStatementModal from '../modals/ImportStatementModal';
import StatementDetailModal from '../modals/StatementDetailModal';
import { reconciliationApi } from '../utils/reconciliationApi';
import { useStatementTableConfig } from '../hooks/useStatementTableConfig';
import { readDropdownVal } from '../../_shared/accountingApiUtils';

const StatementTableSection = ({
  companyId,
  companies = [],
  onCompany,
  bankAccount,
  bankAccounts = [],
  bankAccountOptions = [],
  onBank,
  bankStatementStatuses,
  uiPermissions,
}) => {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const can = uiPermissions.bankStatements || {};
  const canImport = Boolean(
    can.import || can.create || uiPermissions.parent?.import || uiPermissions.parent?.create
  );

  const pageNo = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('page_size') || '10', 10);
  const statusFilter = searchParams.get('status') || '';
  const searchText = searchParams.get('search') || '';

  const importModal = useModal();
  const [detailId, setDetailId] = useState(null);

  const statusOptions = useMemo(() => {
    const parsed = parseDropdownOptions(bankStatementStatuses);
    return parsed.length
      ? parsed
      : getDropdownConfig('erp_acc_statement_status')?.options || [];
  }, [bankStatementStatuses]);

  const {
    data: listRes,
    isLoading: loading,
    refetch,
  } = useQuery({
    queryKey: ['bank-recon-statements', companyId, bankAccount, statusFilter, pageNo, pageSize],
    enabled: Boolean(companyId && (can.view || uiPermissions.parent?.view)),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: () =>
      reconciliationApi.statements.fetch({
        companyId: companyId || undefined,
        bankAccount: bankAccount || undefined,
        status: statusFilter || undefined,
        page: pageNo,
        pageSize,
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

  const filtered = searchText.trim()
    ? items.filter((s) =>
        [s.bank_account_number, s.import_ref].some((v) =>
          v?.toLowerCase?.().includes(searchText.trim().toLowerCase())
        )
      )
    : items;

  const { columns, actions } = useStatementTableConfig({ setDetailId });

  const appliedFilters = useMemo(() => {
    const list = [];
    if (bankAccount) {
      list.push({
        key: 'bank',
        label: 'Bank Account',
        value:
          bankAccountOptions.find((o) => String(o.value) === String(bankAccount))?.label ??
          bankAccount,
      });
    }
    if (statusFilter) {
      list.push({
        key: 'status',
        label: 'Status',
        value:
          statusOptions.find((o) => String(o.value) === String(statusFilter))?.label ??
          statusFilter,
      });
    }
    return list;
  }, [bankAccount, bankAccountOptions, statusFilter, statusOptions]);

  const handleRemoveFilter = (key) => {
    if (key === 'bank') onBank?.('');
    else patchUrl({ [key]: '', page: '1' });
  };

  const handleClearFilters = useCallback(() => {
    patchUrl({ bank: '', status: '', search: '', page: '1' });
  }, [patchUrl]);

  if (!companyId) {
    return (
      <div className="p-3">
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>Select a company to view bank statements.</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="px-3 pt-2">
        <FilterContainer
          sticky={false}
          activeFilterCount={appliedFilters.length}
          appliedFilters={appliedFilters}
          onRemoveFilter={handleRemoveFilter}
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
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Status"
                options={statusOptions}
                value={statusFilter}
                onChange={(e) => patchUrl({ status: readDropdownVal(e), page: '1' })}
                placeholder="All statuses"
                showIcon={false}
              />
            </Col>
          </Row>
          <Row className="mt-2" data-filter-actions="true">
            <Col xs={12} className="d-flex justify-content-end align-items-center gap-2 pb-1">
              <ResetButton
                onClick={handleClearFilters}
                disabled={appliedFilters.length === 0}
              />
              {canImport && (
                <AppButton
                  pill
                  variant="primary"
                  size="sm"
                  onClick={importModal.show}
                  icon="solar:upload-broken"
                >
                  Import Statement
                </AppButton>
              )}
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <div className="px-3 pb-3">
        <SmartTableSection
          title="Bank Statements"
          titleIcon="solar:document-text-broken"
          data={filtered}
          columns={columns}
          actions={actions}
          can={can}
          pagination={pagination}
          tableLoading={loading}
          searchText={searchText}
          onSearchChange={(val) => patchUrl({ search: val, page: '1' })}
          searchPlaceholder="Search by Bank A/C or Import Ref..."
          pageSize={pageSize}
          onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          emptyText="No bank statements found for the selected filters."
          guideId="bank-reconciliation.statements"
        />

        <ImportStatementModal
          show={importModal.open}
          bankAccounts={bankAccounts}
          defaultBankAccount={bankAccount}
          onHide={importModal.hide}
          onSaved={() => {
            importModal.hide();
            refetch();
          }}
        />

        <StatementDetailModal
          statementId={detailId}
          onHide={() => setDetailId(null)}
          onChanged={refetch}
        />
      </div>
    </>
  );
};

export default StatementTableSection;
