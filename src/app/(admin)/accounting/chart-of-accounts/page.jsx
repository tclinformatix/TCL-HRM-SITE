'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Card, CardBody, CardHeader, Col, Row, Alert, Spinner, Form, Button, InputGroup, Table, Badge, ButtonGroup, Accordion
} from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import BackToSetupLink from '../accounting-configuration/shared/BackToSetupLink';
import { accountApi } from './utils/accountApi';
import { useLazyAccountTree } from './hooks/useLazyAccountTree';
import AccountModal from './modals/AccountModal';
import AccountTreeNode from './components/AccountTreeNode';
import DeleteConfirmModal from '../../../../components/modals/DeleteConfirmModal';
import HistoryViewModal from '../../../../components/modals/HistoryViewModal';
import RecordHistoryModal from '../../../../components/modals/RecordHistoryModal';

const ChartOfAccountsPage = () => {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        isSuperUser
    } = usePagePermissions('chart-of-accounts', ['view', 'create', 'update', 'delete', 'account-code-edit', 'audit-view', 'audit-view-model']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canAuditView: hasPermission('audit-view'),
        canAuditViewModel: hasPermission('audit-view-model'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canEditAccountCode: hasPermission('account-code-edit'),
        isSuperUser: isSuperUser
    }), [hasPermission, isSuperUser]);

    // State Management
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [companies, setCompanies] = useState([]);
    const [selectedCompany, setSelectedCompany] = useState('');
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
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [filterAccountType, setFilterAccountType] = useState('');
    const [showInactive, setShowInactive] = useState(false);
    const [viewMode, setViewMode] = useState('tree'); // 'tree' or 'list'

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
    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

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

                // Sync URL
                const params = new URLSearchParams(searchParams.toString());
                params.set('company', firstCompanyId);
                router.replace(`${pathname}?${params.toString()}`);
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
    };

    // Shared handlers passed to every tree node.
    const treeHandlers = {
        onAddChild: (acc) => handleShowModal('create', null, acc),
        onEdit: (acc) => handleShowModal('edit', acc),
        onView: (acc) => handleShowModal('view', acc),
        onViewHistory: (acc) => handleShowRecordHistoryModal(acc),
        onDelete: (acc) => handleShowDeleteModal(acc),
    };

    // Modal Handlers
    const handleShowModal = (mode, account = null, parent = null, entityId = '') => {
        setModalMode(mode);
        setSelectedAccount(account);
        setParentAccount(parent);
        setSelectedEntityId(entityId);
        setModalError('');
        setShowModal(true);
    };

    const handleShowRecordHistoryModal = (account = null) => {
        if(!uiPermissions.canAuditView){
            showAlert('You do not have permission to view history', 'warning');
            return;
        }
        setSelectedAccount(account);
        setModalError('');
        setShowRecordHistoryModal(true);
    }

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
    const handleShowDeleteModal = (account) => {
        setAccountToDelete(account);
        setDeleteError('');
        setShowDeleteModal(true);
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

    // Debounce the search box.
    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(searchTerm), 300);
        return () => clearTimeout(t);
    }, [searchTerm]);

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

                {/* Alert */}
                {alert.show && (
                    <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                        {alert.message}
                    </Alert>
                )}

                {/* Company Selection */}
                <Row className="mb-3">
                    <Col xl={12}>
                        <Card>
                            <CardBody>
                                <Row className="align-items-center">
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="mb-2">
                                                <IconifyIcon icon="solar:buildings-2-broken" className="me-1" />
                                                Select Company
                                            </Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    setSelectedCompany(value);
                                                    
                                                    // Sync URL
                                                    const params = new URLSearchParams(searchParams.toString());
                                                    if (value) params.set('company', value);
                                                    else params.delete('company');
                                                    router.replace(`${pathname}?${params.toString()}`);
                                                }}
                                                disabled={loadingUtils}
                                            >
                                                <option value="">Choose a company...</option>
                                                {companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.company_name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    {selectedCompany && utilityData && (
                                        <Col md={8}>
                                            <div className="d-flex gap-2 align-items-center justify-content-end">
                                                <Badge bg="info" className="px-3 py-2">
                                                    <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                                    COA Type: {utilityData.coa_type || 'N/A'}
                                                </Badge>
                                                {utilityData.coa_entity_type && (
                                                    <Badge bg="secondary" className="px-3 py-2">
                                                        <IconifyIcon icon="solar:tag-broken" className="me-1" />
                                                        Entity: {utilityData.coa_entity_type}
                                                    </Badge>
                                                )}
                                            </div>
                                        </Col>
                                    )}
                                </Row>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Main Content */}
                {selectedCompany ? (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader>
                                    <Row className="align-items-center">
                                        <Col>
                                            <h4 className="mb-0">
                                                <IconifyIcon icon="solar:folder-open-broken" className="me-2" />
                                                Accounts
                                            </h4>
                                        </Col>
                                        <Col xs="auto" className="d-flex gap-2">
                                            {uiPermissions.canCreate && (
                                                <Button
                                                    variant="primary"
                                                    onClick={() => handleShowModal('create')}
                                                    disabled={loading}
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Add Root Account
                                                </Button>
                                            )}
                                            {uiPermissions.canAuditViewModel && (
                                                <Button
                                                    variant="secondary"
                                                    onClick={handleShowHistoryModal}
                                                    disabled={loading}
                                                >
                                                    <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" />
                                                    History
                                                </Button>
                                            )}
                                        </Col>
                                    </Row>
                                </CardHeader>

                                <CardBody>
                                    {/* Filters and Actions */}
                                    <Row className="mb-3">
                                        <Col md={4}>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    placeholder="Search accounts..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Col>
                                        <Col md={3}>
                                            <Form.Select
                                                value={filterAccountType}
                                                onChange={(e) => setFilterAccountType(e.target.value)}
                                            >
                                                <option value="">All Account Types</option>
                                                {utilityData?.account_types?.map(type => (
                                                    <option key={type} value={type.toUpperCase()}>
                                                        {type}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Col>
                                        <Col md={5} className="text-end">
                                            <ButtonGroup>
                                                {!isMultipleCOA && (
                                                    <>
                                                        <Button
                                                            variant={viewMode === 'tree' ? 'primary' : 'outline-primary'}
                                                            onClick={() => setViewMode('tree')}
                                                        >
                                                            <IconifyIcon icon="solar:sidebar-code-broken" className="me-1" />
                                                            Tree View
                                                        </Button>
                                                        <Button
                                                            variant={viewMode === 'list' ? 'primary' : 'outline-primary'}
                                                            onClick={() => setViewMode('list')}
                                                        >
                                                            <IconifyIcon icon="solar:list-broken" className="me-1" />
                                                            List View
                                                        </Button>
                                                    </>
                                                )}
                                            </ButtonGroup>
                                            {(viewMode === 'tree' || isMultipleCOA) && (
                                                <Button
                                                    variant="outline-secondary"
                                                    onClick={handleExpandCollapseAll}
                                                    className="ms-2"
                                                    disabled={expanding}
                                                    title={allExpanded ? 'Collapse all accounts' : 'Expand all accounts'}
                                                >
                                                    {expanding ? (
                                                        <Spinner animation="border" size="sm" className="me-1" />
                                                    ) : (
                                                        <IconifyIcon
                                                            icon={allExpanded ? "solar:minimize-square-2-broken" : "solar:maximize-square-2-broken"}
                                                            className="me-1"
                                                        />
                                                    )}
                                                    {allExpanded ? 'Collapse All' : 'Expand All'}
                                                </Button>
                                            )}
                                            <Form.Check
                                                type="switch"
                                                label="Show Inactive"
                                                checked={showInactive}
                                                onChange={(e) => setShowInactive(e.target.checked)}
                                                className="d-inline-block ms-3"
                                            />
                                        </Col>
                                    </Row>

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
                                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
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
                                                                                    tree={tree}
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
                                                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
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
                                                                                                    tree={tree}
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
                                                                tree={tree}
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
                                                                    <code className="text-primary">{account.code}</code>
                                                                </td>
                                                                <td>
                                                                    <div className="fw-semibold">{account.name}</div>
                                                                    {account.description && (
                                                                        <small className="text-muted">
                                                                            {account.description.substring(0, 50)}
                                                                            {account.description.length > 50 ? '...' : ''}
                                                                        </small>
                                                                    )}
                                                                </td>
                                                                <td>
                                                                    <Badge bg={accountTypeColors[account.account_type] || 'secondary'}>
                                                                        {account.account_type}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    <Badge bg={account.normal_balance === 'DEBIT' ? 'info' : 'warning'}>
                                                                        {account.normal_balance === 'DEBIT' ? 'DR' : 'CR'}
                                                                    </Badge>
                                                                </td>
                                                                <td>
                                                                    {account.parent_name ? (
                                                                        <small className="text-muted">{account.parent_name}</small>
                                                                    ) : (
                                                                        <span className="text-muted">-</span>
                                                                    )}
                                                                </td>
                                                                <td>
                                                                    {account.is_active ? (
                                                                        <Badge bg="success">Active</Badge>
                                                                    ) : (
                                                                        <Badge bg="danger">Inactive</Badge>
                                                                    )}
                                                                </td>
                                                                <td>
                                                                    <div className="d-flex gap-1">
                                                                        {uiPermissions.canCreate && (
                                                                            <Button
                                                                                variant="soft-success"
                                                                                onClick={() => handleShowModal('create', null, account)}
                                                                                title="Add Child"
                                                                            >
                                                                                <IconifyIcon icon="solar:add-folder-bold" />
                                                                            </Button>
                                                                        )}
                                                                        <Button
                                                                            variant="soft-info"
                                                                            onClick={() => handleShowModal('view', account)}
                                                                            title="View"
                                                                        >
                                                                            <IconifyIcon icon="solar:eye-broken" />
                                                                        </Button>
                                                                        {uiPermissions.canUpdate && (
                                                                            <Button
                                                                                variant="soft-primary"
                                                                                onClick={() => handleShowModal('edit', account)}
                                                                                disabled={submitting}
                                                                                title="Edit"
                                                                            >
                                                                                <IconifyIcon icon="solar:pen-2-broken" />
                                                                            </Button>
                                                                        )}
                                                                        {uiPermissions.canDelete && (
                                                                            <Button
                                                                                variant="soft-danger"
                                                                                onClick={() => handleShowDeleteModal(account)}
                                                                                disabled={submitting}
                                                                                title="Delete"
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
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
                                <div className="p-3 border-top">
                                    <Row>
                                        <Col md={6}>
                                            <span className="text-muted">
                                                {isListView
                                                    ? `Total Accounts: ${listAccounts.length}`
                                                    : `Loaded Accounts: ${tree.loadedCount} (loaded on demand as you expand)`}
                                            </span>
                                        </Col>
                                    </Row>
                                </div>
                            </Card>
                        </Col>
                    </Row>
                ) : (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:buildings-2-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">Please Select a Company</h5>
                                    <p className="text-muted">
                                        Select a company from the dropdown above to view and manage chart of accounts.
                                    </p>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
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