'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'

// Checking workflow
import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardBody, CardFooter, CardHeader, Col, Row, Form, InputGroup, Alert, Badge, Table, Spinner, Modal, Dropdown } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import useTabState from '@/hooks/useTabState';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import Select from 'react-select';

const HRSalaryAppraisalPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS - Updated with new permissions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('hr-salary-appraisal', [
        'view',
        'approve',
        'delete',
        'create',
        'update',
        'export',
        'excel_export',
        'view_salary_requests',
        'view_salary_appraisals'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canApprove: hasPermission('approve'),
        canDelete: hasPermission('delete'),
        canExport: hasPermission('export'),
        canExportExcel: hasPermission('excel_export'),
        canViewSalaryRequests: hasPermission('view_salary_requests'),
        canViewSalaryAppraisals: hasPermission('view_salary_appraisals'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['approve', 'reject', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // Single View Mode
    const router = useRouter();
    const searchParams = useSearchParams();
    const [singleViewMode, setSingleViewMode] = useState(false);
    const [singleApprovalId, setSingleApprovalId] = useState(null);
    const [singleApprovalData, setSingleApprovalData] = useState(null);
    const [notFound, setNotFound] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const [selectedCompany, setSelectedCompany] = useState('');
    const [reportFilters, setReportFilters] = useState({
        location: '',
        department: '',
        employee_id: '',
        start_date: '',
        end_date: '',
        fiscal_year: ''
    });
    const [companies, setCompanies] = useState([]);

    // Tab Management
    const [activeTab, setActiveTab] = useTabState('tab', 'requests'); // 'requests' or 'appraisals'

    // State Management
    const [allRequests, setAllRequests] = useState([]);
    const [allAppraisals, setAllAppraisals] = useState([]);
    const [filteredData, setFilteredData] = useState([]);
    const [selectedItem, setSelectedItem] = useState(null);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Filter States
    const [selectedStatus, setSelectedStatus] = useState('');
    const [selectedAppraisalType, setSelectedAppraisalType] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal States
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showAppraisalApprovalModal, setShowAppraisalApprovalModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [showCreateAppraisalModal, setShowCreateAppraisalModal] = useState(false);
    const [showEditAppraisalModal, setShowEditAppraisalModal] = useState(false);
    const [editingAppraisal, setEditingAppraisal] = useState(null);

    // HR Approval Fields
    const [effectiveFrom, setEffectiveFrom] = useState('');
    const [effectiveTo, setEffectiveTo] = useState('');
    const [excludeAutoApproval, setExcludeAutoApproval] = useState(false);

    // Alert State
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });
    const [modalError, setModalError] = useState('');

    // Form fields for create/edit appraisal
    const [appraisalForm, setAppraisalForm] = useState({
        employee_id: '',
        company_id: '',
        appraisal_type: 'increment',
        change_by: '',
        final_salary: '',
        effective_from: '',
        effective_to: '',
        final_designation_id: '',
        final_department_id: '',
        final_location_id: '',
        final_salary_structure_id: '',
        exclude: false
    });

    // Additional data for form dropdowns
    const [employees, setEmployees] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [locations, setLocations] = useState([]);
    const [salaryStructures, setSalaryStructures] = useState([]);

    // Selected employee details
    const [selectedEmployeeDetails, setSelectedEmployeeDetails] = useState(null);
    const [loadingEmployeeDetails, setLoadingEmployeeDetails] = useState(false);

    // Status options
    const statusOptions = useMemo(() => {
        if (activeTab === 'requests') {
            return [
                { value: '', label: 'All Status' },
                { value: 'Pending', label: 'Pending' },
                { value: 'Approved', label: 'Approved' },
                { value: 'Rejected', label: 'Rejected' }
            ];
        } else {
            return [
                { value: '', label: 'All Status' },
                { value: 'Pending', label: 'Pending' },
                { value: 'Applied', label: 'Applied' }
            ];
        }
    }, [activeTab]);

    const appraisalTypeOptions = [
        { value: '', label: 'All Types' },
        { value: 'increment', label: 'Increment' },
        { value: 'decrement', label: 'Decrement' }
    ];

    // Helper Functions
    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    }, []);

    const formatCurrency = (amount) => {
        if (!amount) return '0.00';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const getStatusBadge = (status) => {
        const statusMap = {
            'Pending': 'warning',
            'Approved': 'success',
            'Rejected': 'danger',
            'Cancelled': 'secondary'
        };
        return statusMap[status] || 'secondary';
    };

    const getAppraisalTypeBadge = (type) => {
        return type === 'increment' ? 'success' : 'danger';
    };

    // Helper function to check if appraisal was created by HR (not auto-created)
    const isCreatedByHR = (appraisal) => {
        // If auto_created is false, it means HR created it manually
        return !appraisal.auto_created;
    };

    // API Functions
    const fetchUtilsData = useCallback(async () => {
        try {
            const url = `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/fetch-utils/`;

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setCompanies(data.companies || []);
                setLocations(data.locations || []);
                setDepartments(data.departments || []);
                setDesignations(data.designations || []);
                setEmployees(data.employees || []);
                setSalaryStructures(data.salary_structure_data || []);
            }
        } catch (error) {
            console.error('Error fetching utils data:', error);
            showAlert('Failed to load utility data', 'warning');
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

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
                setCompanies(data);
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all`, {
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
            console.error('Error fetching employees:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchDesignations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-designation/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setDesignations(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching designations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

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
            console.error('Error fetching departments:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchLocations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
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
            console.error('Error fetching locations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchSalaryStructures = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/fetch-all/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setSalaryStructures(Array.isArray(data) ? data : []);
            }
        } catch (error) {
            console.error('Error fetching salary structures:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchEmployeeDetails = useCallback(async (employeeId) => {
        if (!employeeId) {
            setSelectedEmployeeDetails(null);
            return;
        }

        try {
            setLoadingEmployeeDetails(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${employeeId}/fetch-employees/`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const employeeData = await response.json();

                // Fetch employee salary structure
                const salaryResponse = await fetch(
                    `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/fetch-current-salary-structure/?employee_id=${employeeId}`,
                    {
                        headers: {
                            'Authorization': `Bearer ${API_TOKEN}`,
                            'Content-Type': 'application/json',
                        },
                    }
                );

                let salaryData = null;
                if (salaryResponse.ok) {
                    const salaryResult = await salaryResponse.json();
                    salaryData = Array.isArray(salaryResult) && salaryResult.length > 0
                        ? salaryResult[0]
                        : salaryResult;
                }

                setSelectedEmployeeDetails({
                    ...employeeData,
                    salaryInfo: salaryData
                });
            } else {
                throw new Error('Failed to fetch employee details');
            }
        } catch (error) {
            console.error('Error fetching employee details:', error);
            showAlert('Failed to fetch employee details', 'danger');
        } finally {
            setLoadingEmployeeDetails(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchAllRequests = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/get-salary-increment-request/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAllRequests(Array.isArray(data) ? data : []);
            } else {
                throw new Error('Failed to fetch requests');
            }
        } catch (error) {
            console.error('Error fetching requests:', error);
            showAlert('Failed to fetch salary requests', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchAllAppraisals = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/get-appraisals/`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAllAppraisals(Array.isArray(data.results) ? data.results : []);
            } else {
                throw new Error('Failed to fetch appraisals');
            }
        } catch (error) {
            console.error('Error fetching appraisals:', error);
            showAlert('Failed to fetch salary appraisals', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchSingleApproval = useCallback(async (id) => {
        try {
            setLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/get-salary-increment-request/?salary_request_id=${id}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setSingleApprovalData(data);
                setNotFound(false);
            } else if (response.status === 404) {
                setNotFound(true);
            }
        } catch (error) {
            console.error('Error fetching single approval:', error);
            setNotFound(true);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    // Recompute change_by when employee details load (e.g., async load in edit mode)
    useEffect(() => {
        if (selectedEmployeeDetails && appraisalForm.final_salary) {
            const computed = computeChangeBy(
                appraisalForm.final_salary,
                selectedEmployeeDetails.salaryInfo?.custom_base_salary
            );
            if (computed) {
                setAppraisalForm(prev => ({ ...prev, change_by: computed }));
            }
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedEmployeeDetails]);

    // Fetch data on mount and tab change
    useEffect(() => {
        if (activeTab === 'requests') {
            fetchAllRequests();
        } else {
            fetchAllAppraisals();
        }
        fetchUtilsData();
    }, [activeTab, fetchAllRequests, fetchAllAppraisals, fetchUtilsData]);

    // Check for single view mode
    useEffect(() => {
        const salaryRequestId = searchParams.get('salary_request_id');
        if (salaryRequestId) {
            setSingleViewMode(true);
            setSingleApprovalId(salaryRequestId);
            fetchSingleApproval(salaryRequestId);
        }
    }, [searchParams, setSingleApprovalId, fetchSingleApproval]);


    // Filter data
    useEffect(() => {
        const dataSource = activeTab === 'requests' ? allRequests : allAppraisals;

        let filtered = dataSource.filter(item => {
            // Handle search
            let matchesSearch = true;
            if (searchTerm) {
                if (activeTab === 'requests') {
                    const employeeId = typeof item.employee === 'string'
                        ? item.employee
                        : item.employee?.id || '';
                    matchesSearch =
                        item.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        employeeId.toLowerCase().includes(searchTerm.toLowerCase());
                } else {
                    matchesSearch =
                        item.employee?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        item.employee?.id?.toLowerCase().includes(searchTerm.toLowerCase());
                }
            }

            // Handle status
            const matchesStatus = !selectedStatus ||
                (activeTab === 'requests'
                    ? item.status === selectedStatus
                    : (selectedStatus === 'Applied' ? item.is_applied : !item.is_applied));

            // Handle appraisal type
            const matchesType = activeTab === 'appraisals'
                ? (!selectedAppraisalType || item.appraisal_type === selectedAppraisalType)
                : true;

            return matchesSearch && matchesStatus && matchesType;
        });

        setFilteredData(filtered);
        setCurrentPage(1);
    }, [searchTerm, selectedStatus, selectedAppraisalType, allRequests, allAppraisals, activeTab]);

    // Pagination
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    // Modal Handlers
    const openApprovalModal = (request) => {
        setSelectedItem(request);
        setEffectiveFrom('');
        setEffectiveTo('');
        setExcludeAutoApproval(false);
        setModalError('');
        setShowApprovalModal(true);
    };

    const openAppraisalApprovalModal = (appraisal) => {
        setSelectedItem(appraisal);
        setEffectiveFrom(appraisal.effective_from || '');
        setEffectiveTo(appraisal.effective_to || '');
        setModalError('');
        setShowAppraisalApprovalModal(true);
    };

    const openDeleteModal = (appraisal) => {
        setSelectedItem(appraisal);
        setShowDeleteModal(true);
    };

    const handleShowDetails = (item) => {
        setSelectedItem(item);
        setShowDetailsModal(true);
    };

    // Open Create Modal
    const openCreateAppraisalModal = () => {
        setAppraisalForm({
            employee_id: '',
            company_id: companies.length > 0 ? companies[0].id : '',
            appraisal_type: 'increment',
            change_by: '',
            final_salary: '',
            effective_from: '',
            effective_to: '',
            final_designation_id: '',
            final_department_id: '',
            final_location_id: '',
            final_salary_structure_id: '',
            exclude: false
        });
        setSelectedEmployeeDetails(null);
        setModalError('');
        setShowCreateAppraisalModal(true);
    };

    // Open Edit Modal
    const openEditAppraisalModal = (appraisal) => {
        setEditingAppraisal(appraisal);
        setAppraisalForm({
            employee_id: appraisal.employee?.id || '',
            company_id: appraisal.company?.id || '',
            appraisal_type: appraisal.appraisal_type || 'increment',
            change_by: appraisal.change_by?.replace('%', '') || '',
            final_salary: appraisal.final_salary?.toString() || '',
            effective_from: appraisal.effective_from || '',
            effective_to: appraisal.effective_to || '',
            final_designation_id: appraisal.final_designation?.id || '',
            final_department_id: appraisal.final_department?.id || '',
            final_location_id: appraisal.final_working_location?.id || '',
            final_salary_structure_id: appraisal.final_salary_structure?.id || '',
            exclude: false
        });
        // Fetch employee details for edit mode
        if (appraisal.employee?.id) {
            fetchEmployeeDetails(appraisal.employee.id);
        }
        setModalError('');
        setShowEditAppraisalModal(true);
    };

    // Compute change_by percentage from final salary (full precision for accuracy)
    const computeChangeBy = (finalSalary, currentSalary) => {
        const fs = parseFloat(finalSalary);
        const cs = parseFloat(currentSalary);
        if (!fs || !cs) return '';
        return (Math.abs((fs - cs) / cs) * 100).toString();
    };

    // Handle form input changes
    const handleAppraisalFormChange = (field, value) => {
        const updates = { [field]: value };

        if (field === 'final_salary' || field === 'appraisal_type') {
            const currentSalary = selectedEmployeeDetails?.salaryInfo?.custom_base_salary;
            const finalSalary = field === 'final_salary' ? value : appraisalForm.final_salary;
            updates.change_by = computeChangeBy(finalSalary, currentSalary);
        }

        setAppraisalForm(prev => ({ ...prev, ...updates }));

        if (field === 'employee_id') {
            fetchEmployeeDetails(value);
        }
    };

    // Approve Request
    const handleApproveRequest = async () => {
        if (!effectiveFrom) {
            setModalError('Effective From date is required');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${selectedItem.id}/approve/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        approve: true,
                        effective_from: effectiveFrom,
                        effective_to: effectiveTo || null,
                        exclude: excludeAutoApproval
                    }),
                }
            );

            if (response.ok) {
                const data = await response.json();
                showAlert(data.success || 'Request approved successfully', 'success');
                setShowApprovalModal(false);
                fetchAllRequests();
            } else {
                const errorData = await response.json();
                setModalError(errorData.error || 'Failed to approve request');
            }
        } catch (error) {
            console.error('Error approving request:', error);
            setModalError('An error occurred while approving the request');
        } finally {
            setSubmitting(false);
        }
    };

    // Approve Appraisal
    const handleApproveAppraisal = async () => {
        if (!effectiveFrom) {
            setModalError('Effective From date is required');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${selectedItem.id}/approve/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        approve: true,
                        effective_from: effectiveFrom,
                        effective_to: effectiveTo || null
                    }),
                }
            );

            if (response.ok) {
                const data = await response.json();
                showAlert(data.success || 'Appraisal approved successfully', 'success');
                setShowAppraisalApprovalModal(false);
                fetchAllAppraisals();
            } else {
                const errorData = await response.json();
                setModalError(errorData.error || 'Failed to approve appraisal');
            }
        } catch (error) {
            console.error('Error approving appraisal:', error);
            setModalError('An error occurred while approving the appraisal');
        } finally {
            setSubmitting(false);
        }
    };

    // Create and Approve Appraisal
    const handleCreateAndApproveAppraisal = async () => {
        // Validation
        if (!appraisalForm.employee_id) {
            setModalError('Please select an employee');
            return;
        }
        if (!appraisalForm.final_salary) {
            setModalError('Please enter the final salary');
            return;
        }
        if (!appraisalForm.change_by) {
            setModalError('Could not compute change percentage — ensure the employee has a current salary loaded');
            return;
        }
        if (!appraisalForm.effective_from) {
            setModalError('Please select effective from date');
            return;
        }

        try {
            setSubmitting(true);

            // First create the appraisal
            const createResponse = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/create-appraisal/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(appraisalForm),
                }
            );

            if (!createResponse.ok) {
                const errorData = await createResponse.json();
                setModalError(errorData.error || 'Failed to create appraisal');
                return;
            }

            const createData = await createResponse.json();
            const appraisalId = createData.appraisal_id;

            // Then approve it
            const approveResponse = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${appraisalId}/approve/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        approve: true,
                        effective_from: appraisalForm.effective_from,
                        effective_to: appraisalForm.effective_to || null
                    }),
                }
            );

            if (approveResponse.ok) {
                const approveData = await approveResponse.json();
                showAlert('Appraisal created and approved successfully', 'success');
                setShowCreateAppraisalModal(false);
                fetchAllAppraisals();
            } else {
                const errorData = await approveResponse.json();
                showAlert(`Appraisal created but approval failed: ${errorData.error}`, 'warning');
                setShowCreateAppraisalModal(false);
                fetchAllAppraisals();
            }
        } catch (error) {
            console.error('Error creating and approving appraisal:', error);
            setModalError('An error occurred while processing the appraisal');
        } finally {
            setSubmitting(false);
        }
    };

    // Delete Appraisal
    const handleDeleteAppraisal = async () => {
        try {
            setSubmitting(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${selectedItem.id}/delete-appraisal/`,
                {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            if (response.ok) {
                showAlert('Appraisal deleted successfully', 'success');
                setShowDeleteModal(false);
                fetchAllAppraisals();
            } else {
                const errorData = await response.json();
                showAlert(errorData.error || 'Failed to delete appraisal', 'danger');
            }
        } catch (error) {
            console.error('Error deleting appraisal:', error);
            showAlert('An error occurred while deleting the appraisal', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Create Appraisal
    const handleCreateAppraisal = async () => {
        // Validation
        if (!appraisalForm.employee_id) {
            setModalError('Please select an employee');
            return;
        }
        if (!appraisalForm.final_salary) {
            setModalError('Please enter the final salary');
            return;
        }
        if (!appraisalForm.change_by) {
            setModalError('Could not compute change percentage — ensure the employee has a current salary loaded');
            return;
        }
        if (!appraisalForm.effective_from) {
            setModalError('Please select effective from date');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/create-appraisal/`,
                {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(appraisalForm),
                }
            );

            if (response.ok) {
                const data = await response.json();
                showAlert(data.success || 'Appraisal created successfully', 'success');
                setShowCreateAppraisalModal(false);
                fetchAllAppraisals();
            } else {
                const errorData = await response.json();
                setModalError(errorData.error || 'Failed to create appraisal');
            }
        } catch (error) {
            console.error('Error creating appraisal:', error);
            setModalError('An error occurred while creating the appraisal');
        } finally {
            setSubmitting(false);
        }
    };

    // Update Appraisal
    const handleUpdateAppraisal = async () => {
        if (!editingAppraisal) return;

        try {
            setSubmitting(true);
            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/hr-salary-appraisal/${editingAppraisal.id}/update-appraisal/`,
                {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(appraisalForm),
                }
            );

            if (response.ok) {
                const data = await response.json();
                showAlert(data.success || 'Appraisal updated successfully', 'success');
                setShowEditAppraisalModal(false);
                setEditingAppraisal(null);
                fetchAllAppraisals();
            } else {
                const errorData = await response.json();
                setModalError(errorData.error || 'Failed to update appraisal');
            }
        } catch (error) {
            console.error('Error updating appraisal:', error);
            setModalError('An error occurred while updating the appraisal');
        } finally {
            setSubmitting(false);
        }
    };

    // Generate Report
    const handleGenerateReport = async (format) => {
        if (!selectedCompany) {
            showAlert('Please select a company', 'warning');
            return;
        }

        setModalError('');

        try {
            const endpoint = format === 'pdf'
                ? 'export-pdf'
                : 'export-excel';

            // Build query params
            const params = new URLSearchParams();
            params.append('company_id', selectedCompany);
            
            if (reportFilters.location) params.append('location', reportFilters.location);
            if (reportFilters.department) params.append('department', reportFilters.department);
            if (reportFilters.employee_id) params.append('employee_id', reportFilters.employee_id);
            if (reportFilters.start_date) params.append('start_date', reportFilters.start_date);
            if (reportFilters.end_date) params.append('end_date', reportFilters.end_date);
            if (reportFilters.fiscal_year) params.append('fiscal_year', reportFilters.fiscal_year);

            const response = await fetch(
                `${API_BASE_URL}/api/salary_appraisal/generate-report/${endpoint}/?${params.toString()}`,
                {
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (response.ok) {
                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = `salary_change_report_${selectedCompany}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;

                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/['"]/g, '');
                    }
                }

                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);

                showAlert(`${format.toUpperCase()} report generated successfully`, 'success');
                setShowReportModal(false);
                setSelectedCompany('');
                setReportFilters({
                    location: '',
                    department: '',
                    employee_id: '',
                    start_date: '',
                    end_date: '',
                    fiscal_year: ''
                });
            } else {
                const errorData = await response.json();
                setModalError(errorData.error || 'Failed to generate report');
            }
        } catch (error) {
            console.error('Error generating report:', error);
            setModalError('An error occurred while generating the report');
        }
    };

    // Prepare employee options for react-select
    const employeeOptions = employees.map(emp => ({
        value: emp.employee_id,
        label: `${emp.employee_full_name} (${emp.employee_id})`,
        data: emp
    }));

    return (
        <PageAccessGuard featureName="hr-salary-appraisal" requiredAction="view">
            <>
                <PageTitle title="HR Salary Appraisal" subName="Salary Appraisal" />

                {alert.show && (
                    <Alert variant={alert.type} dismissible onClose={() => setAlert({ show: false, message: '', type: '' })}>
                        {alert.message}
                    </Alert>
                )}

                {/* Single View Mode */}
                {singleViewMode && (
                    <Row className="mb-3">
                        <Col>
                            <Card>
                                <CardBody>
                                    <AppButton
                                        variant="outline-primary"
                                        size="sm"
                                        onClick={() => {
                                            setSingleViewMode(false);
                                            router.push('/hr/salary-appraisal');
                                        }}
                                    >
                                        <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                        Back to List
                                    </AppButton>

                                    {loading ? (
                                        <div className="text-center py-5">
                                            <Spinner animation="border" variant="primary" />
                                            <p className="text-muted mt-2">Loading approval details...</p>
                                        </div>
                                    ) : notFound ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:file-remove-broken" className="fs-48 text-muted mb-2" />
                                            <h5 className="text-muted">Approval Not Found</h5>
                                            <p className="text-muted">The requested salary approval could not be found.</p>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Single View Content */}
                                            <Card className="mt-3">
                                                <CardHeader>
                                                    <h5 className="mb-0">
                                                        <IconifyIcon icon="solar:user-id-broken" className="me-2" />
                                                        {singleApprovalData?.employee_name}
                                                    </h5>
                                                </CardHeader>
                                                <CardBody>
                                                    <Row>
                                                        <Col md={6}>
                                                            <p><strong>Employee ID:</strong> {singleApprovalData?.employee}</p>
                                                            <p><strong>Current Salary:</strong> ৳{formatCurrency(singleApprovalData?.current_salary)}</p>
                                                            <p><strong>Increment %:</strong> {singleApprovalData?.increment_percentage}%</p>
                                                            <p><strong>Final Salary:</strong> ৳{formatCurrency(singleApprovalData?.final_salary)}</p>
                                                        </Col>
                                                        <Col md={6}>
                                                            <p><strong>Status:</strong> <Badge bg={getStatusBadge(singleApprovalData?.status)}>{singleApprovalData?.status}</Badge></p>
                                                            <p><strong>HR Approved:</strong> <Badge bg={singleApprovalData?.hr_approved ? 'success' : 'warning'}>{singleApprovalData?.hr_approved ? 'Yes' : 'No'}</Badge></p>
                                                            <p><strong>Effective From:</strong> {singleApprovalData?.effective_from || 'Not set'}</p>
                                                            <p><strong>Effective To:</strong> {singleApprovalData?.effective_to || 'Not set'}</p>
                                                        </Col>
                                                    </Row>
                                                </CardBody>
                                            </Card>

                                            {/* Actions */}
                                            {uiPermissions.canApprove && singleApprovalData?.status === 'Approved' && !singleApprovalData?.hr_approved && (
                                                <div className="text-center mt-3">
                                                    <AppButton variant="success" size="lg" onClick={() => openApprovalModal(singleApprovalData)}>
                                                        <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                        Approve Request
                                                    </AppButton>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* List View Mode */}
                {!singleViewMode && (
                    <Row>
                        <Col>
                            <Card>
                                <CardHeader>
                                    <Row className="align-items-center">
                                        <Col>
                                            <h5 className="mb-0">
                                                <IconifyIcon icon="solar:case-minimalistic-broken" className="me-2" />
                                                HR Salary Appraisal Management
                                            </h5>
                                        </Col>
                                        <Col xs="auto">
                                            {/* Add Create button for Appraisals tab */}
                                            {activeTab === 'appraisals' && uiPermissions.canCreate && (
                                                <AppButton
                                                    variant="success"
                                                    size="sm"
                                                    className="me-2"
                                                    onClick={openCreateAppraisalModal}
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Create Appraisal
                                                </AppButton>
                                            )}

                                            {/* Tab buttons with permission checks */}
                                            {uiPermissions.canViewSalaryRequests && (
                                                <AppButton
                                                    variant={activeTab === 'requests' ? 'primary' : 'outline-primary'}
                                                    size="sm"
                                                    className="me-2"
                                                    onClick={() => setActiveTab('requests')}
                                                >
                                                    <IconifyIcon icon="solar:document-add-broken" className="me-1" />
                                                    Salary Requests
                                                </AppButton>
                                            )}
                                            {uiPermissions.canViewSalaryAppraisals && (
                                                <AppButton
                                                    variant={activeTab === 'appraisals' ? 'primary' : 'outline-primary'}
                                                    size="sm"
                                                    className="me-2"
                                                    onClick={() => setActiveTab('appraisals')}
                                                >
                                                    <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                                    Salary Appraisals
                                                </AppButton>
                                            )}
                                            {/* Generate Report button */}
                                            {uiPermissions.canExport && (
                                                <AppButton
                                                    variant="info"
                                                    size="sm"
                                                    onClick={() => setShowReportModal(true)}
                                                >
                                                    <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                                    Generate Report
                                                </AppButton>
                                            )}
                                        </Col>
                                    </Row>
                                </CardHeader>
                                <CardBody>
                                    {loading ? (
                                        <div className="text-center py-5">
                                            <Spinner animation="border" variant="primary" />
                                            <p className="text-muted mt-2">Loading data...</p>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Filters */}
                                            <Row className="mb-3">
                                                <Col md={4}>
                                                    <InputGroup size="sm">
                                                        <InputGroup.Text>
                                                            <IconifyIcon icon="solar:magnifer-broken" />
                                                        </InputGroup.Text>
                                                        <Form.Control
                                                            placeholder="Search by employee..."
                                                            value={searchTerm}
                                                            onChange={(e) => setSearchTerm(e.target.value)}
                                                        />
                                                    </InputGroup>
                                                </Col>
                                                <Col md={3}>
                                                    <Form.Select
                                                        size="sm"
                                                        value={selectedStatus}
                                                        onChange={(e) => setSelectedStatus(e.target.value)}
                                                    >
                                                        {statusOptions.map(option => (
                                                            <option key={option.value} value={option.value}>
                                                                {option.label}
                                                            </option>
                                                        ))}
                                                    </Form.Select>
                                                </Col>
                                                {activeTab === 'appraisals' && (
                                                    <Col md={3}>
                                                        <Form.Select
                                                            size="sm"
                                                            value={selectedAppraisalType}
                                                            onChange={(e) => setSelectedAppraisalType(e.target.value)}
                                                        >
                                                            {appraisalTypeOptions.map(option => (
                                                                <option key={option.value} value={option.value}>
                                                                    {option.label}
                                                                </option>
                                                            ))}
                                                        </Form.Select>
                                                    </Col>
                                                )}
                                            </Row>

                                            {/* Salary Requests Table */}
                                            {activeTab === 'requests' && (
                                                <div className="table-responsive">
                                                    <Table hover className="mb-0">
                                                        <thead className="table-light">
                                                            <tr>
                                                                <th>Employee</th>
                                                                <th>Current Salary</th>
                                                                <th>Increment %</th>
                                                                <th>Final Salary</th>
                                                                <th>Status</th>
                                                                <th>HR Approved</th>
                                                                <th>Applied</th>
                                                                <th>Actions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {currentItems.length > 0 ? (
                                                                currentItems.map((request) => (
                                                                    <tr key={request.id}>
                                                                        <td>
                                                                            <div>
                                                                                <strong>{request.employee_name || 'N/A'}</strong>
                                                                                <br />
                                                                                <small className="text-muted">
                                                                                    {typeof request.employee === 'string'
                                                                                        ? request.employee
                                                                                        : request.employee?.id || 'N/A'}
                                                                                </small>
                                                                            </div>
                                                                        </td>
                                                                        <td>৳{formatCurrency(request.current_salary)}</td>
                                                                        <td>
                                                                            <Badge bg="info">{request.increment_percentage}%</Badge>
                                                                        </td>
                                                                        <td>
                                                                            <strong className="text-success">৳{formatCurrency(request.final_salary)}</strong>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={getStatusBadge(request.status)}>
                                                                                {request.status}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={request.hr_approved ? 'success' : 'warning'}>
                                                                                {request.hr_approved ? 'Yes' : 'No'}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={request.is_applied ? 'success' : 'secondary'}>
                                                                                {request.is_applied ? 'Yes' : 'No'}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <div className="d-flex gap-2">
                                                                                <AppButton
                                                                                    variant="info"
                                                                                    size="sm"
                                                                                    onClick={() => handleShowDetails(request)}
                                                                                    title="View Details"
                                                                                >
                                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                                </AppButton>
                                                                                {uiPermissions.canApprove && request.status === 'Approved' && !request.hr_approved && (
                                                                                    <AppButton
                                                                                        variant="success"
                                                                                        size="sm"
                                                                                        onClick={() => openApprovalModal(request)}
                                                                                        title="Approve Request"
                                                                                    >
                                                                                        <IconifyIcon icon="solar:check-circle-broken" />
                                                                                    </AppButton>
                                                                                )}
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                ))
                                                            ) : (
                                                                <tr>
                                                                    <td colSpan="8" className="text-center py-4">
                                                                        <IconifyIcon icon="solar:inbox-broken" className="fs-48 text-muted mb-2" />
                                                                        <p className="text-muted mb-0">No salary requests found</p>
                                                                    </td>
                                                                </tr>
                                                            )}
                                                        </tbody>
                                                    </Table>
                                                </div>
                                            )}

                                            {/* Salary Appraisals Table */}
                                            {activeTab === 'appraisals' && (
                                                <div className="table-responsive">
                                                    <Table hover className="mb-0">
                                                        <thead className="table-light">
                                                            <tr>
                                                                <th>Employee</th>
                                                                <th>Type</th>
                                                                <th>Current Salary</th>
                                                                <th>Change By</th>
                                                                <th>Final Salary</th>
                                                                <th>Effective From</th>
                                                                <th>Applied</th>
                                                                <th>Actions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {currentItems.length > 0 ? (
                                                                currentItems.map((appraisal) => (
                                                                    <tr key={appraisal.id}>
                                                                        <td>
                                                                            <div>
                                                                                <strong>{appraisal.employee?.name || 'N/A'}</strong>
                                                                                <br />
                                                                                <small className="text-muted">
                                                                                    {appraisal.employee?.id || 'N/A'}
                                                                                </small>
                                                                            </div>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={getAppraisalTypeBadge(appraisal.appraisal_type)}>
                                                                                {appraisal.appraisal_type?.toUpperCase()}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>৳{formatCurrency(appraisal.current_salary)}</td>
                                                                        <td>{appraisal.change_by}</td>
                                                                        <td>
                                                                            <strong className="text-success">৳{formatCurrency(appraisal.final_salary)}</strong>
                                                                        </td>
                                                                        <td>{appraisal.effective_from || 'Not set'}</td>
                                                                        <td>
                                                                            <Badge bg={appraisal.is_applied ? 'success' : 'secondary'}>
                                                                                {appraisal.is_applied ? 'Yes' : 'No'}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <div className="d-flex gap-2">
                                                                                <AppButton
                                                                                    variant="info"
                                                                                    size="sm"
                                                                                    onClick={() => handleShowDetails(appraisal)}
                                                                                    title="View Details"
                                                                                >
                                                                                    <IconifyIcon icon="solar:eye-broken" />
                                                                                </AppButton>

                                                                                {/* Edit button - only for non-applied appraisals */}
                                                                                {uiPermissions.canUpdate && !appraisal.is_applied && isCreatedByHR(appraisal) && (
                                                                                    <AppButton
                                                                                        variant="warning"
                                                                                        size="sm"
                                                                                        onClick={() => openEditAppraisalModal(appraisal)}
                                                                                        title="Edit Appraisal"
                                                                                    >
                                                                                        <IconifyIcon icon="solar:pen-broken" />
                                                                                    </AppButton>
                                                                                )}

                                                                                {/* Delete button only shows for HR-created appraisals */}
                                                                                {uiPermissions.canDelete && !appraisal.is_applied && isCreatedByHR(appraisal) && (
                                                                                    <AppButton
                                                                                        variant="danger"
                                                                                        size="sm"
                                                                                        onClick={() => openDeleteModal(appraisal)}
                                                                                        title="Delete Appraisal"
                                                                                    >
                                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                                                                    </AppButton>
                                                                                )}
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                ))
                                                            ) : (
                                                                <tr>
                                                                    <td colSpan="9" className="text-center py-4">
                                                                        <IconifyIcon icon="solar:inbox-broken" className="fs-48 text-muted mb-2" />
                                                                        <p className="text-muted mb-0">No salary appraisals found</p>
                                                                    </td>
                                                                </tr>
                                                            )}
                                                        </tbody>
                                                    </Table>
                                                </div>
                                            )}

                                            {/* Pagination */}
                                            {totalPages > 1 && (
                                                <Row className="mt-3">
                                                    <Col className="d-flex justify-content-between align-items-center">
                                                        <div>
                                                            <small className="text-muted">
                                                                Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredData.length)} of {filteredData.length} entries
                                                            </small>
                                                        </div>
                                                        <div>
                                                            <AppButton
                                                                variant="outline-primary"
                                                                size="sm"
                                                                disabled={currentPage === 1}
                                                                onClick={() => setCurrentPage(currentPage - 1)}
                                                            >
                                                                Previous
                                                            </AppButton>
                                                            <span className="mx-2">
                                                                Page {currentPage} of {totalPages}
                                                            </span>
                                                            <AppButton
                                                                variant="outline-primary"
                                                                size="sm"
                                                                disabled={currentPage === totalPages}
                                                                onClick={() => setCurrentPage(currentPage + 1)}
                                                            >
                                                                Next
                                                            </AppButton>
                                                        </div>
                                                    </Col>
                                                </Row>
                                            )}
                                        </>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Approval Modal for Requests */}
                <Modal show={showApprovalModal} onHide={() => setShowApprovalModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Approve Salary Request
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}

                        <Alert variant="info">
                            <small>
                                <strong>Employee:</strong> {selectedItem?.employee_name || 'N/A'}<br />
                                <strong>Employee ID:</strong> {typeof selectedItem?.employee === 'string'
                                    ? selectedItem?.employee
                                    : selectedItem?.employee?.id || 'N/A'}<br />
                                <strong>Current Salary:</strong> ৳{formatCurrency(selectedItem?.current_salary)}<br />
                                <strong>Increment:</strong> {selectedItem?.increment_percentage}%<br />
                                <strong>Final Salary:</strong> ৳{formatCurrency(selectedItem?.final_salary)}
                            </small>
                        </Alert>

                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                <UniversalDatePicker
                                    type="date"
                                    value={effectiveFrom}
                                    onChange={(e) => setEffectiveFrom(e.target.value)}
                                    required
                                />
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Effective To (Optional)</Form.Label>
                                <UniversalDatePicker
                                    type="date"
                                    value={effectiveTo}
                                    onChange={(e) => setEffectiveTo(e.target.value)}
                                />
                                <Form.Text className="text-muted">
                                    Leave empty for permanent change
                                </Form.Text>
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Check
                                    type="checkbox"
                                    id="exclude-auto-approval"
                                    label="Exclude from automatic future appraisals"
                                    checked={excludeAutoApproval}
                                    onChange={(e) => setExcludeAutoApproval(e.target.checked)}
                                />
                                <Form.Text className="text-muted">
                                    If checked, this employee will be excluded from future automatic salary appraisals
                                </Form.Text>
                            </Form.Group>
                        </Form>

                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowApprovalModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="success"
                            onClick={handleApproveRequest}
                            disabled={submitting || !effectiveFrom}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Approving...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Approve
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Approval Modal for Appraisals */}
                <Modal show={showAppraisalApprovalModal} onHide={() => setShowAppraisalApprovalModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Approve Salary Appraisal
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}

                        <Alert variant="info">
                            <small>
                                <strong>Employee:</strong> {selectedItem?.employee?.name || 'N/A'}<br />
                                <strong>Employee ID:</strong> {selectedItem?.employee?.id || 'N/A'}<br />
                                <strong>Type:</strong> {selectedItem?.appraisal_type?.toUpperCase() || 'N/A'}<br />
                                <strong>Current Salary:</strong> ৳{formatCurrency(selectedItem?.current_salary)}<br />
                                <strong>Change By:</strong> {selectedItem?.change_by || 'N/A'}<br />
                                <strong>Final Salary:</strong> ৳{formatCurrency(selectedItem?.final_salary)}
                            </small>
                        </Alert>

                        <Form>
                            <Form.Group className="mb-3">
                                <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                <UniversalDatePicker
                                    type="date"
                                    value={effectiveFrom}
                                    onChange={(e) => setEffectiveFrom(e.target.value)}
                                    required
                                />
                            </Form.Group>

                            <Form.Group className="mb-3">
                                <Form.Label>Effective To (Optional)</Form.Label>
                                <UniversalDatePicker
                                    type="date"
                                    value={effectiveTo}
                                    onChange={(e) => setEffectiveTo(e.target.value)}
                                />
                                <Form.Text className="text-muted">
                                    Leave empty for permanent change
                                </Form.Text>
                            </Form.Group>
                        </Form>

                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowAppraisalApprovalModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="success"
                            onClick={handleApproveAppraisal}
                            disabled={submitting || !effectiveFrom}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Approving...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Approve
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Delete Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-2" />
                            Delete Salary Appraisal
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Alert variant="warning">
                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                            Are you sure you want to delete this salary appraisal?
                        </Alert>
                        <p className="mb-0">
                            <strong>Employee:</strong> {selectedItem?.employee?.name || 'N/A'}<br />
                            <strong>Employee ID:</strong> {selectedItem?.employee?.id || 'N/A'}<br />
                            <strong>Type:</strong> {selectedItem?.appraisal_type?.toUpperCase() || 'N/A'}<br />
                            <strong>Change:</strong> {selectedItem?.change_by || 'N/A'}
                        </p>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={handleDeleteAppraisal}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="me-1" />
                                    Delete
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Details Modal */}
                <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            {activeTab === 'requests' ? 'Salary Request Details' : 'Salary Appraisal Details'}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedItem && (
                            <>
                                {/* Employee Information */}
                                <Card className="mb-3 border">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:user-id-broken" className="me-2" />
                                            Employee Information
                                        </h6>
                                        <Row>
                                            <Col md={6}>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Name</small>
                                                    <strong>
                                                        {activeTab === 'requests'
                                                            ? (selectedItem.employee_name || 'N/A')
                                                            : (selectedItem.employee?.name || 'N/A')}
                                                    </strong>
                                                </p>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Employee ID</small>
                                                    <strong>
                                                        {activeTab === 'requests'
                                                            ? (typeof selectedItem.employee === 'string'
                                                                ? selectedItem.employee
                                                                : selectedItem.employee?.id || 'N/A')
                                                            : (selectedItem.employee?.id || 'N/A')}
                                                    </strong>
                                                </p>
                                            </Col>
                                            <Col md={6}>
                                                {activeTab === 'appraisals' && (
                                                    <>
                                                        <p className="mb-2">
                                                            <small className="text-muted d-block">Company</small>
                                                            <strong>{selectedItem.company?.name || 'N/A'}</strong>
                                                        </p>
                                                        <p className="mb-2">
                                                            <small className="text-muted d-block">Type</small>
                                                            <Badge bg={getAppraisalTypeBadge(selectedItem.appraisal_type)}>
                                                                {selectedItem.appraisal_type?.toUpperCase()}
                                                            </Badge>
                                                        </p>
                                                    </>
                                                )}
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Salary Information */}
                                <Card className="mb-3 border">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:wallet-money-broken" className="me-2" />
                                            Salary Information
                                        </h6>
                                        <Row>
                                            <Col md={4}>
                                                <div className="text-center bg-light p-3 rounded">
                                                    <small className="text-muted d-block">Current Salary</small>
                                                    <h5 className="mb-0">৳{formatCurrency(selectedItem.current_salary)}</h5>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="text-center bg-light p-3 rounded">
                                                    <small className="text-muted d-block">
                                                        {activeTab === 'requests' ? 'Increment %' : 'Change By'}
                                                    </small>
                                                    <h5 className="mb-0 text-info">
                                                        {activeTab === 'requests'
                                                            ? `${selectedItem.increment_percentage}%`
                                                            : selectedItem.change_by}
                                                    </h5>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div className="text-center bg-light p-3 rounded">
                                                    <small className="text-muted d-block">Final Salary</small>
                                                    <h5 className="mb-0 text-success">৳{formatCurrency(selectedItem.final_salary)}</h5>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>

                                {/* Assignment Details - Only for Appraisals */}
                                {activeTab === 'appraisals' && (
                                    <>
                                        {/* Current Assignment */}
                                        <Card className="mb-3 border">
                                            <CardBody>
                                                <h6 className="mb-3">
                                                    <IconifyIcon icon="solar:case-minimalistic-broken" className="me-2" />
                                                    Current Assignment
                                                </h6>
                                                <Row>
                                                    <Col md={6}>
                                                        <p className="mb-2">
                                                            <small className="text-muted d-block">Location</small>
                                                            <strong>{selectedItem.current_working_location?.name || 'N/A'}</strong>
                                                        </p>
                                                        <p className="mb-2">
                                                            <small className="text-muted d-block">Department</small>
                                                            <strong>{selectedItem.current_department?.name || 'N/A'}</strong>
                                                        </p>
                                                    </Col>
                                                    <Col md={6}>
                                                        <p className="mb-2">
                                                            <small className="text-muted d-block">Designation</small>
                                                            <strong>{selectedItem.current_designation?.title || 'N/A'}</strong>
                                                        </p>
                                                        <p className="mb-2">
                                                            <small className="text-muted d-block">Salary Structure</small>
                                                            <strong>{selectedItem.current_salary_structure?.name || 'N/A'}</strong>
                                                        </p>
                                                    </Col>
                                                </Row>
                                            </CardBody>
                                        </Card>

                                        {/* Final Assignment */}
                                        <Card className="mb-3 border">
                                            <CardBody>
                                                <h6 className="mb-3">
                                                    <IconifyIcon icon="solar:case-check-broken" className="me-2" />
                                                    Final Assignment
                                                </h6>
                                                <Row>
                                                    <Col md={6}>
                                                        <p className="mb-2">
                                                            <small className="text-muted d-block">Location</small>
                                                            <strong>{selectedItem.final_working_location?.name || 'N/A'}</strong>
                                                        </p>
                                                        <p className="mb-2">
                                                            <small className="text-muted d-block">Department</small>
                                                            <strong>{selectedItem.final_department?.name || 'N/A'}</strong>
                                                        </p>
                                                    </Col>
                                                    <Col md={6}>
                                                        <p className="mb-2">
                                                            <small className="text-muted d-block">Designation</small>
                                                            <strong>{selectedItem.final_designation?.title || 'N/A'}</strong>
                                                        </p>
                                                        <p className="mb-2">
                                                            <small className="text-muted d-block">Salary Structure</small>
                                                            <strong>{selectedItem.final_salary_structure?.name || 'N/A'}</strong>
                                                        </p>
                                                    </Col>
                                                </Row>
                                            </CardBody>
                                        </Card>
                                    </>
                                )}

                                {/* Status Information */}
                                <Card className="mb-3 border">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                            Status Information
                                        </h6>
                                        <Row>
                                            <Col md={6}>
                                                {activeTab === 'requests' && (
                                                    <p className="mb-2">
                                                        <small className="text-muted d-block">HR Approved</small>
                                                        <Badge bg={selectedItem.hr_approved ? 'success' : 'warning'}>
                                                            {selectedItem.hr_approved ? 'Yes' : 'No'}
                                                        </Badge>
                                                    </p>
                                                )}
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Applied</small>
                                                    <Badge bg={selectedItem.is_applied ? 'success' : 'secondary'}>
                                                        {selectedItem.is_applied ? 'Yes' : 'No'}
                                                    </Badge>
                                                </p>
                                                {selectedItem.applied_at && (
                                                    <p className="mb-2">
                                                        <small className="text-muted d-block">Applied At</small>
                                                        <strong>{new Date(selectedItem.applied_at).toLocaleString()}</strong>
                                                    </p>
                                                )}
                                            </Col>
                                        </Row>
                                        <Row className="mt-2">
                                            <Col md={6}>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Effective From</small>
                                                    <strong>{selectedItem.effective_from || 'Not set'}</strong>
                                                </p>
                                            </Col>
                                            <Col md={6}>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Effective To</small>
                                                    <strong>{selectedItem.effective_to || 'Not set'}</strong>
                                                </p>
                                            </Col>
                                        </Row>
                                        {activeTab === 'appraisals' && (
                                            <Row className="mt-2">
                                                <Col md={6}>
                                                    <p className="mb-2">
                                                        <small className="text-muted d-block">Created At</small>
                                                        <strong>{new Date(selectedItem.created_at).toLocaleString()}</strong>
                                                    </p>
                                                </Col>
                                                <Col md={6}>
                                                    <p className="mb-2">
                                                        <small className="text-muted d-block">Updated At</small>
                                                        <strong>{new Date(selectedItem.updated_at).toLocaleString()}</strong>
                                                    </p>
                                                </Col>
                                            </Row>
                                        )}
                                    </CardBody>
                                </Card>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDetailsModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Create Appraisal Modal */}
                <Modal show={showCreateAppraisalModal} onHide={() => setShowCreateAppraisalModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create Salary Appraisal
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}

                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={appraisalForm.company_id}
                                            onChange={(e) => handleAppraisalFormChange('company_id', e.target.value)}
                                        >
                                            <option value="">-- Select Company --</option>
                                            {companies.map((company) => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                        <Select
                                            options={employeeOptions}
                                            value={employeeOptions.find(opt => opt.value === appraisalForm.employee_id)}
                                            onChange={(selected) => handleAppraisalFormChange('employee_id', selected?.value || '')}
                                            placeholder="Search and select employee..."
                                            isClearable
                                            isSearchable
                                            className="react-select-container"
                                            classNamePrefix="react-select"
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            {/* Display Employee Current Details */}
                            {loadingEmployeeDetails && (
                                <Alert variant="info">
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Loading employee details...
                                </Alert>
                            )}

                            {selectedEmployeeDetails && !loadingEmployeeDetails && (
                                <Card className="mb-3 bg-light border">
                                    <CardBody>
                                        <h6 className="mb-3">
                                            <IconifyIcon icon="solar:user-check-broken" className="me-2" />
                                            Current Employee Assignment
                                        </h6>
                                        <Row>
                                            <Col md={6}>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Designation</small>
                                                    <strong>{selectedEmployeeDetails.employee_designation_name || 'N/A'}</strong>
                                                </p>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Department</small>
                                                    <strong>{selectedEmployeeDetails.employee_department_name || 'N/A'}</strong>
                                                </p>
                                            </Col>
                                            <Col md={6}>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Location</small>
                                                    <strong>{selectedEmployeeDetails.employee_working_location_name || 'N/A'}</strong>
                                                </p>
                                                <p className="mb-2">
                                                    <small className="text-muted d-block">Current Salary</small>
                                                    <strong className="text-success">
                                                        ৳{formatCurrency(selectedEmployeeDetails.salaryInfo?.custom_base_salary || 0)}
                                                    </strong>
                                                </p>
                                            </Col>
                                        </Row>
                                        <Row>
                                            <Col md={12}>
                                                <p className="mb-0">
                                                    <small className="text-muted d-block">Salary Structure</small>
                                                    <strong>{selectedEmployeeDetails.salaryInfo?.salary_structure?.structure_name || 'N/A'}</strong>
                                                </p>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>
                            )}

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Appraisal Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={appraisalForm.appraisal_type}
                                            onChange={(e) => handleAppraisalFormChange('appraisal_type', e.target.value)}
                                        >
                                            <option value="increment">Increment</option>
                                            <option value="decrement">Decrement</option>
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Final Salary <span className="text-danger">*</span>
                                        </Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text>৳</InputGroup.Text>
                                            <Form.Control
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                placeholder="Enter the new final salary"
                                                value={appraisalForm.final_salary}
                                                onChange={(e) => handleAppraisalFormChange('final_salary', e.target.value)}
                                                required
                                                disabled={!selectedEmployeeDetails}
                                            />
                                        </InputGroup>
                                        {!selectedEmployeeDetails && (
                                            <Form.Text className="text-muted">Select an employee first</Form.Text>
                                        )}
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Change % (auto-calculated)</Form.Label>
                                        <InputGroup>
                                            <Form.Control
                                                type="text"
                                                readOnly
                                                value={appraisalForm.change_by
                                                    ? parseFloat(parseFloat(appraisalForm.change_by).toFixed(7)).toString()
                                                    : ''}
                                                placeholder="—"
                                                className="bg-light"
                                            />
                                            <InputGroup.Text>%</InputGroup.Text>
                                        </InputGroup>
                                        {selectedEmployeeDetails && appraisalForm.final_salary && appraisalForm.change_by && (
                                            <Form.Text className={
                                                parseFloat(appraisalForm.final_salary) > parseFloat(selectedEmployeeDetails.salaryInfo?.custom_base_salary || 0)
                                                    ? 'text-success'
                                                    : 'text-danger'
                                            }>
                                                {parseFloat(appraisalForm.final_salary) > parseFloat(selectedEmployeeDetails.salaryInfo?.custom_base_salary || 0)
                                                    ? `+৳${formatCurrency(parseFloat(appraisalForm.final_salary) - parseFloat(selectedEmployeeDetails.salaryInfo?.custom_base_salary || 0))}`
                                                    : `-৳${formatCurrency(parseFloat(selectedEmployeeDetails.salaryInfo?.custom_base_salary || 0) - parseFloat(appraisalForm.final_salary))}`
                                                }
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            value={appraisalForm.effective_from}
                                            onChange={(e) => handleAppraisalFormChange('effective_from', e.target.value)}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Effective To (Optional)</Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            value={appraisalForm.effective_to}
                                            onChange={(e) => handleAppraisalFormChange('effective_to', e.target.value)}
                                        />
                                        <Form.Text className="text-muted">
                                            Leave empty for permanent change
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <hr className="my-3" />
                            <h6 className="mb-3">
                                <IconifyIcon icon="solar:settings-broken" className="me-2" />
                                Optional Changes (Leave empty to keep current)
                            </h6>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Final Location</Form.Label>
                                        <Form.Select
                                            value={appraisalForm.final_location_id}
                                            onChange={(e) => handleAppraisalFormChange('final_location_id', e.target.value)}
                                        >
                                            <option value="">-- No Change --</option>
                                            {locations.map((location) => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Final Department</Form.Label>
                                        <Form.Select
                                            value={appraisalForm.final_department_id}
                                            onChange={(e) => handleAppraisalFormChange('final_department_id', e.target.value)}
                                            disabled={!appraisalForm.final_location_id}
                                        >
                                            <option value="">-- No Change --</option>
                                            {departments.filter((dept) => dept.location === parseInt(appraisalForm.final_location_id))
                                                .map((department) => (
                                                    <option key={department.id} value={department.id}>
                                                        {department.name}
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Final Designation</Form.Label>
                                        <Form.Select
                                            value={appraisalForm.final_designation_id}
                                            onChange={(e) => handleAppraisalFormChange('final_designation_id', e.target.value)}
                                            disabled={!appraisalForm.final_department_id}
                                        >
                                            <option value="">-- No Change --</option>
                                            {(() => {
                                                    const selectedDept = departments.find(dept => dept.id === parseInt(appraisalForm.final_department_id));
                                                    const companyId = selectedDept?.company;
                                                    return designations.filter(designation => !companyId || designation.company === companyId)
                                                        .map(designation => (
                                                            <option key={designation.id} value={designation.id}>
                                                                {designation.title}
                                                            </option>
                                                        ));
                                                })()}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Final Salary Structure</Form.Label>
                                        <Form.Select
                                            value={appraisalForm.final_salary_structure_id}
                                            onChange={(e) => handleAppraisalFormChange('final_salary_structure_id', e.target.value)}
                                        >
                                            <option value="">-- No Change --</option>
                                            {salaryStructures.map((structure) => (
                                                <option key={structure.id} value={structure.id}>
                                                    {structure.structure_name} (Base Salary: ৳{formatCurrency(structure.base_salary)})
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Check
                                    type="checkbox"
                                    id="exclude-auto-approval-create"
                                    label="Exclude from automatic future appraisals"
                                    checked={appraisalForm.exclude}
                                    onChange={(e) => handleAppraisalFormChange('exclude', e.target.checked)}
                                />
                                <Form.Text className="text-muted">
                                    If checked, this employee will be excluded from future automatic salary appraisals
                                </Form.Text>
                            </Form.Group>

                            <Alert variant="info">
                                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                The appraisal will be automatically applied on the effective date.
                            </Alert>
                        </Form>

                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCreateAppraisalModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleCreateAppraisal}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                    Create Appraisal
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Appraisal Modal */}
                <Modal show={showEditAppraisalModal} onHide={() => setShowEditAppraisalModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-broken" className="me-2" />
                            Edit Salary Appraisal
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}

                        <Alert variant="info">
                            <small>
                                <strong>Employee:</strong> {editingAppraisal?.employee?.name || 'N/A'}<br />
                                <strong>Employee ID:</strong> {editingAppraisal?.employee?.id || 'N/A'}<br />
                            </small>
                        </Alert>

                        {/* Display Employee Current Details */}
                        {loadingEmployeeDetails && (
                            <Alert variant="info">
                                <Spinner animation="border" size="sm" className="me-2" />
                                Loading employee details...
                            </Alert>
                        )}

                        {selectedEmployeeDetails && !loadingEmployeeDetails && (
                            <Card className="mb-3 bg-light border">
                                <CardBody>
                                    <h6 className="mb-3">
                                        <IconifyIcon icon="solar:user-check-broken" className="me-2" />
                                        Current Employee Assignment
                                    </h6>
                                    <Row>
                                        <Col md={6}>
                                            <p className="mb-2">
                                                <small className="text-muted d-block">Designation</small>
                                                <strong>{selectedEmployeeDetails.employee_designation_name || 'N/A'}</strong>
                                            </p>
                                            <p className="mb-2">
                                                <small className="text-muted d-block">Department</small>
                                                <strong>{selectedEmployeeDetails.employee_department_name || 'N/A'}</strong>
                                            </p>
                                        </Col>
                                        <Col md={6}>
                                            <p className="mb-2">
                                                <small className="text-muted d-block">Location</small>
                                                <strong>{selectedEmployeeDetails.employee_working_location_name || 'N/A'}</strong>
                                            </p>
                                            <p className="mb-2">
                                                <small className="text-muted d-block">Current Salary</small>
                                                <strong className="text-success">
                                                    ৳{formatCurrency(selectedEmployeeDetails.salaryInfo?.custom_base_salary || 0)}
                                                </strong>
                                            </p>
                                        </Col>
                                    </Row>
                                    <Row>
                                        <Col md={12}>
                                            <p className="mb-0">
                                                <small className="text-muted d-block">Salary Structure</small>
                                                <strong>{selectedEmployeeDetails.salaryInfo?.salary_structure?.structure_name || 'N/A'}</strong>
                                            </p>
                                        </Col>
                                    </Row>
                                </CardBody>
                            </Card>
                        )}

                        <Form>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Appraisal Type <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={appraisalForm.appraisal_type}
                                            onChange={(e) => handleAppraisalFormChange('appraisal_type', e.target.value)}
                                        >
                                            <option value="increment">Increment</option>
                                            <option value="decrement">Decrement</option>
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>
                                            Final Salary <span className="text-danger">*</span>
                                        </Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text>৳</InputGroup.Text>
                                            <Form.Control
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                placeholder="Enter the new final salary"
                                                value={appraisalForm.final_salary}
                                                onChange={(e) => handleAppraisalFormChange('final_salary', e.target.value)}
                                                required
                                                disabled={!selectedEmployeeDetails}
                                            />
                                        </InputGroup>
                                        {!selectedEmployeeDetails && (
                                            <Form.Text className="text-muted">Select an employee first</Form.Text>
                                        )}
                                    </Form.Group>

                                    <Form.Group className="mb-3">
                                        <Form.Label>Change % (auto-calculated)</Form.Label>
                                        <InputGroup>
                                            <Form.Control
                                                type="text"
                                                readOnly
                                                value={appraisalForm.change_by
                                                    ? parseFloat(parseFloat(appraisalForm.change_by).toFixed(7)).toString()
                                                    : ''}
                                                placeholder="—"
                                                className="bg-light"
                                            />
                                            <InputGroup.Text>%</InputGroup.Text>
                                        </InputGroup>
                                        {selectedEmployeeDetails && appraisalForm.final_salary && appraisalForm.change_by && (
                                            <Form.Text className={
                                                parseFloat(appraisalForm.final_salary) > parseFloat(selectedEmployeeDetails.salaryInfo?.custom_base_salary || 0)
                                                    ? 'text-success'
                                                    : 'text-danger'
                                            }>
                                                {parseFloat(appraisalForm.final_salary) > parseFloat(selectedEmployeeDetails.salaryInfo?.custom_base_salary || 0)
                                                    ? `+৳${formatCurrency(parseFloat(appraisalForm.final_salary) - parseFloat(selectedEmployeeDetails.salaryInfo?.custom_base_salary || 0))}`
                                                    : `-৳${formatCurrency(parseFloat(selectedEmployeeDetails.salaryInfo?.custom_base_salary || 0) - parseFloat(appraisalForm.final_salary))}`
                                                }
                                            </Form.Text>
                                        )}
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Effective From <span className="text-danger">*</span></Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            value={appraisalForm.effective_from}
                                            onChange={(e) => handleAppraisalFormChange('effective_from', e.target.value)}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Effective To (Optional)</Form.Label>
                                        <UniversalDatePicker
                                            type="date"
                                            value={appraisalForm.effective_to}
                                            onChange={(e) => handleAppraisalFormChange('effective_to', e.target.value)}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <hr className="my-3" />
                            <h6 className="mb-3">
                                <IconifyIcon icon="solar:settings-broken" className="me-2" />
                                Optional Changes (Leave empty to keep current)
                            </h6>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Final Location</Form.Label>
                                        <Form.Select
                                            value={appraisalForm.final_location_id}
                                            onChange={(e) => handleAppraisalFormChange('final_location_id', e.target.value)}
                                        >
                                            <option value="">-- No Change --</option>
                                            {locations.map((location) => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Final Department</Form.Label>
                                        <Form.Select
                                            value={appraisalForm.final_department_id}
                                            onChange={(e) => handleAppraisalFormChange('final_department_id', e.target.value)}
                                            disabled={!appraisalForm.final_location_id}
                                        >
                                            <option value="">-- No Change --</option>
                                            {departments.filter((dept) => dept.location === parseInt(appraisalForm.final_location_id))
                                                .map((department) => (
                                                    <option key={department.id} value={department.id}>
                                                        {department.name}
                                                    </option>
                                                ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Final Designation</Form.Label>
                                        <Form.Select
                                            value={appraisalForm.final_designation_id}
                                            onChange={(e) => handleAppraisalFormChange('final_designation_id', e.target.value)}
                                            disabled={!appraisalForm.final_department_id}
                                        >
                                            <option value="">-- No Change --</option>
                                            {(() => {
                                                    const selectedDept = departments.find(dept => dept.id === parseInt(appraisalForm.final_department_id));
                                                    const companyId = selectedDept?.company;
                                                    return designations.filter(designation => !companyId || designation.company === companyId)
                                                        .map(designation => (
                                                            <option key={designation.id} value={designation.id}>
                                                                {designation.title}
                                                            </option>
                                                        ));
                                                })()}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Final Salary Structure</Form.Label>
                                        <Form.Select
                                            value={appraisalForm.final_salary_structure_id}
                                            onChange={(e) => handleAppraisalFormChange('final_salary_structure_id', e.target.value)}
                                        >
                                            <option value="">-- No Change --</option>
                                            {salaryStructures.map((structure) => (
                                                <option key={structure.id} value={structure.id}>
                                                    {structure.structure_name} (Base Salary: ৳{formatCurrency(structure.base_salary)})
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Group className="mb-3">
                                <Form.Check
                                    type="checkbox"
                                    id="exclude-auto-approval-edit"
                                    label="Exclude from automatic future appraisals"
                                    checked={appraisalForm.exclude}
                                    onChange={(e) => handleAppraisalFormChange('exclude', e.target.checked)}
                                />
                            </Form.Group>
                        </Form>

                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowEditAppraisalModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleUpdateAppraisal}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:pen-broken" className="me-1" />
                                    Update Appraisal
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Generate Report Modal */}
                <Modal show={showReportModal} onHide={() => {
                    setShowReportModal(false);
                    setModalError('');
                    setSelectedCompany('');
                    setReportFilters({
                        location: '',
                        department: '',
                        employee_id: '',
                        start_date: '',
                        end_date: '',
                        fiscal_year: ''
                    });
                }} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Generate Salary Appraisal Report
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {modalError && (
                            <Alert variant="danger" dismissible onClose={() => setModalError('')}>
                                {modalError}
                            </Alert>
                        )}

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>
                                        Company <span className="text-danger">*</span>
                                    </Form.Label>
                                    <Form.Select
                                        value={selectedCompany}
                                        onChange={(e) => setSelectedCompany(e.target.value)}
                                    >
                                        <option value="">-- Select Company --</option>
                                        {companies.map((company) => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Location</Form.Label>
                                    <Form.Select
                                        value={reportFilters.location}
                                        onChange={(e) => setReportFilters(prev => ({ ...prev, location: e.target.value }))}
                                    >
                                        <option value="">-- All Locations --</option>
                                        {locations.map((location) => (
                                            <option key={location.id} value={location.id}>
                                                {location.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Department</Form.Label>
                                    <Form.Select
                                        value={reportFilters.department}
                                        onChange={(e) => setReportFilters(prev => ({ ...prev, department: e.target.value }))}
                                    >
                                        <option value="">-- All Departments --</option>
                                        {departments
                                            .filter(dept => !reportFilters.location || dept.location === parseInt(reportFilters.location))
                                            .map((department) => (
                                                <option key={department.id} value={department.id}>
                                                    {department.name}
                                                </option>
                                            ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee</Form.Label>
                                    <Select
                                        options={employeeOptions}
                                        value={employeeOptions.find(opt => opt.value === reportFilters.employee_id) || null}
                                        onChange={(selected) => setReportFilters(prev => ({ ...prev, employee_id: selected?.value || '' }))}
                                        placeholder="Search employee..."
                                        isClearable
                                        isSearchable
                                        filterOption={(option, inputValue) => {
                                            if (!inputValue) return true;
                                            const searchTerm = inputValue.toLowerCase();
                                            return option.label.toLowerCase().includes(searchTerm) ||
                                                option.value.toLowerCase().includes(searchTerm);
                                        }}
                                        noOptionsMessage={() => "No employees found"}
                                        className="react-select-container"
                                        classNamePrefix="react-select"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Start Date</Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        value={reportFilters.start_date}
                                        onChange={(e) => setReportFilters(prev => ({ ...prev, start_date: e.target.value }))}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>End Date</Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        value={reportFilters.end_date}
                                        onChange={(e) => setReportFilters(prev => ({ ...prev, end_date: e.target.value }))}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Fiscal Year</Form.Label>
                                    <Form.Control
                                        type="number"
                                        placeholder="e.g., 2024"
                                        value={reportFilters.fiscal_year}
                                        onChange={(e) => setReportFilters(prev => ({ ...prev, fiscal_year: e.target.value }))}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Alert variant="info">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            The report will include salary change history based on the selected filters.
                        </Alert>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => {
                            setShowReportModal(false);
                            setModalError('');
                            setSelectedCompany('');
                            setReportFilters({
                                location: '',
                                department: '',
                                employee_id: '',
                                start_date: '',
                                end_date: '',
                                fiscal_year: ''
                            });
                        }}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={() => handleGenerateReport('pdf')}
                            disabled={!selectedCompany}
                        >
                            <IconifyIcon icon="solar:file-broken" className="me-1" />
                            Generate PDF
                        </AppButton>
                        {uiPermissions.canExportExcel && (
                            <AppButton
                                variant="success"
                                onClick={() => handleGenerateReport('excel')}
                                disabled={!selectedCompany}
                            >
                                <IconifyIcon icon="solar:document-broken" className="me-1" />
                                Generate Excel
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .fs-48 {
                        font-size: 3rem;
                    }
                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }
                    .react-select-container {
                        font-size: 14px;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default HRSalaryAppraisalPage;