'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import CreateSignatoryModal from './components/CreateSignatoryModal';
import EditSignatoryModal from './components/EditSignatoryModal';
import {
    fetchSignatoryUtilsAPI,
    fetchAllSignatoryLayersAPI,
    createSignatoryLayerAPI,
    updateSignatoryLayerAPI,
    deleteSignatoryLayerAPI
} from './api';

/**
 * LoanSignatory Component
 * Manages loan signatory layers for approval workflows
 * Features: CRUD operations, employee assignment, sequential layer validation
 */
const LoanSignatory = () => {
    // ============================================================
    // PERMISSION MANAGEMENT
    // ============================================================
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('loan-signatory', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // ============================================================
    // STATE MANAGEMENT
    // ============================================================
    
    // Data States
    const [signatoryLayers, setSignatoryLayers] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [availableEmployees, setAvailableEmployees] = useState([]);
    
    // Search States
    const [employeeSearch, setEmployeeSearch] = useState('');
    const [editEmployeeSearch, setEditEmployeeSearch] = useState('');
    
    // Loading States
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [loadingEmployees, setLoadingEmployees] = useState(false);

    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCompany, setSelectedCompany] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedLayer, setSelectedLayer] = useState(null);

    // Form State
    const [formData, setFormData] = useState({
        company_id: '',
        signatory_layer: '',
        employee_ids: []
    });

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // ============================================================
    // HELPER FUNCTIONS
    // ============================================================

    /**
     * Display alert with auto-dismiss
     */
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    /**
     * Reset form to initial state
     */
    const resetForm = () => {
        setFormData({
            company_id: '',
            signatory_layer: '',
            employee_ids: []
        });
        setEmployeeSearch('');
        setEditEmployeeSearch('');
    };

    /**
     * Clear all filters
     */
    const clearFilters = () => {
        setSearchTerm('');
        setSelectedCompany('');
        setCurrentPage(1);
    };

    /**
     * Prepare employee list with disabled state for assigned employees
     */
    const prepareEmployeeList = (employees, selectedIds, assignedIds) => {
        // Prioritize selected employees on top
        const selected = employees.filter(emp => selectedIds.includes(emp.employee_id));
        const unselected = employees.filter(emp => !selectedIds.includes(emp.employee_id));

        // Merge with selected first, mark assigned employees as disabled
        return [...selected, ...unselected].map(emp => ({
            ...emp,
            isDisabled: assignedIds.includes(emp.employee_id) && !selectedIds.includes(emp.employee_id)
        }));
    };

    // ============================================================
    // COMPUTED VALUES FOR EMPLOYEE FILTERING
    // ============================================================

    /**
     * Get assigned employee IDs for create modal (all layers for selected company)
     */
    const createAssignedIds = signatoryLayers
        .filter(layer => layer.company.toString() === formData.company_id.toString())
        .flatMap(layer => layer.signatory || []);

    /**
     * Get assigned employee IDs for edit modal (exclude current layer)
     */
    const editAssignedIds = signatoryLayers
        .filter(layer => 
            layer.company.toString() === formData.company_id.toString() && 
            layer.id !== selectedLayer?.id
        )
        .flatMap(layer => layer.signatory || []);

    /**
     * Filtered employees for create modal
     */
    const filteredCreateEmployees = prepareEmployeeList(
        availableEmployees.filter(emp =>
            emp.employee_full_name?.toLowerCase().includes(employeeSearch.toLowerCase()) ||
            emp.employee_id?.toString().includes(employeeSearch)
        ),
        formData.employee_ids,
        createAssignedIds
    );

    /**
     * Filtered employees for edit modal
     */
    const filteredEditEmployees = prepareEmployeeList(
        availableEmployees.filter(emp =>
            emp.employee_full_name?.toLowerCase().includes(editEmployeeSearch.toLowerCase()) ||
            emp.employee_id?.toString().includes(editEmployeeSearch)
        ),
        formData.employee_ids,
        editAssignedIds
    );

    // ============================================================
    // API FUNCTIONS
    // ============================================================

    /**
     * Fetch all signatory layers
     */
    const fetchSignatoryLayers = useCallback(async () => {
        try {
            const response = await fetchAllSignatoryLayersAPI();
            if (response.ok) {
                const data = await response.json();
                setSignatoryLayers(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch signatory layers');
            }
        } catch (error) {
            console.error('Fetch signatory layers error:', error);
            showAlert('Failed to load signatory layers', 'danger');
            setSignatoryLayers([]);
        }
    }, [showAlert]);

    /**
     * Fetch companies and employees
     */
    const fetchUtilsData = useCallback(async () => {
        try {
            const response = await fetchSignatoryUtilsAPI();
            if (response.ok) {
                const data = await response.json();
                setCompanies(data.companies || []);
                // Store all employees for filtering later
                setAvailableEmployees(data.employees || []);
            } else {
                throw new Error('Failed to fetch utils');
            }
        } catch (error) {
            console.error('Fetch utils error:', error);
            showAlert('Failed to load companies and employees', 'warning');
        }
    }, [showAlert]);

    /**
     * Create new signatory layer
     */
    const createSignatoryLayer = async () => {
        // Validation
        if (!formData.company_id || !formData.signatory_layer || formData.employee_ids.length === 0) {
            showAlert('Please fill all required fields', 'warning');
            return;
        }

        // Check for duplicate employees
        const uniqueEmployees = [...new Set(formData.employee_ids)];
        if (uniqueEmployees.length !== formData.employee_ids.length) {
            showAlert('Cannot add the same employee multiple times', 'warning');
            return;
        }

        setSubmitting(true);

        try {
            const response = await createSignatoryLayerAPI(
                formData.company_id,
                parseInt(formData.signatory_layer),
                uniqueEmployees
            );

            if (response.ok) {
                showAlert('Loan signatory layer created successfully', 'success');
                await fetchSignatoryLayers();
                setShowCreateModal(false);
                resetForm();
            } else {
                const error = await response.json();
                const errorMessage = error.error || error.signatory_layer?.[0] || 'Unknown error';
                showAlert(`Failed to create signatory layer: ${errorMessage}`, 'danger');
            }
        } catch (error) {
            console.error('Create signatory layer error:', error);
            showAlert('An error occurred while creating signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    /**
     * Update existing signatory layer
     */
    const updateSignatoryLayer = async () => {
        // Validation
        if (!selectedLayer || formData.employee_ids.length === 0) {
            showAlert('Please select at least one employee', 'warning');
            return;
        }

        // Check for duplicate employees
        const uniqueEmployees = [...new Set(formData.employee_ids)];
        if (uniqueEmployees.length !== formData.employee_ids.length) {
            showAlert('Cannot add the same employee multiple times', 'warning');
            return;
        }

        setSubmitting(true);

        try {
            const updateData = {
                company: formData.company_id,
                signatory_layer: parseInt(formData.signatory_layer),
                signatory: uniqueEmployees
            };

            const response = await updateSignatoryLayerAPI(selectedLayer.id, updateData);

            if (response.ok) {
                showAlert('Loan signatory layer updated successfully', 'success');
                await fetchSignatoryLayers();
                setShowEditModal(false);
                setSelectedLayer(null);
                resetForm();
            } else {
                const error = await response.json();
                const errorMessage = error.error || error.signatory_layer?.[0] || 'Unknown error';
                showAlert(`Failed to update signatory layer: ${errorMessage}`, 'danger');
            }
        } catch (error) {
            console.error('Update signatory layer error:', error);
            showAlert('An error occurred while updating signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    /**
     * Delete signatory layer
     */
    const deleteSignatoryLayer = async () => {
        if (!selectedLayer) return;

        setSubmitting(true);

        try {
            const response = await deleteSignatoryLayerAPI(selectedLayer.id);

            if (response.ok) {
                showAlert('Loan signatory layer deleted successfully', 'success');
                await fetchSignatoryLayers();
                setShowDeleteModal(false);
                setSelectedLayer(null);
            } else {
                const error = await response.json();
                showAlert(`Failed to delete signatory layer: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Delete signatory layer error:', error);
            showAlert('An error occurred while deleting signatory layer', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // ============================================================
    // MODAL HANDLERS
    // ============================================================

    const handleShowCreateModal = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create signatory layers', 'warning');
            return;
        }
        resetForm();
        setShowCreateModal(true);
    };

    const handleShowEditModal = (layer) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to edit signatory layers', 'warning');
            return;
        }

        setSelectedLayer(layer);
        setFormData({
            company_id: layer.company.toString(),
            signatory_layer: layer.signatory_layer.toString(),
            employee_ids: layer.signatory || []
        });
        setShowEditModal(true);
    };

    const handleShowDeleteModal = (layer) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete signatory layers', 'warning');
            return;
        }
        setSelectedLayer(layer);
        setShowDeleteModal(true);
    };

    const handleShowDetailsModal = (layer) => {
        setSelectedLayer(layer);
        setShowDetailsModal(true);
    };

    const handleCloseDetailsModal = () => {
        setShowDetailsModal(false);
        setSelectedLayer(null);
    };

    // ============================================================
    // COMPUTED VALUES
    // ============================================================

    /**
     * Filter and sort signatory layers
     */
    const filteredLayers = useMemo(() => {
        let filtered = signatoryLayers.filter(layer => {
            const matchesSearch = searchTerm === '' ||
                layer.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                layer.signatory_layer?.toString().includes(searchTerm) ||
                layer.signatory_details?.some(emp =>
                    emp.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    emp.employee_id?.toLowerCase().includes(searchTerm.toLowerCase())
                );

            const matchesCompany = selectedCompany === '' || 
                layer.company.toString() === selectedCompany;

            return matchesSearch && matchesCompany;
        });

        // Sort by company name, then by signatory layer
        filtered.sort((a, b) => {
            const companyCompare = (a.company_name || '').localeCompare(b.company_name || '');
            if (companyCompare !== 0) return companyCompare;
            return (a.signatory_layer || 0) - (b.signatory_layer || 0);
        });

        return filtered;
    }, [signatoryLayers, searchTerm, selectedCompany]);

    /**
     * Pagination calculations
     */
    const paginationData = useMemo(() => {
        const totalPages = Math.ceil(filteredLayers.length / itemsPerPage);
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const currentLayers = filteredLayers.slice(startIndex, endIndex);

        return { totalPages, startIndex, endIndex, currentLayers };
    }, [filteredLayers, currentPage, itemsPerPage]);

    // ============================================================
    // EFFECTS
    // ============================================================

    /**
     * Reset to first page when filters change
     */
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedCompany]);

    /**
     * Initial data load
     */
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                setLoading(true);
                await Promise.all([fetchSignatoryLayers(), fetchUtilsData()]);
                setLoading(false);
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [permissionsLoading, uiPermissions.canView]);

    // ============================================================
    // LOADING STATES
    // ============================================================

    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Loan Management" title="Signatory Layer Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Checking permissions...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    if (loading) {
        return (
            <>
                <PageTitle subName="Loan Management" title="Signatory Layer Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading signatory layers...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    // ============================================================
    // MAIN RENDER
    // ============================================================

    return (
        <PageAccessGuard featureName="loan-signatory-layer" requiredAction="view">
            <>
                <PageTitle subName="Loan Management" title="Signatory Layer Management" />

                {/* Global Alert */}
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert 
                                variant={alert.type} 
                                dismissible 
                                onClose={() => setAlert({ show: false, message: '', type: '' })}
                            >
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* Main Content Card */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            {/* Card Header */}
                            <CardHeader className="border-bottom">
                                {/* Title and Add Button */}
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Loan Signatory Layers
                                    </CardTitle>
                                    {uiPermissions.canCreate && (
                                        <AppButton
                                            variant="primary"
                                            onClick={handleShowCreateModal}
                                        >
                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                            Add Signatory Layer
                                        </AppButton>
                                    )}
                                </div>

                                {/* Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label className="small">Search</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by company, layer, or employee..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small">Company</Form.Label>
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
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label className="small">&nbsp;</Form.Label>
                                            <AppButton
                                                variant="outline-secondary"
                                                className="w-100"
                                                onClick={clearFilters}
                                                disabled={!searchTerm && !selectedCompany}
                                            >
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear
                                            </AppButton>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Info Alert */}
                                <Alert variant="info" className="mt-3 mb-0">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    Signatory layers define the approval workflow for loan requests.
                                    Layer 1 approves first, followed by Layer 2, and so on. Layers must be sequential.
                                </Alert>

                                {/* Filter Summary */}
                                {(searchTerm || selectedCompany) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredLayers.length} of {signatoryLayers.length} signatory layers
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {selectedCompany && (
                                                <span className="ms-1">
                                                    • Company: {companies.find(c => c.id.toString() === selectedCompany)?.name}
                                                </span>
                                            )}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            {/* Card Body */}
                            <CardBody className="p-0">
                                {paginationData.currentLayers.length === 0 ? (
                                    // Empty State
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Signatory Layers Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredLayers.length === 0 && signatoryLayers.length > 0
                                                ? 'Try adjusting your search or filter criteria'
                                                : 'Create signatory layers to enable loan approval workflow.'
                                            }
                                        </p>
                                        {filteredLayers.length === 0 && signatoryLayers.length > 0 && (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        )}
                                        {signatoryLayers.length === 0 && uiPermissions.canCreate && (
                                            <AppButton
                                                variant="primary"
                                                onClick={handleShowCreateModal}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create First Layer
                                            </AppButton>
                                        )}
                                    </div>
                                ) : (
                                    // Data Table
                                    <div className="table-responsive">
                                        <Table className="align-middle text-nowrap table-hover mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th>#</th>
                                                    <th>Company</th>
                                                    <th>Layer</th>
                                                    <th>Signatories</th>
                                                    <th>Count</th>
                                                    <th>Created</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {paginationData.currentLayers.map((layer, idx) => (
                                                    <tr key={layer.id}>
                                                        <td>{paginationData.startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="fw-medium">{layer.company_name}</div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="primary" className="fs-6">
                                                                Layer {layer.signatory_layer}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex flex-wrap gap-1">
                                                                {layer.signatory_details?.slice(0, 2).map((emp, empIdx) => (
                                                                    <Badge key={empIdx} bg="info" className="me-1 mb-1">
                                                                        {emp.name}
                                                                    </Badge>
                                                                ))}
                                                                {layer.signatory_details?.length > 2 && (
                                                                    <Badge bg="secondary" className="mb-1">
                                                                        +{layer.signatory_details.length - 2} more
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <Badge bg="success">
                                                                {layer.signatory_count} Approver{layer.signatory_count !== 1 ? 's' : ''}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <small className="text-muted">
                                                                {new Date(layer.created_at).toLocaleDateString('en-US', {
                                                                    year: 'numeric',
                                                                    month: 'short',
                                                                    day: 'numeric'
                                                                })}
                                                            </small>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <AppButton
                                                                    variant="soft-info"
                                                                    size="sm"
                                                                    onClick={() => handleShowDetailsModal(layer)}
                                                                    title="View Details"
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                </AppButton>
                                                                {uiPermissions.canUpdate && (
                                                                    <AppButton
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        onClick={() => handleShowEditModal(layer)}
                                                                        title="Edit Layer"
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-broken" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        onClick={() => handleShowDeleteModal(layer)}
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

                            {/* Pagination */}
                            {paginationData.totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {paginationData.startIndex + 1} to{' '}
                                            {Math.min(paginationData.endIndex, filteredLayers.length)} of{' '}
                                            {filteredLayers.length} signatory layers
                                        </div>
                                        <nav aria-label="Page navigation">
                                            <ul className="pagination justify-content-end mb-0">
                                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                    <AppButton
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage - 1)}
                                                        disabled={currentPage === 1}
                                                    >
                                                        Previous
                                                    </AppButton>
                                                </li>

                                                {Array.from({ length: Math.min(5, paginationData.totalPages) }, (_, i) => {
                                                    let pageNum;
                                                    if (paginationData.totalPages <= 5) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage <= 3) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage >= paginationData.totalPages - 2) {
                                                        pageNum = paginationData.totalPages - 4 + i;
                                                    } else {
                                                        pageNum = currentPage - 2 + i;
                                                    }

                                                    return (
                                                        <li 
                                                            key={pageNum} 
                                                            className={`page-item ${currentPage === pageNum ? 'active' : ''}`}
                                                        >
                                                            <AppButton
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(pageNum)}
                                                            >
                                                                {pageNum}
                                                            </AppButton>
                                                        </li>
                                                    );
                                                })}

                                                <li className={`page-item ${currentPage === paginationData.totalPages ? 'disabled' : ''}`}>
                                                    <AppButton
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage + 1)}
                                                        disabled={currentPage === paginationData.totalPages}
                                                    >
                                                        Next
                                                    </AppButton>
                                                </li>
                                            </ul>
                                        </nav>
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* Create Modal */}
                <CreateSignatoryModal
                    showCreateModal={showCreateModal}
                    setShowCreateModal={setShowCreateModal}
                    formData={formData}
                    handleCompanyChange={(e) => setFormData(prev => ({
                        ...prev,
                        company_id: e.target.value,
                        employee_ids: []
                    }))}
                    submitting={submitting}
                    companies={companies}
                    handleLayerChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        signatory_layer: e.target.value 
                    }))}
                    employeeSearch={employeeSearch}
                    handleEmployeeSearch={(e) => setEmployeeSearch(e.target.value)}
                    loadingEmployees={loadingEmployees}
                    availableEmployees={availableEmployees}
                    filteredCreateEmployees={filteredCreateEmployees}
                    handleEmployeeCheck={(e, employee) => {
                        if (employee.isDisabled) {
                            showAlert(
                                `Employee ${employee.employee_id} is already assigned to another signatory layer for this company.`,
                                'warning'
                            );
                            return;
                        }
                        if (e.target.checked) {
                            setFormData(prev => ({
                                ...prev,
                                employee_ids: [...prev.employee_ids, employee.employee_id]
                            }));
                        } else {
                            setFormData(prev => ({
                                ...prev,
                                employee_ids: prev.employee_ids.filter(id => id !== employee.employee_id)
                            }));
                        }
                    }}
                    createSignatoryLayer={createSignatoryLayer}
                />

                {/* Edit Modal */}
                <EditSignatoryModal
                    showEditModal={showEditModal}
                    setShowEditModal={setShowEditModal}
                    selectedLayer={selectedLayer}
                    handleLayerChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        signatory_layer: e.target.value 
                    }))}
                    formData={formData}
                    submitting={submitting}
                    editEmployeeSearch={editEmployeeSearch}
                    handleSearchChange={(e) => setEditEmployeeSearch(e.target.value)}
                    loadingEmployees={loadingEmployees}
                    availableEmployees={availableEmployees}
                    filteredEditEmployees={filteredEditEmployees}
                    handleEmployeeSelect={(e, employee) => {
                        if (employee.isDisabled) {
                            showAlert(
                                `Employee ${employee.employee_id} is already assigned to another signatory layer for this company.`,
                                'warning'
                            );
                            return;
                        }
                        if (e.target.checked) {
                            setFormData(prev => ({
                                ...prev,
                                employee_ids: [...prev.employee_ids, employee.employee_id]
                            }));
                        } else {
                            setFormData(prev => ({
                                ...prev,
                                employee_ids: prev.employee_ids.filter(id => id !== employee.employee_id)
                            }));
                        }
                    }}
                    handleUpdateSignatoryLayer={updateSignatoryLayer}
                />

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={handleCloseDetailsModal} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Signatory Layer Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLayer && (
                            <div>
                                <Row className="mb-3">
                                    <Col md={6}>
                                        <div className="mb-2">
                                            <small className="text-muted">Layer Number</small>
                                            <h5>
                                                <Badge bg="primary">Layer {selectedLayer.signatory_layer}</Badge>
                                            </h5>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-2">
                                            <small className="text-muted">Company</small>
                                            <h6>{selectedLayer.company_name}</h6>
                                        </div>
                                    </Col>
                                </Row>

                                <Card className="border">
                                    <CardHeader className="bg-light">
                                        <h6 className="mb-0">
                                            Signatory Members ({selectedLayer.signatory_count})
                                        </h6>
                                    </CardHeader>
                                    <CardBody>
                                        <Table size="sm" className="mb-0">
                                            <thead>
                                                <tr>
                                                    <th>Employee ID</th>
                                                    <th>Name</th>
                                                    <th>Designation</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {selectedLayer.signatory_details?.map((emp, idx) => (
                                                    <tr key={idx}>
                                                        <td>
                                                            <Badge bg="info">{emp.employee_id}</Badge>
                                                        </td>
                                                        <td>{emp.name}</td>
                                                        <td>{emp.designation || 'N/A'}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </CardBody>
                                </Card>

                                <div className="mt-3">
                                    <small className="text-muted">
                                        <strong>Created:</strong> {new Date(selectedLayer.created_at).toLocaleString()}<br />
                                        <strong>Last Updated:</strong> {new Date(selectedLayer.updated_at).toLocaleString()}
                                    </small>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handleCloseDetailsModal}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && selectedLayer && (
                            <AppButton
                                variant="primary"
                                onClick={() => {
                                    handleCloseDetailsModal();
                                    handleShowEditModal(selectedLayer);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-broken" className="me-1" />
                                Edit Layer
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Delete Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            Delete Signatory Layer
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedLayer && (
                            <div>
                                <Alert variant="danger">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    <strong>Warning:</strong> This action cannot be undone. Deleting this layer may affect pending loan approval workflows.
                                </Alert>

                                <p>
                                    Are you sure you want to delete <strong>Layer {selectedLayer.signatory_layer}</strong> for{' '}
                                    <strong>{selectedLayer.company_name}</strong>?
                                </p>

                                <div className="bg-light p-3 rounded">
                                    <strong>Signatories in this layer:</strong>
                                    <div className="mt-2">
                                        {selectedLayer.signatory_details?.map((emp, idx) => (
                                            <Badge key={idx} bg="info" className="me-1 mb-1">
                                                {emp.name}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>

                                <Alert variant="warning" className="mt-3 mb-0">
                                    <small>
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                        <strong>Note:</strong> Deleting intermediate layers may break the sequential order and affect loan approvals.
                                    </small>
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton 
                            variant="secondary" 
                            onClick={() => setShowDeleteModal(false)} 
                            disabled={submitting}
                        >
                            Cancel
                        </AppButton>
                        <AppButton 
                            variant="danger" 
                            onClick={deleteSignatoryLayer} 
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-1" />
                                    Yes, Delete Layer
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .fs-48 { font-size: 3rem; }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default LoanSignatory;