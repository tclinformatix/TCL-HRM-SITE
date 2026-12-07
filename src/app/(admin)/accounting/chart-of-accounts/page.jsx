'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Accordion,
  Badge,
  ButtonGroup,
  Card,
  CardBody,
  CardHeader,
  Col,
  Form,
  InputGroup,
  Row,
  Spinner,
  Table,
} from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  BackButton,
  GlobalDropdown,
  IconifyIcon,
  ModuleGuard,
  PageTitle,
  StatusBadge,
  UniversalSearchableDropdown,
  guideAnchor,
  showToast,
  useCompanySolver,
  useFeaturePermissions,
  useUrlFilter,
} from '@/core';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import LoadingComponent from '@/components/ui/LoadingComponent';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import { accountApi } from './utils/accountApi';
import {
  ACCOUNT_UTILS_URL,
  CHART_OF_ACCOUNTS_CONFIG,
} from './config/module.config';
import { useLazyAccountTree } from './hooks/useLazyAccountTree';
import AccountModal from './modals/AccountModal';
import AccountTreeNode from './components/AccountTreeNode';
import { readDropdownVal } from '../_shared/accountingApiUtils';

const ACCOUNT_TYPE_COLORS = {
  ASSET: 'primary',
  LIABILITY: 'danger',
  EQUITY: 'success',
  REVENUE: 'info',
  EXPENSE: 'warning',
};

