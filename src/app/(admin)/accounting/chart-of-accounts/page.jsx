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
    const [expandAll, setExpandAll] = useState(false);
    const [activeAccordionKeys, setActiveAccordionKeys] = useState([]);

    // Account State
    const [accounts, setAccounts] = useState([]);
    const [accountTree, setAccountTree] = useState([]);
    const [accountsByLevel, setAccountsByLevel] = useState({}); // For multiple COA

    // NEW: Separate state for mother and entity COA
    const [motherCoa, setMotherCoa] = useState([]);
    const [entityCoa, setEntityCoa] = useState({});
    const [totalAccountCount, setTotalAccountCount] = useState(0);

    const [utilityData, setUtilityData] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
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

    // NEW: Updated fetchAccounts function
    const fetchAccounts = async () => {
        if (!selectedCompany) return;

        try {
            setLoading(true);
            const data = await accountApi.getAll(selectedCompany);

            // NEW: Extract mother_coa and entity_coa from response
            const motherCoaData = Array.isArray(data?.mother_coa) ? data.mother_coa : [];
            const entityCoaData = data?.entity_coa || {};

            setMotherCoa(motherCoaData);
            setEntityCoa(entityCoaData);

            // Calculate total account count
            const entityCoaCount = Object.values(entityCoaData).flat().length;
            const totalCount = motherCoaData.length + entityCoaCount;
            setTotalAccountCount(totalCount);

            // Check if COA type is MULTIPLE
            if (utilityData?.coa_type === 'MULTIPLE') {
                // For MULTIPLE COA, combine all accounts for display
                const allAccounts = [...motherCoaData, ...Object.values(entityCoaData).flat()];
                setAccounts(allAccounts);

                // Build tree for mother COA
                if (motherCoaData.length > 0) {
                    buildAccountTree(motherCoaData);
                } else {
                    setAccountTree([]);
                }

                // Store entity COA trees separately for accordion display
                setAccountsByLevel(entityCoaData);
            } else {
                // For SINGLE COA, only use mother_coa
                setAccounts(motherCoaData);
                setAccountsByLevel({});
                buildAccountTree(motherCoaData);
            }
        } catch (error) {
            showAlert(`Failed to load accounts: ${error.message}`, 'danger');
            setAccounts([]);
            setAccountTree([]);
            setMotherCoa([]);
            setEntityCoa({});
            setAccountsByLevel({});
            setTotalAccountCount(0);
        } finally {
            setLoading(false);
        }
    };

    //Fetch History
    const fetchHistory = async (accId = null) => {
        return (accId) ? 
            await accountApi.getHistory(accId):
            await accountApi.getModelHistory();
    }

    // Build hierarchical tree structure for a given set of accounts
    const buildAccountTree = (accountsData) => {
        if (!Array.isArray(accountsData) || accountsData.length === 0) {
            setAccountTree([]);
            return;
        }

        // Create a map of all accounts by ID
        const accountMap = {};
        accountsData.forEach(account => {
            accountMap[account.id] = { ...account, children: [] };
        });

        // Build the tree structure
        const tree = [];
        accountsData.forEach(account => {
            if (account.parent && accountMap[account.parent]) {
                accountMap[account.parent].children.push(accountMap[account.id]);
            } else {
                tree.push(accountMap[account.id]);
            }
        });

        setAccountTree(tree);
    };

    // Build tree for a specific level's accounts
    const buildLevelTree = (levelAccounts) => {
        if (!Array.isArray(levelAccounts) || levelAccounts.length === 0) {
            return [];
        }

        const accountMap = {};
        levelAccounts.forEach(account => {
            accountMap[account.id] = { ...account, children: [] };
        });

        const tree = [];
        levelAccounts.forEach(account => {
            if (account.parent && accountMap[account.parent]) {
                accountMap[account.parent].children.push(accountMap[account.id]);
            } else {
                tree.push(accountMap[account.id]);
            }
        });

        return tree;
    };

    // Get filtered tree based on search and filters
    const getFilteredTree = () => {
        return accountTree.filter(account => filterAccount(account));
    };

    // Get filtered accounts for list view
    const getFilteredAccounts = () => {
        return accounts.filter(account => {
            // Search filter
            if (searchTerm) {
                const search = searchTerm.toLowerCase();
                const matchesSearch =
                    account.name?.toLowerCase().includes(search) ||
                    account.code?.toLowerCase().includes(search);
                if (!matchesSearch) return false;
            }

            // Account type filter
            if (filterAccountType && account.account_type?.toUpperCase() !== filterAccountType) {
                return false;
            }

            // Active/Inactive filter
            if (!showInactive && !account.is_active) {
                return false;
            }

            return true;
        });
    };

    // Filter individual account and its children
    const filterAccount = (account) => {
        // Search filter
        if (searchTerm) {
            const search = searchTerm.toLowerCase();
            const matchesSearch =
                account.name?.toLowerCase().includes(search) ||
                account.code?.toLowerCase().includes(search);

            // If account matches, include it
            if (matchesSearch) return true;

            // If any child matches, include the parent
            if (account.children && account.children.length > 0) {
                const hasMatchingChild = account.children.some(child => filterAccount(child));
                if (hasMatchingChild) return true;
            }

            return false;
        }

        // Account type filter
        if (filterAccountType && account.account_type?.toUpperCase() !== filterAccountType) {
            // But if it has children that match, include it
            if (account.children && account.children.length > 0) {
                const hasMatchingChild = account.children.some(child => filterAccount(child));
                if (hasMatchingChild) return true;
            }
            return false;
        }

        // Active/Inactive filter
        if (!showInactive && !account.is_active) {
            return false;
        }

        return true;
    };

    // Filter accounts for a specific level
    const filterLevelAccounts = (levelAccounts) => {
        return levelAccounts.filter(account => {
            // Search filter
            if (searchTerm) {
                const search = searchTerm.toLowerCase();
                const matchesSearch =
                    account.name?.toLowerCase().includes(search) ||
                    account.code?.toLowerCase().includes(search);
                if (!matchesSearch) return false;
            }

            // Account type filter
            if (filterAccountType && account.account_type?.toUpperCase() !== filterAccountType) {
                return false;
            }

            // Active/Inactive filter
            if (!showInactive && !account.is_active) {
                return false;
            }

            return true;
        });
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

            if (modalMode === 'create') {
                await accountApi.create(formData);
                showAlert('Account created successfully', 'success');
            } else if (modalMode === 'edit') {
                await accountApi.update(selectedAccount.id, formData);
                showAlert('Account updated successfully', 'success');
            }

            // Fetch fresh data from API without page reload
            await fetchAccounts();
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

            // Fetch fresh data from API without page reload
            await fetchAccounts();
            handleCloseDeleteModal();
        } catch (error) {
            setDeleteError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const isMultipleCOA = utilityData?.coa_type === 'MULTIPLE';
    const levels = isMultipleCOA ? Object.keys(accountsByLevel).sort() : [];

    // Effects
    useEffect(() => {
        fetchInitialUtilities();
    }, []);

    useEffect(() => {
        if (selectedCompany) {
            fetchUtilitiesWithCompany(selectedCompany);
        }
    }, [selectedCompany]);

    useEffect(() => {
        if (selectedCompany && utilityData) {
            fetchAccounts();
        }
    }, [selectedCompany, utilityData]);

    // Initialize accordion keys when levels change
    useEffect(() => {
        if (isMultipleCOA && levels.length > 0) {
            // Open first accordion by default
            setActiveAccordionKeys(['0']);
        }
    }, [levels.length, isMultipleCOA]);

    // Expand/Collapse All Handler
    const handleExpandCollapseAll = () => {
        const newExpandState = !expandAll;
        setExpandAll(newExpandState);

        // If expanding, open all accordion items
        if (newExpandState && isMultipleCOA) {
            const allKeys = levels.map((_, index) => index.toString());
            setActiveAccordionKeys(allKeys);
        } else if (!newExpandState && isMultipleCOA) {
            // When collapsing, keep accordions open but collapse tree nodes
            // Or optionally close accordions: setActiveAccordionKeys([]);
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
                                                    title={expandAll ? 'Collapse all accounts' : 'Expand all accounts'}
                                                >
                                                    <IconifyIcon
                                                        icon={expandAll ? "solar:minimize-square-2-broken" : "solar:maximize-square-2-broken"}
                                                        className="me-1"
                                                    />
                                                    {expandAll ? 'Collapse All' : 'Expand All'}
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
                                        (motherCoa.length > 0 || levels.length > 0) ? (
                                            <>
                                                {/* Mother COA Section - Always show if exists */}
                                                {motherCoa.length > 0 && (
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
                                                                        {filterLevelAccounts(motherCoa).length} {filterLevelAccounts(motherCoa).length === 1 ? 'Account' : 'Accounts'}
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
                                                            {filterLevelAccounts(motherCoa).length > 0 ? (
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
                                                                            {buildLevelTree(filterLevelAccounts(motherCoa)).map(account => (
                                                                                <AccountTreeNode
                                                                                    key={`${account.id}-${expandAll}`}
                                                                                    account={account}
                                                                                    level={0}
                                                                                    uiPermissions={uiPermissions}
                                                                                    onAddChild={(acc) => handleShowModal('create', null, acc)}
                                                                                    onEdit={(acc) => handleShowModal('edit', acc)}
                                                                                    onView={(acc) => handleShowModal('view', acc)}
                                                                                    onViewHistory={(acc) => handleShowRecordHistoryModal(acc)}
                                                                                    onDelete={handleShowDeleteModal}
                                                                                    accountTypeColors={accountTypeColors}
                                                                                    expandAll={expandAll}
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
                                                                const levelAccounts = accountsByLevel[level] || [];
                                                                const filteredLevelAccounts = filterLevelAccounts(levelAccounts);
                                                                const levelTree = buildLevelTree(filteredLevelAccounts);

                                                                // Extract the actual entity UUID from the first account in this level
                                                                const entityId = levelAccounts.length > 0 ? levelAccounts[0].coa_entity_id : level;

                                                                // Skip rendering this level if no accounts match filters
                                                                if (filteredLevelAccounts.length === 0) {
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
                                                                                    <div className="entity-title">{level}</div>
                                                                                    <div className="entity-subtitle">
                                                                                        Entity-specific chart of accounts
                                                                                    </div>
                                                                                </div>
                                                                                <div className="d-flex align-items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                                                                    <span className="section-badge section-badge-entity">
                                                                                        {filteredLevelAccounts.length} {filteredLevelAccounts.length === 1 ? 'Account' : 'Accounts'}
                                                                                    </span>
                                                                                    {uiPermissions.canCreate && (
                                                                                        <Button
                                                                                            variant="info"
                                                                                            size="sm"
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                handleShowModal('create', null, null, entityId);
                                                                                            }}
                                                                                            title={`Add Root Account to ${level}`}
                                                                                        >
                                                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                                                            Add Account
                                                                                        </Button>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        </Accordion.Header>
                                                                        <Accordion.Body>
                                                                            {filteredLevelAccounts.length > 0 ? (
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
                                                                                            {levelTree.map(account => (
                                                                                                <AccountTreeNode
                                                                                                    key={`${account.id}-${expandAll}`}
                                                                                                    account={account}
                                                                                                    level={0}
                                                                                                    uiPermissions={uiPermissions}
                                                                                                    onAddChild={(acc) => handleShowModal('create', null, acc)}
                                                                                                    onEdit={(acc) => handleShowModal('edit', acc)}
                                                                                                    onView={(acc) => handleShowModal('view', acc)}
                                                                                                    onViewHistory={(acc) => handleShowRecordHistoryModal(acc)}
                                                                                                    onDelete={handleShowDeleteModal}
                                                                                                    accountTypeColors={accountTypeColors}
                                                                                                    expandAll={expandAll}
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
                                        getFilteredTree().length > 0 ? (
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
                                                        {getFilteredTree().map(account => (
                                                            <AccountTreeNode
                                                                key={account.id}
                                                                account={account}
                                                                level={0}
                                                                uiPermissions={uiPermissions}
                                                                onAddChild={(acc) => handleShowModal('create', null, acc)}
                                                                onEdit={(acc) => handleShowModal('edit', acc)}
                                                                onView={(acc) => handleShowModal('view', acc)}
                                                                onViewHistory={(acc) => handleShowRecordHistoryModal(acc)}
                                                                onDelete={handleShowDeleteModal}
                                                                accountTypeColors={accountTypeColors}
                                                                expandAll={expandAll}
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
                                                Total Accounts: {accounts.length}
                                                {!showInactive && ` (${accounts.filter(a => !a.is_active).length} inactive hidden)`}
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
                    hasMotherCoa={motherCoa.length > 0}
                    totalAccountCount={totalAccountCount}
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