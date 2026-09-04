'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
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
        <div className="position-relative">
            <div
                className={`form-control ${isInvalid ? 'is-invalid' : ''}`}
                style={{ cursor: 'pointer', minHeight: '38px', maxHeight: '120px', overflowY: 'auto' }}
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

const EncashmentSignatoryLayerPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS: Hook for encashment-signatory-layers permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('encashment-signatory-layers', ['view', 'create', 'update', 'delete']);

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

    // State Management
    const [companies, setCompanies] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [allSignatoryLayers, setAllSignatoryLayers] = useState([]);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedCompany, setSelectedCompany] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [modalMode, setModalMode] = useState('create'); // 'create' or 'edit'
    const [selectedLayer, setSelectedLayer] = useState(null);

    // Alert States
    const [alert, setAlert] = useState({ show: false, message: '', variant: '' });

    // Form Data
    const [formData, setFormData] = useState({
        company: '',
        signatory_layer: '',
        signatories: []
    });

    // Form Errors
    const [formErrors, setFormErrors] = useState({});

    // ✅ FETCH: Companies
    const fetchCompanies = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                setCompanies(data || []);
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // ✅ FETCH: Employees
    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                setEmployees(data || []);
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // ✅ FETCH: All Signatory Layers
    const fetchAllSignatoryLayers = useCallback(async () => {
        setLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_leave_management/encashment-signatory/get-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                setAllSignatoryLayers(data || []);
            } else {
                showAlert('Failed to fetch signatory layers', 'danger');
            }
        } catch (error) {
            console.error('Error fetching signatory layers:', error);
            showAlert('Error fetching signatory layers', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // ✅ Initial Data Fetch
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchCompanies();
            fetchEmployees();
            fetchAllSignatoryLayers();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchCompanies, fetchEmployees, fetchAllSignatoryLayers]);

    // ✅ Alert Handler
    const showAlert = (message, variant = 'success') => {
        setAlert({ show: true, message, variant });
        setTimeout(() => setAlert({ show: false, message: '', variant: '' }), 5000);
    };

    // ✅ Get Company Name
    const getCompanyName = useCallback((companyId) => {
        const company = companies.find(c => c.id === companyId);
        return company ? company.name : 'Unknown';
    }, [companies]);

    // ✅ Handle Form Change
    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        // Clear error for this field
        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    // ✅ Validate Form
    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }

        if (!formData.signatory_layer || formData.signatory_layer < 1) {
            errors.signatory_layer = 'Signatory layer must be at least 1';
        }

        if (!formData.signatories || formData.signatories.length === 0) {
            errors.signatories = 'At least one signatory is required';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ✅ Reset Form
    const resetForm = () => {
        setFormData({
            company: '',
            signatory_layer: '',
            signatories: []
        });
        setFormErrors({});
    };

    // ✅ Handle Show Modal
    const handleShowModal = (mode, layer = null) => {
        setModalMode(mode);

        if (mode === 'edit' && layer) {
            setSelectedLayer(layer);
            setFormData({
                company: layer.company,
                signatory_layer: layer.signatory_layer,
                signatories: layer.signatory_details || []
            });
        } else {
            resetForm();
        }

        setShowModal(true);
    };

    // ✅ Handle Close Modal
    const handleCloseModal = () => {
        setShowModal(false);
        resetForm();
        setSelectedLayer(null);
    };

    // ✅ CREATE: Signatory Layer
    const createLayer = async () => {
        if (!validateForm()) return;

        setSubmitting(true);
        try {
            const signatoryIds = formData.signatories.map(emp => emp.employee_id || emp);

            const payload = {
                company: parseInt(formData.company),
                signatory_layer: parseInt(formData.signatory_layer),
                signatory: signatoryIds
            };

            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/encashment-signatory/create-encashment-signatory/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                }
            );

            const data = await response.json();

            if (response.ok) {
                showAlert('Encashment signatory layer created successfully!', 'success');
                handleCloseModal();
                fetchAllSignatoryLayers();
            } else {
                const errorMessage = data.error || data.detail || 'Failed to create signatory layer';
                showAlert(errorMessage, 'danger');
            }
        } catch (error) {
            console.error('Error creating signatory layer:', error);
            showAlert('Error creating signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ UPDATE: Signatory Layer
    const updateLayer = async () => {
        if (!validateForm() || !selectedLayer) return;

        setSubmitting(true);
        try {
            const signatoryIds = formData.signatories.map(emp => emp.employee_id || emp);

            const payload = {
                company: parseInt(formData.company),
                signatory_layer: parseInt(formData.signatory_layer),
                signatory: signatoryIds
            };

            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/encashment-signatory/${selectedLayer.id}/update-encashment-signatory/`,
                {
                    method: 'PATCH',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                }
            );

            const data = await response.json();

            if (response.ok) {
                showAlert('Encashment signatory layer updated successfully!', 'success');
                handleCloseModal();
                fetchAllSignatoryLayers();
            } else {
                const errorMessage = data.error || data.detail || 'Failed to update signatory layer';
                showAlert(errorMessage, 'danger');
            }
        } catch (error) {
            console.error('Error updating signatory layer:', error);
            showAlert('Error updating signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ DELETE: Signatory Layer
    const deleteLayer = async () => {
        if (!selectedLayer) return;

        setSubmitting(true);
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/encashment-signatory/${selectedLayer.id}/delete-encashment-signatory/`,
                {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (response.ok) {
                showAlert('Encashment signatory layer deleted successfully!', 'success');
                setShowDeleteModal(false);
                setSelectedLayer(null);
                fetchAllSignatoryLayers();
            } else {
                const data = await response.json();
                const errorMessage = data.error || 'Failed to delete signatory layer';
                showAlert(errorMessage, 'danger');
            }
        } catch (error) {
            console.error('Error deleting signatory layer:', error);
            showAlert('Error deleting signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ VIEW: Individual Layer
    const viewLayer = async (layerId) => {
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/service_leave_management/encashment-signatory/${layerId}/get-individual-signatory/`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (response.ok) {
                const data = await response.json();
                setSelectedLayer(data);
                setShowViewModal(true);
            } else {
                showAlert('Failed to fetch layer details', 'danger');
            }
        } catch (error) {
            console.error('Error fetching layer details:', error);
            showAlert('Error fetching layer details', 'danger');
        }
    };

    // ✅ Filter and Pagination Logic
    const filteredLayers = useMemo(() => {
        let filtered = [...allSignatoryLayers];

        // Filter by company
        if (selectedCompany) {
            filtered = filtered.filter(layer => layer.company.toString() === selectedCompany);
        }

        // Filter by search term
        if (searchTerm) {
            filtered = filtered.filter(layer => {
                const companyName = getCompanyName(layer.company).toLowerCase();
                const layerNumber = layer.signatory_layer.toString();
                const signatoryNames = (layer.signatory_details || [])
                    .map(sig => sig.name.toLowerCase())
                    .join(' ');

                return companyName.includes(searchTerm.toLowerCase()) ||
                    layerNumber.includes(searchTerm) ||
                    signatoryNames.includes(searchTerm.toLowerCase());
            });
        }

        // Sort by company and then by signatory_layer
        filtered.sort((a, b) => {
            if (a.company !== b.company) {
                return a.company - b.company;
            }
            return a.signatory_layer - b.signatory_layer;
        });

        return filtered;
    }, [allSignatoryLayers, selectedCompany, searchTerm, getCompanyName]);

    // Pagination
    const totalPages = Math.ceil(filteredLayers.length / itemsPerPage);
    const paginatedLayers = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return filteredLayers.slice(startIndex, startIndex + itemsPerPage);
    }, [filteredLayers, currentPage, itemsPerPage]);

    // Reset to page 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [selectedCompany, searchTerm]);

    // ✅ RENDER: Loading State
    if (permissionsLoading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Spinner animation="border" variant="primary" />
            </div>
        );
    }

    return (
        <PageAccessGuard featureName="encashment-signatory-layers" requiredAction="view">
            <>
                <PageTitle title="Encashment Signatory Layers" subName="Leave Management" />

                {/* ✅ Alert */}
                {alert.show && (
                    <Alert
                        variant={alert.variant}
                        onClose={() => setAlert({ show: false, message: '', variant: '' })}
                        dismissible
                        className="mb-3"
                    >
                        <div className="d-flex align-items-center">
                            <IconifyIcon
                                icon={alert.variant === 'success' ? 'solar:check-circle-broken' : 'solar:danger-circle-broken'}
                                className="me-2 fs-20"
                            />
                            <span>{alert.message}</span>
                        </div>
                    </Alert>
                )}

                {/* ✅ Filters and Actions Card */}
                <Card className="mb-3">
                    <CardBody>
                        <Row className="g-3 align-items-center">
                            {/* Search */}
                            <Col lg={4}>
                                <InputGroup>
                                    <InputGroup.Text>
                                        <IconifyIcon icon="solar:magnifer-broken" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        type="text"
                                        placeholder="Search by company, layer, or signatory..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </InputGroup>
                            </Col>

                            {/* Company Filter */}
                            <Col lg={3}>
                                <Form.Select
                                    value={selectedCompany}
                                    onChange={(e) => setSelectedCompany(e.target.value)}
                                >
                                    <option value="">All Companies</option>
                                    {companies.map(company => (
                                        <option key={company.id} value={company.id}>
                                            {company.name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Col>

                            {/* Stats */}
                            <Col lg={3}>
                                <div className="d-flex align-items-center gap-2">
                                    <Badge bg="primary" className="px-3 py-2">
                                        <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-1" />
                                        {filteredLayers.length} Layer{filteredLayers.length !== 1 ? 's' : ''}
                                    </Badge>
                                </div>
                            </Col>

                            {/* Create Button */}
                            <Col lg={2} className="text-end">
                                {uiPermissions.canCreate && (
                                    <AppButton
                                        variant="primary"
                                        onClick={() => handleShowModal('create')}
                                        className="w-100"
                                    >
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Create Layer
                                    </AppButton>
                                )}
                            </Col>
                        </Row>
                    </CardBody>
                </Card>

                {/* ✅ Signatory Layers Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="mb-0">
                            <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                            Encashment Signatory Layers
                        </CardTitle>
                    </CardHeader>
                    <CardBody>
                        {loading ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2 text-muted">Loading signatory layers...</p>
                            </div>
                        ) : filteredLayers.length === 0 ? (
                            <div className="text-center py-5">
                                <div className="avatar-lg bg-light rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center">
                                    <IconifyIcon icon="solar:layers-minimalistic-broken" className="fs-48 text-muted" />
                                </div>
                                <h5>No Signatory Layers Found</h5>
                                <p className="text-muted">
                                    {searchTerm || selectedCompany
                                        ? 'Try adjusting your filters'
                                        : 'Create your first encashment signatory layer to get started'}
                                </p>
                                {uiPermissions.canCreate && !searchTerm && !selectedCompany && (
                                    <AppButton variant="primary" onClick={() => handleShowModal('create')} className="mt-2">
                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                        Create First Layer
                                    </AppButton>
                                )}
                            </div>
                        ) : (
                            <>
                                <div className="table-responsive">
                                    <Table hover className="mb-0">
                                        <thead className="table-light">
                                            <tr>
                                                <th>Layer #</th>
                                                <th>Company</th>
                                                <th>Signatories</th>
                                                <th>Count</th>
                                                <th>Created</th>
                                                <th className="text-end">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {paginatedLayers.map((layer) => (
                                                <tr key={layer.id}>
                                                    <td>
                                                        <Badge bg="primary" className="fs-14">
                                                            Layer {layer.signatory_layer}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex align-items-center">
                                                            <div className="avatar-xs bg-info bg-opacity-10 rounded-circle me-2 d-flex align-items-center justify-content-center">
                                                                <IconifyIcon icon="solar:buildings-2-broken" className="text-info" />
                                                            </div>
                                                            <span className="fw-medium">{layer.company_name}</span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        {layer.signatory_details && layer.signatory_details.length > 0 ? (
                                                            <div className="d-flex flex-wrap gap-1">
                                                                {layer.signatory_details.slice(0, 2).map(sig => (
                                                                    <Badge key={sig.employee_id} bg="light" text="dark" className="fs-12">
                                                                        {sig.name}
                                                                    </Badge>
                                                                ))}
                                                                {layer.signatory_details.length > 2 && (
                                                                    <Badge bg="light" text="dark" className="fs-12">
                                                                        +{layer.signatory_details.length - 2} more
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-muted">No signatories</span>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <Badge bg="info">
                                                            {layer.signatory_count} {layer.signatory_count === 1 ? 'Person' : 'People'}
                                                        </Badge>
                                                    </td>
                                                    <td>
                                                        <small className="text-muted">
                                                            {new Date(layer.created_at).toLocaleDateString('en-GB')}
                                                        </small>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex gap-1 justify-content-end">
                                                            <AppButton
                                                                variant="soft-info"
                                                                size="sm"
                                                                onClick={() => viewLayer(layer.id)}
                                                                title="View Details"
                                                            >
                                                                <IconifyIcon icon="solar:eye-broken" />
                                                            </AppButton>
                                                            {uiPermissions.canUpdate && (
                                                                <AppButton
                                                                    variant="soft-secondary"
                                                                    size="sm"
                                                                    onClick={() => handleShowModal('edit', layer)}
                                                                    title="Edit Layer"
                                                                >
                                                                    <IconifyIcon icon="solar:pen-2-broken" />
                                                                </AppButton>
                                                            )}
                                                            {uiPermissions.canDelete && (
                                                                <AppButton
                                                                    variant="soft-danger"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        setSelectedLayer(layer);
                                                                        setShowDeleteModal(true);
                                                                    }}
                                                                    title="Delete Layer"
                                                                    className="text-danger"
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

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <CardFooter>
                                        <div className="d-flex justify-content-between align-items-center">
                                            <div className="text-muted">
                                                Showing {((currentPage - 1) * itemsPerPage) + 1} to{' '}
                                                {Math.min(currentPage * itemsPerPage, filteredLayers.length)} of{' '}
                                                {filteredLayers.length} entries
                                            </div>
                                            <div className="d-flex gap-1">
                                                <AppButton
                                                    variant="light"
                                                    size="sm"
                                                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                                    disabled={currentPage === 1}
                                                >
                                                    <IconifyIcon icon="solar:alt-arrow-left-broken" />
                                                </AppButton>
                                                {[...Array(totalPages)].map((_, idx) => (
                                                    <AppButton
                                                        key={idx}
                                                        variant={currentPage === idx + 1 ? 'primary' : 'light'}
                                                        size="sm"
                                                        onClick={() => setCurrentPage(idx + 1)}
                                                    >
                                                        {idx + 1}
                                                    </AppButton>
                                                ))}
                                                <AppButton
                                                    variant="light"
                                                    size="sm"
                                                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                                                    disabled={currentPage === totalPages}
                                                >
                                                    <IconifyIcon icon="solar:alt-arrow-right-broken" />
                                                </AppButton>
                                            </div>
                                        </div>
                                    </CardFooter>
                                )}
                            </>
                        )}
                    </CardBody>
                </Card>

                {/* ✅ Create/Edit Modal */}
                <Modal show={showModal} onHide={handleCloseModal} size="lg" centered backdrop="static">
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon
                                icon={modalMode === 'create' ? 'solar:add-circle-broken' : 'solar:pen-2-broken'}
                                className="me-2"
                            />
                            {modalMode === 'create' ? 'Create New Layer' : 'Edit Layer'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row>
                                {/* Company */}
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Company <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Select
                                            name="company"
                                            value={formData.company}
                                            onChange={handleFormChange}
                                            isInvalid={!!formErrors.company}
                                            disabled={modalMode === 'edit'}
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.company}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>

                                {/* Signatory Layer */}
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Layer Number <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="number"
                                            name="signatory_layer"
                                            value={formData.signatory_layer}
                                            onChange={handleFormChange}
                                            isInvalid={!!formErrors.signatory_layer}
                                            placeholder="Enter layer number (e.g., 1, 2, 3)"
                                            min="1"
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {formErrors.signatory_layer}
                                        </Form.Control.Feedback>
                                        <Form.Text className="text-muted">
                                            Layers must be sequential (1, 2, 3, etc.)
                                        </Form.Text>
                                    </Form.Group>
                                </Col>

                                {/* Signatories */}
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Signatories <span className="text-danger">*</span>
                                        </Form.Label>
                                        <MultiSelectEmployeeDropdown
                                            employees={employees}
                                            selectedEmployees={formData.signatories}
                                            onChange={handleFormChange}
                                            placeholder="Select signatory employees"
                                            isInvalid={!!formErrors.signatories}
                                            name="signatories"
                                        />
                                        {formErrors.signatories && (
                                            <div className="invalid-feedback d-block">
                                                {formErrors.signatories}
                                            </div>
                                        )}
                                        <Form.Text className="text-muted">
                                            Select one or more employees who can approve at this layer
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseModal}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={modalMode === 'create' ? createLayer : updateLayer}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    {modalMode === 'create' ? 'Creating...' : 'Updating...'}
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    {modalMode === 'create' ? 'Create Layer' : 'Update Layer'}
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* ✅ View Modal */}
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
                                            <label className="form-label fw-semibold">Company</label>
                                            <p className="mb-0">
                                                <Badge bg="info">{selectedLayer.company_name}</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Layer Number</label>
                                            <p className="mb-0">
                                                <Badge bg="primary">Layer {selectedLayer.signatory_layer}</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">
                                                Signatories ({selectedLayer.signatory_count})
                                            </label>
                                            {selectedLayer.signatory_details && selectedLayer.signatory_details.length > 0 ? (
                                                <div className="d-flex flex-column gap-2">
                                                    {selectedLayer.signatory_details.map(sig => (
                                                        <div key={sig.employee_id} className="d-flex align-items-center gap-2 p-2 border rounded">
                                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                <IconifyIcon icon="solar:user-broken" className="text-primary" />
                                                            </div>
                                                            <div>
                                                                <div className="fw-medium">{sig.name}</div>
                                                                <small className="text-muted">
                                                                    ID: {sig.employee_id}
                                                                    {sig.designation && ` | ${sig.designation}`}
                                                                </small>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="text-muted mb-0">No signatories assigned</p>
                                            )}
                                        </div>
                                    </Col>
                                </Row>
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Created At</label>
                                            <p className="text-muted mb-0">
                                                {new Date(selectedLayer.created_at).toLocaleDateString('en-GB')} {new Date(selectedLayer.created_at).toLocaleTimeString('en-GB')}
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Updated At</label>
                                            <p className="text-muted mb-0">
                                                {new Date(selectedLayer.updated_at).toLocaleDateString('en-GB')} {new Date(selectedLayer.updated_at).toLocaleTimeString('en-GB')}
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
                        {uiPermissions.canUpdate && (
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

                {/* ✅ Delete Confirmation Modal */}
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
                                <p className="mb-3">
                                    Are you sure you want to delete this signatory layer? This action cannot be undone and may affect pending encashment requests.
                                </p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:layers-minimalistic-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">
                                                Layer {selectedLayer.signatory_layer} - {selectedLayer.company_name}
                                            </h6>
                                            <p className="text-muted mb-0">
                                                {selectedLayer.signatory_count} Signator{selectedLayer.signatory_count !== 1 ? 'ies' : 'y'}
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

export default EncashmentSignatoryLayerPage;