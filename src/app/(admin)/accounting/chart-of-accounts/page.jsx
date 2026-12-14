'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, ButtonGroup, Card, CardBody, Col, Form, Row } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  BackButton,
  CrudDetailModal,
  CrudGroupedTable,
  CrudHeaderActions,
  CrudTreeTable,
  GlobalDropdown,
  HistoryViewModal,
  IconifyIcon,
  ModuleGuard,
  PageTitle,
  RecordHistoryModal,
  SmartTableSection,
  StatusBadge,
  UniversalSearchableDropdown,
  flattenVisibleTree,
  groupRootsBy,
  guideAnchor,
  handleFormError,
  showToast,
  useCompanySolver,
  useFeaturePermissions,
  useLazyTree,
  useModal,
  useUrlFilter,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { accountApi } from './utils/accountApi';
import { CHART_OF_ACCOUNTS_CONFIG } from './config/module.config';
import { ACCOUNT_TYPE_COLORS } from './config/form.config';
import { ACCOUNT_DETAIL_CONFIG } from './config/detail.config';
import AccountModal from './modals/AccountModal';
import { readDropdownVal } from '../_shared/accountingApiUtils';

function extractAccountNodes(data) {
  const mother = Array.isArray(data?.mother_coa) ? data.mother_coa : [];
  const entity = data?.entity_coa ? Object.values(data.entity_coa).flat() : [];
  return [...mother, ...entity];
}

