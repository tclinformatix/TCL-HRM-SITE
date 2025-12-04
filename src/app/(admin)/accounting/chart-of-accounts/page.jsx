'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Card, CardBody, CardHeader, Col, Row, Alert, Spinner, Form, Button, InputGroup, Table, Badge, ButtonGroup
} from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { accountApi } from './utils/accountApi';
import AccountModal from './modals/AccountModal';
import AccountTreeNode from './components/AccountTreeNode';
import DeleteConfirmModal from '../accounting-configuration/modals/DeleteConfirmModal';

const ChartOfAccountsPage = () => {
    // Permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        isSuperUser
    } = usePagePermissions('chart-of-accounts', ['view', 'create', 'update', 'delete', 'account-code-edit']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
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
    const [expandAll, setExpandAll] = useState(undefined);

    // Account State
    const [accounts, setAccounts] = useState([]);
    const [accountTree, setAccountTree] = useState([]);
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

    // Delete Modal States
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [accountToDelete, setAccountToDelete] = useState(null);
    const [deleteError, setDeleteError] = useState('');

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

            // Auto-select first company if available
            if (data.companies && data.companies.length > 0) {
                setSelectedCompany(data.companies[0].id.toString());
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

    const fetchAccounts = async () => {
        if (!selectedCompany) return;

        try {
            setLoading(true);
            const data = await accountApi.getAll(selectedCompany);

            // Ensure we always work with arrays
            let accountsData = [];

            if (utilityData?.coa_type === 'MULTIPLE') {
                accountsData = Array.isArray(data?.multiple) ? data.multiple : [];
            } else {
                accountsData = Array.isArray(data?.single) ? data.single : [];
            }

            // If no data found, try the other array as fallback
            if (accountsData.length === 0) {
                if (Array.isArray(data?.single)) {
                    accountsData = data.single;
                } else if (Array.isArray(data?.multiple)) {
                    accountsData = data.multiple;
                }
            }

            setAccounts(accountsData);
            buildAccountTree(accountsData);
        } catch (error) {
            showAlert(`Failed to load accounts: ${error.message}`, 'danger');
            setAccounts([]);
            setAccountTree([]);
        } finally {
            setLoading(false);
        }
    };

    // Build hierarchical tree structure
    const buildAccountTree = (accountList) => {
        // Ensure accountList is an array
        if (!Array.isArray(accountList)) {
            setAccountTree([]);
            return;
        }

        const accountMap = {};
        const tree = [];

        // Create a map of all accounts
        accountList.forEach(account => {
            accountMap[account.id] = { ...account, children: [] };
        });

        // Build the tree
        accountList.forEach(account => {
            if (account.parent) {
                // Add to parent's children
                if (accountMap[account.parent]) {
                    accountMap[account.parent].children.push(accountMap[account.id]);
                }
            } else {
                // Root level account
                tree.push(accountMap[account.id]);
            }
        });

        // Sort tree by code
        const sortByCode = (a, b) => {
            const codeA = a.code || '';
            const codeB = b.code || '';
            return codeA.localeCompare(codeB, undefined, { numeric: true });
        };

        const sortTreeRecursive = (nodes) => {
            nodes.sort(sortByCode);
            nodes.forEach(node => {
                if (node.children && node.children.length > 0) {
                    sortTreeRecursive(node.children);
                }
            });
        };

        sortTreeRecursive(tree);
        setAccountTree(tree);
    };

    // Filter accounts based on search and filters
    const getFilteredAccounts = () => {
        let filtered = Array.isArray(accounts) ? [...accounts] : [];

        // Filter by active status
        if (!showInactive) {
            filtered = filtered.filter(acc => acc.is_active);
        }

        // Filter by account type
        if (filterAccountType) {
            filtered = filtered.filter(acc => acc.account_type === filterAccountType);
        }

        // Filter by search term
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(acc =>
                acc.code?.toLowerCase().includes(searchLower) ||
                acc.name?.toLowerCase().includes(searchLower) ||
                acc.description?.toLowerCase().includes(searchLower)
            );
        }

        return filtered;
    };

    // Get filtered tree
    const getFilteredTree = () => {
        // Ensure accounts is an array
        let filtered = Array.isArray(accounts) ? [...accounts] : [];

        // Filter by active status
        if (!showInactive) {
            filtered = filtered.filter(acc => acc.is_active);
        }

        // Filter by account type
        if (filterAccountType) {
            filtered = filtered.filter(acc => acc.account_type === filterAccountType);
        }

        // Filter by search term
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            const matchingIds = new Set();

            // Find all matching accounts
            filtered.forEach(acc => {
                if (acc.code?.toLowerCase().includes(searchLower) ||
                    acc.name?.toLowerCase().includes(searchLower) ||
                    acc.description?.toLowerCase().includes(searchLower)) {
                    matchingIds.add(acc.id);

                    // Add all parents to show the path
                    let currentParent = acc.parent;
                    while (currentParent) {
                        matchingIds.add(currentParent);
                        const parentAcc = accounts.find(a => a.id === currentParent);
                        currentParent = parentAcc?.parent;
                    }

                    // Add all children to show complete subtree
                    const addChildren = (parentId) => {
                        accounts.forEach(child => {
                            if (child.parent === parentId) {
                                matchingIds.add(child.id);
                                addChildren(child.id);
                            }
                        });
                    };
                    addChildren(acc.id);
                }
            });

            filtered = filtered.filter(acc => matchingIds.has(acc.id));
        }

        // Rebuild tree with filtered accounts
        return rebuildTree(filtered);
    };

    const rebuildTree = (accountList) => {
        const accountMap = {};
        const tree = [];

        // Create a map of all accounts
        accountList.forEach(account => {
            accountMap[account.id] = { ...account, children: [] };
        });

        // Build the tree
        accountList.forEach(account => {
            if (account.parent && accountMap[account.parent]) {
                accountMap[account.parent].children.push(accountMap[account.id]);
            } else if (!account.parent) {
                tree.push(accountMap[account.id]);
            }
        });

        // Sort tree by code
        const sortByCode = (a, b) => {
            const codeA = a.code || '';
            const codeB = b.code || '';
            return codeA.localeCompare(codeB, undefined, { numeric: true });
        };

        const sortTreeRecursive = (nodes) => {
            nodes.sort(sortByCode);
            nodes.forEach(node => {
                if (node.children && node.children.length > 0) {
                    sortTreeRecursive(node.children);
                }
            });
        };

        sortTreeRecursive(tree);
        return tree;
    };

    // Fetch initial utilities on mount
    useEffect(() => {
        if (uiPermissions.canView) {
            fetchInitialUtilities();
        }
    }, [uiPermissions.canView]);

    // Fetch utilities and accounts when company changes
    useEffect(() => {
        if (uiPermissions.canView && selectedCompany) {
            fetchUtilitiesWithCompany(selectedCompany);
        }
    }, [uiPermissions.canView, selectedCompany]);

    // Fetch accounts when utility data is loaded
    useEffect(() => {
        if (uiPermissions.canView && selectedCompany && utilityData) {
            fetchAccounts();
        }
    }, [utilityData]);

    // Modal Handlers
    const handleShowModal = (mode, account = null, parent = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create accounts', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to edit accounts', 'warning');
            return;
        }

        setModalMode(mode);
        setSelectedAccount(account);
        setParentAccount(parent);
        setModalError('');
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedAccount(null);
        setParentAccount(null);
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

            await fetchAccounts();
            handleCloseModal();
        } catch (error) {
            setModalError(error.message || 'An error occurred');
        } finally {
            setSubmitting(false);
        }
    };

    // Delete handlers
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
        try {
            setSubmitting(true);
            setDeleteError('');
            await accountApi.delete(accountToDelete.id);
            showAlert('Account deleted successfully', 'success');
            await fetchAccounts();
            handleCloseDeleteModal();
        } catch (error) {
            setDeleteError(error.message || 'Failed to delete account');
        } finally {
            setSubmitting(false);
        }
    };

    // Handle company change
    const handleCompanyChange = (e) => {
        setSelectedCompany(e.target.value);
        setSearchTerm('');
        setFilterAccountType('');
        setShowInactive(false);
    };

    if (permissionsLoading) {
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

                {/* Alert */}
                {alert.show && (
                    <Alert
                        variant={alert.type}
                        onClose={() => setAlert({ show: false, message: '', type: '' })}
                        dismissible
                        className="mb-3"
                    >
                        {alert.message}
                    </Alert>
                )}

                {/* Company Selection */}
                <Row className="mb-3">
                    <Col xl={12}>
                        <Card>
                            <CardBody>
                                <Row className="align-items-center">
                                    <Col md={6} className='mb-3'>
                                        <Form.Group>
                                            <Form.Label className="fw-semibold">
                                                <IconifyIcon icon="solar:buildings-2-broken" className="me-2" />
                                                Select Company
                                            </Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={handleCompanyChange}
                                                disabled={loadingUtils}
                                            >
                                                {loadingUtils ? (
                                                    <option>Loading companies...</option>
                                                ) : companies.length === 0 ? (
                                                    <option>No companies available</option>
                                                ) : (
                                                    <>
                                                        <option value="">Select a company</option>
                                                        {companies.map(company => (
                                                            <option key={company.id} value={company.id}>
                                                                {company.company_name}
                                                            </option>
                                                        ))}
                                                    </>
                                                )}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>

                                    {selectedCompany && utilityData && (
                                        <Col md={12}>
                                            <div className="d-flex align-items-center gap-2 mt-3 mt-md-0">
                                                <Badge bg="info" className="px-3 py-2">
                                                    <IconifyIcon icon="solar:chart-2-broken" className="me-2" />
                                                    COA Type: {utilityData.coa_type || 'SINGLE'}
                                                </Badge>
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
                                <CardHeader className="border-bottom">
                                    <Row className="align-items-center g-3">
                                        <Col md={8}>
                                            <div className="d-flex gap-2 flex-wrap">
                                                {/* Search */}
                                                <InputGroup style={{ maxWidth: '300px' }}>
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:magnifer-broken" />
                                                    </InputGroup.Text>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search accounts..."
                                                        value={searchTerm}
                                                        onChange={(e) => setSearchTerm(e.target.value)}
                                                    />
                                                </InputGroup>

                                                {/* Account Type Filter */}
                                                <Form.Select
                                                    value={filterAccountType}
                                                    onChange={(e) => setFilterAccountType(e.target.value)}
                                                    style={{ maxWidth: '200px' }}
                                                >
                                                    <option value="">All Types</option>
                                                    {utilityData?.account_types?.map(type => (
                                                        <option key={type} value={type.toUpperCase()}>
                                                            {type}
                                                        </option>
                                                    ))}
                                                </Form.Select>

                                                {/* Show Inactive Toggle */}
                                                <Form.Check
                                                    type="switch"
                                                    id="show-inactive"
                                                    label="Show Inactive"
                                                    checked={showInactive}
                                                    onChange={(e) => setShowInactive(e.target.checked)}
                                                    className="mt-2"
                                                />
                                            </div>
                                        </Col>

                                        <Col md={4} className="text-md-end">
                                            <div className="d-flex gap-2 justify-content-md-end flex-wrap">
                                                {/* View Mode Toggle */}
                                                <ButtonGroup size="sm">
                                                    <Button
                                                        variant={viewMode === 'tree' ? 'primary' : 'outline-primary'}
                                                        onClick={() => setViewMode('tree')}
                                                    >
                                                        <IconifyIcon icon="solar:branching-paths-up-broken" className="me-1" />
                                                        Tree
                                                    </Button>
                                                    <Button
                                                        variant={viewMode === 'list' ? 'primary' : 'outline-primary'}
                                                        onClick={() => setViewMode('list')}
                                                    >
                                                        <IconifyIcon icon="solar:list-broken" className="me-1" />
                                                        List
                                                    </Button>
                                                </ButtonGroup>

                                                {/* Expand/Collapse Toggle (Tree view only) */}
                                                {viewMode === 'tree' && (
                                                    <ButtonGroup size="sm">
                                                        <Button
                                                            variant="outline-secondary"
                                                            onClick={() => setExpandAll(true)}
                                                        >
                                                            <IconifyIcon icon="solar:maximize-bold" className="me-1" />
                                                            Expand All
                                                        </Button>
                                                        <Button
                                                            variant="outline-secondary"
                                                            onClick={() => setExpandAll(false)}
                                                        >
                                                            <IconifyIcon icon="solar:minimize-bold" className="me-1" />
                                                            Collapse All
                                                        </Button>
                                                    </ButtonGroup>
                                                )}

                                                {/* Add Account Button */}
                                                {uiPermissions.canCreate && (
                                                    <Button
                                                        variant="primary"
                                                        size="sm"
                                                        onClick={() => handleShowModal('create')}
                                                    >
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Account
                                                    </Button>
                                                )}
                                            </div>
                                        </Col>
                                    </Row>
                                </CardHeader>

                                <CardBody className="p-0">
                                    {loading ? (
                                        <div className="text-center py-5">
                                            <Spinner animation="border" role="status" />
                                            <p className="text-muted mt-2">Loading accounts...</p>
                                        </div>
                                    ) : accounts.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:folder-open-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Accounts Found</h5>
                                            <p className="text-muted">
                                                {uiPermissions.canCreate
                                                    ? 'Start by creating your first account.'
                                                    : 'No accounts have been created yet.'}
                                            </p>
                                            {uiPermissions.canCreate && (
                                                <Button
                                                    variant="primary"
                                                    onClick={() => handleShowModal('create')}
                                                    className="mt-2"
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Create First Account
                                                </Button>
                                            )}
                                        </div>
                                    ) : viewMode === 'tree' ? (
                                        <div className="table-responsive">
                                            <Table className="table-hover account-tree-table mb-0">
                                                <thead className="table-light">
                                                    <tr>
                                                        <th style={{ width: '35%' }}>Account Name</th>
                                                        <th style={{ width: '12%' }}>Code</th>
                                                        <th style={{ width: '15%' }}>Type</th>
                                                        <th style={{ width: '10%' }}>Balance</th>
                                                        <th style={{ width: '18%' }}>Description</th>
                                                        <th style={{ width: '10%' }}>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {getFilteredTree().map((account) => (
                                                        <AccountTreeNode
                                                            key={account.id}
                                                            account={account}
                                                            level={0}
                                                            uiPermissions={uiPermissions}
                                                            onAddChild={(acc) => handleShowModal('create', null, acc)}
                                                            onEdit={(acc) => handleShowModal('edit', acc)}
                                                            onView={(acc) => handleShowModal('view', acc)}
                                                            onDelete={handleShowDeleteModal}
                                                            accountTypeColors={accountTypeColors}
                                                            expandAll={expandAll}
                                                        />
                                                    ))}
                                                </tbody>
                                            </Table>
                                        </div>
                                    ) : (
                                        <div className="table-responsive">
                                            <Table className="table-hover account-tree-table mb-0">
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
                                                        <tr key={account.id} className="account-tree-row">
                                                            <td>
                                                                <code className="text-primary">{account.code}</code>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex align-items-center">
                                                                    <IconifyIcon
                                                                        icon={account.children?.length > 0 ? 'solar:folder-bold-duotone' : 'solar:document-bold-duotone'}
                                                                        className={`me-2 ${account.children?.length > 0 ? 'text-warning' : 'text-primary'}`}
                                                                    />
                                                                    <span className="fw-semibold">{account.name}</span>
                                                                </div>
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
                                    )}
                                </CardBody>

                                {/* Footer */}
                                <div className="p-3 border-top">
                                    <Row>
                                        <Col md={6}>
                                            <span className="text-muted">
                                                Total Accounts: {
                                                    viewMode === 'tree'
                                                        ? getFilteredTree().reduce((count, acc) => {
                                                            const countChildren = (node) => {
                                                                let total = 1;
                                                                if (node.children) {
                                                                    node.children.forEach(child => {
                                                                        total += countChildren(child);
                                                                    });
                                                                }
                                                                return total;
                                                            };
                                                            return count + countChildren(acc);
                                                        }, 0)
                                                        : getFilteredAccounts().length
                                                }
                                                {viewMode === 'list' && !showInactive && ` (${Array.isArray(accounts) ? accounts.filter(a => !a.is_active).length : 0} inactive hidden)`}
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
            </>
        </PageAccessGuard>
    );
};

export default ChartOfAccountsPage;