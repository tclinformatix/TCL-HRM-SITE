'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Col, Row } from 'react-bootstrap';
import {
  AppButton,
  FEATURE_KEYS,
  ModelHistoryButton,
  ModuleActionModals,
  RichActionDropdown,
  SmartTableSection,
  UniversalSearchableDropdown,
  getDropdownConfig,
  guideAnchor,
  normalizePaginatedResponse,
  showToast,
  useRecordActions,
  useUrlFilter,
  useWorkspaceScope,
} from '@/core';
import FilterContainer from '@/components/ui/FilterContainer';
import ResetButton from '@/components/ui/buttons/ResetButton';
import LifecycleActionModal from '@/components/modals/LifecycleActionModal';
import { useChequeTableConfig } from '../hooks/useChequeTableConfig';
import { useChequeBankAccounts } from '../hooks/useChequeBankAccounts';
import ChequeModal from '../modals/ChequeModal';
import ChequeDetailModal from '../modals/ChequeDetailModal';
import ChequePrintModal from '../modals/ChequePrintModal';
import ChequeReprintModal from '../modals/ChequeReprintModal';
import DepositChoiceModal from '../modals/DepositChoiceModal';
import { chequeApi } from '../utils/chequeApi';
import {
  CHEQUE_STATUSES,
  DIRECTIONS,
  getChequeLifecycleModalProps,
} from '../utils/helper';
import { readDropdownVal } from '../../_shared/accountingApiUtils';

const CHEQUE_LIFECYCLE_MODAL_PROPS = getChequeLifecycleModalProps(chequeApi);

