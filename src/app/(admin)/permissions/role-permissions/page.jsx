'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Table, OverlayTrigger, Tooltip, Dropdown } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const RolePermissionsPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    const {
        permissions: pagePermissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('role-permissions', ['view', 'create', 'update', 'delete', 'location-permission']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canAddLocationPermission: hasPermission('location-permission'),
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
        companies: false, // Add this
        locations: false, // Add this
        roleExtendedPermissions: false, // Add this
        saving: false,
        savingExtended: false // Add this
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

    // Extended permissions states (add after existing states)
    const [roleExtendedPermissions, setRoleExtendedPermissions] = useState([]);
    const [selectedCompanies, setSelectedCompanies] = useState(new Set());
    const [selectedLocations, setSelectedLocations] = useState(new Set());
    const [expandedCompaniesForAccess, setExpandedCompaniesForAccess] = useState(new Set());
    const [extendedPermissionsError, setExtendedPermissionsError] = useState(null);
    const [companiesToRemove, setCompaniesToRemove] = useState(new Set());
    const [locationsToRemove, setLocationsToRemove] = useState(new Set());
    const [showCompanyAccessModal, setShowCompanyAccessModal] = useState(false);
    const [modalAlert, setModalAlert] = useState({ show: false, message: '', type: '' });

    // Add companies and locations data states
    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);

    // Filtered data
    const [filteredRoles, setFilteredRoles] = useState([]);

    // Utility functions
    const updateLoadingState = useCallback((key, value) => {
        setLoadingStates(prev => ({ ...prev, [key]: value }));
    }, []);

    // ADD modal-specific alert function
    const showModalAlert = useCallback((message, type) => {
        setModalAlert({ show: true, message, type });
        setTimeout(() => setModalAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const fetchCompanies = useCallback(async () => {
        try {
            updateLoadingState('companies', true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCompanies(data);
                return data;
            }
            throw new Error('Failed to fetch companies');
        } catch (error) {
            showAlert('Failed to load companies', 'danger');
            return [];
        } finally {
            updateLoadingState('companies', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchLocations = useCallback(async () => {
        try {
            updateLoadingState('locations', true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLocations(data);
                return data;
            }
            throw new Error('Failed to fetch locations');
        } catch (error) {
            showAlert('Failed to load locations', 'danger');
            return [];
        } finally {
            updateLoadingState('locations', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState, showAlert]);

    const fetchRoleExtendedPermissions = useCallback(async (roleId) => {
        if (!roleId) return;

        try {
            updateLoadingState('roleExtendedPermissions', true);
            setExtendedPermissionsError(null);

            const response = await fetch(`${API_BASE_URL}/api/service_permission/role-extended-permission/by-role/${roleId}/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setRoleExtendedPermissions(data || []);

                // Set selected companies and locations from existing permissions
                const companyIds = new Set();
                const locationIds = new Set();

                if (data && data.length > 0) {
                    const extendedPerm = data[0];
                    extendedPerm.companies_detail?.forEach(c => companyIds.add(c.id));
                    extendedPerm.locations_detail?.forEach(l => locationIds.add(l.id));
                }

                setSelectedCompanies(companyIds);
                setSelectedLocations(locationIds);
            } else {
                const errorData = await response.json().catch(() => ({}));
                const errorMessage = errorData.error || errorData.message || `HTTP ${response.status}: Failed to fetch company access settings`;
                throw new Error(errorMessage);
            }
        } catch (error) {
            console.error('Error fetching role extended permissions:', error);
            setExtendedPermissionsError(error.message);
            setRoleExtendedPermissions([]);
            setSelectedCompanies(new Set());
            setSelectedLocations(new Set());
        } finally {
            updateLoadingState('roleExtendedPermissions', false);
        }
    }, [API_BASE_URL, API_TOKEN, updateLoadingState]);

    const saveRoleExtendedPermissions = useCallback(async () => {
        if (!selectedRole || !uiPermissions.canCreate) {
            showModalAlert('You do not have permission to manage company access', 'warning');
            return;
        }

        try {
            updateLoadingState('savingExtended', true);
            setExtendedPermissionsError(null);

            const requestData = {
                role_id: selectedRole.id,
                company_ids: Array.from(selectedCompanies),
                location_ids: Array.from(selectedLocations)
            };

            const response = await fetch(`${API_BASE_URL}/api/service_permission/role-extended-permission/assign/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestData)
            });

            if (response.ok) {
                const result = await response.json();
                showModalAlert('Company and location access updated successfully!', 'success');
                fetchRoleExtendedPermissions(selectedRole.id);
            } else {
                const errorData = await response.json().catch(() => ({}));
                let errorMessage = 'Failed to save company access settings';

                if (response.status === 400) {
                    errorMessage = errorData.error || errorData.message || `HTTP 400: Bad Request - ${JSON.stringify(errorData)}`;
                } else if (response.status === 403) {
                    errorMessage = 'You do not have permission to perform this action';
                } else if (response.status === 404) {
                    errorMessage = 'Role or resource not found';
                } else {
                    errorMessage = errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
                }

                throw new Error(errorMessage);
            }
        } catch (error) {
            console.error('Error saving role extended permissions:', error);
            setExtendedPermissionsError(error.message);
            showModalAlert(error.message || 'Failed to save company access settings', 'danger');
        } finally {
            updateLoadingState('savingExtended', false);
        }
    }, [selectedRole, selectedCompanies, selectedLocations, API_BASE_URL, API_TOKEN, updateLoadingState, showModalAlert, uiPermissions.canCreate, fetchRoleExtendedPermissions]);

    const removeRoleExtendedPermissions = useCallback(async () => {
        if (!selectedRole || !uiPermissions.canDelete) {
            showModalAlert('You do not have permission to remove company access', 'warning');
            return;
        }

        if (companiesToRemove.size === 0 && locationsToRemove.size === 0) {
            showModalAlert('Please select companies or locations to remove', 'warning');
            return;
        }

        try {
            updateLoadingState('savingExtended', true);
            setExtendedPermissionsError(null);

            const requestData = {
                role_id: selectedRole.id,
                company_ids: Array.from(companiesToRemove),
                location_ids: Array.from(locationsToRemove)
            };

            const response = await fetch(`${API_BASE_URL}/api/service_permission/role-extended-permission/remove/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestData)
            });

            if (response.ok) {
                const result = await response.json();
                showModalAlert('Company and location access removed successfully!', 'success');
                setCompaniesToRemove(new Set());
                setLocationsToRemove(new Set());
                fetchRoleExtendedPermissions(selectedRole.id);
            } else {
                const errorData = await response.json().catch(() => ({}));
                let errorMessage = 'Failed to remove company access settings';

                if (response.status === 400) {
                    errorMessage = errorData.error || errorData.message || `HTTP 400: Bad Request - ${JSON.stringify(errorData)}`;
                } else if (response.status === 403) {
                    errorMessage = 'You do not have permission to perform this action';
                } else if (response.status === 404) {
                    errorMessage = 'Role or extended permissions not found';
                } else {
                    errorMessage = errorData.error || errorData.message || `HTTP ${response.status}: ${response.statusText}`;
                }

                throw new Error(errorMessage);
            }
        } catch (error) {
            console.error('Error removing role extended permissions:', error);
            setExtendedPermissionsError(error.message);
            showModalAlert(error.message || 'Failed to remove company access settings', 'danger');
        } finally {
            updateLoadingState('savingExtended', false);
        }
    }, [selectedRole, companiesToRemove, locationsToRemove, API_BASE_URL, API_TOKEN, updateLoadingState, showModalAlert, uiPermissions.canDelete, fetchRoleExtendedPermissions]);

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
                fetchPermissions(),
                fetchCompanies(), // Add this
                fetchLocations()   // Add this
            ]);
        } catch (error) {
            // console.error('Error fetching initial data:', error);
            showAlert('Failed to load initial data', 'danger');
            initialDataFetched.current = false;
        } finally {
            updateLoadingState('initial', false);
        }
    }, [fetchRoles, fetchFeatures, fetchActions, fetchPermissions, fetchCompanies, fetchLocations, updateLoadingState, showAlert]);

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

    // Effect for fetching role extended permissions
    useEffect(() => {
        if (selectedRole?.id) {
            // Fetch both role permissions and extended permissions
            fetchRolePermissions(selectedRole.id);
            fetchRoleExtendedPermissions(selectedRole.id);
        } else {
            // Clear all role-related data
            setRolePermissions([]);
            setRoleExtendedPermissions([]);
            setSelectedCompanies(new Set());
            setSelectedLocations(new Set());
            setCompaniesToRemove(new Set());
            setLocationsToRemove(new Set());
            setExtendedPermissionsError(null);
        }
    }, [selectedRole, fetchRolePermissions, fetchRoleExtendedPermissions]);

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

    // Helper functions for company/location management
    const toggleCompanySelection = useCallback((companyId) => {
        setExtendedPermissionsError(null);

        setSelectedCompanies(prev => {
            const newSet = new Set(prev);
            if (newSet.has(companyId)) {
                newSet.delete(companyId);
                // Remove all locations from this company
                const companyLocations = locations.filter(loc => loc.company === companyId);
                companyLocations.forEach(loc => {
                    setSelectedLocations(prevLoc => {
                        const newLocSet = new Set(prevLoc);
                        newLocSet.delete(loc.id);
                        return newLocSet;
                    });
                });
            } else {
                newSet.add(companyId);
            }
            return newSet;
        });
    }, [locations]);

    const toggleLocationSelection = useCallback((locationId) => {
        const location = locations.find(loc => loc.id === locationId);
        if (!location) return;

        setExtendedPermissionsError(null);

        setSelectedLocations(prev => {
            const newSet = new Set(prev);
            if (newSet.has(locationId)) {
                newSet.delete(locationId);
            } else {
                newSet.add(locationId);
                // Auto-select the parent company
                setSelectedCompanies(prevComp => {
                    const newCompSet = new Set(prevComp);
                    newCompSet.add(location.company);
                    return newCompSet;
                });
            }
            return newSet;
        });
    }, [locations]);

    const toggleCompanyExpansionForAccess = useCallback((companyId) => {
        setExpandedCompaniesForAccess(prev => {
            const newSet = new Set(prev);
            if (newSet.has(companyId)) {
                newSet.delete(companyId);
            } else {
                newSet.add(companyId);
            }
            return newSet;
        });
    }, []);

    const isCompanyCurrentlyAssigned = useCallback((companyId) => {
        if (!roleExtendedPermissions.length) return false;
        const extendedPerm = roleExtendedPermissions[0];
        return extendedPerm.companies_detail?.some(c => c.id === companyId) || false;
    }, [roleExtendedPermissions]);

    const isLocationCurrentlyAssigned = useCallback((locationId) => {
        if (!roleExtendedPermissions.length) return false;
        const extendedPerm = roleExtendedPermissions[0];
        return extendedPerm.locations_detail?.some(l => l.id === locationId) || false;
    }, [roleExtendedPermissions]);

    const toggleCompanyRemoval = useCallback((companyId) => {
        setExtendedPermissionsError(null);

        setCompaniesToRemove(prev => {
            const newSet = new Set(prev);
            if (newSet.has(companyId)) {
                newSet.delete(companyId);
            } else {
                newSet.add(companyId);
            }
            return newSet;
        });
    }, []);

    const toggleLocationRemoval = useCallback((locationId) => {
        setExtendedPermissionsError(null);

        setLocationsToRemove(prev => {
            const newSet = new Set(prev);
            if (newSet.has(locationId)) {
                newSet.delete(locationId);
            } else {
                newSet.add(locationId);
            }
            return newSet;
        });
    }, []);

    const validateSelectionState = useCallback(() => {
        // Ensure all selected locations have their parent companies selected
        const locationsToUpdate = new Set();
        const companiesToAdd = new Set();

        selectedLocations.forEach(locationId => {
            const location = locations.find(loc => loc.id === locationId);
            if (location && !selectedCompanies.has(location.company)) {
                companiesToAdd.add(location.company);
            }
        });

        if (companiesToAdd.size > 0) {
            setSelectedCompanies(prev => {
                const newSet = new Set(prev);
                companiesToAdd.forEach(companyId => newSet.add(companyId));
                return newSet;
            });
        }
    }, [selectedLocations, selectedCompanies, locations]);

    // Add this useEffect after other useEffects:
    useEffect(() => {
        validateSelectionState();
    }, [selectedLocations, validateSelectionState]);

    const clearFilters = () => {
        setSelectedRole(null);
        setRoleSearchTerm('');
        setRolePermissions([]);  // Make sure this line exists
        setSelectedPermissions(new Set());
        setFeatureSearchTerm('');
        setPermissionFilter('all');
        setShowRoleList(true);
        // Add these new clears
        setRoleExtendedPermissions([]);
        setSelectedCompanies(new Set());
        setSelectedLocations(new Set());
        setExpandedCompaniesForAccess(new Set());
        setExtendedPermissionsError(null);
        setCompaniesToRemove(new Set());
        setLocationsToRemove(new Set());
        setShowCompanyAccessModal(false);
    };

    const handleRoleSelect = (role) => {
        setSelectedRole(role);
        setShowRoleList(false);
    };

    const handleChangeRole = () => {
        setShowRoleList(true);
        setSelectedRole(null);
        setRolePermissions([]);  // Make sure this line exists
        setSelectedPermissions(new Set());
        // Add these new clears
        setRoleExtendedPermissions([]);
        setSelectedCompanies(new Set());
        setSelectedLocations(new Set());
        setExpandedCompaniesForAccess(new Set());
        setExtendedPermissionsError(null);
        setCompaniesToRemove(new Set());
        setLocationsToRemove(new Set());
        setShowCompanyAccessModal(false);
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
                                {/* Companies */}
                                {permission.company_names && permission.company_names.length > 0 && (
                                    <div className="d-flex gap-1 align-items-center">
                                        <small className="text-muted me-1">for:</small>
                                        {permission.company_names.map((companyName, index) => (
                                            <Badge key={index} bg="primary" className="fs-11">
                                                {companyName}
                                            </Badge>
                                        ))}
                                    </div>
                                )}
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
                                        <AppButton
                                            variant="outline-danger"
                                            size="sm"
                                            onClick={() => {
                                                setPermissionsToRemove([permission.id]);
                                                setShowRemoveModal(true);
                                            }}
                                            title="Remove this permission"
                                        >
                                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-14" />
                                        </AppButton>
                                    ) : (
                                        <AppButton
                                            variant={isSelected ? "success" : "outline-primary"}
                                            size="sm"
                                            onClick={() => togglePermissionSelection(permission.id)}
                                            title={isSelected ? "Remove from selection" : "Add to selection"}
                                        >
                                            <IconifyIcon
                                                icon={isSelected ? "solar:check-circle-bold" : "solar:add-circle-broken"}
                                                className="fs-14"
                                            />
                                        </AppButton>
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

    const renderCompanyLocationAccess = () => {
        if (!selectedRole) return null;

        const availableCompanies = companies.filter(company => company.is_active !== false);

        // Calculate counts for new assignments and removals
        const newCompaniesCount = Array.from(selectedCompanies).filter(companyId =>
            !isCompanyCurrentlyAssigned(companyId)
        ).length;

        const newLocationsCount = Array.from(selectedLocations).filter(locationId =>
            !isLocationCurrentlyAssigned(locationId)
        ).length;

        return (
            <div>
                {/* Summary Stats */}
                <div className="row mb-4">
                    <div className="col-md-6">
                        <div className="d-flex justify-content-between align-items-center p-4 bg-success bg-opacity-10 rounded border border-success">
                            <div>
                                <h5 className="text-success mb-2 fw-bold">New Role Access</h5>
                                <p className="mb-0 text-muted">Companies and locations to be assigned to this role</p>
                            </div>
                            <div className="text-center">
                                <div className="display-6 fw-bold text-success">{newCompaniesCount + newLocationsCount}</div>
                                <small className="text-success fw-medium">
                                    {newCompaniesCount} Companies • {newLocationsCount} Locations
                                </small>
                            </div>
                        </div>
                    </div>
                    <div className="col-md-6">
                        <div className="d-flex justify-content-between align-items-center p-4 bg-danger bg-opacity-10 rounded border border-danger">
                            <div>
                                <h5 className="text-danger mb-2 fw-bold">Access to Remove</h5>
                                <p className="mb-0 text-muted">Companies and locations to be removed from this role</p>
                            </div>
                            <div className="text-center">
                                <div className="display-6 fw-bold text-danger">{companiesToRemove.size + locationsToRemove.size}</div>
                                <small className="text-danger fw-medium">
                                    {companiesToRemove.size} Companies • {locationsToRemove.size} Locations
                                </small>
                            </div>
                        </div>
                    </div>
                </div>

                {availableCompanies.map(company => {
                    const isSelected = selectedCompanies.has(company.id);
                    const isCurrentlyAssigned = isCompanyCurrentlyAssigned(company.id);
                    const isExpanded = expandedCompaniesForAccess.has(company.id);
                    const isSelectedForRemoval = companiesToRemove.has(company.id);
                    const companyLocations = locations.filter(loc =>
                        loc.company === company.id && loc.is_active !== false
                    );

                    return (
                        <div key={company.id} className="mb-3">
                            <div className={`card company-access-card ${isSelected ? 'border-success' : ''} ${isCurrentlyAssigned ? 'border-primary' : ''} ${isSelectedForRemoval ? 'border-danger' : ''}`}>
                                <div
                                    className="card-header py-2 cursor-pointer"
                                    onClick={() => toggleCompanyExpansionForAccess(company.id)}
                                >
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="d-flex align-items-center flex-grow-1">
                                            {/* Add/Remove Checkboxes */}
                                            <div className="d-flex align-items-center me-3">
                                                {/* Add Checkbox - only show if not currently assigned */}
                                                {!isCurrentlyAssigned && (
                                                    <div className="me-2">
                                                        <input
                                                            type="checkbox"
                                                            className="form-check-input text-success"
                                                            checked={isSelected}
                                                            onChange={(e) => {
                                                                e.stopPropagation();
                                                                toggleCompanySelection(company.id);
                                                            }}
                                                            disabled={uiPermissions.isReadOnly}
                                                            title="Add this company"
                                                        />
                                                        <small className="text-success d-block">Add</small>
                                                    </div>
                                                )}

                                                {/* Remove Checkbox - only show if currently assigned */}
                                                {isCurrentlyAssigned && uiPermissions.canDelete && (
                                                    <div className="me-2">
                                                        <input
                                                            type="checkbox"
                                                            className="form-check-input text-danger"
                                                            checked={isSelectedForRemoval}
                                                            onChange={(e) => {
                                                                e.stopPropagation();
                                                                toggleCompanyRemoval(company.id);
                                                            }}
                                                            title="Remove this company"
                                                        />
                                                        <small className="text-danger d-block">Remove</small>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="me-2">
                                                <i className={`fas ${isExpanded ? 'fa-chevron-down' : 'fa-chevron-right'} text-primary`}></i>
                                            </div>
                                            <div className="flex-grow-1">
                                                <h5 className="mb-1 fw-semibold">{company.name}</h5>
                                                <small className="text-primary fw-medium">Click to view and manage locations</small>
                                            </div>
                                        </div>
                                        <div className="d-flex align-items-center gap-2">
                                            {isCurrentlyAssigned && (
                                                <span className="badge bg-primary fs-11">
                                                    Currently Assigned
                                                </span>
                                            )}
                                            {isSelected && !isCurrentlyAssigned && (
                                                <span className="badge bg-success fs-11">
                                                    Selected to Add
                                                </span>
                                            )}
                                            {isSelectedForRemoval && (
                                                <span className="badge bg-danger fs-11">
                                                    Selected to Remove
                                                </span>
                                            )}
                                            <span className="badge bg-light text-dark fs-11">
                                                {companyLocations.length} locations
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {isExpanded && companyLocations.length > 0 && (
                                    <div className="card-body py-2 bg-light">
                                        <div className="ms-4">
                                            <h5 className="mb-3 text-dark fw-bold">
                                                <IconifyIcon icon="solar:map-point-wave-broken" className="me-2 text-primary" />
                                                Company Locations
                                            </h5>
                                            <div className="row g-2">
                                                {companyLocations.map(location => {
                                                    const isLocationSelected = selectedLocations.has(location.id);
                                                    const isLocationAssigned = isLocationCurrentlyAssigned(location.id);
                                                    const isLocationSelectedForRemoval = locationsToRemove.has(location.id);

                                                    return (
                                                        <div className="col-md-6" key={location.id}>
                                                            <div className={`p-2 rounded border ${isLocationSelected ? 'border-success bg-success bg-opacity-10' : ''} ${isLocationAssigned ? 'border-primary bg-primary bg-opacity-10' : ''} ${isLocationSelectedForRemoval ? 'border-danger bg-danger bg-opacity-10' : ''}`}>
                                                                <div className="d-flex align-items-center">
                                                                    {/* Add/Remove Checkboxes for locations */}
                                                                    <div className="d-flex flex-column me-2">
                                                                        {/* Add Checkbox - only show if not assigned */}
                                                                        {!isLocationAssigned && (
                                                                            <div className="mb-1">
                                                                                <input
                                                                                    type="checkbox"
                                                                                    className="form-check-input form-check-input-sm text-success"
                                                                                    checked={isLocationSelected}
                                                                                    onChange={() => toggleLocationSelection(location.id)}
                                                                                    disabled={(!isSelected && !isCurrentlyAssigned) || uiPermissions.isReadOnly}
                                                                                    title="Add this location"
                                                                                />
                                                                            </div>
                                                                        )}

                                                                        {/* Remove Checkbox - only show if assigned */}
                                                                        {isLocationAssigned && uiPermissions.canDelete && (
                                                                            <div>
                                                                                <input
                                                                                    type="checkbox"
                                                                                    className="form-check-input form-check-input-sm text-danger"
                                                                                    checked={isLocationSelectedForRemoval}
                                                                                    onChange={() => toggleLocationRemoval(location.id)}
                                                                                    title="Remove this location"
                                                                                />
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    <div className="flex-grow-1">
                                                                        <div className="fw-medium fs-14">{location.name}</div>
                                                                        <div className="small text-muted">
                                                                            {location.city && `${location.city}, `}
                                                                            {location.country && location.country}
                                                                        </div>
                                                                        <div className="d-flex gap-1 mt-1">
                                                                            {isLocationAssigned && (
                                                                                <span className="badge bg-primary fs-10">
                                                                                    Assigned
                                                                                </span>
                                                                            )}
                                                                            {isLocationSelected && !isLocationAssigned && (
                                                                                <span className="badge bg-success fs-10">
                                                                                    To Add
                                                                                </span>
                                                                            )}
                                                                            {isLocationSelectedForRemoval && (
                                                                                <span className="badge bg-danger fs-10">
                                                                                    To Remove
                                                                                </span>
                                                                            )}
                                                                            <span className="badge bg-light text-dark fs-10">
                                                                                {location.location_type || 'Office'}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}

                {availableCompanies.length === 0 && (
                    <div className="text-center py-4">
                        <i className="fas fa-building fs-48 text-muted mb-3"></i>
                        <h6 className="text-muted">No Companies Available</h6>
                        <p className="text-muted mb-0">No companies are configured in the system.</p>
                    </div>
                )}

                <div className="mt-4 p-4 bg-info bg-opacity-10 rounded border border-info">
                    <div className="d-flex align-items-start">
                        <IconifyIcon icon="solar:shield-user-broken" className="text-info me-3 fs-24 mt-1" />
                        <div>
                            <h5 className="text-info fw-bold mb-3">Role Access Control Guide</h5>
                            <div className="row">
                                <div className="col-md-6">
                                    <ul className="list-unstyled mb-0">
                                        <li className="mb-2">
                                            <span className="badge bg-primary me-2">ASSIGNED</span>
                                            <span className="fw-medium">Currently assigned to role</span>
                                        </li>
                                        <li className="mb-2">
                                            <span className="badge bg-success me-2">TO ASSIGN</span>
                                            <span className="fw-medium">New access to be granted</span>
                                        </li>
                                        <li className="mb-2">
                                            <span className="badge bg-danger me-2">TO REMOVE</span>
                                            <span className="fw-medium">Access to be revoked</span>
                                        </li>
                                    </ul>
                                </div>
                                <div className="col-md-6">
                                    <ul className="list-unstyled mb-0">
                                        <li className="mb-2">
                                            <IconifyIcon icon="solar:users-group-rounded-broken" className="text-info me-2" />
                                            <span className="fw-medium">Role-based access control</span>
                                        </li>
                                        <li className="mb-2">
                                            <IconifyIcon icon="solar:check-circle-bold" className="text-success me-2" />
                                            <span className="fw-medium">Location selection auto-selects company</span>
                                        </li>
                                        <li className="mb-2">
                                            <IconifyIcon icon="solar:close-circle-bold" className="text-danger me-2" />
                                            <span className="fw-medium">Company deselection removes all locations</span>
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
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
                                                <h5 className="mb-1 fw-semibold">
                                                    {feature.description ||
                                                        (feature.name
                                                            ? feature.name
                                                                .split(/[-_]/)
                                                                .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                                                                .join(' ')
                                                            : '')}
                                                </h5>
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
                                    {/* ADD THESE NEW BADGES */}
                                    <Badge bg={loadingStates.companies ? 'primary' : 'success'}>
                                        Companies {loadingStates.companies ? '...' : '✓'}
                                    </Badge>
                                    <Badge bg={loadingStates.locations ? 'primary' : 'success'}>
                                        Locations {loadingStates.locations ? '...' : '✓'}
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
                            <AppButton variant="outline-secondary" onClick={clearFilters}>
                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                Clear All Filters
                            </AppButton>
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
                                                    {uiPermissions.canAddLocationPermission && (
                                                        <AppButton
                                                            variant="info"
                                                            size="sm"
                                                            onClick={() => setShowCompanyAccessModal(true)}
                                                            className="fw-semibold"
                                                        >
                                                            <IconifyIcon icon="solar:buildings-3-broken" className="me-2" />
                                                            Manage Role Access Companies & Locations
                                                        </AppButton>
                                                    )}
                                                    <AppButton
                                                        variant="outline-primary"
                                                        size="sm"
                                                        onClick={handleChangeRole}
                                                    >
                                                        <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                        Change Role
                                                    </AppButton>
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
                                            <AppButton
                                                variant="success"
                                                size="sm"
                                                onClick={() => setShowAssignModal(true)}
                                                disabled={selectedPermissions.size === 0 || loadingStates.saving}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Assign Selected ({selectedPermissions.size})
                                            </AppButton>
                                            {/* <AppButton
                                            variant="outline-info"
                                            size="sm"
                                            onClick={() => setShowRoleDetailsModal(true)}
                                            disabled={!selectedRole}
                                        >
                                            <IconifyIcon icon="solar:eye-broken" className="me-1" />
                                            Role Details
                                        </AppButton> */}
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
                                            <AppButton
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={() => {
                                                    setFeatureSearchTerm('');
                                                    setPermissionFilter('all');
                                                }}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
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
                        <AppButton variant="secondary" onClick={() => setShowAssignModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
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
                        </AppButton>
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
                        <AppButton variant="secondary" onClick={() => setShowRemoveModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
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
                        </AppButton>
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
                        <AppButton variant="secondary" onClick={() => setShowRoleDetailsModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Company & Location Access Modal - ADD THIS BEFORE THE STYLE TAG */}
                <Modal
                    show={showCompanyAccessModal}
                    onHide={() => setShowCompanyAccessModal(false)}
                    size="xl"
                    centered
                    backdrop="static"
                >
                    <Modal.Header closeButton>
                        <Modal.Title className="fs-18">
                            <IconifyIcon icon="solar:buildings-3-broken" className="me-2" />
                            Configure Access Company and Locations for Role: {selectedRole?.name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {/* Modal Alert */}
                        {modalAlert.show && (
                            <Alert variant={modalAlert.type} dismissible onClose={() => setModalAlert({ show: false, message: '', type: '' })} className="mb-3">
                                {modalAlert.message}
                            </Alert>
                        )}

                        {/* Loading State */}
                        {loadingStates.roleExtendedPermissions ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-3">Loading company access settings...</p>
                            </div>
                        ) : (
                            <>
                                {/* Error Display */}
                                {extendedPermissionsError && (
                                    <Alert variant="danger" className="mb-3">
                                        <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                        <strong>Error:</strong> {extendedPermissionsError}
                                    </Alert>
                                )}

                                {/* Company & Location Access Management */}
                                {renderCompanyLocationAccess()}
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <div className="d-flex justify-content-between w-100">
                            <div className="d-flex gap-2">
                                {/* Save Access Settings Button */}
                                {(() => {
                                    const newCompaniesCount = Array.from(selectedCompanies).filter(companyId =>
                                        !isCompanyCurrentlyAssigned(companyId)
                                    ).length;
                                    const newLocationsCount = Array.from(selectedLocations).filter(locationId =>
                                        !isLocationCurrentlyAssigned(locationId)
                                    ).length;
                                    const newItemsCount = newCompaniesCount + newLocationsCount;

                                    return newItemsCount > 0 && uiPermissions.canCreate && (
                                        <AppButton
                                            variant="success"
                                            onClick={saveRoleExtendedPermissions}
                                            disabled={loadingStates.savingExtended}
                                        >
                                            {loadingStates.savingExtended ? (
                                                <>
                                                    <Spinner animation="border" size="sm" className="me-2" />
                                                    Saving...
                                                </>
                                            ) : (
                                                <>
                                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                                    Save Access Settings ({newItemsCount})
                                                </>
                                            )}
                                        </AppButton>
                                    );
                                })()}

                                {/* Remove Selected Access Button */}
                                {(companiesToRemove.size > 0 || locationsToRemove.size > 0) && uiPermissions.canDelete && (
                                    <AppButton
                                        variant="danger"
                                        onClick={removeRoleExtendedPermissions}
                                        disabled={loadingStates.savingExtended}
                                    >
                                        {loadingStates.savingExtended ? (
                                            <>
                                                <Spinner animation="border" size="sm" className="me-2" />
                                                Removing...
                                            </>
                                        ) : (
                                            <>
                                                <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                                                Remove Selected Access ({companiesToRemove.size + locationsToRemove.size})
                                            </>
                                        )}
                                    </AppButton>
                                )}
                            </div>

                            {/* Close Button */}
                            <AppButton
                                variant="secondary"
                                onClick={() => setShowCompanyAccessModal(false)}
                                disabled={loadingStates.savingExtended}
                            >
                                Close
                            </AppButton>
                        </div>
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

.display-6 {
    font-size: 2.5rem;
}

.fs-24 {
    font-size: 1.5rem;
}

/* Enhanced company access button styling */
.btn-info.fw-semibold {
    font-weight: 600 !important;
    box-shadow: 0 2px 4px rgba(13, 202, 240, 0.2);
    border: none;
}

.btn-info.fw-semibold:hover {
    box-shadow: 0 4px 8px rgba(13, 202, 240, 0.3);
    transform: translateY(-1px);
}

/* Enhanced company cards */
.company-access-card {
    transition: all 0.3s ease;
    border-radius: 8px;
}

.company-access-card:hover {
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    transform: translateY(-2px);
}

.company-access-card .card-header {
    border-radius: 8px 8px 0 0;
    font-weight: 500;
}

/* Enhanced location cards */
.company-access-card .card-body .p-2.rounded {
    border-radius: 6px !important;
    transition: all 0.2s ease;
}

.company-access-card .card-body .p-2.rounded:hover {
    transform: translateY(-1px);
    box-shadow: 0 2px 6px rgba(0,0,0,0.1);
}

/* Enhanced badges */
.badge.fs-11 {
    font-size: 0.7rem;
    padding: 0.35em 0.65em;
    font-weight: 500;
}

.badge.fs-10 {
    font-size: 0.65rem;
    padding: 0.3em 0.6em;
    font-weight: 500;
}

/* Enhanced info section */
.bg-info.bg-opacity-10 {
    background-color: rgba(13, 202, 240, 0.08) !important;
}

.border-info {
    border-color: rgba(13, 202, 240, 0.3) !important;
}

/* Enhanced summary cards */
.bg-success.bg-opacity-10 {
    background-color: rgba(25, 135, 84, 0.08) !important;
}

.bg-danger.bg-opacity-10 {
    background-color: rgba(220, 53, 69, 0.08) !important;
}

.border-success {
    border-color: rgba(25, 135, 84, 0.3) !important;
}

.border-danger {
    border-color: rgba(220, 53, 69, 0.3) !important;
}

/* Enhanced checkbox styling */
.form-check-input:checked {
    border-color: transparent;
}

.form-check-input.text-success:checked {
    background-color: #198754;
}

.form-check-input.text-danger:checked {
    background-color: #dc3545;
}

/* Enhanced modal styling */
.modal-title.fs-18 {
    font-size: 1.25rem;
    font-weight: 600;
}

/* Loading states */
.spinner-border {
    animation: spinner-border 0.75s linear infinite;
}

/* Responsive improvements */
@media (max-width: 768px) {
    .display-6 {
        font-size: 1.8rem;
    }
    
    .company-access-card .card-header {
        padding: 0.75rem;
    }
    
    .p-4 {
        padding: 1rem !important;
    }
}

            `}</style>
            </>
        </PageAccessGuard>
    );
};

export default RolePermissionsPage;