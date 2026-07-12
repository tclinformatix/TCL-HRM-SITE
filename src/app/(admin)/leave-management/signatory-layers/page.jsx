'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardHeader, Col, Row, Alert, Badge, Table, Spinner, Modal, Form } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';

// ✅ Multi-Select Employee Dropdown Component
const MultiSelectEmployeeDropdown = ({
    employees,
    selectedEmployees = [],
    onChange,
    placeholder = "Select Employees",
    isInvalid = false,
    name = "signatories"
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const dropdownRef = useRef(null);  // ADD THIS LINE

    // ADD THIS USEEFFECT - Click outside to close
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
                setSearchTerm(''); // Clear search when closing
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    const filteredEmployees = useMemo(() => {
        if (!searchTerm) return employees;
        return employees.filter(employee =>
            `${employee.employee_full_name}`?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            employee.employee_id?.toString().includes(searchTerm)
        );
    }, [employees, searchTerm]);

    const handleToggleEmployee = (employeeId) => {
        const currentIds = selectedEmployees.map(emp => emp.employee_id || emp);
        const isSelected = currentIds.includes(employeeId);

        let newSelection;
        if (isSelected) {
            newSelection = selectedEmployees.filter(emp =>
                (emp.employee_id || emp) !== employeeId
            );
        } else {
            const employee = employees.find(emp => emp.employee_id === employeeId);
            newSelection = [...selectedEmployees, employee];
        }

        onChange({
            target: {
                name: name,
                value: newSelection
            }
        });
    };

    const handleRemoveEmployee = (employeeId, e) => {
        e.stopPropagation();
        const newSelection = selectedEmployees.filter(emp =>
            (emp.employee_id || emp) !== employeeId
        );
        onChange({
            target: {
                name: name,
                value: newSelection
            }
        });
    };

    const selectedIds = selectedEmployees.map(emp => emp.employee_id || emp);

    return (
        <div className="position-relative" ref={dropdownRef}>
            <div
                className={`form-control ${isInvalid ? 'is-invalid' : ''}`}
                style={{
 cursor: 'pointer',
minHeight: '38px',
maxHeight: '120px',
overflowY: 'auto' 
}}
                onClick={() => setIsOpen(!isOpen)}
            >
                {selectedEmployees.length === 0 ? (
                    <span className="text-muted">{placeholder}</span>
                ) : (
                    <div className="d-flex flex-wrap gap-1">
                        {selectedEmployees.map(emp => {
                            const empId = emp.employee_id || emp;
                            const empData = employees.find(e => e.employee_id === empId);
                            return (
                                <Badge
                                    key={empId}
                                    bg="primary"
                                    className="d-flex align-items-center gap-1"
                                    style={{ fontSize: '0.85rem' }}
                                >
                                    {empData ? `${empData.employee_full_name} (${empData.employee_id})` : `ID: ${empId}`}
                                    <button
                                        type="button"
                                        className="btn-close btn-close-white"
                                        style={{ fontSize: '0.6rem' }}
                                        onClick={(e) => handleRemoveEmployee(empId, e)}
                                        aria-label="Remove"
                                    />
                                </Badge>
                            );
                        })}
                    </div>
                )}
            </div>

            {isOpen && (
                <div
                    className="dropdown-menu show w-100 shadow-lg"
                    style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        zIndex: 1050,
                        maxHeight: '350px',
                        overflow: 'auto'
                    }}
                >
                    <div className="p-2">
                        <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Search employees by name or ID..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            autoFocus
                        />
                    </div>

                    {filteredEmployees.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            No employees found
                        </div>
                    ) : (
                        filteredEmployees.map(employee => {
                            const isSelected = selectedIds.includes(employee.employee_id);
                            return (
                                <button
                                    key={employee.employee_id}
                                    type="button"
                                    className={`dropdown-item d-flex align-items-center ${isSelected ? 'active' : ''}`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleEmployee(employee.employee_id);
                                    }}
                                >
                                    <div className="me-2">
                                        <div className={`avatar-xs ${isSelected ? 'bg-secondary bg-opacity-25' : 'bg-primary bg-opacity-10'} rounded-circle d-flex align-items-center justify-content-center`}>
                                            <IconifyIcon
                                                icon={isSelected ? "solar:check-circle-bold" : "solar:user-broken"}
                                                className={isSelected ? "text-secondary fs-12" : "text-primary fs-12"}
                                            />
                                        </div>
                                    </div>
                                    <div className="flex-grow-1">
                                        <div className="fw-medium">{employee.employee_full_name}</div>
                                        <small className={isSelected ? "text-secondary-50" : "text-muted"}>
                                            ID: {employee.employee_id}
                                        </small>
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
};

const SignatoryLayersPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('signatory-layers', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // Navigation State - controls which screen to show
    const [currentStep, setCurrentStep] = useState('companies'); // 'companies' | 'locations' | 'policies' | 'signatories'

    // Selected items for navigation
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [selectedPolicy, setSelectedPolicy] = useState(null);

    // Data State
    const [companies, setCompanies] = useState([]);
    const [locations, setLocations] = useState([]);
    const [leavePolicies, setLeavePolicies] = useState([]);
    const [allSignatoryLayers, setAllSignatoryLayers] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [departments, setDepartments] = useState([]);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create', 'edit'
    const [selectedLayer, setSelectedLayer] = useState(null);

    // Form States
    const [formData, setFormData] = useState({
        company_leave_policy: '',
        signatory_layer: '',
        signatory_department: '',
        signatories: [],
        signatory_location: ''
    });

    const [searchCompany, setSearchCompany] = useState('');
    const [searchLocation, setSearchLocation] = useState('');
    const [searchPolicy, setSearchPolicy] = useState('');
    const [searchLayer, setSearchLayer] = useState('');

    // Alert State
    const [alert, setAlert] = useState({
 show: false,
message: '',
type: '' 
});

    const showAlert = useCallback((message, type) => {
        setAlert({
 show: true,
message,
type 
});
        setTimeout(() => setAlert({
 show: false,
message: '',
type: '' 
}), 5000);
    }, []);

    // ===== API Functions =====
    const fetchCompanies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setCompanies(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            showAlert('Failed to load companies', 'danger');
            setCompanies([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchLocationsByCompany = useCallback(async (companyId) => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/?company=${companyId}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLocations(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            showAlert('Failed to load locations', 'danger');
            setLocations([]);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchPoliciesByLocation = useCallback(async (companyId, locationId) => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/policies/fetch-all/?company=${companyId}&location=${locationId}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setLeavePolicies(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            showAlert('Failed to load leave policies', 'danger');
            setLeavePolicies([]);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchLayersByPolicy = useCallback(async (policyId, locationId) => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/fetch-all/?policy_id=${policyId}&location_id=${locationId}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setAllSignatoryLayers(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            showAlert('Failed to load signatory layers', 'danger');
            setAllSignatoryLayers([]);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setEmployees(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            showAlert('Failed to load employees', 'danger');
            setEmployees([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchDepartments = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-department/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setDepartments(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            showAlert('Failed to load departments', 'danger');
            setDepartments([]);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    // ===== Navigation Functions =====
    const handleCompanySelect = (company) => {
        setSelectedCompany(company);
        setSelectedLocation(null);
        setSelectedPolicy(null);
        setLocations([]);
        setLeavePolicies([]);
        fetchLocationsByCompany(company.id);
        setCurrentStep('locations');
    };

    const handleLocationSelect = (location) => {
        setSelectedLocation(location);
        setSelectedPolicy(null);
        setLeavePolicies([]);
        fetchPoliciesByLocation(selectedCompany.id, location.id);
        setCurrentStep('policies');
    };

    const handlePolicySelect = (policy) => {
        setSelectedPolicy(policy);
        setAllSignatoryLayers([]); // Clear previous layers
        fetchLayersByPolicy(policy.id, selectedLocation.id); // Fetch layers for this policy
        setCurrentStep('signatories');
    };

    const handleBack = () => {
        if (currentStep === 'signatories') {
            setSelectedPolicy(null);
            setCurrentStep('policies');
        } else if (currentStep === 'policies') {
            setSelectedLocation(null);
            setCurrentStep('locations');
        } else if (currentStep === 'locations') {
            setSelectedCompany(null);
            setCurrentStep('companies');
        }
    };

    // ===== Modal Handlers =====
    const handleShowModal = (mode, layer = null) => {
        if (mode === 'create' && !uiPermissions.canCreate) {
            showAlert('You do not have permission to create signatory layers', 'warning');
            return;
        }
        if (mode === 'edit' && !uiPermissions.canUpdate) {
            showAlert('You do not have permission to update signatory layers', 'warning');
            return;
        }

        setModalMode(mode);

        if (mode === 'create') {
            setFormData({
                company_leave_policy: selectedPolicy?.id || '',
                signatory_layer: '',
                signatory_department: '',
                signatories: [],
                signatory_location: selectedLocation?.id || ''
            });
        } else if (mode === 'edit' && layer) {
            setSelectedLayer(layer);

            // Convert employee IDs to full employee objects
            let signatoryEmployees = [];
            if (layer.signatories && Array.isArray(layer.signatories)) {
                signatoryEmployees = layer.signatories.map(empId => {
                    const employee = employees.find(e =>
                        e.employee_id?.toString() === empId?.toString()
                    );
                    return employee || { employee_id: empId };
                }).filter(emp => emp);
            }

            setFormData({
                company_leave_policy: layer.company_leave_policy || '',
                signatory_layer: layer.signatory_layer || '',
                signatory_department: layer.signatory_department || '',
                signatories: signatoryEmployees, // ← Full objects now!
                signatory_location: layer.signatory_location || ''
            });
        }

        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedLayer(null);
        setFormData({
            company_leave_policy: '',
            signatory_layer: '',
            signatory_department: '',
            signatories: [],
            signatory_location: ''
        });
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (modalMode === 'create') {
            await createLayer();
        } else if (modalMode === 'edit') {
            await updateLayer();
        }
    };

    // ===== CRUD Operations =====
    const createLayer = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create signatory layers', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const payload = {
                ...formData,
                signatories: formData.signatories.map(emp => emp.employee_id || emp)
            };

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/create/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                showAlert('Signatory layer created successfully', 'success');
                fetchLayersByPolicy(selectedPolicy.id, selectedLocation.id);  // Refresh layers for current policy
                handleCloseModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to create layer: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to create signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const updateLayer = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update signatory layers', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const payload = {
                ...formData,
                signatories: formData.signatories.map(emp => emp.employee_id || emp)
            };

            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/${selectedLayer.id}/update/`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                showAlert('Signatory layer updated successfully', 'success');
                fetchLayersByPolicy(selectedPolicy.id, selectedLocation.id);  // Refresh layers for current policy
                handleCloseModal();
            } else {
                const error = await response.json();
                showAlert(`Failed to update layer: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to update signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const deleteLayer = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete signatory layers', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/signatory-layers/${selectedLayer.id}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                showAlert('Signatory layer deleted successfully', 'success');
                fetchLayersByPolicy(selectedPolicy.id, selectedLocation.id);  // Refresh layers for current policy
                setShowDeleteModal(false);
                setSelectedLayer(null);
            } else {
                const error = await response.json();
                showAlert(`Failed to delete layer: ${error.detail || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            showAlert('Failed to delete signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ===== Helper Functions =====
    const getPolicyName = (policyId) => {
        const policy = leavePolicies.find(p => p.id === policyId);
        return policy ? policy.leave_type : 'Unknown';
    };

    const getDepartmentName = (deptId) => {
        const dept = departments.find(d => d.id === deptId);
        return dept ? dept.name : 'Not Assigned';
    };

    const getEmployeeName = (empId) => {
        const emp = employees.find(e => e.employee_id === empId);
        return emp ? emp.employee_full_name : `ID: ${empId}`;
    };

    // ===== Filtered Data =====
    const policySignatories = useMemo(() => {
        if (!selectedPolicy) return [];
        return allSignatoryLayers
            .filter(layer => layer.company_leave_policy?.toString() === selectedPolicy.id.toString())
            .sort((a, b) => a.signatory_layer - b.signatory_layer);
    }, [allSignatoryLayers, selectedPolicy]);


    const filteredCompanies = useMemo(() => {
        if (!searchCompany) return companies;
        return companies.filter(company =>
            company.name?.toLowerCase().includes(searchCompany.toLowerCase()) ||
            company.address_line1?.toLowerCase().includes(searchCompany.toLowerCase())
        );
    }, [companies, searchCompany]);

    const filteredLocations = useMemo(() => {
        if (!searchLocation) return locations;
        return locations.filter(location =>
            location.name?.toLowerCase().includes(searchLocation.toLowerCase()) ||
            location.address_line1?.toLowerCase().includes(searchLocation.toLowerCase())
        );
    }, [locations, searchLocation]);

    const filteredPolicies = useMemo(() => {
        if (!searchPolicy) return leavePolicies;
        return leavePolicies.filter(policy =>
            policy.leave_type?.toLowerCase().includes(searchPolicy.toLowerCase())
        );
    }, [leavePolicies, searchPolicy]);

    const filteredLayers = useMemo(() => {
        if (!searchLayer) return policySignatories;
        return policySignatories.filter(layer =>
            layer.signatory_layer?.toString().includes(searchLayer) ||
            layer.signatories_names?.some(name => name?.toLowerCase().includes(searchLayer.toLowerCase())) ||
            layer.signatory_department_name?.toLowerCase().includes(searchLayer.toLowerCase()) ||
            layer.signatory_location_name?.toLowerCase().includes(searchLayer.toLowerCase())
        );
    }, [policySignatories, searchLayer]);

    // ===== Initial Data Loading =====
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);
                await Promise.all([
                    fetchCompanies(),
                    fetchDepartments(),
                    fetchEmployees()
                ]);
                setLoading(false);
            };
            loadData();
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchDepartments, fetchEmployees]);

    // ===== Render Functions =====

    // Step 1: Company Selection Screen
    const renderCompanySelection = () => (
        <div>
            <div className="mb-4">
                <h4 className="mb-2">Select a Company</h4>
                <p className="text-muted">Choose a company to view its locations and leave policies</p>
            </div>

            <div className="mb-3">
                <Form.Control
                    type="text"
                    placeholder="Search companies by name or address..."
                    value={searchCompany}
                    onChange={(e) => setSearchCompany(e.target.value)}
                    className="mb-3"
                />
            </div>

            {filteredCompanies.length === 0 ? (
                <Card>
                    <CardBody className="text-center py-5">
                        <IconifyIcon icon="solar:buildings-3-broken" className="fs-48 text-muted mb-3" />
                        <h5 className="text-muted">No Companies Found</h5>
                        <p className="text-muted">No companies are available</p>
                    </CardBody>
                </Card>
            ) : (
                <Row>
                    {filteredCompanies.map(company => (
                        <Col key={company.id} lg={4} md={6} className="mb-4">
                            <Card
                                className="h-100 cursor-pointer hover-shadow transition"
                                onClick={() => handleCompanySelect(company)}
                                style={{
 cursor: 'pointer',
transition: 'all 0.3s' 
}}
                            >
                                <CardBody>
                                    <div className="d-flex align-items-start">
                                        <div className="avatar-lg bg-primary bg-opacity-10 rounded-3 d-flex align-items-center justify-content-center me-3">
                                            <IconifyIcon icon="solar:buildings-3-broken" className="text-primary fs-32" />
                                        </div>
                                        <div className="flex-grow-1">
                                            <h5 className="mb-2">{company.name}</h5>
                                            <p className="text-muted mb-2 small">
                                                <IconifyIcon icon="solar:map-point-broken" className="me-1" />
                                                {company.address_line1 || 'No address'}
                                            </p>
                                            <Badge bg="info">
                                                View Locations
                                            </Badge>
                                        </div>
                                        <IconifyIcon icon="solar:alt-arrow-right-broken" className="text-primary fs-24" />
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    ))}
                </Row>
            )}
        </div>
    );

    // Step 2: Location Selection Screen
    const renderLocationSelection = () => (
        <div>
            <div className="mb-4 d-flex align-items-center">
                <AppButton
                    variant="outline-primary"
                    size="sm"
                    onClick={handleBack}
                    className="me-3"
                >
                    <IconifyIcon icon="solar:alt-arrow-left-broken" className="me-1" />
                    Back
                </AppButton>
                <div>
                    <h4 className="mb-1">Locations for {selectedCompany?.name}</h4>
                    <p className="text-muted mb-0">Select a location to view its leave policies</p>
                </div>
            </div>

            <div className="mb-3">
                <Form.Control
                    type="text"
                    placeholder="Search locations by name or address..."
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                    className="mb-3"
                />
            </div>

            {loading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <p className="text-muted mt-3">Loading locations...</p>
                </div>
            ) : filteredLocations.length === 0 ? (
                <Card>
                    <CardBody className="text-center py-5">
                        <IconifyIcon icon="solar:map-point-broken" className="fs-48 text-muted mb-3" />
                        <h5 className="text-muted">No Locations Found</h5>
                        <p className="text-muted">This company has no locations configured</p>
                    </CardBody>
                </Card>
            ) : (
                <Row>
                    {filteredLocations.map(location => (
                        <Col key={location.id} lg={4} md={6} className="mb-4">
                            <Card
                                className="h-100 cursor-pointer hover-shadow transition"
                                onClick={() => handleLocationSelect(location)}
                                style={{
 cursor: 'pointer',
transition: 'all 0.3s' 
}}
                            >
                                <CardBody>
                                    <div className="d-flex align-items-start">
                                        <div className="avatar-lg bg-success bg-opacity-10 rounded-3 d-flex align-items-center justify-content-center me-3">
                                            <IconifyIcon icon="solar:map-point-broken" className="text-success fs-32" />
                                        </div>
                                        <div className="flex-grow-1">
                                            <h5 className="mb-2">{location.name}</h5>
                                            <p className="text-muted mb-2 small">
                                                <IconifyIcon icon="solar:buildings-2-broken" className="me-1" />
                                                {location.address_line1 || 'No address'}
                                            </p>
                                            <Badge bg="success">
                                                View Policies
                                            </Badge>
                                        </div>
                                        <IconifyIcon icon="solar:alt-arrow-right-broken" className="text-success fs-24" />
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    ))}
                </Row>
            )}
        </div>
    );

    // Step 3: Leave Policy Selection Screen
    const renderPolicySelection = () => (
        <div>
            <div className="mb-4 d-flex align-items-center">
                <AppButton
                    variant="outline-primary"
                    size="sm"
                    onClick={handleBack}
                    className="me-3"
                >
                    <IconifyIcon icon="solar:alt-arrow-left-broken" className="me-1" />
                    Back
                </AppButton>
                <div>
                    <h4 className="mb-1">Leave Policies</h4>
                    <p className="text-muted mb-0">
                        {selectedCompany?.name} › {selectedLocation?.name}
                    </p>
                </div>
            </div>

            <div className="mb-3">
                <Form.Control
                    type="text"
                    placeholder="Search policies by leave type..."
                    value={searchPolicy}
                    onChange={(e) => setSearchPolicy(e.target.value)}
                    className="mb-3"
                />
            </div>

            {loading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <p className="text-muted mt-3">Loading policies...</p>
                </div>
            ) : filteredPolicies.length === 0 ? (
                <Card>
                    <CardBody className="text-center py-5">
                        <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-3" />
                        <h5 className="text-muted">No Leave Policies Found</h5>
                        <p className="text-muted">This location has no leave policies configured</p>
                    </CardBody>
                </Card>
            ) : (
                <Row>
                    {filteredPolicies.map(policy => {
                        const signatoryCount = allSignatoryLayers.filter(layer =>
                            layer.company_leave_policy?.toString() === policy.id.toString()
                        ).length;

                        return (
                            <Col key={policy.id} lg={4} md={6}>
                                <Card
                                    className="cursor-pointer hover-shadow transition"
                                    onClick={() => handlePolicySelect(policy)}
                                    style={{
 cursor: 'pointer',
transition: 'all 0.3s' 
}}
                                >
                                    <CardBody>
                                        <div className="d-flex align-items-start">
                                            <div className="avatar-lg bg-warning bg-opacity-10 rounded-3 d-flex align-items-center justify-content-center me-3">
                                                <IconifyIcon icon="solar:document-text-broken" className="text-warning fs-32" />
                                            </div>
                                            <div className="flex-grow-1">
                                                <h5 className="mb-2">{policy.leave_type}</h5>
                                                <div className="mb-2">
                                                    {policy.include_holidays !== undefined && (
                                                        <small className="text-muted d-block">
                                                            <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                                            {policy.include_holidays ? 'Includes Holidays' : 'Excludes Holidays'}
                                                        </small>
                                                    )}
                                                    {policy.is_paid !== undefined && (
                                                        <small className="text-muted d-block">
                                                            <IconifyIcon icon="solar:wallet-broken" className="me-1" />
                                                            {policy.is_paid ? 'Paid' : 'Unpaid'}
                                                        </small>
                                                    )}
                                                </div>
                                            </div>
                                            <IconifyIcon icon="solar:alt-arrow-right-broken" className="text-warning fs-24" />
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>
                        );
                    })}
                </Row>
            )}
        </div>
    );

    // Step 4: Signatory Layers Table Screen
    const renderSignatoryTable = () => (
        <div>
            <Card>
                <CardHeader className="border-bottom">
                    <div className="d-flex align-items-center">
                        <AppButton
                            variant="outline-primary"
                            size="sm"
                            onClick={handleBack}
                            className="me-3"
                        >
                            <IconifyIcon icon="solar:alt-arrow-left-broken" className="me-1" />
                            Back
                        </AppButton>
                        <div className="flex-grow-1">
                            <h4 className="mb-1">Signatory Layers for {selectedPolicy?.leave_type}</h4>
                            <p className="text-muted mb-0 small">
                                {selectedCompany?.name} › {selectedLocation?.name} › {selectedPolicy?.leave_type}
                            </p>
                        </div>
                        <Badge bg="primary" className="fs-14 me-2">
                            {policySignatories.length} {policySignatories.length === 1 ? 'Layer' : 'Layers'}
                        </Badge>
                        {uiPermissions.canCreate && (
                            <AppButton
                                variant="primary"
                                size="sm"
                                onClick={() => handleShowModal('create')}
                            >
                                <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                Add Layer
                            </AppButton>
                        )}
                    </div>
                </CardHeader>

                <div className="p-3 border-bottom">
                    <Form.Control
                        type="text"
                        placeholder="Search by layer number, employee name, department, or location..."
                        value={searchLayer}
                        onChange={(e) => setSearchLayer(e.target.value)}
                    />
                </div>

                <CardBody className="p-0">
                    {filteredLayers.length === 0 ? (
                        <div className="text-center py-5">
                            <IconifyIcon icon="solar:users-group-broken" className="fs-48 text-muted mb-3" />
                            <h5 className="text-muted">No Signatory Layers</h5>
                            <p className="text-muted mb-3">This leave policy has no signatory layers configured</p>
                            {uiPermissions.canCreate && (
                                <AppButton variant="primary" onClick={() => handleShowModal('create')}>
                                    <IconifyIcon icon="solar:plus-broken" className="me-1" />
                                    Add First Layer
                                </AppButton>
                            )}
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <Table className="align-middle table-hover mb-0">
                                <thead className="bg-light">
                                    <tr>
                                        <th className="ps-4">#</th>
                                        <th>Layer Number</th>
                                        <th>Signatory Employees</th>
                                        <th>Department</th>
                                        <th>Location</th>
                                        <th>Type</th>
                                        <th style={{ width: '150px' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredLayers.map((layer, index) => (
                                        <tr key={layer.id}>
                                            <td className="ps-4">{index + 1}</td>
                                            <td>
                                                <Badge bg="primary" className="fs-14">
                                                    Layer {layer.signatory_layer}
                                                </Badge>
                                            </td>
                                            <td>
                                                {layer.signatories && layer.signatories.length > 0 ? (
                                                    <div>
                                                        {layer.signatories.map((empId, idx) => (
                                                            <div key={idx} className="mb-1">
                                                                <IconifyIcon icon="solar:user-broken" className="me-1 text-primary" />
                                                                {layer.signatories_names?.[idx] || getEmployeeName(empId)}
                                                                <small className="text-muted ms-2">
                                                                    (ID: {empId})
                                                                </small>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <span className="text-muted">Not Assigned</span>
                                                )}
                                            </td>
                                            <td>
                                                {layer.signatory_department_name ? (
                                                    <>
                                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="me-1 text-info" />
                                                        {layer.signatory_department_name}
                                                    </>
                                                ) : (
                                                    <span className="text-muted">Not Assigned</span>
                                                )}
                                            </td>
                                            <td>
                                                {layer.signatory_location_name ? (
                                                    <>
                                                        <IconifyIcon icon="solar:map-point-broken" className="me-1 text-success" />
                                                        {layer.signatory_location_name}
                                                    </>
                                                ) : (
                                                    <span className="text-muted">Not Assigned</span>
                                                )}
                                            </td>
                                            <td>
                                                <Badge
                                                    bg={layer.signatories && layer.signatories.length > 0 ? 'info' : 'secondary'}
                                                >
                                                    {layer.signatories && layer.signatories.length > 0
                                                        ? 'Individual'
                                                        : 'Department'}
                                                </Badge>
                                            </td>
                                            <td>
                                                <div className="d-flex gap-2">
                                                    <AppButton
                                                        variant="soft-primary"
                                                        onClick={() => {
                                                            setSelectedLayer(layer);
                                                            setShowViewModal(true);
                                                        }}
                                                        title="View Details"
                                                    >
                                                        <IconifyIcon icon="solar:eye-broken" />
                                                    </AppButton>
                                                    {uiPermissions.canUpdate && (
                                                        <AppButton
                                                            variant="soft-info"
                                                            onClick={() => handleShowModal('edit', layer)}
                                                            title="Edit Layer"
                                                        >
                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                        </AppButton>
                                                    )}
                                                    {uiPermissions.canDelete && (
                                                        <AppButton
                                                            variant="soft-danger"
                                                            onClick={() => {
                                                                setSelectedLayer(layer);
                                                                setShowDeleteModal(true);
                                                            }}
                                                            title="Delete Layer"
                                                        >
                                                            <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                                        </AppButton>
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
        </div>
    );

    // Main render
    if (loading && currentStep === 'companies') {
        return (
            <PageAccessGuard featureName="signatory-layers" requiredAction="view">
                <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                    <Spinner animation="border" variant="primary" />
                </div>
            </PageAccessGuard>
        );
    }

    return (
        <PageAccessGuard featureName="signatory-layers" requiredAction="view">
            <>
                <PageTitle
                    title="Signatory Layers"
                    subName="Leave Management"
                />

                {alert.show && (
                    <Alert variant={alert.type} dismissible onClose={() => setAlert({
 show: false,
message: '',
type: '' 
})}>
                        {alert.message}
                    </Alert>
                )}

                {/* Breadcrumb Navigation */}
                {currentStep !== 'companies' && (
                    <div className="mb-3">
                        <nav aria-label="breadcrumb">
                            <ol className="breadcrumb">
                                <li className={`breadcrumb-item ${currentStep === 'companies' ? 'active' : ''}`}>
                                    <a
                                        href="#"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            setCurrentStep('companies');
                                            setSelectedCompany(null);
                                            setSelectedLocation(null);
                                            setSelectedPolicy(null);
                                        }}
                                        className="text-decoration-none"
                                    >
                                        Companies
                                    </a>
                                </li>
                                {selectedCompany && (
                                    <li className={`breadcrumb-item ${currentStep === 'locations' ? 'active' : ''}`}>
                                        {currentStep === 'locations' ? (
                                            selectedCompany.name
                                        ) : (
                                            <a
                                                href="#"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    setCurrentStep('locations');
                                                    setSelectedLocation(null);
                                                    setSelectedPolicy(null);
                                                }}
                                                className="text-decoration-none"
                                            >
                                                {selectedCompany.name}
                                            </a>
                                        )}
                                    </li>
                                )}
                                {selectedLocation && (
                                    <li className={`breadcrumb-item ${currentStep === 'policies' ? 'active' : ''}`}>
                                        {currentStep === 'policies' ? (
                                            selectedLocation.name
                                        ) : (
                                            <a
                                                href="#"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    setCurrentStep('policies');
                                                    setSelectedPolicy(null);
                                                }}
                                                className="text-decoration-none"
                                            >
                                                {selectedLocation.name}
                                            </a>
                                        )}
                                    </li>
                                )}
                                {selectedPolicy && (
                                    <li className="breadcrumb-item active">
                                        {selectedPolicy.leave_type}
                                    </li>
                                )}
                            </ol>
                        </nav>
                    </div>
                )}

                {/* Render current step */}
                {currentStep === 'companies' && renderCompanySelection()}
                {currentStep === 'locations' && renderLocationSelection()}
                {currentStep === 'policies' && renderPolicySelection()}
                {currentStep === 'signatories' && renderSignatoryTable()}

                {/* Create/Edit Modal */}
                <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon
                                icon={modalMode === 'create' ? "solar:add-circle-broken" : "solar:pen-2-broken"}
                                className="me-2"
                            />
                            {modalMode === 'create' ? 'Create' : 'Edit'} Signatory Layer
                        </Modal.Title>
                    </Modal.Header>
                    <Form onSubmit={handleSubmit}>
                        <Modal.Body>
                            <Row>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={selectedCompany?.name || ''}
                                            disabled
                                            readOnly
                                        />
                                        <Form.Text className="text-muted">
                                            Auto-filled from selection
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Location</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={selectedLocation?.name || ''}
                                            disabled
                                            readOnly
                                        />
                                        <Form.Text className="text-muted">
                                            Auto-filled from selection
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Leave Policy</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={selectedPolicy?.leave_type || ''}
                                            disabled
                                            readOnly
                                        />
                                        <Form.Text className="text-muted">
                                            Auto-filled from selection
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Layer Number <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="signatory_layer"
                                            value={formData.signatory_layer}
                                            onChange={handleInputChange}
                                            required
                                            min="1"
                                            placeholder="Enter layer number (e.g., 1, 2, 3)"
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Department</Form.Label>
                                        <Form.Select
                                            name="signatory_department"
                                            value={formData.signatory_department}
                                            onChange={handleInputChange}
                                        >
                                            <option value="">Select Department (Optional)</option>
                                            {departments
                                                .filter(dept => dept.location?.toString() === selectedLocation?.id.toString())
                                                .map(dept => (
                                                    <option key={dept.id} value={dept.id}>
                                                        {dept.name}
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Signatory Employees</Form.Label>
                                        <MultiSelectEmployeeDropdown
                                            employees={employees}
                                            selectedEmployees={formData.signatories}
                                            onChange={(e) => {
                                                setFormData(prev => ({
                                                    ...prev,
                                                    signatories: e.target.value
                                                }));
                                            }}
                                            placeholder="Select Signatory Employees"
                                            name="signatories"
                                        />
                                        <Form.Text className="text-muted">
                                            Click to select multiple employees
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Modal.Body>
                        <Modal.Footer>
                            <AppButton variant="secondary" onClick={handleCloseModal}>
                                Cancel
                            </AppButton>
                            <AppButton
                                variant="primary"
                                type="submit"
                                disabled={submitting || !formData.signatory_layer}
                            >
                                {submitting ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        {modalMode === 'create' ? 'Creating...' : 'Updating...'}
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon
                                            icon={modalMode === 'create' ? "solar:add-circle-broken" : "solar:pen-2-broken"}
                                            className="me-1"
                                        />
                                        {modalMode === 'create' ? 'Create' : 'Update'} Layer
                                    </>
                                )}
                            </AppButton>
                        </Modal.Footer>
                    </Form>
                </Modal>

                {/* View Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Layer Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLayer && (
                            <div>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Leave Policy</label>
                                            <p className="mb-0">
                                                <Badge bg="info">{getPolicyName(selectedLayer.company_leave_policy)}</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Layer Number</label>
                                            <p className="mb-0">
                                                <Badge bg="primary">{selectedLayer.signatory_layer}</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Signatory Employees</label>
                                            {selectedLayer.signatories_names && selectedLayer.signatories_names.length > 0 ? (
                                                <div>
                                                    {selectedLayer.signatories_names.map((name, idx) => (
                                                        <p key={idx} className="text-muted mb-1">
                                                            • {name}
                                                            <br />
                                                            <small>ID: {selectedLayer.signatories[idx]}</small>
                                                        </p>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="text-muted mb-0">Not Assigned</p>
                                            )}
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Department</label>
                                            <p className="text-muted mb-0">
                                                {selectedLayer.signatory_department_name || 'Not Assigned'}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Signatory Location</label>
                                            <p className="text-muted mb-0">
                                                {selectedLayer.signatory_location_name || 'Not Assigned'}
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Type</label>
                                            <p className="mb-0">
                                                <Badge bg="info">
                                                    {selectedLayer.signatories && selectedLayer.signatories.length > 0
                                                        ? 'Individual Signatory'
                                                        : 'Department Signatory'}
                                                </Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && selectedLayer && (
                            <AppButton
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleShowModal('edit', selectedLayer);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Layer
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Confirm Delete
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLayer && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this signatory layer? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:users-group-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">
                                                Layer {selectedLayer.signatory_layer} - {getPolicyName(selectedLayer.company_leave_policy)}
                                            </h6>
                                            <p className="text-muted mb-0">
                                                Signatories: {selectedLayer.signatories_names && selectedLayer.signatories_names.length > 0
                                                    ? selectedLayer.signatories_names.join(', ')
                                                    : selectedLayer.signatory_department_name || 'Not Assigned'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={deleteLayer}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-broken" className="me-1" />
                                    Delete Layer
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>
            </>
        </PageAccessGuard>
    );
};

export default SignatoryLayersPage;