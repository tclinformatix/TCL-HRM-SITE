'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, ProgressBar } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const DeductionTypeManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Basic States
    const [deductionTypes, setDeductionTypes] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [calculationTypeFilter, setCalculationTypeFilter] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [mandatoryFilter, setMandatoryFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showBulkCreateModal, setShowBulkCreateModal] = useState(false);
    const [showBulkStatusModal, setShowBulkStatusModal] = useState(false);
    const [showBulkMandatoryModal, setShowBulkMandatoryModal] = useState(false);

    // Form states
    const [selectedDeduction, setSelectedDeduction] = useState(null);
    const [selectedDeductions, setSelectedDeductions] = useState([]);
    const [formData, setFormData] = useState({
        company: '',
        deduction_name: '',
        deduction_code: '',
        category: 'OTHER',
        calculation_type: 'FIXED',
        default_amount: '',
        max_deduction_amount: '',
        is_mandatory: false,
        is_active: true,
        description: ''
    });
    const [bulkFormData, setBulkFormData] = useState([{
        deduction_name: '',
        deduction_code: '',
        category: 'OTHER',
        calculation_type: 'FIXED',
        default_amount: '',
        max_deduction_amount: '',
        is_mandatory: false,
        description: ''
    }]);
    const [bulkStatusData, setBulkStatusData] = useState({
        is_active: true
    });
    const [bulkMandatoryData, setBulkMandatoryData] = useState({
        is_mandatory: true
    });
    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Constants
    const calculationTypeChoices = [
        { value: 'FIXED', label: 'Fixed Amount' },
        { value: 'PERCENTAGE', label: 'Percentage of Gross Salary' }
    ];

    const categoryChoices = [
        { value: 'TAX', label: 'Tax' },
        { value: 'STATUTORY', label: 'Statutory Deduction' },
        { value: 'INSURANCE', label: 'Insurance' },
        { value: 'LOAN', label: 'Loan Repayment' },
        { value: 'ADVANCE', label: 'Salary Advance' },
        { value: 'VOLUNTARY', label: 'Voluntary Deduction' },
        { value: 'OTHER', label: 'Other' }
    ];

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('deduction-types', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [permissions, isSuperUser]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchDeductionTypes();
            fetchCompanies();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    // ==================== API FUNCTIONS ====================

    const fetchDeductionTypes = async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDeductionTypes(data);
            } else {
                throw new Error('Failed to fetch deduction types');
            }
        } catch (error) {
            console.error('Error fetching deduction types:', error);
            showAlert('Failed to fetch deduction types', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const fetchDeductionTypesByCompany = async (companyId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/fetch-by-company/?company_id=${companyId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Failed to fetch deduction types by company');
            }
        } catch (error) {
            console.error('Error fetching deduction types by company:', error);
            throw error;
        }
    };

    const fetchActiveDeductionTypes = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/fetch-active/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Failed to fetch active deduction types');
            }
        } catch (error) {
            console.error('Error fetching active deduction types:', error);
            throw error;
        }
    };

    const fetchDeductionTypesByCategory = async (category) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/fetch-by-category/?category=${category}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Failed to fetch deduction types by category');
            }
        } catch (error) {
            console.error('Error fetching deduction types by category:', error);
            throw error;
        }
    };

    const fetchMandatoryDeductionTypes = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/fetch-mandatory/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Failed to fetch mandatory deduction types');
            }
        } catch (error) {
            console.error('Error fetching mandatory deduction types:', error);
            throw error;
        }
    };

    const fetchCompanies = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCompanies(data);
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
    };

    const createDeductionType = async (deductionData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(deductionData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create deduction type');
        }

        return response.json();
    };

    const bulkCreateDeductionTypes = async (deductionsData, companyId) => {
        const dataWithCompany = deductionsData.map(item => ({
            ...item,
            company: companyId
        }));

        const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/bulk-create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(dataWithCompany),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to bulk create deduction types');
        }

        return response.json();
    };

    const updateDeductionType = async (id, deductionData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(deductionData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update deduction type');
        }

        return response.json();
    };

    const partialUpdateDeductionType = async (id, deductionData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/${id}/partial-update/`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(deductionData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update deduction type');
        }

        return response.json();
    };

    const deleteDeductionType = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete deduction type');
        }
    };

    const toggleDeductionStatus = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/${id}/toggle-status/`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to toggle status');
        }

        return response.json();
    };

    const toggleMandatoryStatus = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/${id}/toggle-mandatory-status/`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to toggle mandatory status');
        }

        return response.json();
    };

    const bulkStatusUpdate = async (deductionIds, isActive) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/bulk-update-status/`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                deduction_type_ids: deductionIds,
                is_active: isActive
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update status');
        }

        return response.json();
    };

    const bulkMandatoryUpdate = async (deductionIds, isMandatory) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/bulk-update-mandatory-status/`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                deduction_type_ids: deductionIds,
                is_mandatory: isMandatory
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update mandatory status');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetForm = () => {
        setFormData({
            company: '',
            deduction_name: '',
            deduction_code: '',
            category: 'OTHER',
            calculation_type: 'FIXED',
            default_amount: '',
            max_deduction_amount: '',
            is_mandatory: false,
            is_active: true,
            description: ''
        });
        setFormErrors({});
        setSelectedDeduction(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }
        if (!formData.deduction_name) {
            errors.deduction_name = 'Deduction name is required';
        }
        if (!formData.deduction_code) {
            errors.deduction_code = 'Deduction code is required';
        }
        if (!formData.default_amount || formData.default_amount < 0) {
            errors.default_amount = 'Default amount is required and must be non-negative';
        }

        if (formData.calculation_type === 'PERCENTAGE' && formData.default_amount > 100) {
            errors.default_amount = 'For percentage calculation, amount should not exceed 100%';
        }

        if (formData.max_deduction_amount && formData.max_deduction_amount < formData.default_amount) {
            errors.max_deduction_amount = 'Maximum deduction amount cannot be less than default amount';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create deduction types', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = (deduction) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update deduction types', 'warning');
            return;
        }
        setSelectedDeduction(deduction);
        setFormData({
            company: deduction.company?.id || '',
            deduction_name: deduction.deduction_name || '',
            deduction_code: deduction.deduction_code || '',
            category: deduction.category || 'OTHER',
            calculation_type: deduction.calculation_type || 'FIXED',
            default_amount: deduction.default_amount || '',
            max_deduction_amount: deduction.max_deduction_amount || '',
            is_mandatory: deduction.is_mandatory ?? false,
            is_active: deduction.is_active ?? true,
            description: deduction.description || ''
        });
        setFormErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (deduction) => {
        setSelectedDeduction(deduction);
        setShowViewModal(true);
    };

    const handleDeleteClick = (deduction) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete deduction types', 'warning');
            return;
        }
        setSelectedDeduction(deduction);
        setShowDeleteModal(true);
    };

    const handleToggleStatus = async (deduction) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update deduction type status', 'warning');
            return;
        }

        try {
            await toggleDeductionStatus(deduction.id);
            await fetchDeductionTypes();
            showAlert(`Deduction type ${deduction.is_active ? 'deactivated' : 'activated'} successfully!`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        }
    };

    const handleToggleMandatory = async (deduction) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update mandatory status', 'warning');
            return;
        }

        try {
            await toggleMandatoryStatus(deduction.id);
            await fetchDeductionTypes();
            showAlert(`Deduction type marked as ${deduction.is_mandatory ? 'non-mandatory' : 'mandatory'} successfully!`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        }
    };

    const handleBulkCreateClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create deduction types', 'warning');
            return;
        }
        setBulkFormData([{
            deduction_name: '',
            deduction_code: '',
            category: 'OTHER',
            calculation_type: 'FIXED',
            default_amount: '',
            max_deduction_amount: '',
            is_mandatory: false,
            description: ''
        }]);
        setShowBulkCreateModal(true);
    };

    const handleBulkStatusClick = () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update deduction type status', 'warning');
            return;
        }
        if (selectedDeductions.length === 0) {
            showAlert('Please select deduction types to update', 'warning');
            return;
        }
        setBulkStatusData({ is_active: true });
        setShowBulkStatusModal(true);
    };

    const handleBulkMandatoryClick = () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update mandatory status', 'warning');
            return;
        }
        if (selectedDeductions.length === 0) {
            showAlert('Please select deduction types to update', 'warning');
            return;
        }
        setBulkMandatoryData({ is_mandatory: true });
        setShowBulkMandatoryModal(true);
    };

    // Form submit handlers
    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));

        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };

    const handleBulkInputChange = (index, field, value) => {
        setBulkFormData(prev => prev.map((item, i) =>
            i === index ? { ...item, [field]: value } : item
        ));
    };

    const addBulkRow = () => {
        setBulkFormData(prev => [...prev, {
            deduction_name: '',
            deduction_code: '',
            category: 'OTHER',
            calculation_type: 'FIXED',
            default_amount: '',
            max_deduction_amount: '',
            is_mandatory: false,
            description: ''
        }]);
    };

    const removeBulkRow = (index) => {
        if (bulkFormData.length > 1) {
            setBulkFormData(prev => prev.filter((_, i) => i !== index));
        }
    };

    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createDeductionType(formData);
            setShowAddModal(false);
            resetForm();
            await fetchDeductionTypes();
            showAlert('Deduction type created successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await updateDeductionType(selectedDeduction.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchDeductionTypes();
            showAlert('Deduction type updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteDeductionType(selectedDeduction.id);
            setShowDeleteModal(false);
            await fetchDeductionTypes();
            showAlert('Deduction type deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedDeduction(null);
        }
    };

    const handleBulkCreateSubmit = async () => {
        const companyId = bulkFormData[0]?.company;
        if (!companyId) {
            showAlert('Please select a company', 'warning');
            return;
        }

        // Validate bulk data
        const validData = bulkFormData.filter(item =>
            item.deduction_name && item.deduction_code && item.default_amount
        );

        if (validData.length === 0) {
            showAlert('Please fill at least one complete row', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            await bulkCreateDeductionTypes(validData, companyId);
            setShowBulkCreateModal(false);
            await fetchDeductionTypes();
            showAlert(`${validData.length} deduction types created successfully!`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkStatusSubmit = async () => {
        setSubmitLoading(true);
        try {
            await bulkStatusUpdate(selectedDeductions, bulkStatusData.is_active);
            setShowBulkStatusModal(false);
            setSelectedDeductions([]);
            await fetchDeductionTypes();
            showAlert('Status updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkMandatorySubmit = async () => {
        setSubmitLoading(true);
        try {
            await bulkMandatoryUpdate(selectedDeductions, bulkMandatoryData.is_mandatory);
            setShowBulkMandatoryModal(false);
            setSelectedDeductions([]);
            await fetchDeductionTypes();
            showAlert('Mandatory status updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredDeductions = useMemo(() => {
        return deductionTypes.filter(deduction => {
            const matchesSearch = searchTerm === '' ||
                deduction.deduction_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                deduction.deduction_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                deduction.company_details?.name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' ||
                deduction.company_details?.id?.toString() === companyFilter;
            const matchesStatus = statusFilter === '' ||
                (statusFilter === 'active' && deduction.is_active) ||
                (statusFilter === 'inactive' && !deduction.is_active);
            const matchesCalculationType = calculationTypeFilter === '' ||
                deduction.calculation_type === calculationTypeFilter;
            const matchesCategory = categoryFilter === '' ||
                deduction.category === categoryFilter;
            const matchesMandatory = mandatoryFilter === '' ||
                (mandatoryFilter === 'mandatory' && deduction.is_mandatory) ||
                (mandatoryFilter === 'optional' && !deduction.is_mandatory);

            return matchesSearch && matchesCompany && matchesStatus &&
                matchesCalculationType && matchesCategory && matchesMandatory;
        });
    }, [deductionTypes, searchTerm, companyFilter, statusFilter, calculationTypeFilter, categoryFilter, mandatoryFilter]);

    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(deductionTypes.map(deduction =>
            deduction.company_details?.name).filter(Boolean))];
        return { companyNames };
    }, [deductionTypes]);

    // Pagination
    const totalPages = Math.ceil(filteredDeductions.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentDeductions = filteredDeductions.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, statusFilter, calculationTypeFilter, categoryFilter, mandatoryFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setStatusFilter('');
        setCalculationTypeFilter('');
        setCategoryFilter('');
        setMandatoryFilter('');
        setCurrentPage(1);
    };

    const getStatusBadge = (isActive) => {
        return isActive ?
            <Badge bg="success" className="fs-12">Active</Badge> :
            <Badge bg="secondary" className="fs-12">Inactive</Badge>;
    };

    const getCalculationTypeBadge = (type) => {
        return type === 'FIXED' ?
            <Badge bg="primary" className="fs-12">Fixed</Badge> :
            <Badge bg="info" className="fs-12">Percentage</Badge>;
    };

    const getCategoryBadge = (category) => {
        const badgeColors = {
            'TAX': 'danger',
            'STATUTORY': 'warning',
            'INSURANCE': 'success',
            'LOAN': 'info',
            'ADVANCE': 'secondary',
            'VOLUNTARY': 'dark',
            'OTHER': 'light'
        };

        return (
            <Badge bg={badgeColors[category] || 'light'} className="fs-12">
                {categoryChoices.find(c => c.value === category)?.label || category}
            </Badge>
        );
    };

    const formatAmount = (amount, type) => {
        if (!amount) return '0';
        return type === 'PERCENTAGE' ? `${amount}%` : new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Deduction Type Management" />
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

    if (loading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Deduction Type Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading deduction types...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="deduction-types" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Deduction Type Management" />

                {/* Alert */}
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader className="border-bottom">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <CardTitle as={'h4'} className="mb-0">Deduction Types</CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canCreate && (
                                            <>
                                                <Button variant="outline-primary" size="sm" onClick={handleBulkCreateClick}>
                                                    <IconifyIcon icon="solar:list-arrow-up-broken" className="me-1" />
                                                    Bulk Create
                                                </Button>
                                                <Button variant="primary" size="sm" onClick={handleAddClick}>
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Add Type
                                                </Button>
                                            </>
                                        )}
                                        {uiPermissions.canUpdate && selectedDeductions.length > 0 && (
                                            <>
                                                <Button variant="warning" size="sm" onClick={handleBulkStatusClick}>
                                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                    Update Status ({selectedDeductions.length})
                                                </Button>
                                                <Button variant="info" size="sm" onClick={handleBulkMandatoryClick}>
                                                    <IconifyIcon icon="solar:shield-check-broken" className="me-1" />
                                                    Update Mandatory ({selectedDeductions.length})
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={2}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search deductions..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={companyFilter}
                                            onChange={(e) => setCompanyFilter(e.target.value)}
                                        >
                                            <option value="">All Companies</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>{company.name}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={1}>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="">Status</option>
                                            <option value="active">Active</option>
                                            <option value="inactive">Inactive</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={calculationTypeFilter}
                                            onChange={(e) => setCalculationTypeFilter(e.target.value)}
                                        >
                                            <option value="">All Types</option>
                                            {calculationTypeChoices.map(choice => (
                                                <option key={choice.value} value={choice.value}>{choice.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Select
                                            value={categoryFilter}
                                            onChange={(e) => setCategoryFilter(e.target.value)}
                                        >
                                            <option value="">All Categories</option>
                                            {categoryChoices.map(choice => (
                                                <option key={choice.value} value={choice.value}>{choice.label}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={1}>
                                        <Form.Select
                                            value={mandatoryFilter}
                                            onChange={(e) => setMandatoryFilter(e.target.value)}
                                        >
                                            <option value="">Mandatory</option>
                                            <option value="mandatory">Yes</option>
                                            <option value="optional">No</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={1}>
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !statusFilter && !calculationTypeFilter && !categoryFilter && !mandatoryFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" />
                                        </Button>
                                    </Col>
                                    <Col md={1}>
                                        <Button
                                            variant="outline-dark"
                                            className="w-100"
                                            onClick={fetchDeductionTypes}
                                        >
                                            <IconifyIcon icon="solar:refresh-circle-broken" />
                                        </Button>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || statusFilter || calculationTypeFilter || categoryFilter || mandatoryFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredDeductions.length} of {deductionTypes.length} deduction types
                                            {searchTerm && <span className="ms-1">• Search: "{searchTerm}"</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companies.find(c => c.id == companyFilter)?.name}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                            {calculationTypeFilter && <span className="ms-1">• Type: {calculationTypeChoices.find(c => c.value === calculationTypeFilter)?.label}</span>}
                                            {categoryFilter && <span className="ms-1">• Category: {categoryChoices.find(c => c.value === categoryFilter)?.label}</span>}
                                            {mandatoryFilter && <span className="ms-1">• Mandatory: {mandatoryFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentDeductions.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:shield-minimalistic-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Deduction Types Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredDeductions.length === 0 && deductionTypes.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by creating deduction types for your companies"
                                            }
                                        </p>
                                        {filteredDeductions.length === 0 && deductionTypes.length > 0 ? (
                                            <Button variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </Button>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <div className="d-flex gap-2 justify-content-center">
                                                        <Button variant="outline-primary" onClick={handleBulkCreateClick}>
                                                            <IconifyIcon icon="solar:list-arrow-up-broken" className="me-1" />
                                                            Bulk Create
                                                        </Button>
                                                        <Button variant="primary" onClick={handleAddClick}>
                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                            Add Type
                                                        </Button>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="table-responsive">
                                        <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={{ width: '30px' }}>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={selectedDeductions.length === currentDeductions.length && currentDeductions.length > 0}
                                                            onChange={(e) => {
                                                                if (e.target.checked) {
                                                                    setSelectedDeductions(currentDeductions.map(d => d.id));
                                                                } else {
                                                                    setSelectedDeductions([]);
                                                                }
                                                            }}
                                                        />
                                                    </th>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Deduction</th>
                                                    <th>Company</th>
                                                    <th>Category</th>
                                                    <th>Type</th>
                                                    <th>Default Amount</th>
                                                    <th>Max Amount</th>
                                                    <th>Properties</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '150px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentDeductions.map((deduction, idx) => (
                                                    <tr key={deduction.id}>
                                                        <td>
                                                            <Form.Check
                                                                type="checkbox"
                                                                checked={selectedDeductions.includes(deduction.id)}
                                                                onChange={(e) => {
                                                                    if (e.target.checked) {
                                                                        setSelectedDeductions([...selectedDeductions, deduction.id]);
                                                                    } else {
                                                                        setSelectedDeductions(selectedDeductions.filter(id => id !== deduction.id));
                                                                    }
                                                                }}
                                                            />
                                                        </td>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div className="avatar-sm bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                    <IconifyIcon icon="solar:shield-minimalistic-broken" className="text-danger fs-18" />
                                                                </div>
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {deduction.deduction_name}
                                                                    </span>
                                                                    <small className="text-muted d-block">
                                                                        Code: {deduction.deduction_code}
                                                                    </small>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                {deduction.company_details?.name}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            {getCategoryBadge(deduction.category)}
                                                        </td>
                                                        <td>
                                                            {getCalculationTypeBadge(deduction.calculation_type)}
                                                        </td>
                                                        <td>
                                                            <div className="fw-medium text-dark">
                                                                {formatAmount(deduction.default_amount, deduction.calculation_type)}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="text-muted">
                                                                {deduction.max_deduction_amount
                                                                    ? formatAmount(deduction.max_deduction_amount, deduction.calculation_type)
                                                                    : '-'
                                                                }
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <button
                                                                    className="btn btn-link p-0 border-0"
                                                                    onClick={() => handleToggleMandatory(deduction)}
                                                                    disabled={!uiPermissions.canUpdate}
                                                                    style={{ textDecoration: 'none' }}
                                                                >
                                                                    {deduction.is_mandatory ? (
                                                                        <Badge bg="danger" className="fs-11">Mandatory</Badge>
                                                                    ) : (
                                                                        <Badge bg="light" className="fs-11 text-dark">Optional</Badge>
                                                                    )}
                                                                </button>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <button
                                                                className="btn btn-link p-0 border-0"
                                                                onClick={() => handleToggleStatus(deduction)}
                                                                disabled={!uiPermissions.canUpdate}
                                                                style={{ textDecoration: 'none' }}
                                                            >
                                                                {getStatusBadge(deduction.is_active)}
                                                            </button>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Button
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Type"
                                                                    onClick={() => handleViewClick(deduction)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="align-middle fs-16" />
                                                                </Button>
                                                                {uiPermissions.canUpdate && (
                                                                    <Button
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Type"
                                                                        onClick={() => handleEditClick(deduction)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <Button
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Type"
                                                                        onClick={() => handleDeleteClick(deduction)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </CardBody>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <CardFooter>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <div className="text-muted">
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredDeductions.length)} of {filteredDeductions.length} types
                                        </div>
                                        <nav aria-label="Page navigation">
                                            <ul className="pagination justify-content-end mb-0">
                                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                    <Button
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage - 1)}
                                                        disabled={currentPage === 1}
                                                    >
                                                        Previous
                                                    </Button>
                                                </li>

                                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                                    let pageNum;
                                                    if (totalPages <= 5) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage <= 3) {
                                                        pageNum = i + 1;
                                                    } else if (currentPage >= totalPages - 2) {
                                                        pageNum = totalPages - 4 + i;
                                                    } else {
                                                        pageNum = currentPage - 2 + i;
                                                    }

                                                    return (
                                                        <li key={pageNum} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
                                                            <Button
                                                                className="page-link"
                                                                variant="link"
                                                                onClick={() => setCurrentPage(pageNum)}
                                                            >
                                                                {pageNum}
                                                            </Button>
                                                        </li>
                                                    );
                                                })}

                                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                    <Button
                                                        className="page-link"
                                                        variant="link"
                                                        onClick={() => setCurrentPage(currentPage + 1)}
                                                        disabled={currentPage === totalPages}
                                                    >
                                                        Next
                                                    </Button>
                                                </li>
                                            </ul>
                                        </nav>
                                    </div>
                                </CardFooter>
                            )}
                        </Card>
                    </Col>
                </Row>

                {/* View Deduction Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Deduction Type Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedDeduction && (
                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Deduction Name</label>
                                        <p className="text-muted mb-0">{selectedDeduction.deduction_name}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Deduction Code</label>
                                        <p className="text-muted mb-0">{selectedDeduction.deduction_code}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Company</label>
                                        <p className="text-muted mb-0">{selectedDeduction.company_details?.name}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Category</label>
                                        <div>{getCategoryBadge(selectedDeduction.category)}</div>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Calculation Type</label>
                                        <div>{getCalculationTypeBadge(selectedDeduction.calculation_type)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Default Amount</label>
                                        <p className="text-muted mb-0">
                                            {formatAmount(selectedDeduction.default_amount, selectedDeduction.calculation_type)}
                                        </p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Maximum Amount</label>
                                        <p className="text-muted mb-0">
                                            {selectedDeduction.max_deduction_amount
                                                ? formatAmount(selectedDeduction.max_deduction_amount, selectedDeduction.calculation_type)
                                                : 'No limit'
                                            }
                                        </p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Properties</label>
                                        <div className="d-flex gap-2">
                                            {selectedDeduction.is_mandatory ? (
                                                <Badge bg="danger" className="fs-12">Mandatory</Badge>
                                            ) : (
                                                <Badge bg="light" className="fs-12 text-dark">Optional</Badge>
                                            )}
                                        </div>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Status</label>
                                        <div>{getStatusBadge(selectedDeduction.is_active)}</div>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Created Date</label>
                                        <p className="text-muted mb-0">{new Date(selectedDeduction.created_at).toLocaleDateString()}</p>
                                    </div>
                                </Col>
                                {selectedDeduction.description && (
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Description</label>
                                            <p className="text-muted mb-0">{selectedDeduction.description}</p>
                                        </div>
                                    </Col>
                                )}
                            </Row>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </Button>
                        {uiPermissions.canUpdate && (
                            <Button
                                variant="primary"
                                onClick={() => {
                                    setShowViewModal(false);
                                    handleEditClick(selectedDeduction);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Type
                            </Button>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Add Deduction Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Deduction Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="company"
                                        value={formData.company}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.company}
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
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Deduction Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="deduction_name"
                                        value={formData.deduction_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., Income Tax"
                                        isInvalid={!!formErrors.deduction_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.deduction_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Deduction Code <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="deduction_code"
                                        value={formData.deduction_code}
                                        onChange={handleInputChange}
                                        placeholder="e.g., TAX01"
                                        isInvalid={!!formErrors.deduction_code}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.deduction_code}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Category</Form.Label>
                                    <Form.Select
                                        name="category"
                                        value={formData.category}
                                        onChange={handleInputChange}
                                    >
                                        {categoryChoices.map(choice => (
                                            <option key={choice.value} value={choice.value}>
                                                {choice.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Calculation Type</Form.Label>
                                    <Form.Select
                                        name="calculation_type"
                                        value={formData.calculation_type}
                                        onChange={handleInputChange}
                                    >
                                        {calculationTypeChoices.map(choice => (
                                            <option key={choice.value} value={choice.value}>
                                                {choice.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        Default Amount <span className="text-danger">*</span>
                                        {formData.calculation_type === 'PERCENTAGE' && <span className="text-muted"> (%)</span>}
                                    </Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="default_amount"
                                        value={formData.default_amount}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        max={formData.calculation_type === 'PERCENTAGE' ? "100" : undefined}
                                        isInvalid={!!formErrors.default_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.default_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        Maximum Deduction Amount
                                        {formData.calculation_type === 'PERCENTAGE' && <span className="text-muted"> (%)</span>}
                                    </Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="max_deduction_amount"
                                        value={formData.max_deduction_amount}
                                        onChange={handleInputChange}
                                        placeholder="Optional"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.max_deduction_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.max_deduction_amount}
                                    </Form.Control.Feedback>
                                    <Form.Text className="text-muted">
                                        Leave blank for no limit
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Properties</Form.Label>
                                    <div className="d-flex flex-column gap-2">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_mandatory"
                                            checked={formData.is_mandatory}
                                            onChange={handleInputChange}
                                            label="Mandatory"
                                        />
                                        <Form.Check
                                            type="checkbox"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                            label="Active"
                                        />
                                    </div>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Description</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="description"
                                        value={formData.description}
                                        onChange={handleInputChange}
                                        placeholder="Optional description..."
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowAddModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleAddSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Type
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Edit Deduction Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Deduction Type
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={selectedDeduction?.company_details?.name || ''}
                                        disabled
                                        className="bg-light"
                                    />
                                    <Form.Text className="text-muted">
                                        Company cannot be changed after creation
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Deduction Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="deduction_name"
                                        value={formData.deduction_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., Income Tax"
                                        isInvalid={!!formErrors.deduction_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.deduction_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Deduction Code <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="deduction_code"
                                        value={formData.deduction_code}
                                        onChange={handleInputChange}
                                        placeholder="e.g., TAX01"
                                        isInvalid={!!formErrors.deduction_code}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.deduction_code}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Category</Form.Label>
                                    <Form.Select
                                        name="category"
                                        value={formData.category}
                                        onChange={handleInputChange}
                                    >
                                        {categoryChoices.map(choice => (
                                            <option key={choice.value} value={choice.value}>
                                                {choice.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Calculation Type</Form.Label>
                                    <Form.Select
                                        name="calculation_type"
                                        value={formData.calculation_type}
                                        onChange={handleInputChange}
                                    >
                                        {calculationTypeChoices.map(choice => (
                                            <option key={choice.value} value={choice.value}>
                                                {choice.label}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        Default Amount <span className="text-danger">*</span>
                                        {formData.calculation_type === 'PERCENTAGE' && <span className="text-muted"> (%)</span>}
                                    </Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="default_amount"
                                        value={formData.default_amount}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        max={formData.calculation_type === 'PERCENTAGE' ? "100" : undefined}
                                        isInvalid={!!formErrors.default_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.default_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        Maximum Deduction Amount
                                        {formData.calculation_type === 'PERCENTAGE' && <span className="text-muted"> (%)</span>}
                                    </Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="max_deduction_amount"
                                        value={formData.max_deduction_amount}
                                        onChange={handleInputChange}
                                        placeholder="Optional"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.max_deduction_amount}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.max_deduction_amount}
                                    </Form.Control.Feedback>
                                    <Form.Text className="text-muted">
                                        Leave blank for no limit
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Properties</Form.Label>
                                    <div className="d-flex flex-column gap-2">
                                        <Form.Check
                                            type="checkbox"
                                            name="is_mandatory"
                                            checked={formData.is_mandatory}
                                            onChange={handleInputChange}
                                            label="Mandatory"
                                        />
                                        <Form.Check
                                            type="checkbox"
                                            name="is_active"
                                            checked={formData.is_active}
                                            onChange={handleInputChange}
                                            label="Active"
                                        />
                                    </div>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Description</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="description"
                                        value={formData.description}
                                        onChange={handleInputChange}
                                        placeholder="Optional description..."
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleEditSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Type
                                </>
                            )}
                        </Button>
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
                        {selectedDeduction && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this deduction type? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:shield-minimalistic-broken" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedDeduction.deduction_name}</h6>
                                            <p className="text-muted mb-0">
                                                {selectedDeduction.company_details?.name} • {selectedDeduction.deduction_code}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="alert alert-warning mt-3 mb-0">
                                    <small>
                                        <strong>Warning:</strong> Deleting this deduction type may affect related salary structures and employees.
                                    </small>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleDeleteConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Delete Type
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Create Modal */}
                <Modal show={showBulkCreateModal} onHide={() => setShowBulkCreateModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:list-arrow-up-broken" className="me-2" />
                            Bulk Create Deduction Types
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        <div className="mb-3">
                            <Form.Group>
                                <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    value={bulkFormData[0]?.company || ''}
                                    onChange={(e) => {
                                        const company = e.target.value;
                                        setBulkFormData(prev => prev.map(item => ({ ...item, company })));
                                    }}
                                >
                                    <option value="">Select Company</option>
                                    {companies.map(company => (
                                        <option key={company.id} value={company.id}>
                                            {company.name}
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </div>

                        <div className="table-responsive">
                            <table className="table table-bordered">
                                <thead>
                                    <tr>
                                        <th style={{ width: '150px' }}>Name <span className="text-danger">*</span></th>
                                        <th style={{ width: '100px' }}>Code <span className="text-danger">*</span></th>
                                        <th style={{ width: '120px' }}>Category</th>
                                        <th style={{ width: '100px' }}>Type</th>
                                        <th style={{ width: '80px' }}>Amount <span className="text-danger">*</span></th>
                                        <th style={{ width: '80px' }}>Max Amount</th>
                                        <th style={{ width: '80px' }}>Mandatory</th>
                                        <th style={{ width: '120px' }}>Description</th>
                                        <th style={{ width: '50px' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {bulkFormData.map((item, index) => (
                                        <tr key={index}>
                                            <td>
                                                <Form.Control
                                                    type="text"
                                                    size="sm"
                                                    value={item.deduction_name}
                                                    onChange={(e) => handleBulkInputChange(index, 'deduction_name', e.target.value)}
                                                    placeholder="Deduction name"
                                                />
                                            </td>
                                            <td>
                                                <Form.Control
                                                    type="text"
                                                    size="sm"
                                                    value={item.deduction_code}
                                                    onChange={(e) => handleBulkInputChange(index, 'deduction_code', e.target.value)}
                                                    placeholder="Code"
                                                />
                                            </td>
                                            <td>
                                                <Form.Select
                                                    size="sm"
                                                    value={item.category}
                                                    onChange={(e) => handleBulkInputChange(index, 'category', e.target.value)}
                                                >
                                                    {categoryChoices.map(choice => (
                                                        <option key={choice.value} value={choice.value}>
                                                            {choice.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </td>
                                            <td>
                                                <Form.Select
                                                    size="sm"
                                                    value={item.calculation_type}
                                                    onChange={(e) => handleBulkInputChange(index, 'calculation_type', e.target.value)}
                                                >
                                                    {calculationTypeChoices.map(choice => (
                                                        <option key={choice.value} value={choice.value}>
                                                            {choice.label}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </td>
                                            <td>
                                                <Form.Control
                                                    type="number"
                                                    size="sm"
                                                    value={item.default_amount}
                                                    onChange={(e) => handleBulkInputChange(index, 'default_amount', e.target.value)}
                                                    placeholder="0.00"
                                                    step="0.01"
                                                    min="0"
                                                />
                                            </td>
                                            <td>
                                                <Form.Control
                                                    type="number"
                                                    size="sm"
                                                    value={item.max_deduction_amount}
                                                    onChange={(e) => handleBulkInputChange(index, 'max_deduction_amount', e.target.value)}
                                                    placeholder="Optional"
                                                    step="0.01"
                                                    min="0"
                                                />
                                            </td>
                                            <td>
                                                <Form.Check
                                                    type="checkbox"
                                                    checked={item.is_mandatory}
                                                    onChange={(e) => handleBulkInputChange(index, 'is_mandatory', e.target.checked)}
                                                />
                                            </td>
                                            <td>
                                                <Form.Control
                                                    type="text"
                                                    size="sm"
                                                    value={item.description}
                                                    onChange={(e) => handleBulkInputChange(index, 'description', e.target.value)}
                                                    placeholder="Description"
                                                />
                                            </td>
                                            <td>
                                                <Button
                                                    variant="danger"
                                                    size="sm"
                                                    onClick={() => removeBulkRow(index)}
                                                    disabled={bulkFormData.length === 1}
                                                >
                                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <Button variant="outline-primary" onClick={addBulkRow}>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                            Add Row
                        </Button>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowBulkCreateModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleBulkCreateSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Types
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Status Update Modal */}
                <Modal show={showBulkStatusModal} onHide={() => setShowBulkStatusModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:refresh-broken" className="me-2" />
                            Bulk Status Update
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Selected Types</label>
                            <div className="bg-light p-3 rounded">
                                <p className="mb-0 text-muted">{selectedDeductions.length} deduction types selected</p>
                            </div>
                        </div>

                        <Form.Group className="mb-3">
                            <Form.Label>New Status</Form.Label>
                            <Form.Check
                                type="radio"
                                label="Active"
                                name="status"
                                checked={bulkStatusData.is_active === true}
                                onChange={() => setBulkStatusData({ ...bulkStatusData, is_active: true })}
                            />
                            <Form.Check
                                type="radio"
                                label="Inactive"
                                name="status"
                                checked={bulkStatusData.is_active === false}
                                onChange={() => setBulkStatusData({ ...bulkStatusData, is_active: false })}
                            />
                        </Form.Group>

                        <div className="alert alert-warning">
                            <small>
                                <strong>Warning:</strong> This will update the status of all selected deduction types.
                            </small>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowBulkStatusModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="warning"
                            onClick={handleBulkStatusSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                    Update Status
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Mandatory Update Modal */}
                <Modal show={showBulkMandatoryModal} onHide={() => setShowBulkMandatoryModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
                            Bulk Mandatory Update
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Selected Types</label>
                            <div className="bg-light p-3 rounded">
                                <p className="mb-0 text-muted">{selectedDeductions.length} deduction types selected</p>
                            </div>
                        </div>

                        <Form.Group className="mb-3">
                            <Form.Label>Mandatory Status</Form.Label>
                            <Form.Check
                                type="radio"
                                label="Mandatory"
                                name="mandatory"
                                checked={bulkMandatoryData.is_mandatory === true}
                                onChange={() => setBulkMandatoryData({ ...bulkMandatoryData, is_mandatory: true })}
                            />
                            <Form.Check
                                type="radio"
                                label="Optional"
                                name="mandatory"
                                checked={bulkMandatoryData.is_mandatory === false}
                                onChange={() => setBulkMandatoryData({ ...bulkMandatoryData, is_mandatory: false })}
                            />
                        </Form.Group>

                        <div className="alert alert-warning">
                            <small>
                                <strong>Warning:</strong> This will update the mandatory status of all selected deduction types.
                            </small>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowBulkMandatoryModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            variant="info"
                            onClick={handleBulkMandatorySubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:shield-check-broken" className="me-1" />
                                    Update Mandatory
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Modal>

                {/* Custom Styles */}
                <style jsx>{`
                    .hover-shadow:hover {
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                        transform: translateY(-1px);
                        transition: all 0.2s ease;
                    }

                    .transition {
                        transition: all 0.2s ease;
                    }

                    .cursor-pointer {
                        cursor: pointer;
                    }

                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }

                    .avatar-xs {
                        width: 24px;
                        height: 24px;
                        font-size: 0.75rem;
                    }

                    .avatar-sm {
                        width: 32px;
                        height: 32px;
                        font-size: 0.875rem;
                    }

                    .avatar-md {
                        width: 48px;
                        height: 48px;
                        font-size: 1.25rem;
                    }

                    .avatar-lg {
                        width: 64px;
                        height: 64px;
                        font-size: 1.5rem;
                    }

                    .fs-11 {
                        font-size: 0.6875rem;
                    }

                    .fs-12 {
                        font-size: 0.75rem;
                    }

                    .fs-14 {
                        font-size: 0.875rem;
                    }

                    .fs-15 {
                        font-size: 0.9375rem;
                    }

                    .fs-16 {
                        font-size: 1rem;
                    }

                    .fs-18 {
                        font-size: 1.125rem;
                    }

                    .fs-24 {
                        font-size: 1.5rem;
                    }

                    .fs-48 {
                        font-size: 3rem;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default DeductionTypeManagementPage;