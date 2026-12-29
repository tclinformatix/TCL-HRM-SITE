'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Card, CardBody, CardHeader, Col, Row, Spinner, Form, InputGroup, Table, Badge, ButtonGroup, Accordion
} from 'react-bootstrap';
import Button from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useOpt from '@/hooks/useOpt';
import CompanyFilter from '@/components/ui/CompanyFilter';
import useUrlFilter from '@/hooks/useUrlFilter';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import BackToSetupLink from '../accounting-configuration/shared/BackToSetupLink';
import { accountApi } from './utils/accountApi';
import { useLazyAccountTree } from './hooks/useLazyAccountTree';
import AccountModal from './modals/AccountModal';
import AccountTreeNode from './components/AccountTreeNode';
import ExportAccountsMenu from './components/ExportAccountsMenu';
import DeleteConfirmModal from '../../../../components/modals/DeleteConfirmModal';
import HistoryViewModal from '../../../../components/modals/HistoryViewModal';
import RecordHistoryModal from '../../../../components/modals/RecordHistoryModal';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import StatusBadge from '@/components/ui/StatusBadge';
import { showToast } from '@/utils/toast';

const ChartOfAccountsPage = () => {
    const searchParams = useSearchParams();
    // Permissions
    const {
        loading: permissionsLoading,
        hasPermission,
        isSuperUser
    } = usePagePermissions('chart-of-accounts', ['view', 'create', 'update', 'delete', 'account-code-edit', 'export', 'export-json', 'audit-view', 'audit-view-model']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canAuditView: hasPermission('audit-view'),
        canAuditViewModel: hasPermission('audit-view-model'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canEditAccountCode: hasPermission('account-code-edit'),
        canExport: hasPermission('export'),
        canExportJson: hasPermission('export-json'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    const patchUrl = useUrlFilter();

    // State Management
    const [companies, setCompanies] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || searchParams.get('company_id') || '');
    const [loadingUtils, setLoadingUtils] = useState(true);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [expanding, setExpanding] = useState(false);
    const [allExpanded, setAllExpanded] = useState(false);
    const [activeAccordionKeys, setActiveAccordionKeys] = useState([]);

    // Lazy-loaded tree store (loads one level at a time, caches children).
    const tree = useLazyAccountTree();

    // Flat account list — only used by the SINGLE-COA "List View" (opt-in).
    const [listAccounts, setListAccounts] = useState([]);

    const [utilityData, setUtilityData] = useState(null);
    const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || searchParams.get('searchTerm') || '');
    const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('search') || searchParams.get('searchTerm') || '');
    const [filterAccountType, setFilterAccountType] = useState(() => searchParams.get('account_type') || '');
    const [showInactive, setShowInactive] = useState(() => searchParams.get('show_inactive') === 'true');
    const [viewMode, setViewMode] = useState(() => searchParams.get('view_mode') || 'tree'); // 'tree' or 'list'

    const companyOptions = useOpt(companies, 'id', 'company_name');

    const accountTypeOptions = useMemo(() => {
        return utilityData?.account_types?.map(type => ({
            value: type.toUpperCase(),
            label: type
        })) || [];
    }, [utilityData]);

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('create');
    const [selectedAccount, setSelectedAccount] = useState(null);
    const [parentAccount, setParentAccount] = useState(null);
    const [modalError, setModalError] = useState('');
    const [selectedEntityId, setSelectedEntityId] = useState(''); // NEW: For pre-filling entity ID

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [accountToDelete, setAccountToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');

    // History Modal States
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);

    // Account Type Colors
    const accountTypeColors = {
        'ASSET': 'primary',
        'LIABILITY': 'danger',
        'EQUITY': 'success',
        'REVENUE': 'info',
        'EXPENSE': 'warning',
    };

    // Helper function to show alerts
    const showAlert = useCallback((message, type) => {
        showToast(message, type);
    }, []);

    // Fetch initial utilities (companies only)
    const fetchInitialUtilities = async () => {
        try {
            setLoadingUtils(true);
            const data = await accountApi.getUtils();
            setCompanies(data.companies || []);

            // URL as source of truth
            const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');

            if (urlCompanyId) {
                setSelectedCompany(urlCompanyId);
            } else if (data.companies && data.companies.length > 0) {
                const firstCompanyId = data.companies[0].id.toString();
                setSelectedCompany(firstCompanyId);
                patchUrl('company', firstCompanyId);
            }
        } catch (error) {
            showAlert(`Failed to load companies: ${error.message}`, 'danger');
        } finally {
            setLoadingUtils(false);
        }
    };

    // Fetch utilities with company params to get COA type and other info
    const fetchUtilitiesWithCompany = async (companyId) => {
        try {
            const data = await accountApi.getUtils(companyId);
            setUtilityData({
                ...data?.accouting_configuration_info,
                account_types: data?.account_types,
                coa_entity_types: data?.coa_entity_types
            });
        } catch (error) {
            console.error('Failed to load utility data:', error);
            showAlert(`Failed to load utility data: ${error.message}`, 'danger');
        }
    };

    const isMultipleCOA = utilityData?.coa_type === 'MULTIPLE';
    const isListView = !isMultipleCOA && viewMode === 'list';

    // Load the flat account list for the SINGLE-COA "List View" (opt-in only).
    const fetchListAccounts = async () => {
        if (!selectedCompany) return;
        try {
            setLoading(true);
            const data = await accountApi.getAll(selectedCompany);
            setListAccounts(Array.isArray(data?.mother_coa) ? data.mother_coa : []);
        } catch (error) {
            showAlert(`Failed to load accounts: ${error.message}`, 'danger');
            setListAccounts([]);
        } finally {
            setLoading(false);
        }
    };

    // After a create/edit/delete, refresh only the affected slice of the view.
    const refreshAfterMutation = async (affectedParentId) => {
        if (isListView) {
            await fetchListAccounts();
        } else {
            await tree.reloadParent(affectedParentId);
        }
    };

    //Fetch History
    const fetchHistory = async (accId = null) => {
        return (accId) ? 
            await accountApi.getHistory(accId):
            await accountApi.getModelHistory();
    }

    // Filtered accounts for the SINGLE-COA List View (client-side over the flat list).
    const getFilteredAccounts = () => {
        return listAccounts.filter(account => {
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
        });
    };    // Modal Handlers
    const handleShowModal = useCallback((mode, account = null, parent = null, entityId = '') => {
        setModalMode(mode);
        setSelectedAccount(account);
        setParentAccount(parent);
        setSelectedEntityId(entityId);
        setModalError('');
        setShowModal(true);
    }, []);

    const handleShowRecordHistoryModal = useCallback((account = null) => {
        if(!uiPermissions.canAuditView){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setSelectedAccount(account);
        setModalError('');
        setShowRecordHistoryModal(true);
    }, [uiPermissions.canAuditView]);

    // Delete Handlers
    const handleShowDeleteModal = useCallback((account) => {
        setAccountToDelete(account);
        setDeleteError('');
        setShowDeleteModal(true);
    }, []);
    // Shared handlers passed to every tree node.
    const treeHandlers = useMemo(() => ({
        onAddChild: (acc) => handleShowModal('create', null, acc),
        onEdit: (acc) => handleShowModal('edit', acc),
        onView: (acc) => handleShowModal('view', acc),
        onViewHistory: (acc) => handleShowRecordHistoryModal(acc),
        onDelete: (acc) => handleShowDeleteModal(acc),
    }), [handleShowModal, handleShowRecordHistoryModal, handleShowDeleteModal]);

    const handleShowHistoryModal = ()=>{
        if(!uiPermissions.canAuditViewModel){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setShowHistoryModal(true);
    }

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
                showAlert('Account created successfully', 'success');
                affectedParentId = parentAccount?.id ?? null;
            } else if (modalMode === 'edit') {
                await accountApi.update(selectedAccount.id, formData);
                showAlert('Account updated successfully', 'success');
                affectedParentId = selectedAccount?.parent ?? null;
            }

            // Refresh only the affected level (no full reload)
            await refreshAfterMutation(affectedParentId);
            handleCloseModal();
        } catch (error) {
            setModalError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Handlers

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
            showAlert('Account deleted successfully', 'success');

            // Refresh only the affected level (no full reload)
            await refreshAfterMutation(accountToDelete?.parent ?? null);
            handleCloseDeleteModal();
        } catch (error) {
            setDeleteError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Entity COA sections (MULTIPLE COA), keyed by reference_id, only those with roots.
    const entityGroups = tree.entityRootGroups;
    const levels = isMultipleCOA ? Object.keys(entityGroups).sort() : [];

    // Effects
    useEffect(() => {
        fetchInitialUtilities();
    }, []);

    useEffect(() => {
        if (selectedCompany) {
            fetchUtilitiesWithCompany(selectedCompany);
        }
    }, [selectedCompany]);

    // Debounce the search box and sync to URL.
    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            patchUrl('search', searchTerm);
        }, 300);
        return () => clearTimeout(t);
    }, [searchTerm, patchUrl]);

    // Keep URL parameter state synchronized on back/forward or external changes
    useEffect(() => {
        const urlCompanyId = searchParams.get('company') || searchParams.get('company_id');
        if (urlCompanyId && urlCompanyId !== selectedCompany) {
            setSelectedCompany(urlCompanyId);
        }

        const urlSearch = searchParams.get('search') || '';
        if (urlSearch !== searchTerm) {
            setSearchTerm(urlSearch);
        }

        const urlAccountType = searchParams.get('account_type') || '';
        if (urlAccountType !== filterAccountType) {
            setFilterAccountType(urlAccountType);
        }

        const urlShowInactive = searchParams.get('show_inactive') === 'true';
        if (urlShowInactive !== showInactive) {
            setShowInactive(urlShowInactive);
        }

        const urlViewMode = searchParams.get('view_mode') || 'tree';
        if (urlViewMode !== viewMode) {
            setViewMode(urlViewMode);
        }
    }, [searchParams]);

    const handleCompanyChange = (value) => {
        setSelectedCompany(value);
        if (value) {
            patchUrl('company', value);
        } else {
            patchUrl({}, ['company', 'company_id']);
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

    // Primary data effect: load the lazy tree (roots) or run a server-side search.
    // Re-runs when the company, COA config, server-side filters, or search change.
    useEffect(() => {
        if (!selectedCompany || !utilityData) return;
        if (isListView) return; // list view loads its own flat data below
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
                if (!cancelled) showAlert(`Failed to load accounts: ${error.message}`, 'danger');
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedCompany, utilityData, filterAccountType, showInactive, debouncedSearch, isListView]);

    // List view (SINGLE COA only) loads the flat account set on demand.
    useEffect(() => {
        if (!selectedCompany || !utilityData || !isListView) return;
        fetchListAccounts();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedCompany, utilityData, isListView]);

    // Initialize accordion keys when levels change
    useEffect(() => {
        if (isMultipleCOA && levels.length > 0) {
            // Open first accordion by default
            setActiveAccordionKeys(['0']);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [levels.length, isMultipleCOA]);

    // Expand/Collapse All Handler (lazily loads levels while expanding)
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
            showAlert(`Failed to expand all: ${error.message}`, 'danger');
        } finally {
            setExpanding(false);
        }
    };

    // Loading state
    if (permissionsLoading || loadingUtils) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Spinner animation="border" role="status">
                    <span className="visually-hidden">Loading...</span>
                </Spinner>
            </div>
        );
    }


    return (
        <PageAccessGuard featureName="chart-of-accounts" requiredAction="view">
            <>
                <PageTitle
                    subName="Accounting"
                    title="Chart of Accounts"
                />

                <BackToSetupLink />

                {/* Filters Card */}
                <Card className="mb-3 border shadow-sm">
                    <CardHeader className="py-2 border-bottom bg-transparent">
                        <div className="d-flex justify-content-between align-items-center">
                            <span className="fw-medium d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:filter-broken" className="fs-16 text-primary" />
                                Filters
                                {((searchTerm || filterAccountType || showInactive) ? 1 : 0) > 0 && (
                                    <span className="badge bg-primary rounded-pill ms-1">
                                        {[(searchTerm ? 1 : 0), (filterAccountType ? 1 : 0), (showInactive ? 1 : 0)].reduce((a, b) => a + b, 0)}
                                    </span>
                                )}
                            </span>
                        </div>
                    </CardHeader>
                    <CardBody className="py-3">
                        <Row className="g-3 align-items-end">
                            {/* Company Selection */}
                            <Col xs={12} md={4} className="d-flex">
                                <CompanyFilter
                                    options={companyOptions}
                                    value={selectedCompany}
                                    onChange={(e) => handleCompanyChange(e.target.value)}
                                />
                            </Col>

                            {/* Account Type Selection */}
                            <Col xs={12} md={4}>
                                <UniversalSearchableDropdown
                                    options={accountTypeOptions}
                                    value={filterAccountType}
                                    label="Account Type"
                                    onChange={(e) => handleAccountTypeChange(e.target.value)}
                                    placeholder="All Account Types"
                                    showIcon={false}
                                    disabled={!selectedCompany}
                                />
                            </Col>

                            {/* Show Inactive Switch */}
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

                        {/* Actions and Mode toggles */}
                        {selectedCompany && (
                            <Row className="mt-3 pt-3 border-top g-2 align-items-center">
                                <Col xs={12} md={4} className="d-flex align-items-center gap-2 flex-wrap">
                                    <ButtonGroup size="sm">
                                        {!isMultipleCOA && (
                                            <>
                                                <Button
                                                    variant={viewMode === 'tree' ? 'primary' : 'outline-primary'}
                                                    onClick={() => handleViewModeChange('tree')}
                                                >
                                                    <IconifyIcon icon="solar:sidebar-code-broken" className="" />
                                                    Tree View
                                                </Button>
                                                <Button
                                                    variant={viewMode === 'list' ? 'primary' : 'outline-primary'}
                                                    onClick={() => handleViewModeChange('list')}
                                                >
                                                    <IconifyIcon icon="solar:list-broken" className="" />
                                                    List View
                                                </Button>
                                            </>
                                        )}
                                    </ButtonGroup>
                                </Col>
                                <Col xs={12} md={8}>
                                    <FilterActionButtons
                                        preActions={
                                            <ExportAccountsMenu
                                                companyId={selectedCompany}
                                                accountType={filterAccountType}
                                                showInactive={showInactive}
                                                search={searchTerm}
                                                canExport={uiPermissions.canExport}
                                                canExportJson={uiPermissions.canExportJson}
                                            />
                                        }
                                        showReset={true}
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
                                            <Button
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
                                                        icon={allExpanded ? "solar:minimize-square-2-broken" : "solar:maximize-square-2-broken"}
                                                        className="fs-16"
                                                    />
                                                )}
                                                {allExpanded ? 'Collapse All' : 'Expand All'}
                                            </Button>
                                        )}
                                    </FilterActionButtons>
                                </Col>
                            </Row>
                        )}
                    </CardBody>
                </Card>

                {/* Main Content */}
                {selectedCompany ? (
                    <Card className="border shadow-sm">
                        <CardHeader className="py-2 border-bottom bg-transparent">
                            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                                <span className="fw-medium d-flex align-items-center gap-2">
                                    <IconifyIcon icon="solar:folder-open-broken" className="fs-16 text-primary" />
                                    Accounts
                                    {selectedCompany && utilityData && (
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
                                            <Button variant="outline-secondary" onClick={() => setSearchTerm('')} style={{ padding: '0.25rem 0.5rem' }}>
                                                <IconifyIcon icon="solar:close-circle-broken" />
                                            </Button>
                                        )}
                                    </InputGroup>
                                </div>
                            </div>
                        </CardHeader>
                        <CardBody className={viewMode === 'list' && !isMultipleCOA ? "p-0" : "p-3"}>

                                    {/* Content */}
                                    {loading ? (
                                        <div className="text-center py-5">
                                            <Spinner animation="border" role="status">
                                                <span className="visually-hidden">Loading...</span>
                                            </Spinner>
                                            <p className="mt-2 text-muted">Loading accounts...</p>
                                        </div>
                                    ) : isMultipleCOA ? (
                                        /* MULTIPLE COA - Show Mother COA + Entity COA in Accordions */
                                        (tree.motherRootNodes.length > 0 || levels.length > 0) ? (
                                            <>
                                                {/* Mother COA Section - Always show if exists */}
                                                {tree.motherRootNodes.length > 0 && (
                                                    <div className="mother-coa-section mt-4">
                                                        <div className="mother-coa-header">
                                                            <div className="d-flex align-items-center justify-content-between">
                                                                <div className="d-flex align-items-center">
                                                                    <div className="icon-wrapper">
                                                                        <IconifyIcon icon="solar:folder-bold-duotone" className="me-2 text-warning" style={{ fontSize: '1.5rem', color: '#ffc107' }} />
                                                                    </div>
                                                                    <div>
                                                                        <h5 className="mb-0">
                                                                            Mother Chart of Accounts
                                                                        </h5>
                                                                        <div className="subtitle">
                                                                            Base accounts inherited by all entities
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className="d-flex align-items-center gap-2">
                                                                    <span className="section-badge section-badge-mother">
                                                                        {tree.motherRootNodes.length} Root {tree.motherRootNodes.length === 1 ? 'Account' : 'Accounts'}
                                                                    </span>
                                                                    {uiPermissions.canCreate && (
                                                                        <Button
                                                                            variant="warning"
                                                                            size="sm"
                                                                            onClick={() => handleShowModal('create', null, null, 'MOTHER_COA')}
                                                                            title="Add Root Account to Mother COA"
                                                                        >
                                                                            <IconifyIcon icon="solar:add-circle-broken" className="" />
                                                                            Add Account
                                                                        </Button>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="mother-coa-body">
                                                            {tree.motherRootNodes.length > 0 ? (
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
                                                                            {tree.motherRootNodes.map(account => (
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
                                                                                    accountTypeColors={accountTypeColors}
                                                                                />
                                                                            ))}
                                                                        </tbody>
                                                                    </Table>
                                                                </div>
                                                            ) : (
                                                                <div className="section-empty-state">
                                                                    <IconifyIcon icon="solar:folder-open-broken" />
                                                                    <p className="mb-0">No accounts in Mother COA match your filters</p>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}

                                                <hr />

                                                {/* Entity COA Sections - Show in Accordions */}
                                                {levels.length > 0 && (
                                                    <div className="entity-coa-wrapper">
                                                        <div className="d-flex align-items-center mb-3">
                                                            <IconifyIcon icon="solar:buildings-2-bold-duotone" className="me-2 text-info" style={{ fontSize: '1.5rem' }} />
                                                            <h5 className="mb-0 text-info">Entity Chart of Accounts</h5>
                                                        </div>
                                                        <Accordion
                                                            activeKey={activeAccordionKeys}
                                                            onSelect={(keys) => setActiveAccordionKeys(Array.isArray(keys) ? keys : [keys])}
                                                            alwaysOpen
                                                        >
                                                            {levels.map((level, index) => {
                                                                const levelRootNodes = entityGroups[level] || [];

                                                                // Extract the actual entity UUID / name from the first root in this level
                                                                const entityId = levelRootNodes.length > 0 ? levelRootNodes[0].coa_entity_id : level;
                                                                const entityLabel = levelRootNodes.length > 0
                                                                    ? (levelRootNodes[0].coa_entity_name || level)
                                                                    : level;

                                                                // Level only appears here if it has roots (server-side filtered)
                                                                if (levelRootNodes.length === 0) {
                                                                    return null;
                                                                }

                                                                return (
                                                                    <Accordion.Item eventKey={index.toString()} key={level}>
                                                                        <Accordion.Header>
                                                                            <div className="d-flex align-items-center w-100 me-3">
                                                                                <div className="icon-wrapper me-2">
                                                                                    <IconifyIcon icon="solar:document-bold-duotone" style={{ fontSize: '1.3rem', color: '#0dcaf0' }} />
                                                                                </div>
                                                                                <div className="flex-grow-1">
                                                                                    <div className="entity-title">{entityLabel}</div>
                                                                                    <div className="entity-subtitle">
                                                                                        Entity-specific chart of accounts
                                                                                    </div>
                                                                                </div>
                                                                                <div className="d-flex align-items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                                                                    <span className="section-badge section-badge-entity">
                                                                                        {levelRootNodes.length} Root {levelRootNodes.length === 1 ? 'Account' : 'Accounts'}
                                                                                    </span>
                                                                                    {uiPermissions.canCreate && (
                                                                                        <Button
                                                                                            variant="info"
                                                                                            size="sm"
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                handleShowModal('create', null, null, entityId);
                                                                                            }}
                                                                                            title={`Add Root Account to ${entityLabel}`}
                                                                                        >
                                                                                            <IconifyIcon icon="solar:add-circle-broken" className="" />
                                                                                            Add Account
                                                                                        </Button>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        </Accordion.Header>
                                                                        <Accordion.Body>
                                                                            {levelRootNodes.length > 0 ? (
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
                                                                                            {levelRootNodes.map(account => (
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
                                                                                                    accountTypeColors={accountTypeColors}
                                                                                                />
                                                                                            ))}
                                                                                        </tbody>
                                                                                    </Table>
                                                                                </div>
                                                                            ) : (
                                                                                <div className="section-empty-state">
                                                                                    <IconifyIcon icon="solar:folder-open-broken" />
                                                                                    <p className="mb-0">No accounts match your filters</p>
                                                                                </div>
                                                                            )}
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
                                        /* SINGLE COA - Tree View */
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
                                                        {tree.motherRootNodes.map(account => (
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
                                                                accountTypeColors={accountTypeColors}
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
                                    ) : (
                                        /* SINGLE COA - List View */
                                        getFilteredAccounts().length > 0 ? (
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
                                                        {getFilteredAccounts().map(account => (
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
                                                                        variant={accountTypeColors[account.account_type] || 'secondary'}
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
                                                                            <Button
                                                                                variant="soft-success"
                                                                                size="sm"
                                                                                className="d-inline-flex align-items-center justify-content-center"
                                                                                style={{ width: '32px', height: '32px', padding: 0 }}
                                                                                onClick={() => handleShowModal('create', null, account)}
                                                                                title="Add Child"
                                                                            >
                                                                                <IconifyIcon icon="solar:add-folder-bold" className="fs-18" />
                                                                            </Button>
                                                                        )}
                                                                        <Button
                                                                            variant="soft-info"
                                                                            size="sm"
                                                                            className="d-inline-flex align-items-center justify-content-center"
                                                                            style={{ width: '32px', height: '32px', padding: 0 }}
                                                                            onClick={() => handleShowModal('view', account)}
                                                                            title="View"
                                                                        >
                                                                            <IconifyIcon icon="solar:eye-broken" className="fs-18" />
                                                                        </Button>
                                                                        {uiPermissions.canUpdate && (
                                                                            <Button
                                                                                variant="soft-warning"
                                                                                size="sm"
                                                                                className="d-inline-flex align-items-center justify-content-center"
                                                                                style={{ width: '32px', height: '32px', padding: 0 }}
                                                                                onClick={() => handleShowModal('edit', account)}
                                                                                disabled={submitting}
                                                                                title="Edit"
                                                                            >
                                                                                <IconifyIcon icon="solar:pen-2-broken" className="fs-18" />
                                                                            </Button>
                                                                        )}
                                                                        {uiPermissions.canDelete && (
                                                                            <Button
                                                                                variant="soft-danger"
                                                                                size="sm"
                                                                                className="d-inline-flex align-items-center justify-content-center"
                                                                                style={{ width: '32px', height: '32px', padding: 0 }}
                                                                                onClick={() => handleShowDeleteModal(account)}
                                                                                disabled={submitting}
                                                                                title="Delete"
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-18" />
                                                                            </Button>
                                                                        )}
                                                                        {uiPermissions.canAuditView && (
                                                                            <Button
                                                                                variant="soft-secondary"
                                                                                size="sm"
                                                                                className="d-inline-flex align-items-center justify-content-center"
                                                                                style={{ width: '32px', height: '32px', padding: 0 }}
                                                                                onClick={() => handleShowRecordHistoryModal(account)}
                                                                                title="View Edit History"
                                                                            >
                                                                                <IconifyIcon icon="solar:history-broken" className="fs-18" />
                                                                            </Button>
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
                                        )
                                    )}
                        </CardBody>

                        {/* Footer */}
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

                {/* Account Modal */}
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
                    prefilledEntityId={selectedEntityId}  // NEW
                />

                {/* Delete Confirmation Modal */}
                <DeleteConfirmModal
                    show={showDeleteModal}
                    onHide={handleCloseDeleteModal}
                    onConfirm={handleConfirmDelete}
                    title="Delete Account"
                    message="Are you sure you want to delete this account? This action cannot be undone."
                    itemName={accountToDelete ? `${accountToDelete.code} - ${accountToDelete.name}` : ''}
                    submitting={submitting}
                    error={deleteError}
                />

                {/* History View Modal*/}
                <HistoryViewModal
                    show={showHistoryModal}
                    fetchData = {fetchHistory}
                    onHide={() => setShowHistoryModal(false)}
                />

                {/* History View for each Record */}
                <RecordHistoryModal
                    show={showRecordHistoryModal}
                    fetchData = {() => fetchHistory(selectedAccount.id)}
                    onHide={() => {
                        setShowRecordHistoryModal(false);
                        setSelectedAccount(null);
                    }}
                    modelName="Chart of Accounts Configuration"
                />
            </>
        </PageAccessGuard>
    );
};

export default ChartOfAccountsPage;