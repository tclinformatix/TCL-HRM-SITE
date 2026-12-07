'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Col, Row } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton as Button,
  GlobalDropdown,
  IconifyIcon,
  SmartTableSection,
  UniversalSearchableDropdown,
  getDropdownConfig,
  normalizePaginatedResponse,
  parseDropdownOptions,
  showToast,
  useUrlFilter,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import ResetButton from '@/components/ui/buttons/ResetButton';
import { reconciliationApi } from '../utils/reconciliationApi';
import { useReconciliationTableConfig } from '../hooks/useReconciliationTableConfig';
import { readDropdownVal } from '../../_shared/accountingApiUtils';

const ReconciliationTableSection = ({
  companyId,
  companies = [],
  onCompany,
  bankAccount,
  bankAccountOptions = [],
  onBank,
  bankStatementStatuses,
  uiPermissions,
}) => {
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const can = uiPermissions.reconciliations || {};
  const canUpdate = Boolean(can.update || can.create || uiPermissions.parent?.update);

  const pageNo = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('page_size') || '10', 10);
  const statusFilter = searchParams.get('status') || '';
  const searchText = searchParams.get('search') || '';

  const [busy, setBusy] = useState(false);
  const [confirmReopen, setConfirmReopen] = useState(null);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const statusOptions = useMemo(() => {
    const parsed = parseDropdownOptions(bankStatementStatuses);
    return parsed.length ? parsed : getDropdownConfig('erp_acc_recon_status')?.options || [];
  }, [bankStatementStatuses]);

  const {
    data: listRes,
    isLoading: loading,
    refetch,
  } = useQuery({
    queryKey: ['bank-recon-list', companyId, bankAccount, statusFilter, pageNo, pageSize],
    enabled: Boolean(companyId && (can.view || uiPermissions.parent?.view)),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: () =>
      reconciliationApi.recons.fetch({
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
  const openRecon =
    listRes?.open_reconciliation || items.find((item) => item.status !== 'CLOSED') || null;

  const close = async (r) => {
    try {
      setBusy(true);
      await reconciliationApi.recons.close(r.id);
      showToast('Reconciliation closed', 'success');
      refetch();
    } catch (e) {
      showToast(e?.message || 'Failed to close reconciliation', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const reopen = async (r) => {
    try {
      setBusy(true);
      await reconciliationApi.recons.reopen(r.id);
      showToast('Reconciliation re-opened', 'success');
      refetch();
    } catch (e) {
      showToast(e?.message || 'Failed to re-open reconciliation', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const filtered = searchText.trim()
    ? items.filter((item) =>
        [item.status].some((v) =>
          v?.toLowerCase?.().includes(searchText.trim().toLowerCase())
        )
      )
    : items;

  const { columns, actions } = useReconciliationTableConfig({
    onReopen: (r) => setConfirmReopen(r),
    onClose: close,
    busy,
    canUpdate,
  });

  const closeReconciliation = async () => {
    if (!openRecon?.id) return;
    try {
      setBusy(true);
      await reconciliationApi.recons.close(openRecon.id);
      showToast('Reconciliation closed.', 'success');
      refetch();
      setShowCloseConfirm(false);
    } catch (e) {
      showToast(`Close failed: ${e?.message || 'Error'}`, 'danger');
    } finally {
      setBusy(false);
    }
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
          <span>Select a company to view reconciliations.</span>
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
              {canUpdate && openRecon && (
                <Button
                  pill
                  variant="primary"
                  size="sm"
                  onClick={() => setShowCloseConfirm(true)}
                  disabled={busy}
                  icon="solar:lock-keyhole-minimalistic-broken"
                >
                  Close Reconciliation{' '}
                  {openRecon.cleared_count !== undefined && openRecon.cleared_count > 0
                    ? `(${openRecon.cleared_count})`
                    : ''}
                </Button>
              )}
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <div className="px-3 pb-3">
        <SmartTableSection
          title="Reconciliations"
          titleIcon="solar:checklist-minimalistic-broken"
          company={companyId}
          data={filtered}
          columns={columns}
          actions={actions}
          can={can}
          pagination={pagination}
          tableLoading={loading}
          searchText={searchText}
          onSearchChange={(val) => patchUrl({ search: val, page: '1' })}
          pageSize={pageSize}
          onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          guideId="bank-reconciliation.recons"
        />

        <ActionConfirmModal
          show={Boolean(confirmReopen)}
          onHide={() => setConfirmReopen(null)}
          onConfirm={async () => {
            const r = confirmReopen;
            setConfirmReopen(null);
            await reopen(r);
          }}
          actionName="Re-open"
          variant="warning"
          icon="solar:lock-keyhole-unlocked-broken"
          message="Are you sure you want to re-open this reconciliation? It will become editable again and matching can resume."
        />

        <ActionConfirmModal
          show={showCloseConfirm}
          onHide={() => setShowCloseConfirm(false)}
          onConfirm={closeReconciliation}
          actionName="Close"
          actionTimeName="Closing"
          variant="danger"
          icon="solar:lock-keyhole-broken"
          message={`Close this reconciliation? ${
            openRecon?.cleared_count !== undefined
              ? `${openRecon.cleared_count} reconciled voucher(s) `
              : 'Reconciliation '
          } will be finalized and locked.`}
          submitting={busy}
        />
      </div>
    </>
  );
};

export default ReconciliationTableSection;