const ChequeTableSection = ({
  mode = 'register',
  companyId: companyIdProp,
  can: canProp,
  canByFeature: canByFeatureProp,
  uiPermissions: uiPermissionsProp,
  showAlert = showToast,
}) => {
  const workspace = useWorkspaceScope({ optional: true });
  const companyId = companyIdProp ?? workspace?.companyId ?? '';
  const activeCan = canProp ?? workspace?.can ?? {};
  const canByFeature = canByFeatureProp ?? workspace?.canByFeature ?? {};
  const baseUi = uiPermissionsProp ?? workspace?.uiPermissions ?? {};

  const regCan = canByFeature?.[FEATURE_KEYS.CHEQUE_MANAGEMENT] || activeCan;
  const uiPermissions = useMemo(
    () => ({
      canView: Boolean(baseUi.canView ?? activeCan.view),
      canCreate: Boolean(baseUi.canCreate ?? activeCan.create),
      canUpdate: Boolean(baseUi.canUpdate ?? activeCan.update),
      canDelete: Boolean(baseUi.canDelete ?? activeCan.delete),
      canPost: Boolean(activeCan.post || regCan.post || activeCan.update),
      canCancel: Boolean(activeCan.cancel || regCan.cancel || activeCan.update),
      canExport: Boolean(baseUi.canExport ?? activeCan.export),
      canPrint: Boolean(regCan.create),
      canAuditView: Boolean(baseUi.canAuditView ?? activeCan.auditView),
      canAuditViewModel: Boolean(baseUi.canAuditViewModel ?? activeCan.auditViewModel),
    }),
    [baseUi, activeCan, regCan]
  );

  const isPdc = mode === 'pdc';
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const bankAccount = searchParams.get('bank') || '';
  const { bankAccounts } = useChequeBankAccounts(companyId);

  const pageNo = parseInt(searchParams.get('page') || '1', 10);
  const pageSize = parseInt(searchParams.get('page_size') || '20', 10);
  const searchText = searchParams.get('search') || '';
  const directionFilter = searchParams.get('direction') || '';
  const statusFilter = searchParams.get('status') || '';

  const [showModal, setShowModal] = useState(false);
  const [createDirection, setCreateDirection] = useState('ISSUED');
  const [editCheque, setEditCheque] = useState(null);
  const [action, setAction] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [printCheque, setPrintCheque] = useState(null);
  const [reprintCheque, setReprintCheque] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [depositChoiceCheque, setDepositChoiceCheque] = useState(null);

  const directionOptions = useMemo(
    () => getDropdownConfig('erp_acc_cheque_direction')?.options || DIRECTIONS,
    []
  );
  const statusOptions = useMemo(
    () => getDropdownConfig('erp_acc_cheque_status')?.options || CHEQUE_STATUSES,
    []
  );

  const {
    data: listRes,
    isLoading: loading,
    refetch,
  } = useQuery({
    queryKey: [
      'cheque-mgmt-cheques',
      mode,
      companyId,
      bankAccount,
      directionFilter,
      statusFilter,
      searchText,
      pageNo,
      pageSize,
    ],
    enabled: Boolean(companyId),
    placeholderData: keepPreviousData,
    staleTime: 20_000,
    queryFn: () =>
      isPdc
        ? chequeApi.cheques.pdcRegister({
            company_id: companyId,
            direction: directionFilter,
            search: searchText,
            page: pageNo,
            pageSize,
          })
        : chequeApi.cheques.list({
            company_id: companyId,
            direction: directionFilter,
            status: statusFilter,
            bank_account: bankAccount,
            search: searchText,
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

  useEffect(() => {
    const chequeId = searchParams.get('openChequeId');
    if (chequeId) {
      setDetailId(chequeId);
      patchUrl({ openChequeId: '' });
    }
  }, [searchParams, patchUrl]);

  const recordActions = useRecordActions({
    modelName: isPdc ? 'PDC Register' : 'Cheque Register',
    selectedCompany: companyId,
    urlCompanyKey: 'company',
    historyApiFn: chequeApi.cheques.getHistory,
    modelHistoryApiFn: chequeApi.cheques.getModelHistory,
  });

  const openPrint = (cheque) => {
    if ((cheque.print_count || 0) > 0) setReprintCheque(cheque);
    else setPrintCheque(cheque);
  };

  const isEditable = useCallback(
    (r) =>
      (r.direction === 'ISSUED' && r.status === 'DRAFT') ||
      (r.direction === 'RECEIVED' && r.status === 'RECEIVED'),
    []
  );

  const openEdit = useCallback(
    async (r) => {
      if (!uiPermissions.canUpdate) {
        return showAlert('You do not have permission to edit cheques', 'warning');
      }
      try {
        setActionLoading({ id: r.id, key: 'edit' });
        const detail = await chequeApi.cheques.get(r.id);
        setEditCheque(detail?.data ?? detail);
      } catch (e) {
        showAlert(e?.message || 'Failed to load cheque', 'danger');
      } finally {
        setActionLoading(null);
      }
    },
    [uiPermissions.canUpdate, showAlert]
  );

  const openCreate = (dir) => {
    if (!uiPermissions.canCreate) {
      return showAlert('You do not have permission to create cheques', 'warning');
    }
    setCreateDirection(dir);
    setShowModal(true);
  };

  const runSimpleAction = useCallback(
    async (cheque, key) => {
      try {
        setActionLoading({ id: cheque.id, key });
        await chequeApi.cheques[key](cheque.id);
        showAlert('Done', 'success');
        refetch();
      } catch (e) {
        showAlert(e?.message || 'Action failed', 'danger');
      } finally {
        setActionLoading(null);
      }
    },
    [refetch, showAlert]
  );

  const handleAction = useCallback(
    (cheque, act) => {
      if (act.key === 'deposit') {
        setDepositChoiceCheque(cheque);
      } else if (act.needs) {
        setAction({ cheque, ...act });
      } else {
        runSimpleAction(cheque, act.key);
      }
    },
    [runSimpleAction]
  );

  const { columns, actions } = useChequeTableConfig({
    canCreate: uiPermissions.canCreate,
    canUpdate: uiPermissions.canUpdate,
    canPost: uiPermissions.canPost ?? uiPermissions.canUpdate,
    canCancel: uiPermissions.canCancel ?? uiPermissions.canUpdate,
    canPrint: uiPermissions.canPrint,
    canAuditView: uiPermissions.canAuditView,
    actionLoading,
    setDetailId,
    openPrint,
    openEdit,
    isEditable,
    handleAction,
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
    if (directionFilter) {
      list.push({
        key: 'direction',
        label: 'Direction',
        value:
          directionOptions.find((o) => String(o.value) === String(directionFilter))?.label ??
          directionFilter,
      });
    }
    if (!isPdc && statusFilter) {
      list.push({
        key: 'status',
        label: 'Status',
        value:
          statusOptions.find((o) => String(o.value) === String(statusFilter))?.label ??
          statusFilter,
      });
    }
    return list;
  }, [directionFilter, directionOptions, isPdc, statusFilter, statusOptions]);

  const handleRemoveFilter = (key) => {
    patchUrl({ [key]: '', page: '1' });
  };

  const handleClearFilters = useCallback(() => {
    patchUrl({ direction: '', status: '', search: '', page: '1' });
  }, [patchUrl]);

  return (
    <div>
      <div className="mb-3" {...guideAnchor('cheque-management.filters')}>
        <FilterContainer
          sticky={false}
          activeFilterCount={appliedFilters.length}
          appliedFilters={appliedFilters}
          onRemoveFilter={handleRemoveFilter}
          onClearFilters={handleClearFilters}
        >
          <Row className="g-2 align-items-end">
            <Col xs={12} sm={6} md={4} lg={3}>
              <UniversalSearchableDropdown
                label="Direction"
                options={directionOptions}
                value={directionFilter}
                onChange={(e) => patchUrl({ direction: readDropdownVal(e), page: '1' })}
                placeholder="All Directions"
                showIcon={false}
              />
            </Col>
            {!isPdc && (
              <Col xs={12} sm={6} md={4} lg={3}>
                <UniversalSearchableDropdown
                  label="Status"
                  options={statusOptions}
                  value={statusFilter}
                  onChange={(e) => patchUrl({ status: readDropdownVal(e), page: '1' })}
                  placeholder="All statuses"
                  showIcon={false}
                />
              </Col>
            )}
            <Col
              xs={12}
              md={isPdc ? 8 : 4}
              lg={isPdc ? 9 : 6}
              className="d-flex justify-content-end align-items-center gap-2 pb-1"
            >
              <ResetButton
                onClick={handleClearFilters}
                disabled={appliedFilters.length === 0}
              />
              <ModelHistoryButton
                show={uiPermissions.canAuditViewModel}
                onClick={recordActions.modelHistoryModal.show}
              />
              {!isPdc && uiPermissions.canCreate && (
                <RichActionDropdown
                  id="new-cheque-dropdown"
                  label="New Cheque"
                  icon="solar:add-circle-broken"
                  variant="primary"
                  toggleAs={AppButton}
                  className="arrow-none"
                  items={[
                    {
                      label: 'Issued (outgoing)',
                      icon: 'solar:arrow-right-down-broken',
                      onClick: () => openCreate('ISSUED'),
                    },
                    {
                      label: 'Received (incoming)',
                      icon: 'solar:arrow-left-down-broken',
                      onClick: () => openCreate('RECEIVED'),
                    },
                  ]}
                />
              )}
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <SmartTableSection
        title={isPdc ? 'PDC Register' : 'Cheques'}
        titleIcon={isPdc ? 'solar:calendar-mark-broken' : 'solar:bill-list-broken'}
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
        onRowClick={(r) => setDetailId(r.id)}
        rowClassName="entity-list-row cursor-pointer"
        emptyText={isPdc ? 'No post-dated cheques' : 'No cheques'}
        guideId="cheque-management.list"
      />

      <ChequeModal
        show={showModal || Boolean(editCheque)}
        direction={editCheque ? editCheque.direction : createDirection}
        cheque={editCheque}
        companyId={companyId}
        bankAccounts={bankAccounts}
        defaultBankAccount={bankAccount}
        onHide={() => {
          setShowModal(false);
          setEditCheque(null);
        }}
        onSaved={() => {
          setShowModal(false);
          setEditCheque(null);
          refetch();
        }}
        showAlert={showAlert}
      />

      <LifecycleActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => {
          setAction(null);
          refetch();
        }}
        showAlert={showAlert}
        {...CHEQUE_LIFECYCLE_MODAL_PROPS}
      />

      <ChequeDetailModal
        chequeId={detailId}
        onHide={() => setDetailId(null)}
        showAlert={showAlert}
        canPrint={uiPermissions.canPrint}
        onPrint={(cheque) => {
          setDetailId(null);
          openPrint(cheque);
        }}
      />

      <ChequePrintModal
        cheque={printCheque}
        companyId={companyId}
        onHide={() => setPrintCheque(null)}
        onPrinted={() => {
          setPrintCheque(null);
          refetch();
        }}
        showAlert={showAlert}
      />

      <ChequeReprintModal
        cheque={reprintCheque}
        companyId={companyId}
        onHide={() => setReprintCheque(null)}
        onReprinted={() => {
          setReprintCheque(null);
          refetch();
        }}
        showAlert={showAlert}
      />

      <DepositChoiceModal
        show={Boolean(depositChoiceCheque)}
        cheque={depositChoiceCheque}
        companyId={companyId}
        onHide={() => setDepositChoiceCheque(null)}
      />

      <ModuleActionModals recordActions={recordActions} />
    </div>
  );
};

export default ChequeTableSection;