function buildLevelFilters({ accountType, showInactive }) {
  const extra = {};
  if (accountType) extra.account_type = accountType;
  if (!showInactive) extra.is_active = true;
  return extra;
}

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
  const [viewMode, setViewMode] = useState(() => {
    const raw = searchParams.get('view_mode') || 'tree';
    return raw === 'list' || raw === 'table' ? 'list' : 'tree';
  });

  // Keep latest query context in ref for lazy child / expandAll / search requests
  const queryContextRef = useRef({
    companyId: selectedCompany,
    accountType: filterAccountType,
    showInactive,
  });
  queryContextRef.current = {
    companyId: selectedCompany,
    accountType: filterAccountType,
    showInactive,
  };

  // Company COA configuration & static account types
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
      account_types: companyUtilsRes.account_types || [
        'Asset',
        'Liability',
        'Equity',
        'Revenue',
        'Expense',
      ],
      coa_entity_types: companyUtilsRes.coa_entity_types || [],
      account_count_per_company: companyUtilsRes.account_count_per_company,
    };
  }, [companyUtilsRes]);

  const isMultipleCOA = utilityData?.coa_type === 'MULTIPLE';
  const isListView = !isMultipleCOA && viewMode === 'list';

  // Unified @/core Arch G lazy tree engine
  const tree = useLazyTree({
    fetchRoots: async (params = {}) => {
      const ctx = { ...queryContextRef.current, ...params };
      if (!ctx.companyId) return [];
      const data = await accountApi.getRoots(ctx.companyId, buildLevelFilters(ctx));
      return extractAccountNodes(data);
    },
    fetchChildren: async (parentNode) => {
      const ctx = queryContextRef.current;
      if (!ctx.companyId) return [];
      const data = await accountApi.getChildren(
        ctx.companyId,
        parentNode.id,
        buildLevelFilters(ctx)
      );
      return Array.isArray(data) ? data : [];
    },
    fetchAll: async () => {
      const ctx = queryContextRef.current;
      if (!ctx.companyId) return [];
      const data = await accountApi.getExpandedAll(ctx.companyId, buildLevelFilters(ctx));
      return extractAccountNodes(data);
    },
    searchTree: async (q) => {
      const ctx = queryContextRef.current;
      if (!ctx.companyId) return [];
      const results = await accountApi.searchAccounts(ctx.companyId, q);
      return Array.isArray(results) ? results : [];
    },
    onError: (err, context) => {
      showToast(err?.message || `Failed to load accounts (${context}).`, 'danger');
    },
  });

  // Flat list view query (Single COA list mode)
  const {
    data: listAccounts = [],
    isLoading: listLoading,
    refetch: refetchFlatList,
  } = useQuery({
    queryKey: ['coa-flat-list', selectedCompany],
    enabled: Boolean(selectedCompany && utilityData && isListView),
    queryFn: async () => {
      const data = await accountApi.getAll(selectedCompany);
      return Array.isArray(data?.mother_coa) ? data.mother_coa : [];
    },
  });

  // Debounce search -> URL sync
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      patchUrl('search', searchTerm);
    }, 300);
    return () => clearTimeout(t);
  }, [searchTerm, patchUrl]);

  // Sync URL back to filter state on browser navigation
  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    if (urlSearch !== searchTerm) setSearchTerm(urlSearch);
    const urlType = searchParams.get('account_type') || '';
    if (urlType !== filterAccountType) setFilterAccountType(urlType);
    const urlInactive = searchParams.get('show_inactive') === 'true';
    if (urlInactive !== showInactive) setShowInactive(urlInactive);
    const rawMode = searchParams.get('view_mode') || 'tree';
    const urlMode = rawMode === 'list' || rawMode === 'table' ? 'list' : 'tree';
    if (urlMode !== viewMode) setViewMode(urlMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Load tree roots / server search whenever company or filters change
  useEffect(() => {
    if (!selectedCompany || !utilityData || isListView) return;
    const q = debouncedSearch.trim();
    if (q) {
      tree.search(q);
    } else {
      tree.loadRoots({
        companyId: selectedCompany,
        accountType: filterAccountType,
        showInactive,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCompany, utilityData, filterAccountType, showInactive, debouncedSearch, isListView]);

  // Bucket roots into mother COA vs entity COA groups (Multiple COA mode)
  const motherRootIds = useMemo(
    () => tree.rootIds.filter((id) => !tree.nodesById[id]?.reference_id),
    [tree.rootIds, tree.nodesById]
  );

  const motherFlatRows = useMemo(
    () =>
      flattenVisibleTree({
        rootIds: motherRootIds,
        nodesById: tree.nodesById,
        childrenByParent: tree.childrenByParent,
        expandedIds: tree.expandedIds,
        loadingIds: tree.loadingIds,
      }),
    [motherRootIds, tree.nodesById, tree.childrenByParent, tree.expandedIds, tree.loadingIds]
  );

  const entitySections = useMemo(() => {
    if (!isMultipleCOA) return [];
    const entityRoots = tree.rootNodes.filter((n) => Boolean(n?.reference_id));
    const grouped = groupRootsBy(entityRoots, (n) => n.reference_id);

    return Object.keys(grouped)
      .sort()
      .map((refKey) => {
        const roots = grouped[refKey] || [];
        const entityId = roots[0]?.coa_entity_id ?? refKey;
        const entityLabel = roots[0]?.coa_entity_name || refKey;
        const groupRootIds = roots.map((r) => String(r.id));
        const flatRows = flattenVisibleTree({
          rootIds: groupRootIds,
          nodesById: tree.nodesById,
          childrenByParent: tree.childrenByParent,
          expandedIds: tree.expandedIds,
          loadingIds: tree.loadingIds,
        });
        return {
          key: refKey,
          label: entityLabel,
          count: roots.length,
          rows: flatRows,
          icon: 'solar:buildings-2-bold-duotone',
          meta: { entityId, entityLabel, rootCount: roots.length },
        };
      });
  }, [isMultipleCOA, tree.rootNodes, tree.nodesById, tree.childrenByParent, tree.expandedIds, tree.loadingIds]);

  const filteredListAccounts = useMemo(
    () =>
      listAccounts.filter((account) => {
        if (searchTerm) {
          const search = searchTerm.toLowerCase();
          const matchesSearch =
            account.name?.toLowerCase().includes(search) ||
            account.code?.toLowerCase().includes(search);
          if (!matchesSearch) return false;
        }
        if (filterAccountType && account.account_type?.toUpperCase() !== filterAccountType) {
          return false;
        }
        if (!showInactive && !account.is_active) {
          return false;
        }
        return true;
      }),
    [listAccounts, searchTerm, filterAccountType, showInactive]
  );

  const accountTypeOptions = useMemo(
    () =>
      (utilityData?.account_types || []).map((type) => ({
        value: String(type).toUpperCase(),
        label: String(type),
      })),
    [utilityData]
  );

  // Modals
  const accountModal = useModal();
  const detailModal = useModal();
  const deleteModal = useModal();
  const modelHistoryModal = useModal();
  const recordHistoryModal = useModal();

  const [modalMode, setModalMode] = useState('create');
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [parentAccount, setParentAccount] = useState(null);
  const [selectedEntityId, setSelectedEntityId] = useState('');
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const openCreateOrEdit = useCallback(
    (mode, account = null, parent = null, entityId = '') => {
      setModalMode(mode);
      setSelectedAccount(account);
      setParentAccount(parent);
      setSelectedEntityId(entityId);
      setModalError('');
      accountModal.show();
    },
    [accountModal]
  );

  const openViewModal = useCallback(
    (account) => {
      setSelectedAccount(account);
      detailModal.show();
    },
    [detailModal]
  );

  const openRecordHistory = useCallback(
    (account) => {
      if (!uiPermissions.canAuditView) {
        showToast('You do not have permission to view history', 'warning');
        return;
      }
      setSelectedAccount(account);
      recordHistoryModal.show();
    },
    [uiPermissions.canAuditView, recordHistoryModal]
  );

  const openDeleteModal = useCallback(
    (account) => {
      setAccountToDelete(account);
      setDeleteError('');
      deleteModal.show();
    },
    [deleteModal]
  );

  const closeAccountModal = useCallback(() => {
    accountModal.hide();
    setModalMode('create');
    setSelectedAccount(null);
    setParentAccount(null);
    setSelectedEntityId('');
    setModalError('');
  }, [accountModal]);

  const refreshAfterMutation = useCallback(
    async (affectedParentId) => {
      queryClient.invalidateQueries({ queryKey: ['coa-company-utils', selectedCompany] });
      if (isListView) {
        await refetchFlatList();
      } else {
        await tree.reloadParent(affectedParentId);
      }
    },
    [isListView, refetchFlatList, tree, queryClient, selectedCompany]
  );

  const handleSave = async (payload, form) => {
    setSubmitting(true);
    setModalError('');
    try {
      let affectedParentId = null;
      if (modalMode === 'create') {
        await accountApi.create(payload);
        showToast('Account created successfully', 'success');
        affectedParentId = parentAccount?.id ?? null;
      } else {
        await accountApi.update(selectedAccount.id, payload);
        showToast('Account updated successfully', 'success');
        affectedParentId = selectedAccount?.parent ?? null;
      }
      await refreshAfterMutation(affectedParentId);
      closeAccountModal();
    } catch (error) {
      const handled = handleFormError(error, form, 'Failed to save account.');
      if (!handled) {
        setModalError(error?.message || 'Failed to save account.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!accountToDelete) return;
    setSubmitting(true);
    setDeleteError('');
    try {
      await accountApi.delete(accountToDelete.id);
      showToast('Account deleted successfully', 'success');
      await refreshAfterMutation(accountToDelete?.parent ?? null);
      deleteModal.hide();
      setAccountToDelete(null);
    } catch (error) {
      setDeleteError(error?.message || 'Failed to delete account.');
    } finally {
      setSubmitting(false);
    }
  };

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

  const handleResetFilters = () => {
    setFilterAccountType('');
    setSearchTerm('');
    setShowInactive(false);
    patchUrl({}, ['account_type', 'search', 'show_inactive']);
  };

  const activeFilterCount =
    (searchTerm ? 1 : 0) + (filterAccountType ? 1 : 0) + (showInactive ? 1 : 0);

  // Shared tree & flat column definitions
  const treeColumns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Account Name',
        width: '35%',
        render: (val, row) => (
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="fw-semibold text-primary">{val}</span>
            {!row.is_active && (
              <StatusBadge value="inactive" status_display="Inactive" variant="danger" />
            )}
          </div>
        ),
      },
      {
        key: 'code',
        label: 'Code',
        width: '12%',
        isCode: true,
      },
      {
        key: 'account_type',
        label: 'Type',
        width: '12%',
        render: (val) => (
          <StatusBadge
            value={val}
            variant={ACCOUNT_TYPE_COLORS[val] || 'secondary'}
            status_display={val || 'N/A'}
          />
        ),
      },
      {
        key: 'normal_balance',
        label: 'Balance',
        width: '10%',
        render: (val) => (
          <StatusBadge
            value={val}
            variant={val === 'DEBIT' ? 'info' : 'warning'}
            status_display={val === 'DEBIT' ? 'DR' : 'CR'}
          />
        ),
      },
      {
        key: 'description',
        label: 'Description',
        width: '18%',
        render: (val) =>
          val ? (
            <span className="text-muted small">
              {val.length > 50 ? `${val.slice(0, 50)}...` : val}
            </span>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
    ],
    []
  );

  const flatColumns = useMemo(
    () => [
      { key: 'code', label: 'Code', isCode: true },
      {
        key: 'name',
        label: 'Account Name',
        render: (val, row) => (
          <div>
            <div className="fw-semibold text-primary">{val}</div>
            {row.description && (
              <small className="text-muted">
                {row.description.length > 50 ? `${row.description.slice(0, 50)}...` : row.description}
              </small>
            )}
          </div>
        ),
      },
      {
        key: 'account_type',
        label: 'Type',
        render: (val) => (
          <StatusBadge
            value={val}
            variant={ACCOUNT_TYPE_COLORS[val] || 'secondary'}
            status_display={val || 'N/A'}
          />
        ),
      },
      {
        key: 'normal_balance',
        label: 'Balance',
        render: (val) => (
          <StatusBadge
            value={val}
            variant={val === 'DEBIT' ? 'info' : 'warning'}
            status_display={val === 'DEBIT' ? 'DR' : 'CR'}
          />
        ),
      },
      {
        key: 'parent_name',
        label: 'Parent',
        render: (val) => (val ? <small className="text-muted">{val}</small> : <span className="text-muted">—</span>),
      },
      {
        key: 'is_active',
        label: 'Status',
        render: (val) => (
          <StatusBadge
            value={val ? 'active' : 'inactive'}
            status_display={val ? 'Active' : 'Inactive'}
            variant={val ? 'success' : 'danger'}
          />
        ),
      },
    ],
    []
  );

  const rowActions = useMemo(
    () => [
      {
        key: 'add_child',
        label: 'Add Child Account',
        title: 'Add Child Account',
        icon: 'solar:add-folder-bold',
        variant: 'soft-success',
        visible: () => uiPermissions.canCreate,
        onClick: (acc) => openCreateOrEdit('create', null, acc),
      },
      {
        key: 'view',
        label: 'View Details',
        title: 'View Details',
        onClick: openViewModal,
      },
      {
        key: 'edit',
        label: 'Edit Account',
        title: 'Edit Account',
        visible: () => uiPermissions.canUpdate,
        onClick: (acc) => openCreateOrEdit('edit', acc),
      },
      {
        key: 'history',
        label: 'Record Audit History',
        title: 'View Edit History',
        visible: () => uiPermissions.canAuditView,
        onClick: openRecordHistory,
      },
      {
        key: 'delete',
        label: 'Delete Account',
        title: 'Delete Account',
        visible: (acc) => uiPermissions.canDelete && !acc?.has_children,
        onClick: openDeleteModal,
      },
    ],
    [uiPermissions, openCreateOrEdit, openViewModal, openRecordHistory, openDeleteModal]
  );

  const viewModeToggle = !isMultipleCOA ? (
    <ButtonGroup size="sm" aria-label="View mode toggle" className="flex-shrink-0">
      <AppButton
        variant={viewMode === 'tree' ? 'primary' : 'soft-secondary'}
        size="sm"
        onClick={() => handleViewModeChange('tree')}
        aria-pressed={viewMode === 'tree'}
      >
        <IconifyIcon icon="solar:hierarchy-broken" className="me-1" />
        Tree
      </AppButton>
      <AppButton
        variant={viewMode === 'list' ? 'primary' : 'soft-secondary'}
        size="sm"
        onClick={() => handleViewModeChange('list')}
        aria-pressed={viewMode === 'list'}
      >
        <IconifyIcon icon="solar:list-broken" className="me-1" />
        Flat
      </AppButton>
    </ButtonGroup>
  ) : null;

  const coaMetaBadges = utilityData ? (
    <span className="d-inline-flex gap-1 align-items-center">
      <Badge bg="info" className="badge-soft-info border border-info border-opacity-25 fs-11 fw-normal">
        COA: {utilityData.coa_type || 'N/A'}
      </Badge>
      {utilityData.coa_entity_type && (
        <Badge bg="secondary" className="bg-opacity-10 text-secondary fs-11 fw-normal">
          Entity: {utilityData.coa_entity_type}
        </Badge>
      )}
    </span>
  ) : null;

  const isBusy = tree.rootsLoading || tree.searching || listLoading;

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

      {/* Filters & Header Actions */}
      <Card className="mb-2 border-0 shadow-sm" {...guideAnchor('chart-of-accounts.filters')}>
        <CardBody className="py-2 px-3">
          <Row className="g-2 align-items-end">
            <Col xs={12} md={4} {...guideAnchor('chart-of-accounts.filters.company')}>
              <GlobalDropdown
                type="company"
                options={companies}
                value={selectedCompany}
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
        </CardBody>
      </Card>

      {selectedCompany && (
        <Row className="g-0 mb-2">
          <Col xs={12} {...guideAnchor('chart-of-accounts.add')}>
            <CrudHeaderActions
              config={CHART_OF_ACCOUNTS_CONFIG}
              hasFilters={true}
              activeFilterCount={activeFilterCount}
              onResetFilters={handleResetFilters}
              canCreate={uiPermissions.canCreate}
              onCreateClick={() => openCreateOrEdit('create')}
              createLabel="Add Root Account"
              canAuditViewModel={uiPermissions.canAuditViewModel}
              onOpenHistory={modelHistoryModal.show}
            />
          </Col>
        </Row>
      )}

      {/* Main Content: Multiple COA (Mother + Grouped Entity Trees) vs Single COA (Tree / Flat Toggle) */}
      <div {...guideAnchor('chart-of-accounts.tree')}>
        {!selectedCompany ? (
          <CrudTreeTable
            title="Accounts"
            titleIcon="solar:folder-open-broken"
            columns={treeColumns}
            data={[]}
            company=""
            requireCompany={true}
            selectCompanyText="Select a company from the dropdown above to view and manage chart of accounts."
          />
        ) : isMultipleCOA ? (
          <>
            <CrudTreeTable
              title="Mother Chart of Accounts"
              titleIcon="solar:folder-bold-duotone"
              titleBadge={coaMetaBadges}
              data={motherFlatRows}
              expandedIds={tree.expandedIds}
              loadingIds={tree.loadingIds}
              expandingAll={tree.expandingAll}
              tableLoading={tree.rootsLoading || tree.searching}
              columns={treeColumns}
              actions={rowActions}
              treeKey="name"
              indentSize={28}
              onToggleExpand={tree.toggle}
              onExpandAll={tree.expandAll}
              onCollapseAll={tree.collapseAll}
              onRowClick={openViewModal}
              isNavigation={false}
              rowClassName={(row) =>
                `account-tree-row${row.is_match ? ' table-warning' : ''}`
              }
              recordCount={motherRootIds.length}
              searchText={searchTerm}
              onSearchChange={setSearchTerm}
              searchPlaceholder="Search accounts..."
              emptyText="No mother accounts found."
              headerActions={
                uiPermissions.canCreate ? (
                  <AppButton
                    variant="warning"
                    size="sm"
                    onClick={() => openCreateOrEdit('create', null, null, 'MOTHER_COA')}
                    title="Add Root Account to Mother COA"
                  >
                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                    Add Mother Account
                  </AppButton>
                ) : null
              }
            />

            <CrudGroupedTable
              title="Entity Chart of Accounts"
              titleIcon="solar:buildings-2-bold-duotone"
              sections={entitySections}
              tableLoading={tree.rootsLoading || tree.searching}
              emptyText="No entity-specific accounts found."
              renderGroupHeaderExtra={(group) =>
                uiPermissions.canCreate ? (
                  <AppButton
                    variant="soft-info"
                    size="sm"
                    onClick={() => openCreateOrEdit('create', null, null, group.meta?.entityId)}
                    title={`Add Root Account to ${group.label}`}
                  >
                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                    Add Account
                  </AppButton>
                ) : null
              }
              renderGroupBody={(group) => (
                <CrudTreeTable
                  bare
                  data={group.rows}
                  expandedIds={tree.expandedIds}
                  loadingIds={tree.loadingIds}
                  columns={treeColumns}
                  actions={rowActions}
                  treeKey="name"
                  indentSize={28}
                  onToggleExpand={tree.toggle}
                  onRowClick={openViewModal}
                  isNavigation={false}
                  rowClassName={(row) =>
                    `account-tree-row${row.is_match ? ' table-warning' : ''}`
                  }
                />
              )}
            />
          </>
        ) : isListView ? (
          <SmartTableSection
            title="Accounts"
            titleIcon="solar:folder-open-broken"
            titleBadge={coaMetaBadges}
            data={filteredListAccounts}
            columns={flatColumns}
            actions={rowActions}
            tableLoading={listLoading}
            company={selectedCompany}
            requireCompany={true}
            onRowClick={openViewModal}
            isNavigation={false}
            searchText={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Search accounts..."
            searchActions={viewModeToggle}
            emptyText={
              searchTerm || filterAccountType
                ? 'No accounts match your search criteria.'
                : 'Start by creating your first account.'
            }
          />
        ) : (
          <CrudTreeTable
            title="Accounts"
            titleIcon="solar:folder-open-broken"
            titleBadge={coaMetaBadges}
            tree={tree}
            columns={treeColumns}
            actions={rowActions}
            treeKey="name"
            indentSize={28}
            company={selectedCompany}
            requireCompany={true}
            onRowClick={openViewModal}
            isNavigation={false}
            rowClassName={(row) =>
              `account-tree-row${row.is_match ? ' table-warning' : ''}`
            }
            viewModeToggle={viewModeToggle}
            searchText={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Search accounts..."
            emptyText={
              searchTerm || filterAccountType
                ? 'No accounts match your search criteria.'
                : 'Start by creating your first account.'
            }
          />
        )}

        {selectedCompany && !isBusy && (
          <div className="px-2 pb-2 text-muted small">
            {isListView
              ? `Total Accounts: ${filteredListAccounts.length} of ${listAccounts.length}`
              : `Loaded Accounts: ${Object.keys(tree.nodesById).length} (loaded on demand as you expand)`}
          </div>
        )}
      </div>

      {/* Create / Edit Account Modal (RHF + Zod) */}
      <AccountModal
        show={accountModal.open}
        mode={modalMode}
        account={selectedAccount}
        parentAccount={parentAccount}
        utilityData={utilityData}
        companyId={selectedCompany}
        onHide={closeAccountModal}
        onSave={handleSave}
        submitting={submitting}
        error={modalError}
        uiPermissions={uiPermissions}
        hasMotherCoa={motherRootIds.length > 0}
        totalAccountCount={tree.rootIds.length}
        prefilledEntityId={selectedEntityId}
      />

      {/* Quick-View Account Detail Modal */}
      <CrudDetailModal
        show={detailModal.open}
        onHide={() => {
          detailModal.hide();
          setSelectedAccount(null);
        }}
        record={selectedAccount}
        detailConfig={ACCOUNT_DETAIL_CONFIG}
        config={CHART_OF_ACCOUNTS_CONFIG}
        can={can}
        onEdit={
          uiPermissions.canUpdate
            ? (acc) => {
                detailModal.hide();
                openCreateOrEdit('edit', acc);
              }
            : undefined
        }
        onHistory={
          uiPermissions.canAuditView
            ? (acc) => {
                detailModal.hide();
                openRecordHistory(acc);
              }
            : undefined
        }
      />

      <ActionConfirmModal
        show={deleteModal.open}
        onHide={() => {
          deleteModal.hide();
          setAccountToDelete(null);
          setDeleteError('');
        }}
        onConfirm={handleConfirmDelete}
        variant="danger"
        actionName="Delete Account"
        title="Delete Account"
        message="Are you sure you want to delete this account? This action cannot be undone."
        itemName={accountToDelete ? `${accountToDelete.code} - ${accountToDelete.name}` : ''}
        submitting={submitting}
        error={deleteError}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        fetchData={() => accountApi.getModelHistory()}
        onHide={modelHistoryModal.hide}
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        fetchData={() => accountApi.getHistory(selectedAccount?.id)}
        onHide={() => {
          recordHistoryModal.hide();
          setSelectedAccount(null);
        }}
        modelName={CHART_OF_ACCOUNTS_CONFIG.modelName}
      />
    </ModuleGuard>
  );
};

export default ChartOfAccountsPage;
