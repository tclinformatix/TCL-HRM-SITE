'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Col, Row } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  GlobalDropdown,
  ModuleActionModals,
  SmartTableSection,
  UniversalSearchableDropdown,
  getDropdownConfig,
  normalizePaginatedResponse,
  useRecordActions,
  useUrlFilter,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import ResetButton from '@/components/ui/buttons/ResetButton';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { useChequeBookTableConfig } from '../hooks/useChequeBookTableConfig';
import ChequeBookModal from '../modals/ChequeBookModal';
import ChequeLeavesModal from '../modals/ChequeLeavesModal';
import { chequeApi } from '../utils/chequeApi';
import { readDropdownVal } from '../../_shared/accountingApiUtils';

const ChequeBookTableSection = ({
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
  const statusFilter = searchParams.get('status') || '';

  const [showModal, setShowModal] = useState(false);
  const [editBook, setEditBook] = useState(null);
  const [leavesBook, setLeavesBook] = useState(null);
  const [bookToClose, setBookToClose] = useState(null);
  const [busy, setBusy] = useState(false);

  const bookStatusOptions = useMemo(
    () =>
      getDropdownConfig('erp_acc_cheque_book_status')?.options || [
        { value: 'ACTIVE', label: 'Active' },
        { value: 'CLOSED', label: 'Closed' },
      ],
    []
  );

  const {
    data: listRes,
    isLoading: loading,
    refetch,
  } = useQuery({
    queryKey: [
      'cheque-mgmt-books',
      companyId,
      bankAccount,
      statusFilter,
      searchText,
      pageNo,
      pageSize,
    ],
    enabled: Boolean(companyId),
    placeholderData: keepPreviousData,
    staleTime: 20_000,
    queryFn: () =>
      chequeApi.books.fetch({
        bank_account: bankAccount || undefined,
        company_id: companyId,
        status: statusFilter || undefined,
        search: searchText || undefined,
        page: pageNo,
        page_size: pageSize,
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

  const recordActions = useRecordActions({
    modelName: 'Cheque Book',
    selectedCompany: companyId,
    urlCompanyKey: 'company',
    historyApiFn: chequeApi.books.getHistory,
    modelHistoryApiFn: chequeApi.books.getModelHistory,
  });

  const confirmClose = async () => {
    try {
      setBusy(true);
      await chequeApi.books.close(bookToClose.id);
      showAlert('Cheque book closed', 'success');
      setBookToClose(null);
      refetch();
    } catch (e) {
      showAlert(e?.message || 'Failed to close cheque book', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const { columns, actions } = useChequeBookTableConfig({
    canUpdate: uiPermissions.canUpdate,
    canAuditView: uiPermissions.canAuditView,
    setLeavesBook,
    setEditBook,
    setBookToClose,
    handleShowRecordHistory: recordActions.recordHistoryModal.show,
  });

  const tablePermissions = {
    view: uiPermissions.canView,
    update: uiPermissions.canUpdate,
    delete: uiPermissions.canDelete,
    auditView: uiPermissions.canAuditView,
    auditViewModel: uiPermissions.canAuditViewModel,
  };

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
          bookStatusOptions.find((o) => String(o.value) === String(statusFilter))?.label ??
          statusFilter,
      });
    }
    return list;
  }, [bankAccount, bankAccountOptions, statusFilter, bookStatusOptions]);

  const handleRemoveFilter = (key) => {
    if (key === 'bank') onBank?.('');
    else patchUrl({ [key]: '', page: '1' });
  };

  const handleClearFilters = useCallback(() => {
    patchUrl({ bank: '', status: '', search: '', page: '1' });
  }, [patchUrl]);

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
                options={bookStatusOptions}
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
              <ModelHistoryButton
                show={uiPermissions.canAuditViewModel}
                onClick={recordActions.modelHistoryModal.show}
              />
              {uiPermissions.canCreate && (
                <AppButton
                  pill
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setEditBook(null);
                    setShowModal(true);
                  }}
                  icon="solar:plus-broken"
                >
                  Add Cheque Book
                </AppButton>
              )}
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <div className="px-3 pb-3">
        <SmartTableSection
          title="Cheque Books"
          titleIcon="solar:notebook-broken"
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
          onRowClick={(r) => setLeavesBook(r)}
          rowClassName="entity-list-row cursor-pointer"
          emptyText={
            bankAccount ? 'No cheque books found.' : 'Pick a bank account above to view cheque books.'
          }
          guideId="cheque-management.books"
        />
      </div>

      <ChequeBookModal
        show={showModal || Boolean(editBook)}
        book={editBook}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => {
          setShowModal(false);
          setEditBook(null);
        }}
        onSaved={() => {
          setShowModal(false);
          setEditBook(null);
          refetch();
        }}
        showAlert={showAlert}
      />

      <ChequeLeavesModal
        book={leavesBook}
        onHide={() => setLeavesBook(null)}
        showAlert={showAlert}
      />

      <ActionConfirmModal
        show={Boolean(bookToClose)}
        onHide={() => setBookToClose(null)}
        onConfirm={confirmClose}
        variant="danger"
        actionName="Close Book"
        actionTimeName="Closing"
        title="Close Cheque Book"
        icon="solar:lock-keyhole-broken"
        itemName={bookToClose?.cheque_book_no || ''}
        message={`Close cheque book? Remaining available leaves (${
          bookToClose?.available_count ?? 0
        }) will no longer be usable for new cheques. This cannot be undone.`}
        submitting={busy}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default ChequeBookTableSection;
