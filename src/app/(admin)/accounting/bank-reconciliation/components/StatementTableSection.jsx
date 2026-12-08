'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Col, Row } from 'react-bootstrap';
import {
  AppButton,
  SmartTableSection,
  UniversalSearchableDropdown,
  getDropdownConfig,
  normalizePaginatedResponse,
  parseDropdownOptions,
  useModal,
  useUrlFilter,
  useWorkspaceScope,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import ResetButton from '@/components/ui/buttons/ResetButton';
import ImportStatementModal from '../modals/ImportStatementModal';
import StatementDetailModal from '../modals/StatementDetailModal';
import { reconciliationApi } from '../utils/reconciliationApi';
import { useReconciliationLookups } from '../hooks/useReconciliationLookups';
import { useStatementTableConfig } from '../hooks/useStatementTableConfig';
import { readDropdownVal } from '../../_shared/accountingApiUtils';

const StatementTableSection = ({
  companyId: companyIdProp,
  can: canProp,
  parentCan: parentCanProp,
}) => {
  const workspace = useWorkspaceScope({ optional: true });
  const companyId = companyIdProp ?? workspace?.companyId ?? '';
  const can = canProp ?? workspace?.can ?? {};
  const parentCan = parentCanProp ?? workspace?.parentCan ?? {};

  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const bankAccount = searchParams.get('bank') || '';
  const { bankAccounts, bankStatementStatuses } = useReconciliationLookups(companyId);

  const canImport = Boolean(can.import || can.create || parentCan.import || parentCan.create);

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
    enabled: Boolean(companyId && (can.view || parentCan.view)),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: () =>
      reconciliationApi.statements.list({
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
  }, [statusFilter, statusOptions]);

  const handleRemoveFilter = (key) => {
    patchUrl({ [key]: '', page: '1' });
  };

  const handleClearFilters = useCallback(() => {
    patchUrl({ status: '', search: '', page: '1' });
  }, [patchUrl]);

  return (
    <div>
      <div className="mb-3">
        <FilterContainer
          sticky={false}
          activeFilterCount={appliedFilters.length}
          appliedFilters={appliedFilters}
          onRemoveFilter={handleRemoveFilter}
          onClearFilters={handleClearFilters}
        >
          <Row className="g-2 align-items-end">
            <Col xs={12} sm={6} md={4}>
              <UniversalSearchableDropdown
                label="Status"
                options={statusOptions}
                value={statusFilter}
                onChange={(e) => patchUrl({ status: readDropdownVal(e), page: '1' })}
                placeholder="All statuses"
                showIcon={false}
              />
            </Col>
            <Col
              xs={12}
              sm={6}
              md={8}
              className="d-flex justify-content-end align-items-center gap-2 pb-1"
            >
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
  );
};

export default StatementTableSection;
