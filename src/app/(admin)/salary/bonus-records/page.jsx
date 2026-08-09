'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Spinner, Dropdown } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const BonusRecordPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // States
    const [employeeLoading, setEmployeeLoading] = useState(false);
    const [bonusRecords, setBonusRecords] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [bonusTypes, setBonusTypes] = useState([]);
    const [payPeriods, setPayPeriods] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [bonusTypeFilter, setBonusTypeFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [fetchingBonusAmount, setFetchingBonusAmount] = useState(false);
    const [bonusAmountFetched, setBonusAmountFetched] = useState(false);

    const [selectedPayPeriod, setSelectedPayPeriod] = useState(null);
    const [showPayPeriodList, setShowPayPeriodList] = useState(true);
    const [companyFilter, setCompanyFilter] = useState('');
    const [payPeriodFilter, setPayPeriodFilter] = useState('');
    const [employeeFilterSearch, setEmployeeFilterSearch] = useState('');
    const [showEmployeeFilterDropdown, setShowEmployeeFilterDropdown] = useState(false);

    // Add mark as paid modal state (add this with other modal states around line 62):
    const [showMarkAsPaidModal, setShowMarkAsPaidModal] = useState(false); const [createEmployeeSearch, setCreateEmployeeSearch] = useState('');
    const [editEmployeeSearch, setEditEmployeeSearch] = useState('');

    // Bulk upload states
    const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);
    const [bulkUploadData, setBulkUploadData] = useState({
        company: '',
        file: null
    });
    const [companies, setCompanies] = useState([]);
    const [bulkUploadLoading, setBulkUploadLoading] = useState(false);
    const [bulkUploadErrors, setBulkUploadErrors] = useState([]);
    const [bulkUploadSuccess, setBulkUploadSuccess] = useState(null);
    const [downloadingTemplate, setDownloadingTemplate] = useState(false);

    // Bulk upload states
    const [selectedCompany, setSelectedCompany] = useState('');
    const [bulkFile, setBulkFile] = useState(null);
    const [validatingFile, setValidatingFile] = useState(false);
    const [bulkLoading, setBulkLoading] = useState(false);
    const [validationResults, setValidationResults] = useState(null);
    const [validationErrors, setValidationErrors] = useState([]);
    const [bulkResults, setBulkResults] = useState(null);
    const [isValidFile, setIsValidFile] = useState(false);

    const [showCreateEmployeeDropdown, setShowCreateEmployeeDropdown] = useState(false);
    const [showEditEmployeeDropdown, setShowEditEmployeeDropdown] = useState(false);
    const [createEmployeeSearchTerm, setCreateEmployeeSearchTerm] = useState('');
    const [editEmployeeSearchTerm, setEditEmployeeSearchTerm] = useState('');
    const [employeeFilterSearchTerm, setEmployeeFilterSearchTerm] = useState('');

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);

    // Form states
    const [selectedBonusRecord, setSelectedBonusRecord] = useState(null);
    const [formData, setFormData] = useState({
        company: '', // ADD THIS LINE
        employee: '',
        bonus_type: '',
        pay_period: '',
        bonus_amount: '',
        bonus_date: new Date().toISOString().split('T')[0],
        remarks: ''
    });

    const [approvalRemarks, setApprovalRemarks] = useState('');

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Constants for choices
    const STATUS_CHOICES = [
        { value: 'PENDING', label: 'Pending Approval', color: 'warning' },
        { value: 'APPROVED', label: 'Approved', color: 'success' },
        { value: 'REJECTED', label: 'Rejected', color: 'danger' },
        { value: 'PAID', label: 'Paid', color: 'info' }
    ];

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('bonus-records', [
        'view', 'create', 'update', 'delete', 'approve', 'analysis'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canApprove: hasPermission('approve'),
        canAnalysis: hasPermission('analysis'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!event.target.closest('.position-relative')) {
                setShowCreateEmployeeDropdown(false);
                setShowEditEmployeeDropdown(false);
                setShowEmployeeFilterDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // ==================== API FUNCTIONS ====================

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    const fetchCompanies = useCallback(async () => {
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
                setCompanies(data || []);
            }
        } catch (error) {
            console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchBonusRecords = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/bonus-records/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setBonusRecords(data);
            } else {
                throw new Error('Failed to fetch bonus records');
            }
        } catch (error) {
            // console.error('Error fetching bonus records:', error);
            showAlert('Failed to fetch bonus records', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchRelatedData = useCallback(async () => {
        try {
            // Fetch employees
            const employeesResponse = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });
            if (employeesResponse.ok) {
                const employeesData = await employeesResponse.json();
                setEmployees(employeesData || []);
            }

            // Fetch bonus types
            const bonusTypesResponse = await fetch(`${API_BASE_URL}/api/service_payroll/bonus-types/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });
            if (bonusTypesResponse.ok) {
                const bonusTypesData = await bonusTypesResponse.json();
                setBonusTypes(bonusTypesData || []);
            }

            // Fetch pay periods
            const payPeriodsResponse = await fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });
            if (payPeriodsResponse.ok) {
                const payPeriodsData = await payPeriodsResponse.json();
                setPayPeriods(payPeriodsData || []);
            }
        } catch (error) {
            // console.error('Error fetching related data:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchBonusAmount = async (employeeId, bonusTypeId) => {
        if (!employeeId || !bonusTypeId) return;

        setFetchingBonusAmount(true);
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/bonus-records/fetch-bonus-amount/?employee_id=${employeeId}&bonus_type_id=${bonusTypeId}`,
                {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (response.ok) {
                const data = await response.json();
                setFormData(prev => ({
                    ...prev,
                    bonus_amount: data.calculated_amount || ''
                }));
                setBonusAmountFetched(true);
            }
        } catch (error) {
            console.error('Error fetching bonus amount:', error);
            showAlert('Failed to fetch bonus amount', 'warning');
        } finally {
            setFetchingBonusAmount(false);
        }
    };

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchBonusRecords();
            fetchRelatedData();
            fetchCompanies(); // Add this line
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchBonusRecords, fetchRelatedData, fetchCompanies]);

    useEffect(() => {
        // If employee loading is true but we don't have a company selected, turn it off
        if (employeeLoading && !formData.company) {
            setEmployeeLoading(false);
        }

        // If employee loading is true but employees are loaded and company is set, turn it off
        if (employeeLoading && formData.company && employees.length > 0) {
            const hasEmployeesForCompany = employees.some(emp => emp.employee_company === parseInt(formData.company));
            if (hasEmployeesForCompany || employees.length === 0) {
                // Small delay to prevent flashing
                const timer = setTimeout(() => {
                    setEmployeeLoading(false);
                }, 50);
                return () => clearTimeout(timer);
            }
        }
    }, [employeeLoading, formData.company, employees]);

    useEffect(() => {
        if (companyFilter) {
            // Reset employee filter when company changes
            setEmployeeFilter('');
            setEmployeeFilterSearch('');
        }
    }, [companyFilter]);

    const createBonusRecord = async (recordData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/bonus-records/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(recordData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create bonus record');
        }

        return response.json();
    };

    const updateBonusRecord = async (id, recordData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/bonus-records/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(recordData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update bonus record');
        }

        return response.json();
    };

    const deleteBonusRecord = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/bonus-records/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete bonus record');
        }
    };

    const approveBonusRecord = async (id, action, remarks) => {
        const endpoint = action === 'approve' ? 'approve' : 'reject';
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/bonus-records/${id}/${endpoint}/`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({ remarks }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `Failed to ${action} bonus record`);
        }

        return response.json();
    };

    const markAsPaid = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/bonus-records/${id}/mark-as-paid/`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to mark as paid');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const getEmployeeNameForForm = (employeeId) => {
        const employee = employees.find(emp => emp.employee_id === employeeId);
        return employee ? `${employee.employee_full_name} (${employee.employee_id})` : '';
    };

    const filteredEmployeesForFilterDropdown = useMemo(() => {
        let baseEmployees = employees;

        // Filter by company first if company is selected
        if (companyFilter) {
            const companyId = parseInt(companyFilter);
            baseEmployees = employees.filter(emp => emp.employee_company === companyId);
        }

        // Then filter by search term
        if (!employeeFilterSearch) return baseEmployees.slice(0, 15);
        return baseEmployees.filter(employee =>
            employee.employee_full_name?.toLowerCase().includes(employeeFilterSearch.toLowerCase()) ||
            employee.employee_id?.toLowerCase().includes(employeeFilterSearch.toLowerCase())
        ).slice(0, 15);
    }, [employees, employeeFilterSearch, companyFilter]);

    const filteredEmployeesForCreate = useMemo(() => {
        if (!formData.company) return [];

        let baseEmployees = employees.filter(emp => emp.employee_company === parseInt(formData.company));

        // Then filter by search term
        if (!createEmployeeSearch) return baseEmployees.slice(0, 10);
        return baseEmployees.filter(employee =>
            `${employee.employee_full_name}`.toLowerCase().includes(createEmployeeSearch.toLowerCase()) ||
            employee.employee_id.toLowerCase().includes(createEmployeeSearch.toLowerCase())
        ).slice(0, 10);
    }, [employees, createEmployeeSearch, formData.company]);

    const filteredEmployeesForEdit = useMemo(() => {
        if (!formData.company) return [];

        let baseEmployees = employees.filter(emp => emp.employee_company === parseInt(formData.company));

        // Then filter by search term
        if (!editEmployeeSearch) return baseEmployees.slice(0, 10);
        return baseEmployees.filter(employee =>
            `${employee.employee_full_name}`.toLowerCase().includes(editEmployeeSearch.toLowerCase()) ||
            employee.employee_id.toLowerCase().includes(editEmployeeSearch.toLowerCase())
        ).slice(0, 10);
    }, [employees, editEmployeeSearch, formData.company]);

    const handleEmployeeSelectForForm = (employeeId, type) => {
        if (type === 'create') {
            const newFormData = { ...formData, employee: employeeId };
            setFormData(newFormData);
            setCreateEmployeeSearchTerm('');
            setShowCreateEmployeeDropdown(false);

            // Fetch bonus amount if bonus_type is also selected
            if (newFormData.bonus_type) {
                fetchBonusAmount(employeeId, newFormData.bonus_type);
            } else {
                setBonusAmountFetched(false);
            }
        } else if (type === 'edit') {
            const newFormData = { ...formData, employee: employeeId };
            setFormData(newFormData);
            setEditEmployeeSearchTerm('');
            setShowEditEmployeeDropdown(false);

            // Fetch bonus amount if bonus_type is also selected
            if (newFormData.bonus_type) {
                fetchBonusAmount(employeeId, newFormData.bonus_type);
            } else {
                setBonusAmountFetched(false);
            }
        }
    };

    const getFilteredEmployeesForForm = (searchTerm) => {
        if (!searchTerm.trim()) return employees;
        const searchLower = searchTerm.toLowerCase();
        return employees.filter(employee =>
            `${employee.employee_full_name}`.toLowerCase().includes(searchLower) ||
            employee.employee_id.toLowerCase().includes(searchLower)
        );
    };

    const getEmployeeNameForFilter = (employeeId) => {
        const employee = employees.find(emp => emp.employee_id === employeeId);
        return employee ? `${employee.employee_full_name} (${employee.employee_id})` : '';
    };

    const getEmployeeIdByEmployeeId = (employeeId) => {
        const employee = employees.find(emp => emp.employee_id === employeeId);
        return employee ? employee.employee_id : null;
    };

    const getBonusTypeIdByName = (bonusTypeName) => {
        const bonusType = bonusTypes.find(bt => bt.bonus_name === bonusTypeName);
        return bonusType ? bonusType.id : null;
    };

    const getPayPeriodIdByName = (payPeriodName) => {
        if (!payPeriodName) return null;
        const payPeriod = payPeriods.find(pp => pp.period_name === payPeriodName);
        return payPeriod ? payPeriod.id : null;
    };

    const handleEmployeeSelectForFilter = (employeeId) => {
        setEmployeeFilter(employeeId);
        setEmployeeFilterSearchTerm('');
        setShowEmployeeFilterDropdown(false);
    };

    const getFilteredEmployeesForFilter = (searchTerm) => {
        if (!searchTerm.trim()) return employees;
        const searchLower = searchTerm.toLowerCase();
        return employees.filter(employee =>
            `${employee.employee_full_name}`.toLowerCase().includes(searchLower) ||
            employee.employee_id.toLowerCase().includes(searchLower)
        );
    };
    const handleCompanyChange = (e) => {
        const companyId = e.target.value;
        setSelectedCompany(companyId);

        // Reset file and validation when company changes
        setBulkFile(null);
        setValidationResults(null);
        setValidationErrors([]);
        setIsValidFile(false);

        // Clear file input
        const fileInput = document.getElementById('bulk-upload-file');
        if (fileInput) {
            fileInput.value = '';
        }
    };

    const handleDownloadTemplate = async () => {
        if (!selectedCompany) {
            showAlert('Please select a company first', 'warning');
            return;
        }

        setDownloadingTemplate(true);
        try {
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/bonus-records/download-template/?company_pk=${selectedCompany}`,
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                }
            );

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;

                // Get filename from response headers or use default
                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = 'bonus_record_template.xlsx';
                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename="(.+)"/);
                    if (filenameMatch) {
                        filename = filenameMatch[1];
                    }
                }

                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(url);

                showAlert('Template downloaded successfully!', 'success');
            } else {
                throw new Error('Failed to download template');
            }
        } catch (error) {
            showAlert('Failed to download template: ' + error.message, 'danger');
        } finally {
            setDownloadingTemplate(false);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) {
            setBulkFile(null);
            setValidationResults(null);
            setValidationErrors([]);
            setIsValidFile(false);
            return;
        }

        // Validate file size (10MB limit)
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
            showAlert('File size must be less than 10MB', 'danger');
            e.target.value = '';
            return;
        }

        setBulkFile(file);
        validateExcelFile(file);
    };

    const validateExcelFile = async (file) => {
        setValidatingFile(true);
        setValidationResults(null);
        setValidationErrors([]);
        setIsValidFile(false);

        try {
            // Here you would implement client-side validation
            // For now, we'll simulate validation since the backend will handle it

            // Simulate validation delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            // For demo purposes, we'll assume the file is valid
            // In a real implementation, you might want to read the Excel file
            // and do some basic validation like checking headers, required columns, etc.

            setValidationResults({
                totalRows: 0, // Will be determined during actual upload
                validRows: 0,
                error: null
            });
            setIsValidFile(true);

        } catch (error) {
            setValidationResults({
                error: 'Failed to validate file: ' + error.message
            });
            setIsValidFile(false);
        } finally {
            setValidatingFile(false);
        }
    };

    const handleBulkUpload = async () => {
        if (!selectedCompany) {
            showAlert('Please select a company', 'warning');
            return;
        }

        if (!bulkFile) {
            showAlert('Please select a file to upload', 'warning');
            return;
        }

        setBulkLoading(true);

        try {
            const formData = new FormData();
            formData.append('company_pk', selectedCompany);
            formData.append('file', bulkFile);

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/bonus-records/bulk-add-bonus-records/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: formData,
            });

            const data = await response.json();

            if (response.ok) {
                setBulkResults({
                    msg: data.msg,
                    errors: data.errors || [],
                    error: null
                });

                // Refresh the bonus records list
                await fetchBonusRecords();

            } else {
                setBulkResults({
                    error: data.error || 'Bulk upload failed',
                    msg: null,
                    errors: []
                });
            }
        } catch (error) {
            setBulkResults({
                error: 'Bulk upload failed: ' + error.message,
                msg: null,
                errors: []
            });
        } finally {
            setBulkLoading(false);
        }
    };

    const handleBulkModalClose = () => {
        setShowBulkUploadModal(false);
        setSelectedCompany('');
        setBulkFile(null);
        setValidationResults(null);
        setValidationErrors([]);
        setBulkResults(null);
        setIsValidFile(false);

        // Clear file input
        const fileInput = document.getElementById('bulk-upload-file');
        if (fileInput) {
            fileInput.value = '';
        }
    };

    const handleBulkUploadClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create bonus records', 'warning');
            return;
        }
        handleBulkModalClose(); // Reset everything
        setShowBulkUploadModal(true);
    };


    const resetForm = () => {
        setFormData({
            company: '',
            employee: '',
            bonus_type: '',
            pay_period: '',
            bonus_amount: '',
            bonus_date: new Date().toISOString().split('T')[0],
            remarks: ''
        });
        setFormErrors({});
        setSelectedBonusRecord(null);
        setCreateEmployeeSearch('');
        setEditEmployeeSearch('');
        setShowCreateEmployeeDropdown(false);
        setShowEditEmployeeDropdown(false);
        setBonusAmountFetched(false);
        setEmployeeLoading(false);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) { // ADD THIS BLOCK
            errors.company = 'Company is required';
        }
        if (!formData.employee) {
            errors.employee = 'Employee is required';
        }
        if (!formData.bonus_type) {
            errors.bonus_type = 'Bonus type is required';
        }
        if (!formData.bonus_amount || formData.bonus_amount <= 0) {
            errors.bonus_amount = 'Bonus amount must be greater than zero';
        }
        if (!formData.bonus_date) {
            errors.bonus_date = 'Bonus date is required';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const getCompanyIdByName = useCallback((companyName) => {
        const company = companies.find(comp => comp.name === companyName);
        return company ? company.id : null;
    }, [companies]);

    // ==================== MODAL HANDLERS ====================

    const handleCreateClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create bonus records', 'warning');
            return;
        }
        resetForm();

        // Pre-select the pay period if viewing a specific one
        if (selectedPayPeriod) {
            setFormData(prev => ({
                ...prev,
                pay_period: selectedPayPeriod.id.toString()
            }));
        }

        setShowCreateModal(true);
    };

    const handleEditClick = (bonusRecord) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update bonus records', 'warning');
            return;
        }

        // Find company ID by matching company name
        const companyId = getCompanyIdByName(bonusRecord.company_name);

        // Find other IDs by matching names
        const employeeId = getEmployeeIdByEmployeeId(bonusRecord.employee_id);
        const bonusTypeId = getBonusTypeIdByName(bonusRecord.bonus_type_name);
        const payPeriodId = getPayPeriodIdByName(bonusRecord.pay_period_name);

        setSelectedBonusRecord(bonusRecord);
        setFormData({
            company: companyId || '',
            employee: employeeId || '',
            bonus_type: bonusTypeId || '',
            pay_period: payPeriodId || '',
            bonus_amount: bonusRecord.bonus_amount,
            bonus_date: bonusRecord.bonus_date,
            remarks: bonusRecord.remarks || ''
        });
        setFormErrors({});

        // Set employee search with full name
        const selectedEmployee = employees.find(e => e.employee_id === employeeId);
        if (selectedEmployee) {
            setEditEmployeeSearch(`${selectedEmployee.employee_full_name}`);
        }
        setShowEditEmployeeDropdown(false);

        setBonusAmountFetched(true);

        // Only show loading if we have company and data to process
        if (companyId && employees.length > 0) {
            setEmployeeLoading(true);
            setTimeout(() => {
                setEmployeeLoading(false);
            }, 100);
        } else {
            setEmployeeLoading(false);
        }

        setShowEditModal(true);
    };

    const handleViewClick = (bonusRecord) => {
        setSelectedBonusRecord(bonusRecord);
        setShowViewModal(true);
    };

    const handleDeleteClick = (bonusRecord) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete bonus records', 'warning');
            return;
        }
        setSelectedBonusRecord(bonusRecord);
        setShowDeleteModal(true);
    };

    const handleApproveClick = (bonusRecord) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve bonus records', 'warning');
            return;
        }

        if (bonusRecord.status !== 'PENDING') {
            showAlert('Only pending bonus records can be approved', 'warning');
            return;
        }

        setSelectedBonusRecord(bonusRecord);
        setApprovalRemarks('');
        setShowApproveModal(true);
    };

    const handleRejectClick = (bonusRecord) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to reject bonus records', 'warning');
            return;
        }

        if (bonusRecord.status !== 'PENDING') {
            showAlert('Only pending bonus records can be rejected', 'warning');
            return;
        }

        setSelectedBonusRecord(bonusRecord);
        setApprovalRemarks('');
        setShowRejectModal(true);
    };

    const handleMarkAsPaid = async (bonusRecord) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update bonus records', 'warning');
            return;
        }

        try {
            await markAsPaid(bonusRecord.id);
            await fetchBonusRecords();
            showAlert('Bonus record marked as paid successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        }
    };

    const getFilteredEmployeesByCompany = (searchTerm) => {
        if (!formData.company) return [];

        let filteredEmployees = employees.filter(emp => emp.employee_company === parseInt(formData.company));

        // Filter by search term
        if (searchTerm && searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filteredEmployees = filteredEmployees.filter(employee =>
                `${employee.employee_full_name}`.toLowerCase().includes(searchLower) ||
                employee.employee_id.toLowerCase().includes(searchLower)
            );
        }

        return filteredEmployees;
    };

    const getFilteredBonusTypesByCompany = () => {
        if (!formData.company) return [];
        return bonusTypes.filter(bonusType => bonusType.company === parseInt(formData.company));
    };

    const getFilteredPayPeriodsByCompany = () => {
        if (!formData.company) return [];
        return payPeriods.filter(period => period.company === parseInt(formData.company));
    };

    // Form handlers
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        const newFormData = {
            ...formData,
            [name]: value
        };

        // When company changes, reset dependent fields and show loading
        if (name === 'company') {
            newFormData.employee = '';
            newFormData.bonus_type = '';
            newFormData.bonus_amount = '';
            setBonusAmountFetched(false);
            setCreateEmployeeSearchTerm('');
            setEditEmployeeSearchTerm('');

            // Show loading only if company is selected and we have data to filter
            if (value && employees.length > 0) {
                setEmployeeLoading(true);
                // Use setTimeout to allow UI to update, then check if data is ready
                setTimeout(() => {
                    const hasEmployeesForCompany = employees.some(emp => emp.employee_company === parseInt(value));
                    setEmployeeLoading(false);
                }, 100); // Short delay just for UI smoothness
            } else {
                setEmployeeLoading(false);
            }
        }

        setFormData(newFormData);

        // Fetch bonus amount when both employee and bonus_type are selected
        if ((name === 'employee' || name === 'bonus_type') && newFormData.employee && newFormData.bonus_type) {
            fetchBonusAmount(newFormData.employee, newFormData.bonus_type);
        }

        // Reset bonus amount if either employee or bonus_type is cleared
        if ((name === 'employee' && !value) || (name === 'bonus_type' && !value)) {
            setFormData(prev => ({ ...prev, bonus_amount: '' }));
            setBonusAmountFetched(false);
        }

        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };


    const handleCreateSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createBonusRecord(formData);
            setShowCreateModal(false);
            resetForm();
            await fetchBonusRecords();
            showAlert('Bonus record created successfully!', 'success');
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
            await updateBonusRecord(selectedBonusRecord.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchBonusRecords();
            showAlert('Bonus record updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteBonusRecord(selectedBonusRecord.id);
            setShowDeleteModal(false);
            await fetchBonusRecords();
            showAlert('Bonus record deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedBonusRecord(null);
        }
    };

    const handleApproveSubmit = async () => {
        setSubmitLoading(true);
        try {
            await approveBonusRecord(selectedBonusRecord.id, 'approve', approvalRemarks);
            setShowApproveModal(false);
            setApprovalRemarks('');
            await fetchBonusRecords();
            showAlert('Bonus record approved successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleRejectSubmit = async () => {
        setSubmitLoading(true);
        try {
            await approveBonusRecord(selectedBonusRecord.id, 'reject', approvalRemarks);
            setShowRejectModal(false);
            setApprovalRemarks('');
            await fetchBonusRecords();
            showAlert('Bonus record rejected successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleMarkAsPaidClick = (bonusRecord) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update bonus records', 'warning');
            return;
        }

        if (bonusRecord.status !== 'APPROVED') {
            showAlert('Only approved bonus records can be marked as paid', 'warning');
            return;
        }

        setSelectedBonusRecord(bonusRecord);
        setShowMarkAsPaidModal(true);
    };

    const handleMarkAsPaidConfirm = async () => {
        setSubmitLoading(true);
        try {
            await markAsPaid(selectedBonusRecord.id);
            setShowMarkAsPaidModal(false);
            setSelectedBonusRecord(null);
            await fetchBonusRecords();
            showAlert('Bonus record marked as paid successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredBonusRecords = useMemo(() => {
        let records = bonusRecords;

        // Filter by selected pay period first
        if (selectedPayPeriod) {
            records = records.filter(record =>
                record.pay_period === selectedPayPeriod.id
            );
        }

        return records.filter(record => {
            const matchesSearch = searchTerm === '' ||
                record.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                record.bonus_type_name?.toLowerCase().includes(searchTerm.toLowerCase());

            // FIX: Employee filter - use employee_id from record, not employee field
            const matchesEmployee = employeeFilter === '' || record.employee_id === employeeFilter;

            const matchesStatus = statusFilter === '' || record.status === statusFilter;
            const matchesBonusType = bonusTypeFilter === '' || record.bonus_type?.toString() === bonusTypeFilter;

            // Company filter - compare company IDs
            let matchesCompany = true;
            if (companyFilter !== '') {
                const recordCompanyId = getCompanyIdByName(record.company_name);
                matchesCompany = recordCompanyId?.toString() === companyFilter?.toString();
            }

            return matchesSearch && matchesEmployee && matchesStatus && matchesBonusType && matchesCompany;
        });
    }, [getCompanyIdByName, bonusRecords, selectedPayPeriod, searchTerm, employeeFilter, statusFilter, bonusTypeFilter, companyFilter]);

    // Pagination
    const totalPages = Math.ceil(filteredBonusRecords.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentBonusRecords = filteredBonusRecords.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, employeeFilter, statusFilter, bonusTypeFilter]);

    // Close dropdowns when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            // Check if click is outside the employee modal dropdown
            const isModalDropdownClick = event.target.closest('.employee-modal-dropdown');
            if (!isModalDropdownClick && (showCreateEmployeeDropdown || showEditEmployeeDropdown)) {
                setShowCreateEmployeeDropdown(false);
                setShowEditEmployeeDropdown(false);
            }

            // Check if click is outside the employee filter dropdown
            const isFilterDropdownClick = event.target.closest('.employee-filter-dropdown');
            if (!isFilterDropdownClick && showEmployeeFilterDropdown) {
                setShowEmployeeFilterDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showCreateEmployeeDropdown, showEditEmployeeDropdown, showEmployeeFilterDropdown]);

    // Keyboard navigation for employee filter dropdown
    useEffect(() => {
        if (!showEmployeeFilterDropdown) return;

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setShowEmployeeFilterDropdown(false);
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [showEmployeeFilterDropdown]);

    const clearFilters = () => {
        setSearchTerm('');
        setEmployeeFilter('');
        setEmployeeFilterSearch('');  // Add this line
        setShowEmployeeFilterDropdown(false);  // Add this line
        setCompanyFilter('');
        setStatusFilter('');
        setBonusTypeFilter('');
        setPayPeriodFilter('');
        setEmployeeFilterSearchTerm('');
        setCurrentPage(1);
    };

    const getPayPeriodStats = (payPeriod) => {
        const periodRecords = bonusRecords.filter(record =>
            record.pay_period === payPeriod.id
        );

        return {
            totalRecords: periodRecords.length,
            pending: periodRecords.filter(r => r.status === 'PENDING').length,
            approved: periodRecords.filter(r => r.status === 'APPROVED').length,
            paid: periodRecords.filter(r => r.status === 'PAID').length,
            totalAmount: periodRecords.reduce((sum, r) => sum + (parseFloat(r.bonus_amount) || 0), 0)
        };
    };

    const getStatusBadge = (status) => {
        const statusInfo = STATUS_CHOICES.find(s => s.value === status);
        return (
            <Badge bg={statusInfo?.color || 'secondary'} className="fs-12">
                {statusInfo?.label || status}
            </Badge>
        );
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Bonus Record Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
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
                <PageTitle title="Bonus Record Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading bonus records...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="bonus-records" requiredAction="view">
            <>
                <PageTitle title="Bonus Record Management" />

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

                {/* Back button when viewing specific pay period */}
                {selectedPayPeriod && (
                    <Row className="mb-3">
                        <Col xl={12}>
                            <AppButton
                                variant="outline-primary"
                                onClick={() => {
                                    setSelectedPayPeriod(null);
                                    setShowPayPeriodList(true);
                                    clearFilters();
                                }}
                            >
                                <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                                Back to Pay Periods
                            </AppButton>
                        </Col>
                    </Row>
                )}

                {/* Stats Cards - Show only when viewing specific pay period */}
                {selectedPayPeriod && (
                    <Row className="mb-4">
                        <Col md={3}>
                            <Card className="border-0 bg-primary bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:medal-ribbons-star-broken" className="text-primary fs-24 mb-2" />
                                    <h4 className="mb-1 text-primary">{filteredBonusRecords.length}</h4>
                                    <p className="text-muted mb-0 fs-12">Total Records</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 bg-warning bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:clock-circle-broken" className="text-warning fs-24 mb-2" />
                                    <h4 className="mb-1 text-warning">{filteredBonusRecords.filter(r => r.status === 'PENDING').length}</h4>
                                    <p className="text-muted mb-0 fs-12">Pending Approval</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 bg-success bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                    <h4 className="mb-1 text-success">{filteredBonusRecords.filter(r => r.status === 'APPROVED').length}</h4>
                                    <p className="text-muted mb-0 fs-12">Approved</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 bg-info bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:money-bag-broken" className="text-info fs-24 mb-2" />
                                    <h4 className="mb-1 text-info">৳{formatCurrency(filteredBonusRecords.reduce((sum, r) => sum + (parseFloat(r.bonus_amount) || 0), 0))}</h4>
                                    <p className="text-muted mb-0 fs-12">Total Amount</p>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Pay Periods List */}
                {showPayPeriodList && !selectedPayPeriod && (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader className="border-bottom">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <CardTitle as={'h4'} className="mb-0">
                                            Pay Periods - Select to View Bonus Records
                                        </CardTitle>
                                    </div>
                                </CardHeader>
                                <CardBody>
                                    {payPeriods.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Pay Periods Found</h5>
                                            <p className="text-muted">Please create pay periods first to manage bonus records</p>
                                        </div>
                                    ) : (
                                        <Row className="g-3">
                                            {payPeriods.map((period) => {
                                                const stats = getPayPeriodStats(period);
                                                return (
                                                    <Col md={6} lg={4} key={period.id}>
                                                        <Card
                                                            className="border hover-shadow cursor-pointer h-100"
                                                            onClick={() => {
                                                                setSelectedPayPeriod(period);
                                                                setShowPayPeriodList(false);
                                                            }}
                                                            style={{ cursor: 'pointer' }}
                                                        >
                                                            <CardBody>
                                                                <div className="d-flex justify-content-between align-items-start mb-3">
                                                                    <div>
                                                                        <h5 className="mb-1">{period.period_name}</h5>
                                                                        <small className="text-muted">
                                                                            {new Date(period.start_date).toLocaleDateString()} - {new Date(period.end_date).toLocaleDateString()}
                                                                        </small>
                                                                    </div>
                                                                    <IconifyIcon icon="solar:calendar-mark-broken" className="fs-24 text-primary" />
                                                                </div>

                                                                <div className="row g-2">
                                                                    <div className="col-6">
                                                                        <div className="text-center p-2 bg-light rounded">
                                                                            <div className="fw-bold text-primary">{stats.totalRecords}</div>
                                                                            <small className="text-muted">Records</small>
                                                                        </div>
                                                                    </div>
                                                                    <div className="col-6">
                                                                        <div className="text-center p-2 bg-light rounded">
                                                                            <div className="fw-bold text-warning">{stats.pending}</div>
                                                                            <small className="text-muted">Pending</small>
                                                                        </div>
                                                                    </div>
                                                                    <div className="col-6">
                                                                        <div className="text-center p-2 bg-light rounded">
                                                                            <div className="fw-bold text-success">{stats.approved}</div>
                                                                            <small className="text-muted">Approved</small>
                                                                        </div>
                                                                    </div>
                                                                    <div className="col-6">
                                                                        <div className="text-center p-2 bg-light rounded">
                                                                            <div className="fw-bold text-info">{stats.paid}</div>
                                                                            <small className="text-muted">Paid</small>
                                                                        </div>
                                                                    </div>
                                                                    <div className="col-12">
                                                                        <div className="text-center p-2 bg-primary bg-opacity-10 rounded">
                                                                            <div className="fw-bold text-primary">৳{formatCurrency(stats.totalAmount)}</div>
                                                                            <small className="text-muted">Total Amount</small>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </CardBody>
                                                        </Card>
                                                    </Col>
                                                );
                                            })}
                                        </Row>
                                    )}
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Bonus Records Table - Show only when pay period is selected */}
                {selectedPayPeriod && !showPayPeriodList && (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader className="border-bottom">
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <div>
                                            <CardTitle as={'h4'} className="mb-1">
                                                Bonus Records - {selectedPayPeriod.period_name}
                                            </CardTitle>
                                            <small className="text-muted">
                                                {new Date(selectedPayPeriod.start_date).toLocaleDateString()} - {new Date(selectedPayPeriod.end_date).toLocaleDateString()}
                                            </small>
                                        </div>
                                        <div className="d-flex gap-2">
                                            {uiPermissions.canCreate && (
                                                <>
                                                    <AppButton variant="primary" size="sm" onClick={handleCreateClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Create Bonus Record
                                                    </AppButton>
                                                    <AppButton variant="outline-primary" size="sm" onClick={handleBulkUploadClick}>
                                                        <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                                        Bulk Upload
                                                    </AppButton>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Search and Filters */}
                                    <Row className="g-3">
                                        <Col md={3}>
                                            <Form.Label className="form-label">&nbsp;</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Col>

                                        <Col md={2}>
                                            <Form.Label className="form-label">Company</Form.Label>
                                            <Form.Select
                                                value={companyFilter}
                                                onChange={(e) => setCompanyFilter(e.target.value)}
                                            >
                                                <option value="">All Companies</option>
                                                {companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Col>

                                        <Col md={2}>
                                            <Form.Label className="form-label">Employee</Form.Label>
                                            <div className="position-relative employee-filter-dropdown">
                                                <InputGroup>
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:user-broken" />
                                                    </InputGroup.Text>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Filter by employee..."
                                                        value={employeeFilterSearch}
                                                        onChange={(e) => {
                                                            setEmployeeFilterSearch(e.target.value);
                                                            setShowEmployeeFilterDropdown(true);
                                                        }}
                                                        onFocus={() => setShowEmployeeFilterDropdown(true)}
                                                        autoComplete="off"
                                                        size="sm"
                                                    />
                                                    {employeeFilterSearch && (
                                                        <AppButton
                                                            variant="outline-secondary"
                                                            size="sm"
                                                            onClick={() => {
                                                                setEmployeeFilterSearch('');
                                                                setEmployeeFilter('');
                                                                setShowEmployeeFilterDropdown(false);
                                                            }}
                                                            style={{ padding: '0.25rem 0.5rem' }}
                                                        >
                                                            <IconifyIcon icon="solar:close-circle-broken" />
                                                        </AppButton>
                                                    )}
                                                </InputGroup>

                                                {/* Dropdown Results */}
                                                {showEmployeeFilterDropdown && filteredEmployeesForFilterDropdown.length > 0 && (
                                                    <div
                                                        className="position-absolute w-100 bg-white border rounded shadow-lg mt-1 z-3"
                                                        style={{ maxHeight: '250px', overflowY: 'auto' }}
                                                    >
                                                        <div className="list-group list-group-flush">
                                                            {/* All Employees Option */}
                                                            <button
                                                                type="button"
                                                                className={`list-group-item list-group-item-action ${!employeeFilter ? 'active' : ''}`}
                                                                onClick={() => {
                                                                    setEmployeeFilter('');
                                                                    setEmployeeFilterSearch('');
                                                                    setShowEmployeeFilterDropdown(false);
                                                                }}
                                                            >
                                                                <div className="d-flex align-items-center gap-2">
                                                                    <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-18" />
                                                                    <div className="flex-grow-1 text-start">
                                                                        <div className="fw-medium">All Employees</div>
                                                                        <small className="text-muted">Show all</small>
                                                                    </div>
                                                                </div>
                                                            </button>

                                                            {/* Employee List */}
                                                            {filteredEmployeesForFilterDropdown.map((employee) => (
                                                                <button
                                                                    key={employee.employee_id}
                                                                    type="button"
                                                                    className={`list-group-item list-group-item-action ${employeeFilter === employee.employee_id ? 'active' : ''}`}
                                                                    onClick={() => {
                                                                        setEmployeeFilter(employee.employee_id);
                                                                        setEmployeeFilterSearch(employee.employee_full_name);
                                                                        setShowEmployeeFilterDropdown(false);
                                                                    }}
                                                                >
                                                                    <div className="d-flex align-items-center gap-2">
                                                                        <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center flex-shrink-0">
                                                                            <IconifyIcon icon="solar:user-broken" className="text-primary" style={{ fontSize: '14px' }} />
                                                                        </div>
                                                                        <div className="flex-grow-1 text-start">
                                                                            <div className="fw-medium" style={{ fontSize: '0.875rem' }}>
                                                                                {employee.employee_full_name}
                                                                            </div>
                                                                            <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                                                ID: {employee.employee_id}
                                                                            </small>
                                                                        </div>
                                                                        {employeeFilter === employee.employee_id && (
                                                                            <IconifyIcon icon="solar:check-circle-bold" className="text-white fs-18" />
                                                                        )}
                                                                    </div>
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* No Results Message */}
                                                {showEmployeeFilterDropdown && employeeFilterSearch && filteredEmployeesForFilterDropdown.length === 0 && (
                                                    <div className="position-absolute w-100 bg-white border rounded shadow-lg mt-1 z-3">
                                                        <div className="text-center py-3 text-muted">
                                                            <IconifyIcon icon="solar:user-cross-broken" className="fs-24 mb-2" />
                                                            <div style={{ fontSize: '0.875rem' }}>No employees found</div>
                                                            <small style={{ fontSize: '0.75rem' }}>Try a different search term</small>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Selected Employee Badge */}
                                                {employeeFilter && !showEmployeeFilterDropdown && (
                                                    <div className="position-absolute w-100 mt-1">
                                                        <div className="bg-light rounded p-2 d-flex align-items-center gap-2" style={{ fontSize: '0.75rem' }}>
                                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center" style={{ width: '24px', height: '24px' }}>
                                                                <IconifyIcon icon="solar:user-broken" className="text-primary" style={{ fontSize: '12px' }} />
                                                            </div>
                                                            <div className="flex-grow-1">
                                                                <div className="fw-medium text-dark">
                                                                    {employees.find(e => e.employee_id === employeeFilter)?.employee_full_name}
                                                                </div>
                                                            </div>
                                                            <AppButton
                                                                variant="link"
                                                                size="sm"
                                                                className="text-danger p-0"
                                                                onClick={() => {
                                                                    setEmployeeFilter('');
                                                                    setEmployeeFilterSearch('');
                                                                }}
                                                                style={{ fontSize: '14px' }}
                                                            >
                                                                <IconifyIcon icon="solar:close-circle-broken" />
                                                            </AppButton>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </Col>

                                        <Col md={2}>
                                            <Form.Label className="form-label">Bonus Type</Form.Label>
                                            <Form.Select
                                                value={bonusTypeFilter}
                                                onChange={(e) => setBonusTypeFilter(e.target.value)}
                                            >
                                                <option value="">All Bonus Types</option>
                                                {bonusTypes.map(bonusType => (
                                                    <option key={bonusType.id} value={bonusType.id}>
                                                        {bonusType.bonus_name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Col>

                                        <Col md={2}>
                                            <Form.Label className="form-label">Status</Form.Label>
                                            <Form.Select
                                                value={statusFilter}
                                                onChange={(e) => setStatusFilter(e.target.value)}
                                            >
                                                <option value="">All Status</option>
                                                {STATUS_CHOICES.map(choice => (
                                                    <option key={choice.value} value={choice.value}>
                                                        {choice.label}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Col>

                                        <Col md={1}>
                                            <Form.Label className="form-label">&nbsp;</Form.Label>
                                            <div className="d-grid">
                                                <AppButton
                                                    variant="outline-secondary"
                                                    onClick={clearFilters}
                                                    disabled={!searchTerm && !employeeFilter && !companyFilter && !statusFilter && !bonusTypeFilter}
                                                    title="Clear all filters"
                                                >
                                                    <IconifyIcon icon="solar:refresh-broken" />
                                                </AppButton>
                                            </div>
                                        </Col>
                                    </Row>

                                    {/* Filter Summary */}
                                    {(searchTerm || employeeFilter || companyFilter || statusFilter || bonusTypeFilter) && (
                                        <div className="mt-3">
                                            <small className="text-muted">
                                                Showing {filteredBonusRecords.length} bonus records
                                                {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                                {companyFilter && <span className="ms-1">• Company: {companies.find(c => c.id?.toString() === companyFilter?.toString())?.name || 'Unknown'}</span>}
                                                {employeeFilter && <span className="ms-1">• Employee: {employees.find(e => e.employee_id === employeeFilter)?.employee_full_name}</span>}
                                                {bonusTypeFilter && <span className="ms-1">• Bonus Type: {bonusTypes.find(bt => bt.id.toString() === bonusTypeFilter)?.bonus_name}</span>}
                                                {statusFilter && <span className="ms-1">• Status: {STATUS_CHOICES.find(s => s.value === statusFilter)?.label}</span>}
                                            </small>
                                        </div>
                                    )}
                                </CardHeader>

                                <CardBody className="p-0">
                                    {currentBonusRecords.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:medal-ribbons-star-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Bonus Records Found</h5>
                                            <p className="text-muted mb-3">
                                                {filteredBonusRecords.length === 0 && bonusRecords.filter(r => r.pay_period === selectedPayPeriod.id).length > 0
                                                    ? "Try adjusting your search or filter criteria"
                                                    : `No bonus records found for ${selectedPayPeriod.period_name}`
                                                }
                                            </p>
                                            {filteredBonusRecords.length === 0 && bonusRecords.filter(r => r.pay_period === selectedPayPeriod.id).length > 0 ? (
                                                <AppButton variant="outline-primary" onClick={clearFilters}>
                                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                    Clear Filters
                                                </AppButton>
                                            ) : (
                                                <>
                                                    {uiPermissions.canCreate && (
                                                        <AppButton variant="primary" onClick={handleCreateClick}>
                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                            Create Bonus Record
                                                        </AppButton>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="table-responsive">
                                            <table className="table align-middle text-nowrap table-hover table-centered mb-0">
                                                <thead className="bg-light-subtle">
                                                    <tr>
                                                        <th style={{ width: '50px' }}>#</th>
                                                        <th>Employee</th>
                                                        <th>Bonus Type</th>
                                                        <th>Amount</th>
                                                        <th>Date</th>
                                                        <th>Status</th>
                                                        <th style={{ width: '150px' }}>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {currentBonusRecords.map((record, idx) => (
                                                        <tr key={record.id}>
                                                            <td>{startIndex + idx + 1}</td>
                                                            <td>
                                                                <div className="d-flex align-items-center gap-2">
                                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-dark fw-medium fs-15">
                                                                            {record.employee_name}
                                                                        </span>
                                                                        <small className="text-muted d-block">
                                                                            ID: {record.employee_id}
                                                                        </small>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <span className="fw-medium text-dark">
                                                                    {record.bonus_type_name}
                                                                </span>
                                                                <br />
                                                                <small className="text-muted">
                                                                    {record.company_name}
                                                                </small>
                                                            </td>
                                                            <td>
                                                                <div className="fw-medium text-dark">
                                                                    ৳{formatCurrency(record.bonus_amount)}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="fw-medium text-dark">
                                                                    {new Date(record.bonus_date).toLocaleDateString()}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                {getStatusBadge(record.status)}
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1">
                                                                    <AppButton
                                                                        variant="light"
                                                                        onClick={() => handleViewClick(record)}
                                                                        className="d-flex align-items-center"
                                                                        title="View record details"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </AppButton>

                                                                    {uiPermissions.canUpdate && record.status !== 'PAID' && (
                                                                        <AppButton
                                                                            variant="soft-primary"
                                                                            onClick={() => handleEditClick(record)}
                                                                            className="d-flex align-items-center"
                                                                            title="Edit record details"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </AppButton>
                                                                    )}

                                                                    {uiPermissions.canApprove && record.status === 'PENDING' && (
                                                                        <>
                                                                            <AppButton
                                                                                variant="soft-success"
                                                                                onClick={() => handleApproveClick(record)}
                                                                                className="d-flex align-items-center"
                                                                                title="Approve record"
                                                                            >
                                                                                <IconifyIcon icon="solar:check-circle-broken" />
                                                                            </AppButton>

                                                                            <AppButton
                                                                                variant="soft-danger"
                                                                                onClick={() => handleRejectClick(record)}
                                                                                className="d-flex align-items-center"
                                                                                title="Reject record"
                                                                            >
                                                                                <IconifyIcon icon="solar:close-circle-broken" />
                                                                            </AppButton>
                                                                        </>
                                                                    )}

                                                                    {uiPermissions.canUpdate && record.status === 'APPROVED' && (
                                                                        <AppButton
                                                                            variant="soft-info"
                                                                            onClick={() => handleMarkAsPaidClick(record)}
                                                                            className="d-flex align-items-center"
                                                                            title="Mark as Paid"
                                                                        >
                                                                            <IconifyIcon icon="solar:money-bag-broken" />
                                                                        </AppButton>
                                                                    )}

                                                                    {uiPermissions.canDelete && record.status !== 'PAID' && (
                                                                        <AppButton
                                                                            variant="soft-danger"
                                                                            onClick={() => handleDeleteClick(record)}
                                                                            className="d-flex align-items-center"
                                                                            title="Delete Record"
                                                                        >
                                                                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" />
                                                                        </AppButton>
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
                                                Showing {startIndex + 1} to {Math.min(endIndex, filteredBonusRecords.length)} of {filteredBonusRecords.length} records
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

                                                    <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                        <AppButton
                                                            className="page-link"
                                                            variant="link"
                                                            onClick={() => setCurrentPage(currentPage + 1)}
                                                            disabled={currentPage === totalPages}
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
                )}

                {/* Create Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create Bonus Record
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={12}>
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
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                    <div className="position-relative employee-modal-dropdown">
                                        {formData.company ? (
                                            <>
                                                <InputGroup>
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:user-broken" />
                                                    </InputGroup.Text>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search employee by name or ID..."
                                                        value={createEmployeeSearch}
                                                        onChange={(e) => {
                                                            setCreateEmployeeSearch(e.target.value);
                                                            setShowCreateEmployeeDropdown(true);
                                                        }}
                                                        onFocus={() => setShowCreateEmployeeDropdown(true)}
                                                        isInvalid={!!formErrors.employee}
                                                        autoComplete="off"
                                                    />
                                                    {createEmployeeSearch && (
                                                        <AppButton
                                                            variant="outline-secondary"
                                                            onClick={() => {
                                                                setCreateEmployeeSearch('');
                                                                setFormData(prev => ({ ...prev, employee: '' }));
                                                                setShowCreateEmployeeDropdown(false);
                                                            }}
                                                        >
                                                            <IconifyIcon icon="solar:close-circle-broken" />
                                                        </AppButton>
                                                    )}
                                                </InputGroup>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.employee}
                                                </Form.Control.Feedback>

                                                {/* Dropdown Results */}
                                                {showCreateEmployeeDropdown && filteredEmployeesForCreate.length > 0 && (
                                                    <div
                                                        className="position-absolute w-100 bg-white border rounded shadow-lg mt-1 z-3"
                                                        style={{ maxHeight: '300px', overflowY: 'auto' }}
                                                    >
                                                        <div className="list-group list-group-flush">
                                                            {filteredEmployeesForCreate.map((employee) => (
                                                                <button
                                                                    key={employee.employee_id}
                                                                    type="button"
                                                                    className={`list-group-item list-group-item-action d-flex align-items-center gap-2 ${formData.employee === employee.employee_id ? 'active' : ''
                                                                        }`}
                                                                    onClick={() => {
                                                                        const newFormData = { ...formData, employee: employee.employee_id };
                                                                        setFormData(newFormData);
                                                                        setCreateEmployeeSearch(`${employee.employee_full_name}`);
                                                                        setShowCreateEmployeeDropdown(false);
                                                                        if (formErrors.employee) {
                                                                            setFormErrors(prev => ({
                                                                                ...prev,
                                                                                employee: ''
                                                                            }));
                                                                        }
                                                                        // Fetch bonus amount if bonus_type is also selected
                                                                        if (newFormData.bonus_type) {
                                                                            fetchBonusAmount(employee.employee_id, newFormData.bonus_type);
                                                                        } else {
                                                                            setBonusAmountFetched(false);
                                                                        }
                                                                    }}
                                                                >
                                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center flex-shrink-0">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                    </div>
                                                                    <div className="flex-grow-1 text-start">
                                                                        <div className="fw-medium text-dark">
                                                                            {employee.employee_full_name}
                                                                        </div>
                                                                        <small className="text-muted">
                                                                            ID: {employee.employee_id}
                                                                        </small>
                                                                    </div>
                                                                    {formData.employee === employee.employee_id && (
                                                                        <IconifyIcon icon="solar:check-circle-bold" className="text-white fs-18" />
                                                                    )}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* No Results Message */}
                                                {showCreateEmployeeDropdown && createEmployeeSearch && filteredEmployeesForCreate.length === 0 && (
                                                    <div className="position-absolute w-100 bg-white border rounded shadow-lg mt-1 z-3">
                                                        <div className="text-center py-3 text-muted">
                                                            <IconifyIcon icon="solar:user-cross-broken" className="fs-24 mb-2" />
                                                            <div>No employees found</div>
                                                            <small>Try a different search term</small>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Selected Employee Display */}
                                                {formData.employee && !showCreateEmployeeDropdown && (
                                                    <div className="mt-2 p-2 bg-light rounded d-flex align-items-center gap-2">
                                                        <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                            <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                        </div>
                                                        <div className="flex-grow-1">
                                                            <div className="fw-medium text-dark">
                                                                {employees.find(e => e.employee_id === formData.employee)?.employee_full_name}
                                                            </div>
                                                            <small className="text-muted">
                                                                ID: {formData.employee}
                                                            </small>
                                                        </div>
                                                        <AppButton
                                                            variant="link"
                                                            size="sm"
                                                            className="text-danger p-0"
                                                            onClick={() => {
                                                                setFormData(prev => ({ ...prev, employee: '' }));
                                                                setCreateEmployeeSearch('');
                                                            }}
                                                        >
                                                            <IconifyIcon icon="solar:close-circle-broken" className="fs-18" />
                                                        </AppButton>
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <div className="text-center p-3 bg-light rounded">
                                                <IconifyIcon icon="solar:buildings-2-broken" className="fs-24 text-muted mb-2" />
                                                <div className="text-muted">Select a company first to choose employees</div>
                                            </div>
                                        )}
                                    </div>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bonus Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="bonus_type"
                                        value={formData.bonus_type}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.bonus_type}
                                        disabled={!formData.company}
                                    >
                                        <option value="">{formData.company ? "Select Bonus Type" : "Select company first"}</option>
                                        {getFilteredBonusTypesByCompany().map(bonusType => (
                                            <option key={bonusType.id} value={bonusType.id}>
                                                {bonusType.bonus_name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.bonus_type}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Pay Period</Form.Label>
                                    <Form.Select
                                        name="pay_period"
                                        value={formData.pay_period}
                                        onChange={handleInputChange}
                                        disabled={!formData.company}
                                    >
                                        <option value="">{formData.company ? "Select Pay Period (Optional)" : "Select company first"}</option>
                                        {getFilteredPayPeriodsByCompany().map(period => (
                                            <option key={period.id} value={period.id}>
                                                {period.period_name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bonus Amount <span className="text-danger">*</span></Form.Label>
                                    <div className="position-relative">
                                        <Form.Control
                                            type="number"
                                            name="bonus_amount"
                                            value={formData.bonus_amount}
                                            onChange={handleInputChange}
                                            placeholder="Select employee and bonus type first"
                                            step="0.01"
                                            min="0"
                                            isInvalid={!!formErrors.bonus_amount}
                                            disabled={!formData.employee || !formData.bonus_type || fetchingBonusAmount}
                                        />
                                        {fetchingBonusAmount && (
                                            <div className="position-absolute top-50 end-0 translate-middle-y me-3">
                                                <Spinner animation="border" size="sm" />
                                            </div>
                                        )}
                                    </div>
                                    {(!formData.company) && (
                                        <Form.Text className="text-muted">
                                            Please select company first
                                        </Form.Text>
                                    )}
                                    {formData.company && (!formData.employee || !formData.bonus_type) && (
                                        <Form.Text className="text-muted">
                                            Please select both employee and bonus type to enable this field
                                        </Form.Text>
                                    )}
                                    {bonusAmountFetched && formData.employee && formData.bonus_type && (
                                        <Form.Text className="text-success">
                                            Amount fetched based on bonus type. You can modify it if needed.
                                        </Form.Text>
                                    )}
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.bonus_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bonus Date <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="bonus_date"
                                        value={formData.bonus_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.bonus_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.bonus_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Remarks</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="remarks"
                                        value={formData.remarks}
                                        onChange={handleInputChange}
                                        placeholder="Enter remarks (optional)"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCreateModal(false)} disabled={submitLoading || employeeLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleCreateSubmit}
                            disabled={submitLoading || employeeLoading || fetchingBonusAmount}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Record
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Modal - Similar structure to Create Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Bonus Record
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={12}>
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
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                    <div className="position-relative employee-modal-dropdown">
                                        {formData.company ? (
                                            <>
                                                <InputGroup>
                                                    <InputGroup.Text>
                                                        <IconifyIcon icon="solar:user-broken" />
                                                    </InputGroup.Text>
                                                    <Form.Control
                                                        type="text"
                                                        placeholder="Search employee by name or ID..."
                                                        value={editEmployeeSearch}
                                                        onChange={(e) => {
                                                            setEditEmployeeSearch(e.target.value);
                                                            setShowEditEmployeeDropdown(true);
                                                        }}
                                                        onFocus={() => setShowEditEmployeeDropdown(true)}
                                                        isInvalid={!!formErrors.employee}
                                                        autoComplete="off"
                                                    />
                                                    {editEmployeeSearch && (
                                                        <AppButton
                                                            variant="outline-secondary"
                                                            onClick={() => {
                                                                setEditEmployeeSearch('');
                                                                setFormData(prev => ({ ...prev, employee: '' }));
                                                                setShowEditEmployeeDropdown(false);
                                                            }}
                                                        >
                                                            <IconifyIcon icon="solar:close-circle-broken" />
                                                        </AppButton>
                                                    )}
                                                </InputGroup>
                                                <Form.Control.Feedback type="invalid">
                                                    {formErrors.employee}
                                                </Form.Control.Feedback>

                                                {/* Dropdown Results */}
                                                {showEditEmployeeDropdown && filteredEmployeesForEdit.length > 0 && (
                                                    <div
                                                        className="position-absolute w-100 bg-white border rounded shadow-lg mt-1 z-3"
                                                        style={{ maxHeight: '300px', overflowY: 'auto' }}
                                                    >
                                                        <div className="list-group list-group-flush">
                                                            {filteredEmployeesForEdit.map((employee) => (
                                                                <button
                                                                    key={employee.employee_id}
                                                                    type="button"
                                                                    className={`list-group-item list-group-item-action d-flex align-items-center gap-2 ${formData.employee === employee.employee_id ? 'active' : ''
                                                                        }`}
                                                                    onClick={() => {
                                                                        const newFormData = { ...formData, employee: employee.employee_id };
                                                                        setFormData(newFormData);
                                                                        setEditEmployeeSearch(`${employee.employee_full_name}`);
                                                                        setShowEditEmployeeDropdown(false);
                                                                        if (formErrors.employee) {
                                                                            setFormErrors(prev => ({
                                                                                ...prev,
                                                                                employee: ''
                                                                            }));
                                                                        }
                                                                        // Fetch bonus amount if bonus_type is also selected
                                                                        if (newFormData.bonus_type) {
                                                                            fetchBonusAmount(employee.employee_id, newFormData.bonus_type);
                                                                        } else {
                                                                            setBonusAmountFetched(false);
                                                                        }
                                                                    }}
                                                                >
                                                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center flex-shrink-0">
                                                                        <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                                    </div>
                                                                    <div className="flex-grow-1 text-start">
                                                                        <div className="fw-medium text-dark">
                                                                            {employee.employee_full_name}
                                                                        </div>
                                                                        <small className="text-muted">
                                                                            ID: {employee.employee_id}
                                                                        </small>
                                                                    </div>
                                                                    {formData.employee === employee.employee_id && (
                                                                        <IconifyIcon icon="solar:check-circle-bold" className="text-white fs-18" />
                                                                    )}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* No Results Message */}
                                                {showEditEmployeeDropdown && editEmployeeSearch && filteredEmployeesForEdit.length === 0 && (
                                                    <div className="position-absolute w-100 bg-white border rounded shadow-lg mt-1 z-3">
                                                        <div className="text-center py-3 text-muted">
                                                            <IconifyIcon icon="solar:user-cross-broken" className="fs-24 mb-2" />
                                                            <div>No employees found</div>
                                                            <small>Try a different search term</small>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Selected Employee Display */}
                                                {formData.employee && !showEditEmployeeDropdown && (
                                                    <div className="mt-2 p-2 bg-light rounded d-flex align-items-center gap-2">
                                                        <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                            <IconifyIcon icon="solar:user-broken" className="text-primary fs-18" />
                                                        </div>
                                                        <div className="flex-grow-1">
                                                            <div className="fw-medium text-dark">
                                                                {employees.find(e => e.employee_id === formData.employee)?.employee_full_name}
                                                            </div>
                                                            <small className="text-muted">
                                                                ID: {formData.employee}
                                                            </small>
                                                        </div>
                                                        <AppButton
                                                            variant="link"
                                                            size="sm"
                                                            className="text-danger p-0"
                                                            onClick={() => {
                                                                setFormData(prev => ({ ...prev, employee: '' }));
                                                                setEditEmployeeSearch('');
                                                            }}
                                                        >
                                                            <IconifyIcon icon="solar:close-circle-broken" className="fs-18" />
                                                        </AppButton>
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <div className="text-center p-3 bg-light rounded">
                                                <IconifyIcon icon="solar:buildings-2-broken" className="fs-24 text-muted mb-2" />
                                                <div className="text-muted">Select a company first to choose employees</div>
                                            </div>
                                        )}
                                    </div>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bonus Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="bonus_type"
                                        value={formData.bonus_type}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.bonus_type}
                                        disabled={!formData.company}
                                    >
                                        <option value="">{formData.company ? "Select Bonus Type" : "Select company first"}</option>
                                        {getFilteredBonusTypesByCompany().map(bonusType => (
                                            <option key={bonusType.id} value={bonusType.id}>
                                                {bonusType.bonus_name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.bonus_type}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Pay Period</Form.Label>
                                    <Form.Select
                                        name="pay_period"
                                        value={formData.pay_period}
                                        onChange={handleInputChange}
                                        disabled={!formData.company}
                                    >
                                        <option value="">{formData.company ? "Select Pay Period (Optional)" : "Select company first"}</option>
                                        {getFilteredPayPeriodsByCompany().map(period => (
                                            <option key={period.id} value={period.id}>
                                                {period.period_name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bonus Amount <span className="text-danger">*</span></Form.Label>
                                    <div className="position-relative">
                                        <Form.Control
                                            type="number"
                                            name="bonus_amount"
                                            value={formData.bonus_amount}
                                            onChange={handleInputChange}
                                            placeholder="Select employee and bonus type first"
                                            step="0.01"
                                            min="0"
                                            isInvalid={!!formErrors.bonus_amount}
                                            disabled={!formData.employee || !formData.bonus_type || fetchingBonusAmount}
                                        />
                                        {fetchingBonusAmount && (
                                            <div className="position-absolute top-50 end-0 translate-middle-y me-3">
                                                <Spinner animation="border" size="sm" />
                                            </div>
                                        )}
                                    </div>
                                    {(!formData.company) && (
                                        <Form.Text className="text-muted">
                                            Please select company first
                                        </Form.Text>
                                    )}
                                    {formData.company && (!formData.employee || !formData.bonus_type) && (
                                        <Form.Text className="text-muted">
                                            Please select both employee and bonus type to enable this field
                                        </Form.Text>
                                    )}
                                    {bonusAmountFetched && formData.employee && formData.bonus_type && (
                                        <Form.Text className="text-success">
                                            Amount fetched based on bonus type. You can modify it if needed.
                                        </Form.Text>
                                    )}
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.bonus_amount}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bonus Date <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="bonus_date"
                                        value={formData.bonus_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.bonus_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.bonus_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={12}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Remarks</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        name="remarks"
                                        value={formData.remarks}
                                        onChange={handleInputChange}
                                        placeholder="Enter remarks (optional)"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitLoading || employeeLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleEditSubmit}
                            disabled={submitLoading || employeeLoading || fetchingBonusAmount}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Record
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* View Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Bonus Record Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedBonusRecord && (
                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Company</label>
                                        <div className="fw-medium">{selectedBonusRecord.company_name}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Employee</label>
                                        <div className="fw-medium">{selectedBonusRecord.employee_name}</div>
                                        <small className="text-muted">ID: {selectedBonusRecord.employee_id}</small>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Bonus Type</label>
                                        <div className="fw-medium">{selectedBonusRecord.bonus_type_name}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Bonus Amount</label>
                                        <div className="fw-medium">৳{formatCurrency(selectedBonusRecord.bonus_amount)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Bonus Date</label>
                                        <div className="fw-medium">{new Date(selectedBonusRecord.bonus_date).toLocaleDateString()}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label text-muted">Status</label>
                                        <div>{getStatusBadge(selectedBonusRecord.status)}</div>
                                    </div>
                                </Col>
                                {selectedBonusRecord.approved_by_name && (
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label text-muted">Approved By</label>
                                            <div className="fw-medium">{selectedBonusRecord.approved_by_name}</div>
                                            <small className="text-muted">{new Date(selectedBonusRecord.approved_at).toLocaleString()}</small>
                                        </div>
                                    </Col>
                                )}
                                {selectedBonusRecord.remarks && (
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label text-muted">Remarks</label>
                                            <div>{selectedBonusRecord.remarks}</div>
                                        </div>
                                    </Col>
                                )}
                            </Row>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && selectedBonusRecord && selectedBonusRecord.status !== 'PAID' && (
                            <AppButton variant="primary" onClick={() => {
                                setShowViewModal(false);
                                handleEditClick(selectedBonusRecord);
                            }}>
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Record
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Approve Modal */}
                <Modal show={showApproveModal} onHide={() => setShowApproveModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-success">
                            <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                            Approve Bonus Record
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedBonusRecord && (
                            <div>
                                <div className="text-center mb-4">
                                    <IconifyIcon icon="solar:check-circle-broken" className="fs-48 text-success mb-3" />
                                    <h5>Approve this bonus record?</h5>
                                    <p className="text-muted">
                                        Employee: <strong>{selectedBonusRecord.employee_name}</strong><br />
                                        Amount: <strong>৳{formatCurrency(selectedBonusRecord.bonus_amount)}</strong>
                                    </p>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label>Approval Remarks (Optional)</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        value={approvalRemarks}
                                        onChange={(e) => setApprovalRemarks(e.target.value)}
                                        placeholder="Enter approval remarks..."
                                    />
                                </Form.Group>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowApproveModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="success"
                            onClick={handleApproveSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Approving...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Approve Record
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Reject Modal */}
                <Modal show={showRejectModal} onHide={() => setShowRejectModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:close-circle-broken" className="me-2" />
                            Reject Bonus Record
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedBonusRecord && (
                            <div>
                                <div className="text-center mb-4">
                                    <IconifyIcon icon="solar:close-circle-broken" className="fs-48 text-danger mb-3" />
                                    <h5>Reject this bonus record?</h5>
                                    <p className="text-muted">
                                        Employee: <strong>{selectedBonusRecord.employee_name}</strong><br />
                                        Amount: <strong>৳{formatCurrency(selectedBonusRecord.bonus_amount)}</strong>
                                    </p>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label>Rejection Remarks (Optional)</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        value={approvalRemarks}
                                        onChange={(e) => setApprovalRemarks(e.target.value)}
                                        placeholder="Enter rejection reason..."
                                    />
                                </Form.Group>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowRejectModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={handleRejectSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Rejecting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                    Reject Record
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Delete Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Delete Bonus Record
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedBonusRecord && (
                            <div>
                                <div className="text-center mb-4">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="fs-48 text-danger mb-3" />
                                    <h5>Are you sure you want to delete this bonus record?</h5>
                                    <p className="text-muted">
                                        This action cannot be undone. The bonus record for &quot;<strong>{selectedBonusRecord.employee_name}</strong>&quot; will be permanently deleted.
                                    </p>
                                </div>

                                <Alert variant="warning" className="d-flex align-items-center">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <div>
                                        <strong>Warning:</strong> This bonus record cannot be deleted if it has been paid.
                                    </div>
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={handleDeleteConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Delete Record
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Upload Modal */}
                <Modal show={showBulkUploadModal} onHide={handleBulkModalClose} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:upload-broken" className="me-2" />
                            Bulk Add Bonus Records
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {!bulkResults ? (
                            <div>
                                <Alert variant="info" className="mb-4">
                                    <h6 className="alert-heading">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        How to bulk add bonus records:
                                    </h6>
                                    <ol className="mb-0 ps-3">
                                        <li>Select your company</li>
                                        <li>Download the Excel template</li>
                                        <li>Fill in bonus record information in the template</li>
                                        <li>Upload the completed file</li>
                                    </ol>
                                </Alert>

                                {/* Company Selection */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Select Company <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Select
                                                value={selectedCompany}
                                                onChange={handleCompanyChange}
                                                disabled={bulkLoading || validatingFile}
                                            >
                                                <option value="">Choose a company...</option>
                                                {companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Template Download */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <div className="bg-light p-3 rounded">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <div>
                                                    <h6 className="mb-1">Step 1: Download Template</h6>
                                                    <small className="text-muted">
                                                        Download the Excel template with your company&apos;s employees,
                                                        bonus types, and pay periods
                                                    </small>
                                                </div>
                                                <AppButton
                                                    variant="outline-primary"
                                                    onClick={handleDownloadTemplate}
                                                    disabled={!selectedCompany || downloadingTemplate}
                                                >
                                                    {downloadingTemplate ? (
                                                        <>
                                                            <Spinner animation="border" size="sm" className="me-2" />
                                                            Downloading...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <IconifyIcon icon="solar:download-broken" className="me-1" />
                                                            Download Template
                                                        </>
                                                    )}
                                                </AppButton>
                                            </div>
                                        </div>
                                    </Col>
                                </Row>

                                {/* File Upload with Validation */}
                                <Row className="mb-3">
                                    <Col md={12}>
                                        <Form.Group>
                                            <Form.Label className="fw-medium">
                                                Step 2: Upload Completed File <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="file"
                                                id="bulk-upload-file"
                                                accept=".xlsx,.xls"
                                                onChange={handleFileChange}
                                                disabled={!selectedCompany || bulkLoading || validatingFile}
                                            />
                                            <Form.Text className="text-muted">
                                                {!selectedCompany
                                                    ? "Please select a company first to enable file upload"
                                                    : "Supported formats: .xlsx, .xls (Max size: 10MB)"
                                                }
                                            </Form.Text>

                                            {/* File Selection Status */}
                                            {bulkFile && (
                                                <div className="mt-2">
                                                    <small className="text-info">
                                                        <IconifyIcon icon="solar:document-broken" className="me-1" />
                                                        Selected: {bulkFile.name} ({(bulkFile.size / 1024 / 1024).toFixed(2)} MB)
                                                    </small>
                                                </div>
                                            )}
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Validation Progress */}
                                {validatingFile && (
                                    <Row className="mb-3">
                                        <Col md={12}>
                                            <Alert variant="info" className="mb-0">
                                                <div className="d-flex align-items-center">
                                                    <Spinner animation="border" size="sm" className="me-3" />
                                                    <div>
                                                        <h6 className="mb-1">Validating Excel File...</h6>
                                                        <small>Please wait while we check your data for errors</small>
                                                    </div>
                                                </div>
                                            </Alert>
                                        </Col>
                                    </Row>
                                )}

                                {/* Validation Results */}
                                {validationResults && !validatingFile && (
                                    <Row className="mb-3">
                                        <Col md={12}>
                                            {validationResults.error ? (
                                                <Alert variant="danger">
                                                    <h6 className="alert-heading">
                                                        <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                                        File Validation Failed
                                                    </h6>
                                                    <p className="mb-0">{validationResults.error}</p>
                                                </Alert>
                                            ) : (
                                                <Alert variant="success">
                                                    <h6 className="alert-heading">
                                                        <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                        File Validation Successful!
                                                    </h6>
                                                    <p className="mb-0">
                                                        File appears to be valid and ready for upload.
                                                    </p>
                                                </Alert>
                                            )}
                                        </Col>
                                    </Row>
                                )}
                            </div>
                        ) : (
                            // Results Display
                            <div>
                                {bulkResults.error ? (
                                    <Alert variant="danger">
                                        <h6 className="alert-heading">
                                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                            Upload Failed
                                        </h6>
                                        <p className="mb-0">{bulkResults.error}</p>
                                    </Alert>
                                ) : (
                                    <div>
                                        <Alert variant="success">
                                            <h6 className="alert-heading">
                                                <IconifyIcon icon="solar:check-circle-broken" className="me-2" />
                                                Upload Successful!
                                            </h6>
                                            <p className="mb-0">{bulkResults.msg}</p>
                                        </Alert>

                                        {bulkResults.errors && bulkResults.errors.length > 0 && (
                                            <Alert variant="warning" className="mt-3">
                                                <h6 className="alert-heading">
                                                    <IconifyIcon icon="solar:warning-circle-broken" className="me-2" />
                                                    Some Issues Found ({bulkResults.errors.length} errors)
                                                </h6>
                                                <div className="mt-2" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                                    {bulkResults.errors.map((error, index) => (
                                                        <div key={index} className="small text-dark mb-1 border-bottom pb-1">
                                                            • {error}
                                                        </div>
                                                    ))}
                                                </div>
                                                <div className="mt-3 p-3 bg-warning bg-opacity-10 rounded">
                                                    <h6 className="text-warning mb-2">
                                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                                        How to fix these errors:
                                                    </h6>
                                                    <ul className="small mb-0">
                                                        <li>Download a fresh template to ensure correct format</li>
                                                        <li>Check that all required fields are filled</li>
                                                        <li>Verify employee IDs exist in your company</li>
                                                        <li>Ensure bonus type codes are valid</li>
                                                        <li>Check that dates are in YYYY-MM-DD format</li>
                                                        <li>Make sure bonus amounts are positive numbers</li>
                                                    </ul>
                                                </div>
                                            </Alert>
                                        )}
                                    </div>
                                )}

                                <div className="text-center mt-3">
                                    <AppButton
                                        variant="outline-primary"
                                        onClick={() => setBulkResults(null)}
                                        className="me-2"
                                    >
                                        Upload Another File
                                    </AppButton>
                                    <AppButton variant="primary" onClick={handleBulkModalClose}>
                                        Close
                                    </AppButton>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    {!bulkResults && (
                        <Modal.Footer>
                            <AppButton variant="secondary" onClick={handleBulkModalClose}>
                                Cancel
                            </AppButton>
                            <AppButton
                                variant="primary"
                                onClick={handleBulkUpload}
                                disabled={!selectedCompany || !bulkFile || bulkLoading || validatingFile || !isValidFile}
                            >
                                {bulkLoading ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Processing...
                                    </>
                                ) : validatingFile ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Validating...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:upload-broken" className="me-1" />
                                        Upload Bonus Records
                                    </>
                                )}
                            </AppButton>
                        </Modal.Footer>
                    )}
                </Modal>

                {/* Mark as Paid Modal */}
                <Modal show={showMarkAsPaidModal} onHide={() => setShowMarkAsPaidModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-info">
                            <IconifyIcon icon="solar:money-bag-broken" className="me-2" />
                            Mark Bonus as Paid
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedBonusRecord && (
                            <>
                                <div className="text-center mb-4">
                                    <IconifyIcon icon="solar:money-bag-broken" className="fs-48 text-info mb-3" />
                                    <h5>Mark this bonus as paid?</h5>
                                    <p className="text-muted">
                                        This will update the bonus status to &quot;Paid&quot; and cannot be undone.
                                    </p>
                                </div>

                                <div className="bg-light rounded p-3">
                                    <h6 className="mb-2">Bonus Record Details:</h6>
                                    <div className="row">
                                        <div className="col-6">
                                            <small className="text-muted">Employee:</small>
                                            <div className="fw-medium">{selectedBonusRecord.employee_name}</div>
                                        </div>
                                        <div className="col-6">
                                            <small className="text-muted">Company:</small>
                                            <div className="fw-medium">{selectedBonusRecord.company_name}</div>
                                        </div>
                                        <div className="col-6 mt-2">
                                            <small className="text-muted">Bonus Type:</small>
                                            <div className="fw-medium">{selectedBonusRecord.bonus_type_name}</div>
                                        </div>
                                        <div className="col-6 mt-2">
                                            <small className="text-muted">Amount:</small>
                                            <div className="fw-medium text-success">৳{formatCurrency(selectedBonusRecord.bonus_amount)}</div>
                                        </div>
                                        <div className="col-6 mt-2">
                                            <small className="text-muted">Date:</small>
                                            <div className="fw-medium">{new Date(selectedBonusRecord.bonus_date).toLocaleDateString()}</div>
                                        </div>
                                        <div className="col-6 mt-2">
                                            <small className="text-muted">Current Status:</small>
                                            <div>{getStatusBadge(selectedBonusRecord.status)}</div>
                                        </div>
                                    </div>
                                </div>

                                <Alert variant="info" className="mt-3 mb-0">
                                    <div className="d-flex align-items-start">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1" />
                                        <small>
                                            Once marked as paid, this record cannot be edited or deleted. Please ensure the payment has been processed before confirming.
                                        </small>
                                    </div>
                                </Alert>
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowMarkAsPaidModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="info"
                            onClick={handleMarkAsPaidConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Confirm Payment
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .hover-shadow:hover {
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                        transform: translateY(-1px);
                        transition: all 0.2s ease;
                    }

                    .table-hover tbody tr:hover {
                        background-color: rgba(0, 0, 0, 0.02);
                    }

                    .avatar-sm {
                        width: 32px;
                        height: 32px;
                        font-size: 0.875rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .cursor-pointer {
                        cursor: pointer;
                    }

                    .hover-bg-light:hover {
                        background-color: #f8f9fa;
                    }

                    .fs-12 {
                        font-size: 0.75rem;
                    }

                    .fs-15 {
                        font-size: 0.9375rem;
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

                    /* Searchable Dropdown Styles */
                    .list-group-item-action:hover {
                        background-color: #f8f9fa;
                    }

                    .list-group-item-action.active {
                        background-color: #0d6efd;
                        border-color: #0d6efd;
                    }

                    .list-group-item-action.active:hover {
                        background-color: #0b5ed7;
                    }

                    /* Filter Dropdown Compact Styles */
                    .employee-filter-dropdown .list-group-item {
                        padding: 0.5rem 0.75rem;
                    }

                    .employee-filter-dropdown .avatar-sm {
                        width: 24px;
                        height: 24px;
                        font-size: 0.75rem;
                    }

                    .employee-filter-dropdown .list-group-item-action:hover {
                        background-color: #f8f9fa;
                    }

                    .employee-filter-dropdown .list-group-item-action.active {
                        background-color: #0d6efd;
                        border-color: #0d6efd;
                    }

                    .employee-filter-dropdown .list-group-item-action.active:hover {
                        background-color: #0b5ed7;
                    }

                    /* Separate modal dropdown styles */
                    .employee-modal-dropdown .list-group-item {
                        padding: 0.75rem 1rem;
                    }

                    .employee-modal-dropdown .avatar-sm {
                        width: 32px;
                        height: 32px;
                        font-size: 0.875rem;
                    }

                    /* Dropdown z-index management */
                    .employee-filter-dropdown .position-absolute {
                        z-index: 1030;
                    }

                    .employee-modal-dropdown .position-absolute {
                        z-index: 1060;
                    }

                    /* Smooth scrollbar for dropdown */
                    .position-absolute::-webkit-scrollbar {
                        width: 6px;
                    }

                    .position-absolute::-webkit-scrollbar-track {
                        background: #f1f1f1;
                        border-radius: 10px;
                    }

                    .position-absolute::-webkit-scrollbar-thumb {
                        background: #888;
                        border-radius: 10px;
                    }

                    .position-absolute::-webkit-scrollbar-thumb:hover {
                        background: #555;
                    }

                    /* Dropdown animation */
                    .position-absolute {
                        animation: slideDown 0.2s ease-out;
                    }

                    @keyframes slideDown {
                        from {
                            opacity: 0;
                            transform: translateY(-10px);
                        }
                        to {
                            opacity: 1;
                            transform: translateY(0);
                        }
                    }

                    /* Badge animation */
                    .bg-light.rounded {
                        animation: fadeIn 0.2s ease-in;
                    }

                    @keyframes fadeIn {
                        from {
                            opacity: 0;
                            transform: translateY(-5px);
                        }
                        to {
                            opacity: 1;
                            transform: translateY(0);
                        }
                    }

                    /* Input group button sizing */
                    .input-group .btn-outline-secondary {
                        border-color: #ced4da;
                    }

                    .input-group .btn-outline-secondary:hover {
                        background-color: #dc3545;
                        border-color: #dc3545;
                        color: white;
                    }

                    /* Selected employee badge */
                    .bg-light {
                        transition: all 0.2s ease;
                    }

                    .bg-light:hover {
                        background-color: #e9ecef !important;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default BonusRecordPage;