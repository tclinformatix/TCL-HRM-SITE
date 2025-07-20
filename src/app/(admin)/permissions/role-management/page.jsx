'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import {
    Button, Card, CardBody, CardHeader, CardTitle, Col, Row, Form,
    Modal, InputGroup, Alert, Badge, Spinner, Table,
    OverlayTrigger, Tooltip, Dropdown
} from 'react-bootstrap';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const RoleManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // ✅ PERMISSIONS: Hook for role-management permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('role-management', ['view', 'create', 'update', 'delete']);

    // ✅ PERMISSIONS: UI permissions object
    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // Cache refs for API data
    const rolesCache = useRef(null);
    const initialDataFetched = useRef(false);

    // Loading states
    const [loadingStates, setLoadingStates] = useState({
        initial: true,
        roles: false,
        saving: false,
        deleting: false
    });

    // Data states
    const [roles, setRoles] = useState([]);

    // Filter states
    const [roleSearchTerm, setRoleSearchTerm] = useState('');

    // UI states
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Modal states
    const [showCreateRoleModal, setShowCreateRoleModal] = useState(false);
    const [showEditRoleModal, setShowEditRoleModal] = useState(false);
    const [showDeleteRoleModal, setShowDeleteRoleModal] = useState(false);
    const [showViewRoleModal, setShowViewRoleModal] = useState(false);

    // Selected role for operations
    const [selectedRole, setSelectedRole] = useState(null);

    // Role form states
    const [roleForm, setRoleForm] = useState({
        name: '',
        description: '',
        is_active: true
    });

    // Filtered data
    const [filteredRoles, setFilteredRoles] = useState([]);

    // Utility functions
    const updateLoadingState = useCallback((key, value) => {
        setLoadingStates(prev => ({ ...prev, [key]: value }));
    }, []);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    // API Functions
    const fetchRoles = useCallback(async () => {
        try {
            updateLoadingState('roles', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/role/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                rolesCache.current = data;
                setRoles(data);
                return data;
            }
            throw new Error('Failed to fetch roles');
        } catch (error) {
            // console.error('Error fetching roles:', error);
            showAlert('Failed to load roles', 'danger');
            return [];
        } finally {
            updateLoadingState('roles', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Role CRUD operations
    const createRole = useCallback(async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create roles', 'warning');
            return;
        }

        if (!roleForm.name.trim()) {
            showAlert('Role name is required', 'warning');
            return;
        }

        try {
            updateLoadingState('saving', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/role/create/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(roleForm)
            });

            if (response.ok) {
                showAlert('Role created successfully!', 'success');
                setShowCreateRoleModal(false);
                setRoleForm({ name: '', description: '', is_active: true });
                fetchRoles();
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to create role');
            }
        } catch (error) {
            // console.error('Error creating role:', error);
            showAlert(error.message || 'Failed to create role', 'danger');
        } finally {
            updateLoadingState('saving', false);
        }
    }, [roleForm, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchRoles, uiPermissions.canCreate]);

    const updateRole = useCallback(async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update roles', 'warning');
            return;
        }

        if (!roleForm.name.trim()) {
            showAlert('Role name is required', 'warning');
            return;
        }

        try {
            updateLoadingState('saving', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/role/${selectedRole.id}/update/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(roleForm)
            });

            if (response.ok) {
                showAlert('Role updated successfully!', 'success');
                setShowEditRoleModal(false);
                setSelectedRole(null);
                setRoleForm({ name: '', description: '', is_active: true });
                fetchRoles();
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to update role');
            }
        } catch (error) {
            // console.error('Error updating role:', error);
            showAlert(error.message || 'Failed to update role', 'danger');
        } finally {
            updateLoadingState('saving', false);
        }
    }, [roleForm, selectedRole, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchRoles, uiPermissions.canUpdate]);

    const deleteRole = useCallback(async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete roles', 'warning');
            return;
        }

        try {
            updateLoadingState('deleting', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/role/${selectedRole.id}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                }
            });

            if (response.ok) {
                showAlert('Role deleted successfully!', 'success');
                setShowDeleteRoleModal(false);
                setSelectedRole(null);
                fetchRoles();
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to delete role');
            }
        } catch (error) {
            // console.error('Error deleting role:', error);
            showAlert(error.message || 'Failed to delete role', 'danger');
        } finally {
            updateLoadingState('deleting', false);
        }
    }, [selectedRole, API_BASE_URL, API_TOKEN, updateLoadingState, showAlert, fetchRoles, uiPermissions.canDelete]);

    // Initial data fetching
    const fetchInitialData = useCallback(async () => {
        if (initialDataFetched.current) return;

        try {
            updateLoadingState('initial', true);
            initialDataFetched.current = true;
            await fetchRoles();
        } catch (error) {
            // console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false;
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchRoles, updateLoadingState, showAlert]);

    // Effects
    // ✅ PERMISSIONS: Modified initial data loading with permission check
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            // console.log('✅ User has view permission, loading initial data...');
            fetchInitialData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            // console.log('❌ User does not have view permission, skipping data load');
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchInitialData]);

    // Effect for filtering roles
    useEffect(() => {
        let filtered = roles;

        if (roleSearchTerm.trim()) {
            const searchLower = roleSearchTerm.toLowerCase().trim();
            filtered = filtered.filter(role =>
                role.name?.toLowerCase().includes(searchLower) ||
                role.description?.toLowerCase().includes(searchLower)
            );
        }

        setFilteredRoles(filtered);
    }, [roles, roleSearchTerm]);

    // Helper functions
    const handleCreateRole = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create roles', 'warning');
            return;
        }

        setRoleForm({ name: '', description: '', is_active: true });
        setShowCreateRoleModal(true);
    };

    const handleEditRole = (role) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to edit roles', 'warning');
            return;
        }

        setSelectedRole(role);
        setRoleForm({
            name: role.name,
            description: role.description || '',
            is_active: role.is_active
        });
        setShowEditRoleModal(true);
    };

    const handleDeleteRole = (role) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete roles', 'warning');
            return;
        }

        setSelectedRole(role);
        setShowDeleteRoleModal(true);
    };

    const handleViewRole = (role) => {
        setSelectedRole(role);
        setShowViewRoleModal(true);
    };

    // ✅ PERMISSIONS: Permission loading check
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Role Management" title="Roles" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Checking permissions...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    // Show loading screen for initial load
    if (loadingStates.initial) {
        return (
            <>
                <PageTitle subName="Role Management" title="Roles" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-3">Loading roles...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="role-management" requiredAction="view">
            <>
                <PageTitle subName="Role Management" title="Roles" />

                {/* Alert */}
                {alert.show && (
                    <Row className="mb-3">
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* Page Header */}
                <Row className="mb-4">
                    <Col>
                        <div className="d-flex justify-content-between align-items-center">
                            <div>
                                <h4 className="mb-1">
                                    <IconifyIcon icon="solar:users-group-rounded-broken" className="me-2" />
                                    Role Management
                                </h4>
                                <p className="text-muted mb-0">Create, edit, and manage system roles</p>
                            </div>
                            {uiPermissions.canCreate && (
                                <Button
                                    variant="primary"
                                    onClick={handleCreateRole}
                                >
                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                    Create Role
                                </Button>
                            )}
                        </div>
                    </Col>
                </Row>

                {/* Roles List */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader>
                                <div className="d-flex justify-content-between align-items-center">
                                    <CardTitle as={'h5'} className="mb-0">Roles</CardTitle>
                                    <div className="d-flex gap-3">
                                        <InputGroup style={{ width: '300px' }}>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search roles..."
                                                value={roleSearchTerm}
                                                onChange={(e) => setRoleSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardBody>
                                {filteredRoles.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Roles Found</h5>
                                        <p className="text-muted">No roles match the current search criteria.</p>
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <Table striped hover>
                                            <thead>
                                                <tr>
                                                    <th>Role Name</th>
                                                    <th>Description</th>
                                                    <th>Status</th>
                                                    <th>Type</th>
                                                    <th>Permissions</th>
                                                    <th>Users</th>
                                                    <th>Created</th>
                                                    <th>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredRoles.map(role => (
                                                    <tr key={role.id}>
                                                        <td>
                                                            <div className="d-flex align-items-center">
                                                                <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-2 bg-light text-primary">
                                                                    <IconifyIcon icon="solar:users-group-rounded-broken" />
                                                                </div>
                                                                <div>
                                                                    <h6 className="mb-0">{role.name}</h6>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {role.description || 'No description'}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <Badge bg={role.is_active ? 'success' : 'secondary'}>
                                                                {role.is_active ? 'Active' : 'Inactive'}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg={role.is_system_role ? 'warning' : 'info'}>
                                                                {role.is_system_role ? 'System' : 'Custom'}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="info" className="fs-11">
                                                                {role.permissions_count || 0}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <Badge bg="primary" className="fs-11">
                                                                {role.users_count || 0}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <small className="text-muted">
                                                                {new Date(role.created_at).toLocaleDateString()}
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <OverlayTrigger
                                                                    placement="top"
                                                                    overlay={<Tooltip>View Role</Tooltip>}
                                                                >
                                                                    <Button
                                                                        variant="outline-info"
                                                                        size="sm"
                                                                        onClick={() => handleViewRole(role)}
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </Button>
                                                                </OverlayTrigger>

                                                                {!role.is_system_role && uiPermissions.canUpdate && (
                                                                    <OverlayTrigger
                                                                        placement="top"
                                                                        overlay={<Tooltip>Edit Role</Tooltip>}
                                                                    >
                                                                        <Button
                                                                            variant="outline-warning"
                                                                            size="sm"
                                                                            onClick={() => handleEditRole(role)}
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-broken" />
                                                                        </Button>
                                                                    </OverlayTrigger>
                                                                )}

                                                                {!role.is_system_role && uiPermissions.canDelete && (
                                                                    <OverlayTrigger
                                                                        placement="top"
                                                                        overlay={<Tooltip>Delete Role</Tooltip>}
                                                                    >
                                                                        <Button
                                                                            variant="outline-danger"
                                                                            size="sm"
                                                                            onClick={() => handleDeleteRole(role)}
                                                                        >
                                                                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
                                                                        </Button>
                                                                    </OverlayTrigger>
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
                        </Card>
                    </Col>
                </Row>

                {/* Create Role Modal */}
                <Modal show={showCreateRoleModal} onHide={() => setShowCreateRoleModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create New Role
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>Role Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter role name"
                                    value={roleForm.name}
                                    onChange={(e) => setRoleForm(prev => ({ ...prev, name: e.target.value }))}
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    placeholder="Enter role description"
                                    value={roleForm.description}
                                    onChange={(e) => setRoleForm(prev => ({ ...prev, description: e.target.value }))}
                                />
                            </Form.Group>
                            <Form.Group>
                                <Form.Check
                                    type="checkbox"
                                    label="Active"
                                    checked={roleForm.is_active}
                                    onChange={(e) => setRoleForm(prev => ({ ...prev, is_active: e.target.checked }))}
                                />
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCreateRoleModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={createRole}
                            disabled={loadingStates.saving || !roleForm.name.trim()}
                        >
                            {loadingStates.saving ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                    Create Role
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Role Modal */}
                <Modal show={showEditRoleModal} onHide={() => setShowEditRoleModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-broken" className="me-2" />
                            Edit Role
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>Role Name <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter role name"
                                    value={roleForm.name}
                                    onChange={(e) => setRoleForm(prev => ({ ...prev, name: e.target.value }))}
                                />
                            </Form.Group>
                            <Form.Group className="mb-3">
                                <Form.Label>Description</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    placeholder="Enter role description"
                                    value={roleForm.description}
                                    onChange={(e) => setRoleForm(prev => ({ ...prev, description: e.target.value }))}
                                />
                            </Form.Group>
                            <Form.Group>
                                <Form.Check
                                    type="checkbox"
                                    label="Active"
                                    checked={roleForm.is_active}
                                    onChange={(e) => setRoleForm(prev => ({ ...prev, is_active: e.target.checked }))}
                                />
                            </Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditRoleModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="warning"
                            onClick={updateRole}
                            disabled={loadingStates.saving || !roleForm.name.trim()}
                        >
                            {loadingStates.saving ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:pen-broken" className="me-1" />
                                    Update Role
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Delete Role Modal */}
                <Modal show={showDeleteRoleModal} onHide={() => setShowDeleteRoleModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Delete Role
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="fs-48 text-warning mb-3" />
                            <h5>Delete Role: {selectedRole?.name}</h5>
                            <p className="text-muted">
                                Are you sure you want to delete this role? This action cannot be undone.
                                All user assignments and permissions for this role will be removed.
                            </p>
                        </div>

                        {selectedRole && (
                            <div className="bg-light rounded p-3">
                                <h6>Role Details:</h6>
                                <ul className="list-unstyled mb-0">
                                    <li><strong>Name:</strong> {selectedRole.name}</li>
                                    <li><strong>Description:</strong> {selectedRole.description || 'No description'}</li>
                                    <li><strong>Permissions:</strong> {selectedRole.permissions_count || 0}</li>
                                    <li><strong>Users:</strong> {selectedRole.users_count || 0}</li>
                                    <li><strong>Type:</strong> {selectedRole.is_system_role ? 'System Role' : 'Custom Role'}</li>
                                </ul>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteRoleModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={deleteRole}
                            disabled={loadingStates.deleting}
                        >
                            {loadingStates.deleting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Delete Role
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* View Role Modal */}
                <Modal show={showViewRoleModal} onHide={() => setShowViewRoleModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Role Details - {selectedRole?.name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRole && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <h6>Basic Information</h6>
                                        <Table bordered className="mb-4">
                                            <tbody>
                                                <tr>
                                                    <td><strong>Name</strong></td>
                                                    <td>{selectedRole.name}</td>
                                                </tr>
                                                <tr>
                                                    <td><strong>Description</strong></td>
                                                    <td>{selectedRole.description || 'No description'}</td>
                                                </tr>
                                                <tr>
                                                    <td><strong>Status</strong></td>
                                                    <td>
                                                        <Badge bg={selectedRole.is_active ? 'success' : 'secondary'}>
                                                            {selectedRole.is_active ? 'Active' : 'Inactive'}
                                                        </Badge>
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td><strong>Type</strong></td>
                                                    <td>
                                                        <Badge bg={selectedRole.is_system_role ? 'warning' : 'info'}>
                                                            {selectedRole.is_system_role ? 'System Role' : 'Custom Role'}
                                                        </Badge>
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </Table>
                                    </Col>
                                    <Col md={6}>
                                        <h6>Statistics</h6>
                                        <Table bordered className="mb-4">
                                            <tbody>
                                                <tr>
                                                    <td><strong>Permissions Count</strong></td>
                                                    <td>
                                                        <Badge bg="info">{selectedRole.permissions_count || 0}</Badge>
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td><strong>Users Count</strong></td>
                                                    <td>
                                                        <Badge bg="primary">{selectedRole.users_count || 0}</Badge>
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td><strong>Created At</strong></td>
                                                    <td>{new Date(selectedRole.created_at).toLocaleString()}</td>
                                                </tr>
                                                <tr>
                                                    <td><strong>Updated At</strong></td>
                                                    <td>{new Date(selectedRole.updated_at).toLocaleString()}</td>
                                                </tr>
                                            </tbody>
                                        </Table>
                                    </Col>
                                </Row>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewRoleModal(false)}>
                            Close
                        </Button>
                        {selectedRole && !selectedRole.is_system_role && uiPermissions.canUpdate && (
                            <Button
                                variant="warning"
                                onClick={() => {
                                    setShowViewRoleModal(false);
                                    handleEditRole(selectedRole);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-broken" className="me-1" />
                                Edit
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                .avatar-sm {
                    width: 32px;
                    height: 32px;
                    font-size: 14px;
                }
                
                .fs-11 {
                    font-size: 0.75rem;
                }
                
                .fs-48 {
                    font-size: 3rem;
                }
            `}</style>
            </>
        </PageAccessGuard>
    );
};

export default RoleManagementPage;