const ChartOfAccountsPage = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();
  const queryClient = useQueryClient();

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    CHART_OF_ACCOUNTS_CONFIG,
    CHART_OF_ACCOUNTS_CONFIG.listPermissions
  );

  const uiPermissions = useMemo(
    () => ({
      canView: Boolean(can.view),
      canAuditView: Boolean(can.auditView),
      canAuditViewModel: Boolean(can.auditViewModel),
      canCreate: Boolean(can.create),
      canUpdate: Boolean(can.update),
      canDelete: Boolean(can.delete),
      canEditAccountCode: Boolean(can.accountCodeEdit || can['account-code-edit']),
    }),
    [can]
  );

  const {
    companies,
    companyId: selectedCompany,
    loading: loadingUtils,
    handleCompanyChange: solverCompanyChange,
  } = useCompanySolver({
    utilsApi: () => accountApi.getUtils({ static: 'true' }),
    urlKey: 'company',
    autoSelectFirst: true,
    syncUrl: true,
  });

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [expanding, setExpanding] = useState(false);
  const [allExpanded, setAllExpanded] = useState(false);
  const [activeAccordionKeys, setActiveAccordionKeys] = useState([]);

  const tree = useLazyAccountTree();
  const [listAccounts, setListAccounts] = useState([]);

  const [searchTerm, setSearchTerm] = useState(
    () => searchParams.get('search') || searchParams.get('searchTerm') || ''
  );
  const [debouncedSearch, setDebouncedSearch] = useState(
    () => searchParams.get('search') || searchParams.get('searchTerm') || ''
  );
  const [filterAccountType, setFilterAccountType] = useState(
    () => searchParams.get('account_type') || ''
  );
  const [showInactive, setShowInactive] = useState(
    () => searchParams.get('show_inactive') === 'true'
  );
  const [viewMode, setViewMode] = useState(
    () => searchParams.get('view_mode') || 'tree'
  );

  const { data: companyUtilsRes } = useQuery({
    queryKey: ['coa-company-utils', selectedCompany],
    enabled: Boolean(selectedCompany),
    staleTime: 60_000,
    queryFn: () => accountApi.getUtils(selectedCompany),
  });

  const utilityData = useMemo(() => {
    if (!companyUtilsRes) return null;
    return {
      ...(companyUtilsRes.accouting_configuration_info || {}),
      account_types: companyUtilsRes.account_types || ['Asset', 'Liability', 'Equity', 'Revenue', 'Expense'],
      coa_entity_types: companyUtilsRes.coa_entity_types || [],
      account_count_per_company: companyUtilsRes.account_count_per_company,
    };
  }, [companyUtilsRes]);

  const accountTypeOptions = useMemo(
    () =>
      (utilityData?.account_types || []).map((type) => ({
        value: String(type).toUpperCase(),
        label: String(type),
      })),
    [utilityData]
  );

  // Modal States
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [parentAccount, setParentAccount] = useState(null);
  const [modalError, setModalError] = useState('');
  const [selectedEntityId, setSelectedEntityId] = useState('');

  // Delete & History Modal States
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);

  const isMultipleCOA = utilityData?.coa_type === 'MULTIPLE';
  const isListView = !isMultipleCOA && viewMode === 'list';

  const fetchListAccounts = useCallback(async () => {
    if (!selectedCompany) return;
    try {
      setLoading(true);
      const data = await accountApi.getAll(selectedCompany);
      setListAccounts(Array.isArray(data?.mother_coa) ? data.mother_coa : []);
    } catch (error) {
      showToast(`Failed to load accounts: ${error.message}`, 'danger');
      setListAccounts([]);
    } finally {
      setLoading(false);
    }
  }, [selectedCompany]);

  const refreshAfterMutation = useCallback(
    async (affectedParentId) => {
      queryClient.invalidateQueries({ queryKey: ['coa-company-utils', selectedCompany] });
      if (isListView) {
        await fetchListAccounts();
      } else {
        await tree.reloadParent(affectedParentId);
      }
    },
    [isListView, fetchListAccounts, tree, queryClient, selectedCompany]
  );

  const fetchHistory = useCallback(
    (accId = null) =>
      accId ? accountApi.getHistory(accId) : accountApi.getModelHistory(),
    []
  );

  const getFilteredAccounts = () =>
    listAccounts.filter((account) => {
      if (searchTerm) {
        const search = searchTerm.toLowerCase();
        const matchesSearch =
          account.name?.toLowerCase().includes(search) ||
          account.code?.toLowerCase().includes(search);
        if (!matchesSearch) return false;
      }
      if (
        filterAccountType &&
        account.account_type?.toUpperCase() !== filterAccountType
      ) {
        return false;
      }
      if (!showInactive && !account.is_active) {
        return false;
      }
      return true;
    });

  const handleShowModal = useCallback(
    (mode, account = null, parent = null, entityId = '') => {
      setModalMode(mode);
      setSelectedAccount(account);
      setParentAccount(parent);
      setSelectedEntityId(entityId);
      setModalError('');
      setShowModal(true);
    },
    []
  );

  const handleShowRecordHistoryModal = useCallback(
    (account = null) => {
      if (!uiPermissions.canAuditView) {
        showToast('You do not have permission to view history', 'warning');
        return;
      }
      setSelectedAccount(account);
      setShowRecordHistoryModal(true);
    },
    [uiPermissions.canAuditView]
  );

  const handleShowDeleteModal = useCallback((account) => {
    setAccountToDelete(account);
    setDeleteError('');
    setShowDeleteModal(true);
  }, []);

  const treeHandlers = useMemo(
    () => ({
      onAddChild: (acc) => handleShowModal('create', null, acc),
      onEdit: (acc) => handleShowModal('edit', acc),
      onView: (acc) => handleShowModal('view', acc),
      onViewHistory: (acc) => handleShowRecordHistoryModal(acc),
      onDelete: (acc) => handleShowDeleteModal(acc),
    }),
    [handleShowModal, handleShowRecordHistoryModal, handleShowDeleteModal]
  );

  const handleShowHistoryModal = () => {
    if (!uiPermissions.canAuditViewModel) {
      showToast('You do not have permission to view history', 'warning');
      return;
    }
    setShowHistoryModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setModalMode('create');
    setSelectedAccount(null);
    setParentAccount(null);
    setSelectedEntityId('');
    setModalError('');
  };

  const handleSave = async (formData) => {
    try {
      setSubmitting(true);
      setModalError('');

      let affectedParentId = null;
      if (modalMode === 'create') {
        await accountApi.create(formData);
        showToast('Account created successfully', 'success');
        affectedParentId = parentAccount?.id ?? null;
      } else if (modalMode === 'edit') {
        await accountApi.update(selectedAccount.id, formData);
        showToast('Account updated successfully', 'success');
        affectedParentId = selectedAccount?.parent ?? null;
      }

      await refreshAfterMutation(affectedParentId);
      handleCloseModal();
    } catch (error) {
      setModalError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false);
    setAccountToDelete(null);
    setDeleteError('');
  };

  const handleConfirmDelete = async () => {
    if (!accountToDelete) return;
    try {
      setSubmitting(true);
      setDeleteError('');
      await accountApi.delete(accountToDelete.id);
      showToast('Account deleted successfully', 'success');
      await refreshAfterMutation(accountToDelete?.parent ?? null);
      handleCloseDeleteModal();
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const entityGroups = tree.entityRootGroups;
  const levels = isMultipleCOA ? Object.keys(entityGroups).sort() : [];

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      patchUrl('search', searchTerm);
    }, 300);
    return () => clearTimeout(t);
  }, [searchTerm, patchUrl]);

  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    if (urlSearch !== searchTerm) setSearchTerm(urlSearch);
    const urlType = searchParams.get('account_type') || '';
    if (urlType !== filterAccountType) setFilterAccountType(urlType);
    const urlInactive = searchParams.get('show_inactive') === 'true';
    if (urlInactive !== showInactive) setShowInactive(urlInactive);
    const urlMode = searchParams.get('view_mode') || 'tree';
    if (urlMode !== viewMode) setViewMode(urlMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleAccountTypeChange = (value) => {
    setFilterAccountType(value);
    patchUrl('account_type', value);
  };

  const handleShowInactiveChange = (checked) => {
    setShowInactive(checked);
    patchUrl('show_inactive', checked ? 'true' : '');
  };

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    patchUrl('view_mode', mode === 'tree' ? '' : mode);
  };

  useEffect(() => {
    if (!selectedCompany || !utilityData || isListView) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setAllExpanded(false);
        const q = debouncedSearch.trim();
        if (q) {
          await tree.search(q);
        } else {
          await tree.loadRoots({
            companyId: selectedCompany,
            accountType: filterAccountType,
            showInactive,
          });
        }
      } catch (error) {
        if (!cancelled) {
          showToast(`Failed to load accounts: ${error.message}`, 'danger');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCompany, utilityData, filterAccountType, showInactive, debouncedSearch, isListView]);

  useEffect(() => {
    if (!selectedCompany || !utilityData || !isListView) return;
    fetchListAccounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCompany, utilityData, isListView]);

  useEffect(() => {
    if (isMultipleCOA && levels.length > 0) {
      setActiveAccordionKeys(['0']);
    }
  }, [levels.length, isMultipleCOA]);

  const handleExpandCollapseAll = async () => {
    if (allExpanded) {
      tree.collapseAll();
      setAllExpanded(false);
      return;
    }
    try {
      setExpanding(true);
      await tree.expandAll();
      setAllExpanded(true);
      if (isMultipleCOA) {
        setActiveAccordionKeys(levels.map((_, index) => index.toString()));
      }
    } catch (error) {
      showToast(`Failed to expand all: ${error.message}`, 'danger');
    } finally {
      setExpanding(false);
    }
  };

  if (permissionsLoading || loadingUtils) {
    return (
      <LoadingComponent
        subName={CHART_OF_ACCOUNTS_CONFIG.subName}
        title={CHART_OF_ACCOUNTS_CONFIG.title}
        message="Loading chart of accounts..."
      />
    );
  }

  return (
    <ModuleGuard config={CHART_OF_ACCOUNTS_CONFIG} can={can}>
      <PageTitle
        subName={CHART_OF_ACCOUNTS_CONFIG.subName}
        title={CHART_OF_ACCOUNTS_CONFIG.title}
        actions={
          <BackButton
            onClick={() =>
              router.push(
                `/accounting/accounting-configuration${
                  selectedCompany ? `?company=${selectedCompany}` : ''
                }`
              )
            }
            text="Back to Accounting Setup"
          />
        }
      />

      <Card className="mb-3 border shadow-sm" {...guideAnchor('chart-of-accounts.filters')}>
        <CardHeader className="py-2 border-bottom bg-transparent">
          <div className="d-flex justify-content-between align-items-center">
            <span className="fw-medium d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:filter-broken" className="fs-16 text-primary" />
              Filters
              {(searchTerm || filterAccountType || showInactive) && (
                <span className="badge bg-primary rounded-pill ms-1">
                  {(searchTerm ? 1 : 0) + (filterAccountType ? 1 : 0) + (showInactive ? 1 : 0)}
                </span>
              )}
            </span>
          </div>
        </CardHeader>
        <CardBody className="py-3">
          <Row className="g-3 align-items-end">
            <Col xs={12} md={4} className="d-flex" {...guideAnchor('chart-of-accounts.filters.company')}>
              <GlobalDropdown
                dropdownKey="company"
                staticOptions={companies}
                value={selectedCompany}
                isHrm={false}
                utilsUrl={ACCOUNT_UTILS_URL}
                onChange={(e) => solverCompanyChange(readDropdownVal(e))}
              />
            </Col>

            <Col xs={12} md={4}>
              <UniversalSearchableDropdown
                options={accountTypeOptions}
                value={filterAccountType}
                label="Account Type"
                onChange={(e) => handleAccountTypeChange(readDropdownVal(e))}
                placeholder="All Account Types"
                showIcon={false}
                disabled={!selectedCompany}
              />
            </Col>

            <Col xs={12} md={4} className="d-flex align-items-center pb-2">
              <Form.Check
                type="switch"
                id="show-inactive-switch"
                label="Show Inactive Accounts"
                checked={showInactive}
                onChange={(e) => handleShowInactiveChange(e.target.checked)}
                disabled={!selectedCompany}
                className="fw-medium cursor-pointer"
              />
            </Col>
          </Row>

          {selectedCompany && (
            <Row className="mt-3 pt-3 border-top g-2 align-items-center">
              <Col xs={12} md={4} className="d-flex align-items-center gap-2 flex-wrap">
                {!isMultipleCOA && (
                  <ButtonGroup size="sm">
                    <AppButton
                      variant={viewMode === 'tree' ? 'primary' : 'outline-primary'}
                      onClick={() => handleViewModeChange('tree')}
                    >
                      <IconifyIcon icon="solar:sidebar-code-broken" />
                      Tree View
                    </AppButton>
                    <AppButton
                      variant={viewMode === 'list' ? 'primary' : 'outline-primary'}
                      onClick={() => handleViewModeChange('list')}
                    >
                      <IconifyIcon icon="solar:list-broken" />
                      List View
                    </AppButton>
                  </ButtonGroup>
                )}
              </Col>
              <Col xs={12} md={8}>
                <div {...guideAnchor('chart-of-accounts.add')}>
                  <FilterActionButtons
                    showReset
                    onReset={() => {
                      setFilterAccountType('');
                      setSearchTerm('');
                      setShowInactive(false);
                      patchUrl({}, ['account_type', 'search', 'show_inactive']);
                    }}
                    resetDisabled={!searchTerm && !filterAccountType && !showInactive}
                    showHistory={uiPermissions.canAuditViewModel}
                    onHistory={handleShowHistoryModal}
                    historyDisabled={loading}
                    showCreate={uiPermissions.canCreate}
                    onCreate={() => handleShowModal('create')}
                    createLabel="Add Root Account"
                    createIcon="solar:plus-broken"
                    createDisabled={loading}
                    className="d-flex justify-content-end gap-2 pb-0 flex-wrap"
                  >
                    {(viewMode === 'tree' || isMultipleCOA) && (
                      <AppButton
                        variant="outline-secondary"
                        size="sm"
                        onClick={handleExpandCollapseAll}
                        disabled={expanding}
                        title={allExpanded ? 'Collapse all accounts' : 'Expand all accounts'}
                        className="gap-1"
                      >
                        {expanding ? (
                          <Spinner animation="border" size="sm" />
                        ) : (
                          <IconifyIcon
                            icon={
                              allExpanded
                                ? 'solar:minimize-square-2-broken'
                                : 'solar:maximize-square-2-broken'
                            }
                            className="fs-16"
                          />
                        )}
                        {allExpanded ? 'Collapse All' : 'Expand All'}
                      </AppButton>
                    )}
                  </FilterActionButtons>
                </div>
              </Col>
            </Row>
          )}
        </CardBody>
      </Card>

      {selectedCompany ? (
        <Card className="border shadow-sm" {...guideAnchor('chart-of-accounts.tree')}>
          <CardHeader className="py-2 border-bottom bg-transparent">
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <span className="fw-medium d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:folder-open-broken" className="fs-16 text-primary" />
                Accounts
                {utilityData && (
                  <div className="d-inline-flex gap-1 ms-2">
                    <Badge bg="soft-info" text="info" className="px-2 py-1">
                      COA Type: {utilityData.coa_type || 'N/A'}
                    </Badge>
                    {utilityData.coa_entity_type && (
                      <Badge bg="soft-secondary" text="secondary" className="px-2 py-1">
                        Entity: {utilityData.coa_entity_type}
                      </Badge>
                    )}
                  </div>
                )}
              </span>

              <div style={{ maxWidth: 320, width: '100%' }}>
                <InputGroup size="sm">
                  <InputGroup.Text className="bg-light border-end-0">
                    <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                  </InputGroup.Text>
                  <Form.Control
                    className="border-start-0 bg-light"
                    placeholder="Search accounts..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  {searchTerm && (
                    <AppButton
                      variant="outline-secondary"
                      onClick={() => setSearchTerm('')}
                      style={{ padding: '0.25rem 0.5rem' }}
                    >
                      <IconifyIcon icon="solar:close-circle-broken" />
                    </AppButton>
                  )}
                </InputGroup>
              </div>
            </div>
          </CardHeader>

          <CardBody className={viewMode === 'list' && !isMultipleCOA ? 'p-0' : 'p-3'}>
            {loading ? (
              <div className="text-center py-5">
                <Spinner animation="border" role="status">
                  <span className="visually-hidden">Loading...</span>
                </Spinner>
                <p className="mt-2 text-muted">Loading accounts...</p>
              </div>
            ) : isMultipleCOA ? (
              tree.motherRootNodes.length > 0 || levels.length > 0 ? (
                <>
                  {tree.motherRootNodes.length > 0 && (
                    <div className="mother-coa-section mt-4">
                      <div className="mother-coa-header">
                        <div className="d-flex align-items-center justify-content-between">
                          <div className="d-flex align-items-center">
                            <div className="icon-wrapper">
                              <IconifyIcon
                                icon="solar:folder-bold-duotone"
                                className="me-2 text-warning"
                                style={{ fontSize: '1.5rem' }}
                              />
                            </div>
                            <div>
                              <h5 className="mb-0">Mother Chart of Accounts</h5>
                              <div className="subtitle">
                                Base accounts inherited by all entities
                              </div>
                            </div>
                          </div>
                          <div className="d-flex align-items-center gap-2">
                            <span className="section-badge section-badge-mother">
                              {tree.motherRootNodes.length} Root{' '}
                              {tree.motherRootNodes.length === 1 ? 'Account' : 'Accounts'}
                            </span>
                            {uiPermissions.canCreate && (
                              <AppButton
                                variant="warning"
                                size="sm"
                                onClick={() => handleShowModal('create', null, null, 'MOTHER_COA')}
                                title="Add Root Account to Mother COA"
                              >
                                <IconifyIcon icon="solar:add-circle-broken" />
                                Add Account
                              </AppButton>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="mother-coa-body">
                        <div className="table-responsive">
                          <Table className="mb-0 account-tree-table">
                            <thead>
                              <tr>
                                <th style={{ width: '35%' }}>Account Name</th>
                                <th style={{ width: '12%' }}>Code</th>
                                <th style={{ width: '10%' }}>Type</th>
                                <th style={{ width: '10%' }}>Balance</th>
                                <th style={{ width: '17%' }}>Description</th>
                                <th style={{ width: '16%' }}>Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {tree.motherRootNodes.map((account) => (
                                <AccountTreeNode
                                  key={account.id}
                                  account={account}
                                  level={0}
                                  isExpanded={tree.isExpanded(account.id)}
                                  isLoading={tree.isLoading(account.id)}
                                  childNodes={tree.getChildNodes(account.id)}
                                  onToggle={tree.toggle}
                                  onIsExpanded={tree.isExpanded}
                                  onIsLoading={tree.isLoading}
                                  onGetChildNodes={tree.getChildNodes}
                                  uiPermissions={uiPermissions}
                                  {...treeHandlers}
                                  accountTypeColors={ACCOUNT_TYPE_COLORS}
                                />
                              ))}
                            </tbody>
                          </Table>
                        </div>
                      </div>
                    </div>
                  )}

                  <hr />

                  {levels.length > 0 && (
                    <div className="entity-coa-wrapper">
                      <div className="d-flex align-items-center mb-3">
                        <IconifyIcon
                          icon="solar:buildings-2-bold-duotone"
                          className="me-2 text-info"
                          style={{ fontSize: '1.5rem' }}
                        />
                        <h5 className="mb-0 text-info">Entity Chart of Accounts</h5>
                      </div>
                      <Accordion
                        activeKey={activeAccordionKeys}
                        onSelect={(keys) =>
                          setActiveAccordionKeys(Array.isArray(keys) ? keys : [keys])
                        }
                        alwaysOpen
                      >
                        {levels.map((level, index) => {
                          const levelRootNodes = entityGroups[level] || [];
                          if (levelRootNodes.length === 0) return null;
                          const entityId = levelRootNodes[0].coa_entity_id ?? level;
                          const entityLabel = levelRootNodes[0].coa_entity_name || level;

                          return (
                            <Accordion.Item eventKey={index.toString()} key={level}>
                              <Accordion.Header>
                                <div className="d-flex align-items-center w-100 me-3">
                                  <div className="icon-wrapper me-2">
                                    <IconifyIcon
                                      icon="solar:document-bold-duotone"
                                      style={{ fontSize: '1.3rem', color: '#0dcaf0' }}
                                    />
                                  </div>
                                  <div className="flex-grow-1">
                                    <div className="entity-title">{entityLabel}</div>
                                    <div className="entity-subtitle">
                                      Entity-specific chart of accounts
                                    </div>
                                  </div>
                                  <div
                                    className="d-flex align-items-center gap-2"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <span className="section-badge section-badge-entity">
                                      {levelRootNodes.length} Root{' '}
                                      {levelRootNodes.length === 1 ? 'Account' : 'Accounts'}
                                    </span>
                                    {uiPermissions.canCreate && (
                                      <AppButton
                                        variant="info"
                                        size="sm"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleShowModal('create', null, null, entityId);
                                        }}
                                        title={`Add Root Account to ${entityLabel}`}
                                      >
                                        <IconifyIcon icon="solar:add-circle-broken" />
                                        Add Account
                                      </AppButton>
                                    )}
                                  </div>
                                </div>
                              </Accordion.Header>
                              <Accordion.Body>
                                <div className="table-responsive">
                                  <Table className="mb-0 account-tree-table">
                                    <thead>
                                      <tr>
                                        <th style={{ width: '35%' }}>Account Name</th>
                                        <th style={{ width: '12%' }}>Code</th>
                                        <th style={{ width: '12%' }}>Type</th>
                                        <th style={{ width: '10%' }}>Balance</th>
                                        <th style={{ width: '18%' }}>Description</th>
                                        <th style={{ width: '13%' }}>Actions</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {levelRootNodes.map((account) => (
                                        <AccountTreeNode
                                          key={account.id}
                                          account={account}
                                          level={0}
                                          isExpanded={tree.isExpanded(account.id)}
                                          isLoading={tree.isLoading(account.id)}
                                          childNodes={tree.getChildNodes(account.id)}
                                          onToggle={tree.toggle}
                                          onIsExpanded={tree.isExpanded}
                                          onIsLoading={tree.isLoading}
                                          onGetChildNodes={tree.getChildNodes}
                                          uiPermissions={uiPermissions}
                                          {...treeHandlers}
                                          accountTypeColors={ACCOUNT_TYPE_COLORS}
                                        />
                                      ))}
                                    </tbody>
                                  </Table>
                                </div>
                              </Accordion.Body>
                            </Accordion.Item>
                          );
                        })}
                      </Accordion>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-5 text-muted">
                  <IconifyIcon icon="solar:folder-open-broken" className="fs-48 mb-3" />
                  <h5>No Accounts Found</h5>
                  <p>Start by creating your first account</p>
                </div>
              )
            ) : viewMode === 'tree' ? (
              tree.motherRootNodes.length > 0 ? (
                <div className="table-responsive">
                  <Table className="mb-0 account-tree-table">
                    <thead className="table-light">
                      <tr>
                        <th style={{ width: '35%' }}>Account Name</th>
                        <th style={{ width: '12%' }}>Code</th>
                        <th style={{ width: '12%' }}>Type</th>
                        <th style={{ width: '10%' }}>Balance</th>
                        <th style={{ width: '18%' }}>Description</th>
                        <th style={{ width: '13%' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tree.motherRootNodes.map((account) => (
                        <AccountTreeNode
                          key={account.id}
                          account={account}
                          level={0}
                          isExpanded={tree.isExpanded(account.id)}
                          isLoading={tree.isLoading(account.id)}
                          childNodes={tree.getChildNodes(account.id)}
                          onToggle={tree.toggle}
                          onIsExpanded={tree.isExpanded}
                          onIsLoading={tree.isLoading}
                          onGetChildNodes={tree.getChildNodes}
                          uiPermissions={uiPermissions}
                          {...treeHandlers}
                          accountTypeColors={ACCOUNT_TYPE_COLORS}
                        />
                      ))}
                    </tbody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-5 text-muted">
                  <IconifyIcon icon="solar:folder-open-broken" className="fs-48 mb-3" />
                  <h5>No Accounts Found</h5>
                  <p>
                    {searchTerm || filterAccountType
                      ? 'No accounts match your search criteria'
                      : 'Start by creating your first account'}
                  </p>
                </div>
              )
            ) : getFilteredAccounts().length > 0 ? (
              <div className="table-responsive">
                <Table hover className="mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Code</th>
                      <th>Account Name</th>
                      <th>Type</th>
                      <th>Balance</th>
                      <th>Parent</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getFilteredAccounts().map((account) => (
                      <tr key={account.id}>
                        <td>
                          <code
                            className="text-primary text-hover-underline cursor-pointer"
                            onClick={() => handleShowModal('view', account)}
                          >
                            {account.code}
                          </code>
                        </td>
                        <td>
                          <div
                            className="fw-semibold text-primary text-hover-underline cursor-pointer"
                            onClick={() => handleShowModal('view', account)}
                          >
                            {account.name}
                          </div>
                          {account.description && (
                            <small className="text-muted">
                              {account.description.substring(0, 50)}
                              {account.description.length > 50 ? '...' : ''}
                            </small>
                          )}
                        </td>
                        <td>
                          <StatusBadge
                            value={account.account_type}
                            variant={ACCOUNT_TYPE_COLORS[account.account_type] || 'secondary'}
                            status_display={account.account_type || 'N/A'}
                          />
                        </td>
                        <td>
                          <StatusBadge
                            value={account.normal_balance}
                            variant={account.normal_balance === 'DEBIT' ? 'info' : 'warning'}
                            status_display={account.normal_balance === 'DEBIT' ? 'DR' : 'CR'}
                          />
                        </td>
                        <td>
                          {account.parent_name ? (
                            <small className="text-muted">{account.parent_name}</small>
                          ) : (
                            <span className="text-muted">-</span>
                          )}
                        </td>
                        <td>
                          <StatusBadge
                            value={account.is_active ? 'active' : 'inactive'}
                            status_display={account.is_active ? 'Active' : 'Inactive'}
                            variant={account.is_active ? 'success' : 'danger'}
                          />
                        </td>
                        <td>
                          <div className="d-flex gap-1">
                            {uiPermissions.canCreate && (
                              <AppButton
                                variant="soft-success"
                                size="sm"
                                className="d-inline-flex align-items-center justify-content-center"
                                style={{ width: '32px', height: '32px', padding: 0 }}
                                onClick={() => handleShowModal('create', null, account)}
                                title="Add Child"
                              >
                                <IconifyIcon icon="solar:add-folder-bold" className="fs-18" />
                              </AppButton>
                            )}
                            <AppButton
                              variant="soft-info"
                              size="sm"
                              className="d-inline-flex align-items-center justify-content-center"
                              style={{ width: '32px', height: '32px', padding: 0 }}
                              onClick={() => handleShowModal('view', account)}
                              title="View"
                            >
                              <IconifyIcon icon="solar:eye-broken" className="fs-18" />
                            </AppButton>
                            {uiPermissions.canUpdate && (
                              <AppButton
                                variant="soft-warning"
                                size="sm"
                                className="d-inline-flex align-items-center justify-content-center"
                                style={{ width: '32px', height: '32px', padding: 0 }}
                                onClick={() => handleShowModal('edit', account)}
                                disabled={submitting}
                                title="Edit"
                              >
                                <IconifyIcon icon="solar:pen-2-broken" className="fs-18" />
                              </AppButton>
                            )}
                            {uiPermissions.canDelete && (
                              <AppButton
                                variant="soft-danger"
                                size="sm"
                                className="d-inline-flex align-items-center justify-content-center"
                                style={{ width: '32px', height: '32px', padding: 0 }}
                                onClick={() => handleShowDeleteModal(account)}
                                disabled={submitting}
                                title="Delete"
                              >
                                <IconifyIcon
                                  icon="solar:trash-bin-minimalistic-broken"
                                  className="fs-18"
                                />
                              </AppButton>
                            )}
                            {uiPermissions.canAuditView && (
                              <AppButton
                                variant="soft-secondary"
                                size="sm"
                                className="d-inline-flex align-items-center justify-content-center"
                                style={{ width: '32px', height: '32px', padding: 0 }}
                                onClick={() => handleShowRecordHistoryModal(account)}
                                title="View Edit History"
                              >
                                <IconifyIcon icon="solar:history-broken" className="fs-18" />
                              </AppButton>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-5 text-muted">
                <IconifyIcon icon="solar:folder-open-broken" className="fs-48 mb-3" />
                <h5>No Accounts Found</h5>
                <p>
                  {searchTerm || filterAccountType
                    ? 'No accounts match your search criteria'
                    : 'Start by creating your first account'}
                </p>
              </div>
            )}
          </CardBody>

          <div className="p-3 border-top bg-light bg-opacity-25">
            <Row>
              <Col md={6}>
                <span className="text-muted small">
                  {isListView
                    ? `Total Accounts: ${listAccounts.length}`
                    : `Loaded Accounts: ${tree.loadedCount} (loaded on demand as you expand)`}
                </span>
              </Col>
            </Row>
          </div>
        </Card>
      ) : (
        <Card className="border shadow-sm">
          <CardBody className="text-center py-5">
            <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-3" />
            <h5 className="text-muted">Please Select a Company</h5>
            <p className="text-muted">
              Select a company from the dropdown above to view and manage chart of accounts.
            </p>
          </CardBody>
        </Card>
      )}

      <AccountModal
        show={showModal}
        mode={modalMode}
        account={selectedAccount}
        parentAccount={parentAccount}
        utilityData={utilityData}
        companyId={selectedCompany}
        onHide={handleCloseModal}
        onSave={handleSave}
        submitting={submitting}
        error={modalError}
        uiPermissions={uiPermissions}
        hasMotherCoa={tree.hasMotherCoa}
        totalAccountCount={tree.totalRootCount}
        prefilledEntityId={selectedEntityId}
      />

      <ActionConfirmModal
        show={showDeleteModal}
        onHide={handleCloseDeleteModal}
        onConfirm={handleConfirmDelete}
        variant="danger"
        actionName="Delete Account"
        title="Delete Account"
        message="Are you sure you want to delete this account? This action cannot be undone."
        itemName={
          accountToDelete ? `${accountToDelete.code} - ${accountToDelete.name}` : ''
        }
        submitting={submitting}
        error={deleteError}
      />

      <HistoryViewModal
        show={showHistoryModal}
        fetchData={fetchHistory}
        onHide={() => setShowHistoryModal(false)}
      />

      <RecordHistoryModal
        show={showRecordHistoryModal}
        fetchData={() => fetchHistory(selectedAccount?.id)}
        onHide={() => {
          setShowRecordHistoryModal(false);
          setSelectedAccount(null);
        }}
        modelName="Chart of Accounts Configuration"
      />
    </ModuleGuard>
  );
};

export default ChartOfAccountsPage;
