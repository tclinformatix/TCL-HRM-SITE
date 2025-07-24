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

const RolePermissionsPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    const {
        permissions: pagePermissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('role-permissions', ['view', 'create', 'update', 'delete']);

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
    const featuresCache = useRef(null);
    const actionsCache = useRef(null);
    const permissionsCache = useRef(null);
    const initialDataFetched = useRef(false);

    // Loading states
    const [loadingStates, setLoadingStates] = useState({
        initial: true,
        roles: false,
        features: false,
        actions: false,
        permissions: false,
        rolePermissions: false,
        saving: false
    });

    // Data states
    const [roles, setRoles] = useState([]);
    const [features, setFeatures] = useState([]);
    const [actions, setActions] = useState([]);
    const [permissions, setPermissions] = useState([]);
    const [rolePermissions, setRolePermissions] = useState([]);

    // Filter states
    const [selectedRole, setSelectedRole] = useState(null);
    const [roleSearchTerm, setRoleSearchTerm] = useState('');

    // UI states
    const [expandedFeatures, setExpandedFeatures] = useState(new Set());
    const [selectedPermissions, setSelectedPermissions] = useState(new Set());
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [showRoleList, setShowRoleList] = useState(true);

    // Modal states
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [showRemoveModal, setShowRemoveModal] = useState(false);
    const [showRoleDetailsModal, setShowRoleDetailsModal] = useState(false);
    const [permissionsToRemove, setPermissionsToRemove] = useState([]);

    // Feature search and filtering
    const [featureSearchTerm, setFeatureSearchTerm] = useState('');
    const [permissionFilter, setPermissionFilter] = useState('all'); // all, assigned, unassigned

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

    const fetchFeatures = useCallback(async () => {
        if (featuresCache.current) {
            setFeatures(featuresCache.current);
            return featuresCache.current;
        }

        try {
            updateLoadingState('features', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/feature/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                featuresCache.current = data;
                setFeatures(data);
                return data;
            }
            throw new Error('Failed to fetch features');
        } catch (error) {
            // console.error('Error fetching features:', error);
            showAlert('Failed to load features', 'danger');
            return [];
        } finally {
            updateLoadingState('features', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchActions = useCallback(async () => {
        if (actionsCache.current) {
            setActions(actionsCache.current);
            return actionsCache.current;
        }

        try {
            updateLoadingState('actions', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/action/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                actionsCache.current = data;
                setActions(data);
                return data;
            }
            throw new Error('Failed to fetch actions');
        } catch (error) {
            // console.error('Error fetching actions:', error);
            showAlert('Failed to load actions', 'danger');
            return [];
        } finally {
            updateLoadingState('actions', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchPermissions = useCallback(async () => {
        if (permissionsCache.current) {
            setPermissions(permissionsCache.current);
            return permissionsCache.current;
        }

        try {
            updateLoadingState('permissions', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/permission/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                permissionsCache.current = data;
                setPermissions(data);
                return data;
            }
            throw new Error('Failed to fetch permissions');
        } catch (error) {
            // console.error('Error fetching permissions:', error);
            showAlert('Failed to load permissions', 'danger');
            return [];
        } finally {
            updateLoadingState('permissions', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchRolePermissions = useCallback(async (roleId) => {
        if (!roleId) return;

        try {
            updateLoadingState('rolePermissions', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/role/${roleId}/permissions/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setRolePermissions(data.permissions || []);
            } else {
                throw new Error('Failed to fetch role permissions');
            }
        } catch (error) {
            // console.error('Error fetching role permissions:', error);
            showAlert('Failed to load role permissions', 'danger');
            setRolePermissions([]);
        } finally {
            updateLoadingState('rolePermissions', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    // Initial data fetching
    const fetchInitialData = useCallback(async () => {
        if (initialDataFetched.current) return;

        try {
            updateLoadingState('initial', true);
            initialDataFetched.current = true;

            await Promise.all([
                fetchRoles(),
                fetchFeatures(),
                fetchActions(),
                fetchPermissions()
            ]);
        } catch (error) {
            // console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false;
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchRoles, fetchFeatures, fetchActions, fetchPermissions, updateLoadingState, showAlert]);

    // Effects
    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    // Effect for filtering roles based on search
    useEffect(() => {
        let filtered = roles.filter(role => role.is_active);

        if (roleSearchTerm.trim()) {
            const searchLower = roleSearchTerm.toLowerCase().trim();
            filtered = filtered.filter(role =>
                role.name?.toLowerCase().includes(searchLower) ||
                role.description?.toLowerCase().includes(searchLower)
            );
        }

        setFilteredRoles(filtered);
    }, [roles, roleSearchTerm]);

    // Effect for fetching role permissions when role is selected
    useEffect(() => {
        if (selectedRole?.id) {
            fetchRolePermissions(selectedRole.id);
        } else {
            setRolePermissions([]);
        }
    }, [selectedRole, fetchRolePermissions]);

    // Helper functions
    const getFeaturePermissions = useCallback((featureId) => {
        return permissions.filter(permission => permission.feature === featureId);
    }, [permissions]);

    const isPermissionAssignedToRole = useCallback((permissionId) => {
        return rolePermissions.some(rp => rp.id === permissionId);
    }, [rolePermissions]);

    const toggleFeatureExpansion = useCallback((featureId) => {
        setExpandedFeatures(prev => {
            const newSet = new Set(prev);
            if (newSet.has(featureId)) {
                newSet.delete(featureId);
            } else {
                newSet.add(featureId);
            }
            return newSet;
        });
    }, []);

    const togglePermissionSelection = useCallback((permissionId) => {
        setSelectedPermissions(prev => {
            const newSet = new Set(prev);
            if (newSet.has(permissionId)) {
                newSet.delete(permissionId);
            } else {
                newSet.add(permissionId);
            }
            return newSet;
        });
    }, []);

    const getFilteredFeatures = useCallback(() => {
        let filtered = features;

        if (featureSearchTerm.trim()) {
            const searchLower = featureSearchTerm.toLowerCase().trim();
            filtered = filtered.filter(feature =>
                feature.name?.toLowerCase().includes(searchLower) ||
                feature.description?.toLowerCase().includes(searchLower)
            );
        }

        return filtered;
    }, [features, featureSearchTerm]);

    const shouldShowFeature = useCallback((feature) => {
        if (permissionFilter === 'all') return true;

        const featurePermissions = getFeaturePermissions(feature.id);
        if (featurePermissions.length === 0) return permissionFilter === 'none';

        let hasAssigned = false;
        let hasUnassigned = false;

        featurePermissions.forEach(permission => {
            if (isPermissionAssignedToRole(permission.id)) {
                hasAssigned = true;
            } else {
                hasUnassigned = true;
            }
        });

        switch (permissionFilter) {
            case 'assigned': return hasAssigned;
            case 'unassigned': return hasUnassigned;
            default: return true;
        }
    }, [permissionFilter, getFeaturePermissions, isPermissionAssignedToRole]);

    const clearFilters = () => {
        setSelectedRole(null);
        setRoleSearchTerm('');
        setRolePermissions([]);
        setSelectedPermissions(new Set());
        setFeatureSearchTerm('');
        setPermissionFilter('all');
        setShowRoleList(true);
    };

    const handleRoleSelect = (role) => {
        setSelectedRole(role);
        setShowRoleList(false);
    };

    const handleChangeRole = () => {
        setShowRoleList(true);
        setSelectedRole(null);
        setRolePermissions([]);
        setSelectedPermissions(new Set());
    };

    const assignPermissions = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to assign permissions', 'warning');
            return;
        }
        if (!selectedRole || selectedPermissions.size === 0) {
            showAlert('Please select a role and permissions to assign', 'warning');
            return;
        }

        try {
            updateLoadingState('saving', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/role-permission/assign/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    role_id: selectedRole.id,
                    permission_ids: Array.from(selectedPermissions)
                })
            });

            if (response.ok) {
                const result = await response.json();
                showAlert(`Successfully assigned ${selectedPermissions.size} permission(s) to ${selectedRole.name}!`, 'success');
                setSelectedPermissions(new Set());
                setShowAssignModal(false);
                fetchRolePermissions(selectedRole.id);
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to assign permissions');
            }
        } catch (error) {
            // console.error('Error assigning permissions:', error);
            showAlert(error.message || 'Failed to assign permissions', 'danger');
        } finally {
            updateLoadingState('saving', false);
        }
    };

    const removePermissions = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to remove permissions', 'warning');
            return;
        }
        if (!selectedRole || permissionsToRemove.length === 0) {
            showAlert('No permissions selected for removal', 'warning');
            return;
        }

        try {
            updateLoadingState('saving', true);
            const response = await fetch(`${API_BASE_URL}/api/service_permission/role-permission/remove/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    role_id: selectedRole.id,
                    permission_ids: permissionsToRemove
                })
            });

            if (response.ok) {
                showAlert('Permissions removed successfully!', 'success');
                setPermissionsToRemove([]);
                setShowRemoveModal(false);
                fetchRolePermissions(selectedRole.id);
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to remove permissions');
            }
        } catch (error) {
            // console.error('Error removing permissions:', error);
            showAlert(error.message || 'Failed to remove permissions', 'danger');
        } finally {
            updateLoadingState('saving', false);
        }
    };

    // Render permission actions for a feature
    const renderFeaturePermissions = (feature) => {
        if (!shouldShowFeature(feature)) return null;

        const featurePermissions = getFeaturePermissions(feature.id);

        if (featurePermissions.length === 0) return null;

        return (
            <div className="ms-4">
                {featurePermissions.map(permission => {
                    const isAssigned = isPermissionAssignedToRole(permission.id);
                    const isSelected = selectedPermissions.has(permission.id);

                    return (
                        <div key={permission.id} className="d-flex align-items-center justify-content-between py-2 px-3 mb-2 rounded border">
                            <div className="d-flex align-items-center flex-grow-1">
                                <span className="fw-medium me-2">{permission.permission_name}</span>
                                <div className="d-flex gap-1 me-2">
                                    {permission.actions_detail?.map(action => (
                                        <Badge key={action.id} bg="light" text="dark" className="fs-11">
                                            {action.display_name || action.name}
                                        </Badge>
                                    ))}
                                </div>
                                {permission.is_auto_generated && (
                                    <Badge bg="info" className="fs-11">Auto</Badge>
                                )}
                            </div>
                            {selectedRole && uiPermissions.canManage && (
                                <div className="d-flex align-items-center gap-2">
                                    {/* Status Indicator */}
                                    <div className="permission-status">
                                        {isAssigned ? (
                                            <div className="d-flex align-items-center text-success">
                                                <IconifyIcon icon="solar:check-circle-bold" className="fs-18 me-1" />
                                                <small className="fw-medium">Assigned</small>
                                            </div>
                                        ) : isSelected ? (
                                            <div className="d-flex align-items-center text-warning">
                                                <IconifyIcon icon="solar:clock-circle-bold" className="fs-18 me-1" />
                                                <small className="fw-medium">Selected</small>
                                            </div>
                                        ) : (
                                            <div className="d-flex align-items-center text-muted">
                                                <IconifyIcon icon="solar:minus-circle-broken" className="fs-18 me-1" />
                                                <small>Not Assigned</small>
                                            </div>
                                        )}
                                    </div>

                                    {/* Action Button */}
                                    {isAssigned ? (
                                        <Button
                                            variant="outline-danger"
                                            size="sm"
                                            onClick={() => {
                                                setPermissionsToRemove([permission.id]);
                                                setShowRemoveModal(true);
                                            }}
                                            title="Remove this permission"
                                        >
                                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-14" />
                                        </Button>
                                    ) : (
                                        <Button
                                            variant={isSelected ? "success" : "outline-primary"}
                                            size="sm"
                                            onClick={() => togglePermissionSelection(permission.id)}
                                            title={isSelected ? "Remove from selection" : "Add to selection"}
                                        >
                                            <IconifyIcon
                                                icon={isSelected ? "solar:check-circle-bold" : "solar:add-circle-broken"}
                                                className="fs-14"
                                            />
                                        </Button>
                                    )}
                                </div>
                            )}
                            {selectedRole && uiPermissions.isReadOnly && (
                                <div className="permission-status">
                                    {isAssigned ? (
                                        <div className="d-flex align-items-center text-success">
                                            <IconifyIcon icon="solar:check-circle-bold" className="fs-18 me-1" />
                                            <small className="fw-medium">Assigned</small>
                                        </div>
                                    ) : (
                                        <div className="d-flex align-items-center text-muted">
                                            <IconifyIcon icon="solar:minus-circle-broken" className="fs-18 me-1" />
                                            <small>Not Assigned</small>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        );
    };

    // Render feature tree
    const renderFeatureTree = (featureHierarchy) => {
        return (
            <div>
                {featureHierarchy.map(feature => {
                    if (!shouldShowFeature(feature) &&
                        !(feature.children?.some(child => shouldShowFeature(child)))) {
                        return null;
                    }

                    return (
                        <div key={feature.id} className="mb-3">
                            <Card className={`feature-card ${feature.children?.length > 0 || getFeaturePermissions(feature.id).length > 0 ? 'parent-feature expandable-card' : 'leaf-feature'}`}>
                                <CardHeader
                                    className="py-1 cursor-pointer bg-light expandable-header"
                                    onClick={() => toggleFeatureExpansion(feature.id)}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="d-flex align-items-center flex-grow-1">
                                            <div className="d-flex align-items-center me-2">
                                                <div className="expand-arrow-container">
                                                    <IconifyIcon
                                                        icon={expandedFeatures.has(feature.id) ? 'solar:alt-arrow-down-bold' : 'solar:alt-arrow-right-bold'}
                                                        className="expand-arrow fs-20"
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <h5 className="mb-1 fw-semibold">{feature.description}</h5>
                                                {feature.description && (
                                                    <small className="text-muted">{ }</small>
                                                )}
                                            </div>
                                        </div>
                                        <div className="d-flex align-items-center gap-2">
                                            {selectedRole && (() => {
                                                const featurePerms = getFeaturePermissions(feature.id);
                                                const assignedCount = featurePerms.filter(p =>
                                                    isPermissionAssignedToRole(p.id)
                                                ).length;

                                                if (assignedCount > 0) {
                                                    return (
                                                        <Badge bg="success" className="fs-11">
                                                            {assignedCount} assigned
                                                        </Badge>
                                                    );
                                                }
                                            })()}

                                            <Badge bg={feature.is_active ? 'success' : 'secondary'} className="fs-11">
                                                {feature.is_active ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </div>
                                    </div>
                                </CardHeader>

                                {/* Only show content when feature is expanded */}
                                {expandedFeatures.has(feature.id) && (
                                    <CardBody className="py-2">
                                        {/* Show feature's direct permissions only */}
                                        {((selectedRole && getFeaturePermissions(feature.id).length > 0)) && (
                                            <div className="mb-3">
                                                {renderFeaturePermissions(feature)}
                                            </div>
                                        )}

                                        {/* Show sub-features only when parent is expanded */}
                                        {feature.children?.length > 0 && (
                                            <div className="ps-3 border-start border-2">
                                                {renderFeatureTree(feature.children)}
                                            </div>
                                        )}
                                    </CardBody>
                                )}
                            </Card>
                        </div>
                    );
                })}
            </div>
        );
    };

    const featureHierarchy = useMemo(() => {
        const filteredFeatures = getFilteredFeatures();
        const rootFeatures = filteredFeatures.filter(feature => !feature.parent_feature);

        const buildHierarchy = (parentFeature) => {
            const children = filteredFeatures.filter(feature => feature.parent_feature === parentFeature.id);
            return {
                ...parentFeature,
                children: children.map(child => buildHierarchy(child))
            };
        };

        return rootFeatures.map(root => buildHierarchy(root));
    }, [getFilteredFeatures]);

    const assignedPermissionsCount = rolePermissions.length;

    // Show loading screen for initial load
    if (loadingStates.initial) {
        return (
            <>
                <PageTitle subName="Role Management" title="Role Permissions" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-3">Loading role permissions system...</p>
                                <div className="d-flex justify-content-center gap-3 mt-3">
                                    <Badge bg={loadingStates.roles ? 'primary' : 'success'}>
                                        Roles {loadingStates.roles ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.features ? 'primary' : 'success'}>
                                        Features {loadingStates.features ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.permissions ? 'primary' : 'success'}>
                                        Permissions {loadingStates.permissions ? '...' : '✓'}
                                    </Badge>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="role-permissions" requiredAction="view">
            <>
                <PageTitle subName="Role Management" title="Role Permissions" />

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
                                    <IconifyIcon icon="solar:shield-user-broken" className="me-2" />
                                    Role Permissions Management
                                </h4>
                                <p className="text-muted mb-0">Assign and manage permissions for roles</p>
                            </div>
                            <Button variant="outline-secondary" onClick={clearFilters}>
                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                Clear All Filters
                            </Button>
                        </div>
                    </Col>
                </Row>

                {/* Role Selection */}
                <Row className="mb-4">
                    <Col xl={12}>
                        <Card>
                            <CardHeader>
                                <CardTitle as={'h5'} className="mb-0">Select Role</CardTitle>
                            </CardHeader>
                            <CardBody>
                                <Row className="g-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label>Search Role</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Role name or description..."
                                                    value={roleSearchTerm}
                                                    onChange={(e) => setRoleSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Role Selection or Selected Role */}
                                <div className="mt-4">
                                    {showRoleList ? (
                                        <>
                                            <h6 className="mb-3">Select Role</h6>
                                            {filteredRoles.length === 0 ? (
                                                <div className="text-center py-3 text-muted">
                                                    <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 mb-2" />
                                                    <p>No roles found with current filters</p>
                                                </div>
                                            ) : (
                                                <Row className="g-3" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                                    {filteredRoles.map(role => (
                                                        <Col md={6} lg={4} key={role.id}>
                                                            <Card
                                                                className="cursor-pointer border-2 border-light hover-card h-100"
                                                                onClick={() => handleRoleSelect(role)}
                                                                style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                                                            >
                                                                <CardBody className="p-3">
                                                                    <div className="d-flex align-items-start">
                                                                        <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 bg-light text-primary">
                                                                            <IconifyIcon icon="solar:users-group-rounded-broken" />
                                                                        </div>
                                                                        <div className="flex-grow-1">
                                                                            <div className="d-flex align-items-center mb-2">
                                                                                <h6 className="mb-0 me-2 fs-14">{role.name}</h6>
                                                                                {role.is_system_role && (
                                                                                    <Badge bg="warning" className="fs-11">
                                                                                        System
                                                                                    </Badge>
                                                                                )}
                                                                            </div>
                                                                            {role.description && (
                                                                                <p className="text-muted small mb-2">{role.description}</p>
                                                                            )}
                                                                            <div className="d-flex align-items-center gap-2">
                                                                                {/* <small className="text-muted">
                                                                                {role.permissions_count || 0} permissions
                                                                            </small> */}
                                                                                {/* <small className="text-muted">•</small> */}
                                                                                <small className="text-muted">
                                                                                    {role.users_count || 0} users
                                                                                </small>
                                                                            </div>
                                                                            <Badge bg={role.is_active ? 'success' : 'secondary'} className="fs-11 mt-2">
                                                                                {role.is_active ? 'Active' : 'Inactive'}
                                                                            </Badge>
                                                                        </div>
                                                                    </div>
                                                                </CardBody>
                                                            </Card>
                                                        </Col>
                                                    ))}
                                                </Row>
                                            )}
                                        </>
                                    ) : (
                                        /* Selected Role Summary */
                                        <div className="p-3 bg-primary bg-opacity-10 rounded border border-primary">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div className="d-flex align-items-center">
                                                    <div className="avatar-md rounded-circle d-flex align-items-center justify-content-center me-3 bg-primary text-white">
                                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-20" />
                                                    </div>
                                                    <div>
                                                        <h6 className="text-primary mb-1">Selected: {selectedRole.name}</h6>
                                                        {selectedRole.description && (
                                                            <p className="mb-0 small text-muted">{selectedRole.description}</p>
                                                        )}
                                                        <div className="d-flex align-items-center gap-2 mt-1">
                                                            <small className="text-muted">
                                                                {/* {selectedRole.permissions_count || 0} total permissions •  */}{selectedRole.users_count || 0} users
                                                            </small>
                                                            {selectedRole.is_system_role && (
                                                                <Badge bg="warning" className="fs-11">System Role</Badge>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="d-flex align-items-center gap-3">
                                                    <div className="text-center">
                                                        <div className="fw-bold text-success fs-20">{assignedPermissionsCount}</div>
                                                        <small className="text-muted">Current Permissions</small>
                                                    </div>
                                                    <Button
                                                        variant="outline-primary"
                                                        size="sm"
                                                        onClick={handleChangeRole}
                                                    >
                                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                        Change Role
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Permissions Management */}
                {selectedRole && !showRoleList && (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader>
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <CardTitle as={'h5'} className="mb-0">
                                            Permissions for {selectedRole.name}
                                            {loadingStates.rolePermissions && (
                                                <Spinner animation="border" size="sm" className="ms-2" />
                                            )}
                                        </CardTitle>
                                        <div className="d-flex gap-2">
                                            <Button
                                                variant="success"
                                                size="sm"
                                                onClick={() => setShowAssignModal(true)}
                                                disabled={selectedPermissions.size === 0 || loadingStates.saving}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Assign Selected ({selectedPermissions.size})
                                            </Button>
                                            {/* <Button
                                            variant="outline-info"
                                            size="sm"
                                            onClick={() => setShowRoleDetailsModal(true)}
                                            disabled={!selectedRole}
                                        >
                                            <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                            Role Details
                                        </Button> */}
                                            <Dropdown>
                                                <Dropdown.Toggle variant="outline-secondary" size="sm">
                                                    <IconifyIcon icon="solar:settings-broken" className="me-1" />
                                                    Actions
                                                </Dropdown.Toggle>
                                                <Dropdown.Menu>
                                                    <Dropdown.Item onClick={() => setExpandedFeatures(new Set(features.map(f => f.id)))}>
                                                        <IconifyIcon icon="solar:folder-open-broken" className="me-2" />
                                                        Expand All
                                                    </Dropdown.Item>
                                                    <Dropdown.Item onClick={() => setExpandedFeatures(new Set())}>
                                                        <IconifyIcon icon="solar:folder-broken" className="me-2" />
                                                        Collapse All
                                                    </Dropdown.Item>
                                                    {/* <Dropdown.Divider />
                                                <Dropdown.Item onClick={() => setSelectedPermissions(new Set())}>
                                                    <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                                                    Clear Selection
                                                </Dropdown.Item> */}
                                                </Dropdown.Menu>
                                            </Dropdown>
                                        </div>
                                    </div>

                                    {/* Search and Filter Controls */}
                                    <Row className="g-3">
                                        <Col md={6}>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search features..."
                                                    value={featureSearchTerm}
                                                    onChange={(e) => setFeatureSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Col>
                                        <Col md={3}>
                                            <Form.Select
                                                value={permissionFilter}
                                                onChange={(e) => setPermissionFilter(e.target.value)}
                                            >
                                                <option value="all">All Features</option>
                                                <option value="assigned">With Assigned Permissions</option>
                                                <option value="unassigned">With Unassigned Permissions</option>
                                            </Form.Select>
                                        </Col>
                                        <Col md={3}>
                                            <Button
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={() => {
                                                    setFeatureSearchTerm('');
                                                    setPermissionFilter('all');
                                                }}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        </Col>
                                    </Row>
                                </CardHeader>
                                <CardBody>
                                    {featureHierarchy.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:document-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Features Available</h5>
                                            <p className="text-muted">No features are configured for permission management.</p>
                                        </div>
                                    ) : (
                                        <div style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                                            {renderFeatureTree(featureHierarchy)}
                                        </div>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Assign Permissions Modal */}
                <Modal show={showAssignModal} onHide={() => setShowAssignModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:shield-user-broken" className="me-2" />
                            Assign Permissions
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-primary mb-3" />
                            <h5>Assign Permissions to {selectedRole?.name}</h5>
                            <p className="text-muted">You are about to assign {selectedPermissions.size} permission(s) to this role.</p>
                        </div>

                        <div className="bg-light rounded p-3">
                            <h6>Selected Permissions:</h6>
                            <ul className="list-unstyled">
                                {Array.from(selectedPermissions).map(permId => {
                                    const permission = permissions.find(p => p.id === permId);
                                    return (
                                        <li key={permId} className="mb-2">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <span>{permission?.permission_name || `Permission ${permId}`}</span>
                                                <div className="d-flex gap-1">
                                                    {permission?.actions_detail?.map(action => (
                                                        <Badge key={action.id} bg="primary" className="fs-11">
                                                            {action.display_name || action.name}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAssignModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="success"
                            onClick={assignPermissions}
                            disabled={loadingStates.saving}
                        >
                            {loadingStates.saving ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Assigning...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Confirm Assignment
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Remove Permissions Modal */}
                <Modal show={showRemoveModal} onHide={() => setShowRemoveModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Remove Permissions
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="text-center mb-4">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="fs-48 text-warning mb-3" />
                            <h5>Remove Permissions from {selectedRole?.name}</h5>
                            <p className="text-muted">Are you sure you want to remove these permissions? This action cannot be undone.</p>
                        </div>

                        <div className="bg-light rounded p-3">
                            <h6>Permissions to Remove:</h6>
                            <ul className="list-unstyled">
                                {permissionsToRemove.map(permId => {
                                    const permission = permissions.find(p => p.id === permId);
                                    return (
                                        <li key={permId} className="mb-2">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <span>{permission?.permission_name || `Permission ${permId}`}</span>
                                                <div className="d-flex gap-1">
                                                    {permission?.actions_detail?.map(action => (
                                                        <Badge key={action.id} bg="danger" className="fs-11">
                                                            {action.display_name || action.name}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowRemoveModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={removePermissions}
                            disabled={loadingStates.saving}
                        >
                            {loadingStates.saving ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Removing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Confirm Removal
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Role Details Modal */}
                <Modal show={showRoleDetailsModal} onHide={() => setShowRoleDetailsModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Role Details - {selectedRole?.name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedRole && (
                            <div>
                                <div className="mb-4">
                                    <h6>Basic Information</h6>
                                    <Table striped bordered>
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
                                                <td><strong>System Role</strong></td>
                                                <td>
                                                    <Badge bg={selectedRole.is_system_role ? 'warning' : 'secondary'}>
                                                        {selectedRole.is_system_role ? 'Yes' : 'No'}
                                                    </Badge>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td><strong>Permissions Count</strong></td>
                                                <td>{selectedRole.permissions_count || 0}</td>
                                            </tr>
                                            <tr>
                                                <td><strong>Users Count</strong></td>
                                                <td>{selectedRole.users_count || 0}</td>
                                            </tr>
                                            <tr>
                                                <td><strong>Created At</strong></td>
                                                <td>{new Date(selectedRole.created_at).toLocaleString()}</td>
                                            </tr>
                                        </tbody>
                                    </Table>
                                </div>

                                <div>
                                    <h6>Assigned Permissions ({assignedPermissionsCount})</h6>
                                    {rolePermissions.length === 0 ? (
                                        <p className="text-muted">No permissions assigned to this role.</p>
                                    ) : (
                                        <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                            {rolePermissions.map(permission => (
                                                <div key={permission.id} className="border rounded p-2 mb-2 bg-light">
                                                    <div className="d-flex justify-content-between align-items-center">
                                                        <div>
                                                            <strong>{permission.permission_name}</strong>
                                                            {permission.description && (
                                                                <div className="small text-muted">{permission.description}</div>
                                                            )}
                                                        </div>
                                                        <div className="d-flex gap-1">
                                                            {permission.actions_detail?.map(action => (
                                                                <Badge key={action.id} bg="primary" className="fs-11">
                                                                    {action.display_name || action.name}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowRoleDetailsModal(false)}>
                            Close
                        </Button>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                .cursor-pointer {
                    cursor: pointer;
                }
                
                .cursor-pointer:hover {
                    transform: scale(1.1);
                }

                .border-light {
                    border-color: #f8f9fa !important;
                }
                
                .hover-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 4px 8px rgba(0,0,0,0.1);
                    border-color: #0d6efd !important;
                }
                
                .feature-card {
                    border: 1px solid #e9ecef;
                    transition: all 0.2s ease;
                }
                
                .feature-card:hover {
                    border-color: #dee2e6;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
                }
                
                .expandable-card .expandable-header:hover {
                    background-color: #f8f9fa !important;
                    border-bottom: 1px solid #dee2e6;
                }
                
                .expand-arrow-container {
                    width: 28px;
                    height: 28px;
                    border-radius: 50%;
                    background-color: #e3f2fd;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.2s ease;
                }
                
                .expandable-header:hover .expand-arrow-container {
                    background-color: #2196f3;
                    transform: scale(1.1);
                }
                
                .expandable-header:hover .expand-arrow-container .expand-arrow {
                    color: white !important;
                }
                
                .expand-arrow {
                    color: #2196f3;
                    transition: all 0.2s ease;
                }
                
                .expandable-card {
                    position: relative;
                }
                
                .expandable-card::before {
                    content: '';
                    position: absolute;
                    left: -2px;
                    top: 0;
                    bottom: 0;
                    width: 4px;
                    background: linear-gradient(45deg, #2196f3, #1976d2);
                    border-radius: 2px;
                    opacity: 0;
                    transition: opacity 0.2s ease;
                }
                
                .expandable-card:hover::before {
                    opacity: 1;
                }
                
                .leaf-feature {
                    opacity: 0.95;
                }
                
                .leaf-feature .card-header {
                    background-color: #fafafa !important;
                }
                
                .border-start {
                    border-left: 2px solid #dee2e6 !important;
                }
                
                .avatar-sm {
                    width: 32px;
                    height: 32px;
                    font-size: 14px;
                }
                
                .avatar-md {
                    width: 48px;
                    height: 48px;
                    font-size: 20px;
                }
                
                .fs-11 {
                    font-size: 0.75rem;
                }
                
                .fs-14 {
                    font-size: 0.875rem;
                }
                
                .fs-16 {
                    font-size: 1rem;
                }
                
                .fs-18 {
                    font-size: 1.125rem;
                }
                
                .fs-20 {
                    font-size: 1.25rem;
                }
                
                .fs-48 {
                    font-size: 3rem;
                }

                .bg-opacity-10 {
                    background-color: rgba(13, 110, 253, 0.1) !important;
                }
                    .permission-status {
    min-width: 100px;
    text-align: center;
}

.permission-status .d-flex {
    justify-content: center;
}

.fs-14 {
    font-size: 0.875rem;
}

.fs-18 {
    font-size: 1.125rem;
}
    .expandable-card {
    position: relative;
}

.expandable-header {
    cursor: pointer !important;
}

.expandable-header:hover {
    background-color: #f8f9fa !important;
    border-bottom: 1px solid #dee2e6;
}

.expand-arrow-container {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background-color: #e3f2fd;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
}

.expandable-header:hover .expand-arrow-container {
    background-color: #2196f3;
    transform: scale(1.1);
}

.expandable-header:hover .expand-arrow-container .expand-arrow {
    color: white !important;
}

.expand-arrow {
    color: #2196f3;
    transition: all 0.2s ease;
}
            `}</style>
            </>
        </PageAccessGuard>
    );
};

export default RolePermissionsPage;