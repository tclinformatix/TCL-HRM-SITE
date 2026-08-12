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
import { useRouter } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import { secureTokenManager } from '@/utils/secureTokenManager';

const OvertimeRecordPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');
    const searchParams = useSearchParams();
    const router = useRouter();

    // States
    const [selectedCompanyForFilter, setSelectedCompanyForFilter] = useState('');
    const [employeeSearch, setEmployeeSearch] = useState('');
    const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
    const [overtimeRecords, setOvertimeRecords] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [overtimeTypes, setOvertimeTypes] = useState([]);
    const [payPeriods, setPayPeriods] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [employeeFilter, setEmployeeFilter] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [overtimeTypeFilter, setOvertimeTypeFilter] = useState('');
    const [payPeriodFilter, setPayPeriodFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [employeeFilterSearch, setEmployeeFilterSearch] = useState('');
    const [showEmployeeFilterDropdown, setShowEmployeeFilterDropdown] = useState(false);
    const [singleRecordMode, setSingleRecordMode] = useState(false);
    const [singleRecordId, setSingleRecordId] = useState(null);

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);

    // Form states
    const [selectedOvertimeRecord, setSelectedOvertimeRecord] = useState(null);
    const [formData, setFormData] = useState({
        employee: '',
        overtime_type: '',
        pay_period: '',
        overtime_date: new Date().toISOString().split('T')[0],
        hours_worked: '',
        hourly_rate: '',
        remarks: ''
    });

    const [selectedPayPeriod, setSelectedPayPeriod] = useState(null);
    const [showPayPeriodList, setShowPayPeriodList] = useState(true);

    const [approvalRemarks, setApprovalRemarks] = useState('');

    const [formErrors, setFormErrors] = useState({});
    const [apiErrors, setApiErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Status choices from model
    const STATUS_CHOICES = [
        { value: 'PENDING', label: 'Pending Approval' },
        { value: 'APPROVED', label: 'Approved' },
        { value: 'REJECTED', label: 'Rejected' },
        { value: 'PAID', label: 'Paid' }
    ];

    // Helper functions for data mapping
    const getCompanyNameByEmployeeId = (employeeIdDisplay) => {
        const employee = employees.find(emp => emp.employee_id === employeeIdDisplay);
        return employee ? employee.employee_company_name : 'Unknown Company';
    };

    const findOvertimeTypeIdByName = useCallback((typeName) => {
        const type = overtimeTypes.find(ot => ot.overtime_name === typeName);
        return type ? type.id.toString() : '';
    }, [overtimeTypes]);

    const findPayPeriodIdByName = useCallback((periodName) => {
        const period = payPeriods.find(pp => pp.period_name === periodName);
        return period ? period.id.toString() : '';
    }, [payPeriods]);

    const findEmployeeIdByDisplay = useCallback((employeeIdDisplay) => {
        const employee = employees.find(emp => emp.employee_id === employeeIdDisplay);
        return employee ? employee.employee_id : '';
    }, [employees]);

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('overtime-records', [
        'view', 'create', 'update', 'delete', 'approve'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canApprove: hasPermission('approve'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // ==================== API FUNCTIONS ====================

    const fetchOvertimeRecords = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/overtime-records/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setOvertimeRecords(data || []);
            } else {
                throw new Error('Failed to fetch overtime records');
            }
        } catch (error) {
            // console.error('Error fetching overtime records:', error);
            showAlert('Failed to fetch overtime records', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchSingleOvertimeRecord = useCallback(async (id) => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/overtime-records/${id}/fetch-overtime-record/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setOvertimeRecords([data]); // Set as array with single record
                setSingleRecordMode(true);
                setSingleRecordId(id);
            } else {
                throw new Error('Failed to fetch overtime record');
            }
        } catch (error) {
            showAlert('Failed to fetch overtime record', 'danger');
            setOvertimeRecords([]);
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchRelatedData = useCallback(async () => {
        try {

            const promises = [];

            // Fetch employees
            promises.push(
                fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                    headers: { 'Authorization': `Bearer ${API_TOKEN}` }
                }).then(async (response) => {
                    if (response.ok) {
                        const data = await response.json();
                        console.log('Employees API response:', data);
                        setEmployees(Array.isArray(data) ? data : data.results || data.data || []);
                    } else {
                        console.error('Failed to fetch employees');
                        setEmployees([]);
                    }
                }).catch(error => {
                    console.error('Error fetching employees:', error);
                    setEmployees([]);
                })
            );

            // Fetch companies
            promises.push(
                fetch(`${API_BASE_URL}/api/business_company/company/fetch-all/`, {
                    headers: { 'Authorization': `Bearer ${API_TOKEN}` }
                }).then(async (response) => {
                    if (response.ok) {
                        const data = await response.json();
                        console.log('Companies API response:', data);
                        setCompanies(Array.isArray(data) ? data : data.results || data.data || []);
                    } else {
                        console.error('Failed to fetch companies');
                        setCompanies([]);
                    }
                }).catch(error => {
                    console.error('Error fetching companies:', error);
                    setCompanies([]);
                })
            );

            // Fetch overtime types
            promises.push(
                fetch(`${API_BASE_URL}/api/service_payroll/overtime-types/fetch-all/`, {
                    headers: { 'Authorization': `Bearer ${API_TOKEN}` }
                }).then(async (response) => {
                    if (response.ok) {
                        const data = await response.json();
                        console.log('Overtime types API response:', data);
                        setOvertimeTypes(Array.isArray(data) ? data : data.results || data.data || []);
                    } else {
                        console.error('Failed to fetch overtime types');
                        setOvertimeTypes([]);
                    }
                }).catch(error => {
                    console.error('Error fetching overtime types:', error);
                    setOvertimeTypes([]);
                })
            );

            // Fetch pay periods
            promises.push(
                fetch(`${API_BASE_URL}/api/service_payroll/pay-periods/fetch-all/`, {
                    headers: { 'Authorization': `Bearer ${API_TOKEN}` }
                }).then(async (response) => {
                    if (response.ok) {
                        const data = await response.json();
                        console.log('Pay periods API response:', data);
                        setPayPeriods(Array.isArray(data) ? data : data.results || data.data || []);
                    } else {
                        console.error('Failed to fetch pay periods');
                        setPayPeriods([]);
                    }
                }).catch(error => {
                    console.error('Error fetching pay periods:', error);
                    setPayPeriods([]);
                })
            );

            // Wait for all promises to complete
            await Promise.all(promises);

        } catch (error) {
            console.error('Error in fetchRelatedData:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            const loadData = async () => {
                await fetchRelatedData();

                // Check for ID parameter in URL
                const id = searchParams.get('id');
                if (id) {
                    await fetchSingleOvertimeRecord(id);
                } else {
                    await fetchOvertimeRecords();
                }
            };
            loadData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, searchParams, fetchOvertimeRecords, fetchRelatedData, fetchSingleOvertimeRecord]);

    const createOvertimeRecord = async (recordData) => {
        console.log('Creating overtime record with data:', recordData);

        const response = await fetch(`${API_BASE_URL}/api/service_payroll/overtime-records/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(recordData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error('Create error:', errorData);

            if (response.status === 400) {
                // Handle validation errors
                throw { type: 'validation', errors: errorData };
            } else {
                throw new Error(errorData.error || errorData.message || 'Failed to create overtime record');
            }
        }

        return response.json();
    };

    const updateOvertimeRecord = async (id, recordData) => {
        console.log('Updating overtime record with data:', { id, recordData });

        const response = await fetch(`${API_BASE_URL}/api/service_payroll/overtime-records/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(recordData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error('Update error:', errorData);

            if (response.status === 400) {
                // Handle validation errors
                throw { type: 'validation', errors: errorData };
            } else {
                throw new Error(errorData.error || errorData.message || 'Failed to update overtime record');
            }
        }

        return response.json();
    };

    const deleteOvertimeRecord = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/overtime-records/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete overtime record');
        }
    };

    const approveOvertimeRecord = async (id, approvalData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/overtime-records/${id}/approve/`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(approvalData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to approve overtime record');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const formatTimeHours = (decimalHours) => {
        if (!decimalHours || decimalHours === 0) return '0 hours';

        const hours = Math.floor(decimalHours);
        const minutes = Math.round((decimalHours - hours) * 60);

        if (hours === 0) {
            return `${minutes} minutes`;
        } else if (minutes === 0) {
            return `${hours} hour${hours > 1 ? 's' : ''}`;
        } else {
            return `${hours} hour${hours > 1 ? 's' : ''} ${minutes} minutes`;
        }
    };

    const resetForm = () => {
        setFormData({
            employee: '',
            overtime_type: '',
            pay_period: '',
            overtime_date: new Date().toISOString().split('T')[0],
            hours_worked: '',
            hourly_rate: '',
            remarks: ''
        });
        setFormErrors({});
        setApiErrors({});
        setSelectedOvertimeRecord(null);
        setEmployeeSearch('');
        setShowEmployeeDropdown(false);
        setSelectedCompanyForFilter('');
    };

    const filteredEmployees = useMemo(() => {
        let baseEmployees = employees;

        // Filter by company first if company is selected in filters
        if (selectedCompanyForFilter) {
            baseEmployees = employees.filter(emp => emp.employee_company?.toString() === selectedCompanyForFilter?.toString());
        }

        // Then filter by search term
        if (!employeeSearch) return baseEmployees.slice(0, 10);
        return baseEmployees.filter(employee =>
            employee.employee_full_name?.toLowerCase().includes(employeeSearch.toLowerCase()) ||
            employee.employee_id?.toLowerCase().includes(employeeSearch.toLowerCase()) ||
            employee.employee_company_name?.toLowerCase().includes(employeeSearch.toLowerCase())
        ).slice(0, 10);
    }, [employees, employeeSearch, selectedCompanyForFilter]);

    const filteredEmployeesForFilter = useMemo(() => {
        if (!companyFilter) return employees;
        return employees.filter(emp => emp.employee_company?.toString() === companyFilter?.toString());
    }, [employees, companyFilter]);

    const filteredEmployeesForFilterDropdown = useMemo(() => {
        let baseEmployees = employees;

        // Filter by company first if company is selected
        if (companyFilter) {
            baseEmployees = employees.filter(emp => emp.employee_company?.toString() === companyFilter?.toString());
        }

        // Then filter by search term
        if (!employeeFilterSearch) return baseEmployees.slice(0, 15);
        return baseEmployees.filter(employee =>
            employee.employee_full_name?.toLowerCase().includes(employeeFilterSearch.toLowerCase()) ||
            employee.employee_id?.toLowerCase().includes(employeeFilterSearch.toLowerCase())
        ).slice(0, 15);
    }, [employees, employeeFilterSearch, companyFilter]);

    const validateForm = () => {
        const errors = {};

        if (!formData.employee) {
            errors.employee = 'Employee is required';
        }
        if (!formData.overtime_type) {
            errors.overtime_type = 'Overtime type is required';
        }
        if (!formData.pay_period) {
            errors.pay_period = 'Pay period is required';
        }
        if (!formData.overtime_date) {
            errors.overtime_date = 'Overtime date is required';
        }
        if (!formData.hours_worked || formData.hours_worked <= 0) {
            errors.hours_worked = 'Hours worked must be greater than 0';
        }
        if (formData.hours_worked > 24) {
            errors.hours_worked = 'Hours worked cannot exceed 24 hours per day';
        }
        if (!formData.hourly_rate || formData.hourly_rate <= 0) {
            errors.hourly_rate = 'Hourly rate must be greater than 0';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleCreateClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create overtime records', 'warning');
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

    const handleEditClick = async (overtimeRecord) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update overtime records', 'warning');
            return;
        }

        if (overtimeRecord.status === 'PAID') {
            showAlert('Cannot edit paid overtime records', 'warning');
            return;
        }

        setSelectedOvertimeRecord(overtimeRecord);

        // Find the employee to get company info
        const selectedEmployee = employees.find(e => e.employee_id === overtimeRecord.employee_id_display);

        // Find IDs from names since API doesn't provide them
        const overtimeTypeId = findOvertimeTypeIdByName(overtimeRecord.overtime_type_name);
        const payPeriodId = findPayPeriodIdByName(overtimeRecord.pay_period_name);
        const employeeId = findEmployeeIdByDisplay(overtimeRecord.employee_id_display);

        console.log('Edit data mapping:', {
            originalRecord: overtimeRecord,
            foundEmployee: selectedEmployee,
            overtimeTypeId,
            payPeriodId,
            employeeId
        });

        setFormData({
            employee: employeeId,
            overtime_type: overtimeTypeId,
            pay_period: payPeriodId,
            overtime_date: overtimeRecord.overtime_date || new Date().toISOString().split('T')[0],
            hours_worked: overtimeRecord.hours_worked?.toString() || '',
            hourly_rate: overtimeRecord.hourly_rate?.toString() || '',
            remarks: overtimeRecord.remarks || ''
        });

        // Set company and employee for modal
        if (selectedEmployee) {
            setSelectedCompanyForFilter(selectedEmployee.employee_company?.toString() || '');
            setEmployeeSearch(selectedEmployee.employee_full_name || '');
        }

        setShowEmployeeDropdown(false);
        setFormErrors({});
        setApiErrors({});
        setShowEditModal(true);
    };

    const handleViewClick = (overtimeRecord) => {
        setSelectedOvertimeRecord(overtimeRecord);
        setShowViewModal(true);
    };

    const handleDeleteClick = (overtimeRecord) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete overtime records', 'warning');
            return;
        }

        if (['APPROVED', 'PAID'].includes(overtimeRecord.status)) {
            showAlert('Cannot delete approved or paid overtime records', 'warning');
            return;
        }

        setSelectedOvertimeRecord(overtimeRecord);
        setShowDeleteModal(true);
    };

    const handleApproveClick = (overtimeRecord) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve overtime records', 'warning');
            return;
        }

        if (overtimeRecord.status !== 'PENDING') {
            showAlert('Only pending overtime records can be approved', 'warning');
            return;
        }

        setSelectedOvertimeRecord(overtimeRecord);
        setApprovalRemarks('');
        setShowApproveModal(true);
    };

    const handleRejectClick = (overtimeRecord) => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to reject overtime records', 'warning');
            return;
        }

        if (overtimeRecord.status !== 'PENDING') {
            showAlert('Only pending overtime records can be rejected', 'warning');
            return;
        }

        setSelectedOvertimeRecord(overtimeRecord);
        setApprovalRemarks('');
        setShowRejectModal(true);
    };

    // Form handlers
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        if (formErrors[name]) {
            setFormErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }

        // Clear API errors when user starts typing
        if (apiErrors[name]) {
            setApiErrors(prev => ({
                ...prev,
                [name]: []
            }));
        }
    };

    const handleApprovalRemarksChange = (e) => {
        setApprovalRemarks(e.target.value);
    };

    const handleCreateSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        setApiErrors({});
        try {
            await createOvertimeRecord(formData);
            setShowCreateModal(false);
            resetForm();
            await fetchOvertimeRecords();
            showAlert('Overtime record created successfully!', 'success');
        } catch (error) {
            if (error.type === 'validation') {
                setApiErrors(error.errors);
            } else {
                showAlert(error.message, 'danger');
            }
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleEditSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        setApiErrors({});
        try {
            await updateOvertimeRecord(selectedOvertimeRecord.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchOvertimeRecords();
            showAlert('Overtime record updated successfully!', 'success');
        } catch (error) {
            if (error.type === 'validation') {
                setApiErrors(error.errors);
            } else {
                showAlert(error.message, 'danger');
            }
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteOvertimeRecord(selectedOvertimeRecord.id);
            setShowDeleteModal(false);
            await fetchOvertimeRecords();
            showAlert('Overtime record deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedOvertimeRecord(null);
        }
    };

    const handleApproveSubmit = async () => {
        setSubmitLoading(true);
        try {
            await approveOvertimeRecord(selectedOvertimeRecord.id, {
                status: 'APPROVED',
                remarks: approvalRemarks
            });
            setShowApproveModal(false);
            setApprovalRemarks('');
            await fetchOvertimeRecords();
            showAlert('Overtime record approved successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleRejectSubmit = async () => {
        setSubmitLoading(true);
        try {
            await approveOvertimeRecord(selectedOvertimeRecord.id, {
                status: 'REJECTED',
                remarks: approvalRemarks
            });
            setShowRejectModal(false);
            setApprovalRemarks('');
            await fetchOvertimeRecords();
            showAlert('Overtime record rejected successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    // ==================== COMPUTED VALUES ====================

    const filteredOvertimeRecords = useMemo(() => {
        let records = overtimeRecords;

        // Filter by selected pay period first
        if (selectedPayPeriod) {
            const payPeriodId = findPayPeriodIdByName(selectedPayPeriod.period_name);
            records = records.filter(record =>
                findPayPeriodIdByName(record.pay_period_name) === payPeriodId
            );
        }

        return records.filter(record => {
            const matchesSearch = searchTerm === '' ||
                record.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                record.employee_id_display?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                record.overtime_type_name?.toLowerCase().includes(searchTerm.toLowerCase());

            // Find employee data for this record
            const employee = employees.find(emp => emp.employee_id === record.employee_id_display);

            const matchesEmployee = employeeFilter === '' ||
                (employee && employee.employee_id === employeeFilter);

            // Fix company filtering - match by employee's company
            let matchesCompany = true;
            if (companyFilter !== '') {
                if (employee) {
                    matchesCompany = employee.employee_company?.toString() === companyFilter?.toString();
                } else {
                    matchesCompany = false;
                }
            }

            const matchesStatus = statusFilter === '' || record.status === statusFilter;

            // Fix overtime type filtering - find by name since API doesn't provide ID
            const matchesOvertimeType = overtimeTypeFilter === '' ||
                findOvertimeTypeIdByName(record.overtime_type_name) === overtimeTypeFilter?.toString();

            // Fix pay period filtering - find by name since API doesn't provide ID
            const matchesPayPeriod = payPeriodFilter === '' ||
                findPayPeriodIdByName(record.pay_period_name) === payPeriodFilter?.toString();

            return matchesSearch && matchesEmployee && matchesCompany && matchesStatus && matchesOvertimeType && matchesPayPeriod;
        });
    }, [overtimeRecords, selectedPayPeriod, searchTerm, employeeFilter, companyFilter, statusFilter, overtimeTypeFilter, payPeriodFilter, employees, findOvertimeTypeIdByName, findPayPeriodIdByName]);

    const getPayPeriodStats = (payPeriod) => {
        const payPeriodId = findPayPeriodIdByName(payPeriod.period_name);
        const periodRecords = overtimeRecords.filter(record =>
            findPayPeriodIdByName(record.pay_period_name) === payPeriodId
        );

        return {
            totalRecords: periodRecords.length,
            pending: periodRecords.filter(r => r.status === 'PENDING').length,
            approved: periodRecords.filter(r => r.status === 'APPROVED').length,
            totalAmount: periodRecords.reduce((sum, r) => sum + (parseFloat(r.total_amount) || 0), 0)
        };
    };

    // Pagination
    const totalPages = Math.ceil(filteredOvertimeRecords.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentOvertimeRecords = filteredOvertimeRecords.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, employeeFilter, companyFilter, statusFilter, overtimeTypeFilter, payPeriodFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setEmployeeFilter('');
        setEmployeeFilterSearch('');
        setShowEmployeeFilterDropdown(false);
        setCompanyFilter('');
        setStatusFilter('');
        setOvertimeTypeFilter('');
        setPayPeriodFilter('');
        setCurrentPage(1);
    };

    useEffect(() => {
        if (companyFilter !== selectedCompanyForFilter) {
            setEmployeeFilter(''); // Reset employee filter when company changes
            setSelectedCompanyForFilter(companyFilter);
        }
    }, [companyFilter, selectedCompanyForFilter]);

    useEffect(() => {
        if (formData.employee && employees.length > 0) {
            const selectedEmployee = employees.find(emp => emp.employee_id?.toString() === formData.employee?.toString());
            if (selectedEmployee && !selectedCompanyForFilter) {
                setSelectedCompanyForFilter(selectedEmployee.employee_company?.toString() || '');
            }
        }
    }, [formData.employee, employees, selectedCompanyForFilter]);

    // Close dropdowns when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            // Check if click is outside the employee modal dropdown
            const isModalDropdownClick = event.target.closest('.employee-modal-dropdown');
            if (!isModalDropdownClick && showEmployeeDropdown) {
                setShowEmployeeDropdown(false);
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
    }, [showEmployeeDropdown, showEmployeeFilterDropdown]);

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

    const getStatusBadge = (status) => {
        const colors = {
            'PENDING': 'warning',
            'APPROVED': 'success',
            'REJECTED': 'danger',
            'PAID': 'info'
        };
        const choice = STATUS_CHOICES.find(s => s.value === status);
        return <Badge bg={colors[status] || 'secondary'} className="fs-12">{choice?.label || status}</Badge>;
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const calculateTotalAmount = (hoursWorked, hourlyRate, rateMultiplier = 1.5) => {
        return hoursWorked * hourlyRate * rateMultiplier;
    };

    // Loading states
    if (permissionsLoading || loading) {
        return (
            <>
                <PageTitle title="Overtime Records Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">
                                        {permissionsLoading ? 'Checking permissions...' :
                                            loading && 'Loading overtime records...'}
                                    </span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="overtime-records" requiredAction="view">
            <>
                <PageTitle title="Overtime Records Management" />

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

                {/* View All Records button when in single record mode */}
                {singleRecordMode && !selectedPayPeriod && (
                    <Row className="mb-3">
                        <Col xl={12}>
                            <AppButton
                                variant="outline-primary"
                                onClick={() => {
                                    setSingleRecordMode(false);
                                    setSingleRecordId(null);
                                    router.push('/attendance/overtime-records');
                                    fetchOvertimeRecords();
                                }}
                            >
                                <IconifyIcon icon="solar:list-broken" className="me-1" />
                                View All Records
                            </AppButton>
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
                {selectedPayPeriod && !singleRecordMode && (
                    <Row className="mb-4">
                        <Col md={3}>
                            <Card className="border-0 bg-primary bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:clock-circle-broken" className="text-primary fs-24 mb-2" />
                                    <h4 className="mb-1 text-primary">{filteredOvertimeRecords.length}</h4>
                                    <p className="text-muted mb-0 fs-12">Total Records</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 bg-warning bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:hourglass-broken" className="text-warning fs-24 mb-2" />
                                    <h4 className="mb-1 text-warning">{filteredOvertimeRecords.filter(r => r.status === 'PENDING').length}</h4>
                                    <p className="text-muted mb-0 fs-12">Pending Approval</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 bg-success bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                    <h4 className="mb-1 text-success">{filteredOvertimeRecords.filter(r => r.status === 'APPROVED').length}</h4>
                                    <p className="text-muted mb-0 fs-12">Approved</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 bg-info bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:card-broken" className="text-info fs-24 mb-2" />
                                    <h4 className="mb-1 text-info">৳{formatCurrency(filteredOvertimeRecords.reduce((sum, r) => sum + (parseFloat(r.total_amount) || 0), 0))}</h4>
                                    <p className="text-muted mb-0 fs-12">Total Amount</p>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Pay Periods List */}
                {showPayPeriodList && !selectedPayPeriod && !singleRecordMode && (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader className="border-bottom">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <CardTitle as={'h4'} className="mb-0">
                                            Pay Periods - Select to View Overtime Records
                                        </CardTitle>
                                    </div>
                                </CardHeader>
                                <CardBody>
                                    {payPeriods.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:calendar-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">No Pay Periods Found</h5>
                                            <p className="text-muted">Please create pay periods first to manage overtime records</p>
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

                {/* Overtime Records Table - Show only when pay period is selected */}
                {(selectedPayPeriod && !showPayPeriodList) || singleRecordMode ? (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader className="border-bottom">
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <div>
                                            <CardTitle as={'h4'} className="mb-1">
                                                {singleRecordMode
                                                    ? `Overtime Record - ID: ${singleRecordId}`
                                                    : `Overtime Records - ${selectedPayPeriod.period_name}`
                                                }
                                            </CardTitle>
                                            {!singleRecordMode && (
                                                <small className="text-muted">
                                                    {new Date(selectedPayPeriod.start_date).toLocaleDateString()} - {new Date(selectedPayPeriod.end_date).toLocaleDateString()}
                                                </small>
                                            )}
                                        </div>
                                        <div className="d-flex gap-2">
                                            {uiPermissions.canCreate && (
                                                <AppButton variant="primary" size="sm" onClick={handleCreateClick}>
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Create Overtime Record
                                                </AppButton>
                                            )}
                                        </div>
                                    </div>

                                    {/* Search and Filters */}
                                    {!singleRecordMode && (
                                        <Row className="g-2">
                                            <Col md={2}>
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

                                            {/* Company Filter - First Priority */}
                                            <Col md={2}>
                                                <Form.Select
                                                    value={companyFilter}
                                                    onChange={(e) => {
                                                        setCompanyFilter(e.target.value);
                                                    }}
                                                >
                                                    <option value="">All Companies</option>
                                                    {companies.length > 0 ? (
                                                        companies.map(company => (
                                                            <option key={company.id} value={company.id}>
                                                                {company.name}
                                                            </option>
                                                        ))
                                                    ) : (
                                                        <option disabled>Loading companies...</option>
                                                    )}
                                                </Form.Select>
                                            </Col>

                                            {/* Employee Filter - Filtered by Company */}
                                            <Col md={2}>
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
                                                            className="position-absolute w-100 border rounded shadow-lg mt-1 z-3"
                                                            style={{ maxHeight: '250px', overflowY: 'auto' }}
                                                        >
                                                            <div className="list-group list-group-flush">
                                                                {/* All Employees Option */}
                                                                <button
                                                                    type="button"
                                                                    className={`list-group-item list-group-item-action ${!employeeFilter ? 'active' : ''
                                                                        }`}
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
                                                                        className={`list-group-item list-group-item-action ${employeeFilter === employee.employee_id ? 'active' : ''
                                                                            }`}
                                                                        onClick={() => {
                                                                            setEmployeeFilter(employee.employee_id);
                                                                            setEmployeeFilterSearch(employee.employee_full_name);
                                                                            setShowEmployeeFilterDropdown(false);
                                                                        }}
                                                                    >
                                                                        <div className="d-flex align-items-center gap-2">
                                                                            <div className="avatar-sm bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center flex-shrink-0">
                                                                                <IconifyIcon icon="solar:user-broken" className="text-primary" style={{ fontSize: '14px' }} />
                                                                            </div>
                                                                            <div className="flex-grow-1 text-start">
                                                                                <div style={{ fontSize: '0.875rem' }}>
                                                                                    {employee.employee_full_name}
                                                                                </div>
                                                                                <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                                                    ID: {employee.employee_id} • {employee.employee_company_name}
                                                                                </small>
                                                                            </div>
                                                                            {employeeFilter === employee.employee_id && (
                                                                                <IconifyIcon icon="solar:check-circle-bold" className=" fs-18" />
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

                                            <Col md={2}>
                                                <Form.Select
                                                    value={overtimeTypeFilter}
                                                    onChange={(e) => setOvertimeTypeFilter(e.target.value)}
                                                >
                                                    <option value="">All Types</option>
                                                    {overtimeTypes.map(type => (
                                                        <option key={type.id} value={type.id}>
                                                            {type.overtime_name}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Col>

                                            <Col md={2}>
                                                <AppButton
                                                    variant="outline-secondary"
                                                    className="w-100"
                                                    onClick={clearFilters}
                                                    disabled={!searchTerm && !employeeFilter && !companyFilter && !statusFilter && !overtimeTypeFilter}
                                                    title="Clear all filters"
                                                >
                                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                    Clear
                                                </AppButton>
                                            </Col>
                                        </Row>
                                    )}

                                    {/* Filter Summary */}
                                    {(searchTerm || employeeFilter || companyFilter || statusFilter || overtimeTypeFilter) && (
                                        <div className="mt-3">
                                            <small className="text-muted">
                                                Showing {filteredOvertimeRecords.length} overtime records
                                                {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                                {companyFilter && <span className="ms-1">• Company: {companies.find(c => c.id?.toString() === companyFilter?.toString())?.name || 'Unknown'}</span>}
                                                {employeeFilter && <span className="ms-1">• Employee: {employees.find(e => e.employee_id?.toString() === employeeFilter?.toString())?.employee_full_name || 'Unknown'}</span>}
                                                {statusFilter && <span className="ms-1">• Status: {STATUS_CHOICES.find(s => s.value === statusFilter)?.label}</span>}
                                                {overtimeTypeFilter && <span className="ms-1">• Type: {overtimeTypes.find(ot => ot.id?.toString() === overtimeTypeFilter?.toString())?.overtime_name}</span>}
                                            </small>
                                        </div>
                                    )}
                                </CardHeader>

                                <CardBody className="p-0">
                                    {currentOvertimeRecords.length === 0 ? (
                                        <div className="text-center py-5">
                                            <IconifyIcon icon="solar:clock-circle-broken" className="fs-48 text-muted mb-3" />
                                            <h5 className="text-muted">
                                                {singleRecordMode ? 'Overtime Record Not Found' : 'No Overtime Records Found'}
                                            </h5>
                                            <p className="text-muted mb-3">
                                                {singleRecordMode
                                                    ? `No overtime record found with ID: ${singleRecordId}`
                                                    : filteredOvertimeRecords.length === 0 && overtimeRecords.length > 0
                                                        ? "Try adjusting your search or filter criteria"
                                                        : selectedPayPeriod
                                                            ? `No overtime records found for ${selectedPayPeriod.period_name}`
                                                            : "No overtime records available"
                                                }
                                            </p>

                                            {singleRecordMode ? (
                                                <AppButton variant="outline-primary" onClick={() => {
                                                    setSingleRecordMode(false);
                                                    setSingleRecordId(null);
                                                    router.push('/attendance/overtime-records');
                                                    fetchOvertimeRecords();
                                                }}>
                                                    <IconifyIcon icon="solar:list-broken" className="me-1" />
                                                    View All Records
                                                </AppButton>
                                            ) : (
                                                <>
                                                    {filteredOvertimeRecords.length === 0 && overtimeRecords.filter(r => findPayPeriodIdByName(r.pay_period_name) === findPayPeriodIdByName(selectedPayPeriod.period_name)).length > 0 ? (
                                                        <AppButton variant="outline-primary" onClick={clearFilters}>
                                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                            Clear Filters
                                                        </AppButton>
                                                    ) : (
                                                        <>
                                                            {uiPermissions.canCreate && (
                                                                <AppButton variant="primary" onClick={handleCreateClick}>
                                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                                    Create Overtime Record
                                                                </AppButton>
                                                            )}
                                                        </>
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
                                                        <th>Employee & Company</th>
                                                        <th>Overtime Type</th>
                                                        <th>Date</th>
                                                        <th>Hours</th>
                                                        <th>Rate</th>
                                                        <th>Total Amount</th>
                                                        <th>Status</th>
                                                        <th style={{ width: '200px' }}>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {currentOvertimeRecords.map((record, idx) => (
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
                                                                            ID: {record.employee_id_display} • {getCompanyNameByEmployeeId(record.employee_id_display)}
                                                                        </small>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <span className="fw-medium text-dark">
                                                                    {record.overtime_type_name}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                <div className="fw-medium text-dark">
                                                                    {new Date(record.overtime_date).toLocaleDateString()}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="fw-medium text-dark">
                                                                    {formatTimeHours(record.hours_worked || 0)}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="fw-medium text-dark">
                                                                    ৳{formatCurrency(record.hourly_rate)}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <div className="fw-medium text-dark">
                                                                    ৳{formatCurrency(record.total_amount)}
                                                                </div>
                                                            </td>
                                                            <td>
                                                                {getStatusBadge(record.status)}
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1 flex-wrap align-items-center">
                                                                    <AppButton
                                                                        variant="light"
                                                                        onClick={() => handleViewClick(record)}
                                                                        className="d-flex align-items-center"
                                                                        title="View record"
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </AppButton>
                                                                    {uiPermissions.canApprove && record.status === 'PENDING' && (
                                                                        <>
                                                                            <AppButton
                                                                                variant="soft-success"
                                                                                onClick={() => handleApproveClick(record)}
                                                                                className="d-flex align-items-center"
                                                                                title="Approve"
                                                                            >
                                                                                <IconifyIcon icon="solar:check-circle-broken" />
                                                                            </AppButton>
                                                                            <AppButton
                                                                                variant="soft-danger"
                                                                                onClick={() => handleRejectClick(record)}
                                                                                className="d-flex align-items-center"
                                                                                title="Reject"
                                                                            >
                                                                                <IconifyIcon icon="solar:close-circle-broken" />
                                                                            </AppButton>
                                                                        </>
                                                                    )}
                                                                    {uiPermissions.canUpdate && record.status !== 'PAID' && (
                                                                        <AppButton
                                                                            variant="soft-primary"
                                                                            onClick={() => handleEditClick(record)}
                                                                            className="d-flex align-items-center"
                                                                            title="Edit record"
                                                                        >
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </AppButton>
                                                                    )}
                                                                    {uiPermissions.canDelete && !['APPROVED', 'PAID'].includes(record.status) && (
                                                                        <AppButton
                                                                            variant="soft-danger"
                                                                            onClick={() => handleDeleteClick(record)}
                                                                            className="d-flex align-items-center"
                                                                            title="Delete record"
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
                                                Showing {startIndex + 1} to {Math.min(endIndex, filteredOvertimeRecords.length)} of {filteredOvertimeRecords.length} overtime records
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
                ) : (
                    null
                )}


                {/* Create Overtime Record Modal */}
                <Modal show={showCreateModal} onHide={() => {
                    setShowCreateModal(false);
                    setApiErrors({});
                }} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create Overtime Record
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee <span className="text-danger">*</span></Form.Label>

                                    {/* Company Selection for Employee Filter */}
                                    <div className="mb-2">
                                        <Form.Select
                                            value={selectedCompanyForFilter}
                                            onChange={(e) => {
                                                setSelectedCompanyForFilter(e.target.value);
                                                setFormData(prev => ({ ...prev, employee: '' }));
                                                setEmployeeSearch('');
                                            }}
                                            size="sm"
                                        >
                                            <option value="">Select Company First</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            Select company first to filter employees
                                        </Form.Text>
                                    </div>

                                    {/* Employee Searchable Dropdown */}
                                    {selectedCompanyForFilter ? (
                                        <div className="position-relative employee-modal-dropdown">
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:user-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search employee by name or ID..."
                                                    value={employeeSearch}
                                                    onChange={(e) => {
                                                        setEmployeeSearch(e.target.value);
                                                        setShowEmployeeDropdown(true);
                                                    }}
                                                    onFocus={() => setShowEmployeeDropdown(true)}
                                                    isInvalid={!!formErrors.employee}
                                                    autoComplete="off"
                                                />
                                                {employeeSearch && (
                                                    <AppButton
                                                        variant="outline-secondary"
                                                        onClick={() => {
                                                            setEmployeeSearch('');
                                                            setFormData(prev => ({ ...prev, employee: '' }));
                                                            setShowEmployeeDropdown(false);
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
                                            {showEmployeeDropdown && filteredEmployees.length > 0 && (
                                                <div
                                                    className="position-absolute w-100 bg-white border rounded shadow-lg mt-1 z-3"
                                                    style={{ maxHeight: '300px', overflowY: 'auto' }}
                                                >
                                                    <div className="list-group list-group-flush">
                                                        {filteredEmployees.map((employee) => (
                                                            <button
                                                                key={employee.employee_id}
                                                                type="button"
                                                                className={`list-group-item list-group-item-action d-flex align-items-center gap-2 ${formData.employee === employee.employee_id ? 'active' : ''
                                                                    }`}
                                                                onClick={() => {
                                                                    setFormData(prev => ({
                                                                        ...prev,
                                                                        employee: employee.employee_id
                                                                    }));
                                                                    setEmployeeSearch(employee.employee_full_name);
                                                                    setShowEmployeeDropdown(false);
                                                                    if (formErrors.employee) {
                                                                        setFormErrors(prev => ({
                                                                            ...prev,
                                                                            employee: ''
                                                                        }));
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
                                                                        ID: {employee.employee_id} • {employee.employee_company_name}
                                                                    </small>
                                                                </div>
                                                                {formData.employee === employee.employee_id && (
                                                                    <IconifyIcon icon="solar:check-circle-bold" className=" fs-18" />
                                                                )}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* No Results Message */}
                                            {showEmployeeDropdown && employeeSearch && filteredEmployees.length === 0 && (
                                                <div className="position-absolute w-100 bg-white border rounded shadow-lg mt-1 z-3">
                                                    <div className="text-center py-3 text-muted">
                                                        <IconifyIcon icon="solar:user-cross-broken" className="fs-24 mb-2" />
                                                        <div>No employees found</div>
                                                        <small>Try a different search term</small>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Selected Employee Display */}
                                            {formData.employee && !showEmployeeDropdown && (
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
                                                            setEmployeeSearch('');
                                                        }}
                                                    >
                                                        <IconifyIcon icon="solar:close-circle-broken" className="fs-18" />
                                                    </AppButton>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="text-center p-3 bg-light rounded">
                                            <IconifyIcon icon="solar:buildings-2-broken" className="fs-24 text-muted mb-2" />
                                            <div className="text-muted">Select a company first to choose employees</div>
                                        </div>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Overtime Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="overtime_type"
                                        value={formData.overtime_type}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.overtime_type}
                                    >
                                        <option value="">Select Overtime Type</option>
                                        {overtimeTypes.map(type => (
                                            <option key={type.id} value={type.id}>
                                                {type.overtime_name} ({type.rate_multiplier}x)
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.overtime_type}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Pay Period <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="pay_period"
                                        value={formData.pay_period}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.pay_period}
                                    >
                                        <option value="">Select Pay Period</option>
                                        {payPeriods.map(period => (
                                            <option key={period.id} value={period.id}>
                                                {period.period_name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.pay_period}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Overtime Date <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="overtime_date"
                                        value={formData.overtime_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.overtime_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.overtime_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Hours Worked <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="hours_worked"
                                        value={formData.hours_worked}
                                        onChange={handleInputChange}
                                        placeholder="8.00"
                                        step="0.01"
                                        min="0"
                                        max="24"
                                        isInvalid={!!formErrors.hours_worked}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.hours_worked}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Hourly Rate <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="hourly_rate"
                                        value={formData.hourly_rate}
                                        onChange={handleInputChange}
                                        placeholder="500.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.hourly_rate}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.hourly_rate}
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
                                        placeholder="Optional remarks"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        {/* Calculated Total Display */}
                        {formData.hours_worked && formData.hourly_rate && (
                            <div className="bg-light rounded p-3">
                                <div className="d-flex justify-content-between">
                                    <span>Estimated Total Amount:</span>
                                    <span className="fw-bold">
                                        ৳{formatCurrency(calculateTotalAmount(
                                            parseFloat(formData.hours_worked) || 0,
                                            parseFloat(formData.hourly_rate) || 0,
                                            1.5 // Default multiplier
                                        ))}
                                    </span>
                                </div>
                                <small className="text-muted">
                                    Calculation: {formData.hours_worked}h × ৳{formData.hourly_rate} × 1.5 (multiplier)
                                </small>
                            </div>
                        )}
                    </Modal.Body>

                    {/* API Validation Errors */}
                    {Object.keys(apiErrors).length > 0 && (
                        <div className="px-3 pb-3">
                            <Alert variant="danger" className="mb-0">
                                <div className="d-flex align-items-start">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger me-2 mt-1" />
                                    <div className="flex-grow-1">
                                        <ul className="mb-0 ps-3">
                                            {Object.entries(apiErrors).map(([field, messages]) => (
                                                Array.isArray(messages) ? messages.map((message, index) => (
                                                    <li key={`${field}-${index}`} className="text-danger">
                                                        <strong>{field.replace(/_/g, ' ').toUpperCase()}:</strong> {message}
                                                    </li>
                                                )) : (
                                                    <li key={field} className="text-danger">
                                                        <strong>{field.replace(/_/g, ' ').toUpperCase()}:</strong> {messages}
                                                    </li>
                                                )
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </Alert>
                        </div>
                    )}

                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => {
                            setShowCreateModal(false);
                            setApiErrors({});
                        }} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleCreateSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Overtime Record
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* View Overtime Record Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Overtime Record Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedOvertimeRecord && (
                            <div className="row">
                                <div className="col-md-6">
                                    <h6 className="mb-3">Employee Information</h6>
                                    <div className="mb-3">
                                        <small className="text-muted">Employee Name:</small>
                                        <div className="fw-medium">{selectedOvertimeRecord.employee_name}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Employee ID:</small>
                                        <div className="fw-medium">{selectedOvertimeRecord.employee_id_display}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Company:</small>
                                        <div className="fw-medium">{getCompanyNameByEmployeeId(selectedOvertimeRecord.employee_id_display)}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Overtime Type:</small>
                                        <div className="fw-medium">{selectedOvertimeRecord.overtime_type_name}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Pay Period:</small>
                                        <div className="fw-medium">{selectedOvertimeRecord.pay_period_name}</div>
                                    </div>
                                </div>
                                <div className="col-md-6">
                                    <h6 className="mb-3">Overtime Details</h6>
                                    <div className="mb-3">
                                        <small className="text-muted">Overtime Date:</small>
                                        <div className="fw-medium">{new Date(selectedOvertimeRecord.overtime_date).toLocaleDateString()}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Hours Worked:</small>
                                        <div className="fw-medium">{selectedOvertimeRecord.hours_worked} hours</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Hourly Rate:</small>
                                        <div className="fw-medium">৳{formatCurrency(selectedOvertimeRecord.hourly_rate)}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Total Amount:</small>
                                        <div className="fw-medium">৳{formatCurrency(selectedOvertimeRecord.total_amount)}</div>
                                    </div>
                                    <div className="mb-3">
                                        <small className="text-muted">Status:</small>
                                        <div className="fw-medium">
                                            {getStatusBadge(selectedOvertimeRecord.status)}
                                        </div>
                                    </div>
                                    {selectedOvertimeRecord.approved_by_name && (
                                        <div className="mb-3">
                                            <small className="text-muted">Approved By:</small>
                                            <div className="fw-medium">{selectedOvertimeRecord.approved_by_name}</div>
                                        </div>
                                    )}
                                    {selectedOvertimeRecord.remarks && (
                                        <div className="mb-3">
                                            <small className="text-muted">Remarks:</small>
                                            <div className="fw-medium">{selectedOvertimeRecord.remarks}</div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowViewModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canUpdate && selectedOvertimeRecord?.status !== 'PAID' && (
                            <AppButton variant="primary" onClick={() => {
                                setShowViewModal(false);
                                handleEditClick(selectedOvertimeRecord);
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
                            Approve Overtime Record
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedOvertimeRecord && (
                            <>
                                <div className="text-center mb-4">
                                    <IconifyIcon icon="solar:check-circle-broken" className="fs-48 text-success mb-3" />
                                    <h5>Approve this overtime record?</h5>
                                    <p className="text-muted">
                                        Employee: <strong>{selectedOvertimeRecord.employee_name}</strong><br />
                                        Hours: <strong>{selectedOvertimeRecord.hours_worked}h</strong> • Amount: <strong>৳{formatCurrency(selectedOvertimeRecord.total_amount)}</strong>
                                    </p>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label>Approval Remarks (Optional)</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        value={approvalRemarks}
                                        onChange={handleApprovalRemarksChange}
                                        placeholder="Enter approval remarks..."
                                    />
                                </Form.Group>
                            </>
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
                            Reject Overtime Record
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedOvertimeRecord && (
                            <>
                                <div className="text-center mb-4">
                                    <IconifyIcon icon="solar:close-circle-broken" className="fs-48 text-danger mb-3" />
                                    <h5>Reject this overtime record?</h5>
                                    <p className="text-muted">
                                        Employee: <strong>{selectedOvertimeRecord.employee_name}</strong><br />
                                        Hours: <strong>{selectedOvertimeRecord.hours_worked}h</strong> • Amount: <strong>৳{formatCurrency(selectedOvertimeRecord.total_amount)}</strong>
                                    </p>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label>Rejection Remarks (Optional)</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={3}
                                        value={approvalRemarks}
                                        onChange={handleApprovalRemarksChange}
                                        placeholder="Enter rejection reason..."
                                    />
                                </Form.Group>
                            </>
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

                {/* Delete Confirmation Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-2" />
                            Delete Overtime Record
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedOvertimeRecord && (
                            <>
                                <div className="text-center mb-3">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-warning fs-48 mb-3" />
                                    <h5>Are you sure?</h5>
                                    <p className="text-muted">
                                        This action will permanently delete this overtime record.
                                        This action cannot be undone.
                                    </p>
                                </div>
                                <div className="bg-light rounded p-3">
                                    <h6 className="mb-2">Overtime Record Details:</h6>
                                    <div className="row">
                                        <div className="col-6">
                                            <small className="text-muted">Employee:</small>
                                            <div className="fw-medium">{selectedOvertimeRecord.employee_name}</div>
                                        </div>
                                        <div className="col-6">
                                            <small className="text-muted">Date:</small>
                                            <div className="fw-medium">{new Date(selectedOvertimeRecord.overtime_date).toLocaleDateString()}</div>
                                        </div>
                                        <div className="col-6 mt-2">
                                            <small className="text-muted">Hours:</small>
                                            <div className="fw-medium">{selectedOvertimeRecord.hours_worked}h</div>
                                        </div>
                                        <div className="col-6 mt-2">
                                            <small className="text-muted">Amount:</small>
                                            <div className="fw-medium">৳{formatCurrency(selectedOvertimeRecord.total_amount)}</div>
                                        </div>
                                    </div>
                                </div>
                            </>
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

                {/* Edit Overtime Record Modal */}
                <Modal show={showEditModal} onHide={() => {
                    setShowEditModal(false);
                    setApiErrors({});
                }} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Overtime Record
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee <span className="text-danger">*</span></Form.Label>

                                    {/* Company Selection for Employee Filter */}
                                    <div className="mb-2">
                                        <Form.Select
                                            value={selectedCompanyForFilter}
                                            onChange={(e) => {
                                                setSelectedCompanyForFilter(e.target.value);
                                                setFormData(prev => ({ ...prev, employee: '' }));
                                                setEmployeeSearch('');
                                            }}
                                            size="sm"
                                        >
                                            <option value="">Select Company First</option>
                                            {companies.map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            Select company first to filter employees
                                        </Form.Text>
                                    </div>

                                    {/* Employee Searchable Dropdown */}
                                    {selectedCompanyForFilter ? (
                                        <div className="position-relative employee-modal-dropdown">
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:user-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search employee by name or ID..."
                                                    value={employeeSearch}
                                                    onChange={(e) => {
                                                        setEmployeeSearch(e.target.value);
                                                        setShowEmployeeDropdown(true);
                                                    }}
                                                    onFocus={() => setShowEmployeeDropdown(true)}
                                                    isInvalid={!!formErrors.employee}
                                                    autoComplete="off"
                                                />
                                                {employeeSearch && (
                                                    <AppButton
                                                        variant="outline-secondary"
                                                        onClick={() => {
                                                            setEmployeeSearch('');
                                                            setFormData(prev => ({ ...prev, employee: '' }));
                                                            setShowEmployeeDropdown(false);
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
                                            {showEmployeeDropdown && filteredEmployees.length > 0 && (
                                                <div
                                                    className="position-absolute w-100 bg-white border rounded shadow-lg mt-1 z-3"
                                                    style={{ maxHeight: '300px', overflowY: 'auto' }}
                                                >
                                                    <div className="list-group list-group-flush">
                                                        {filteredEmployees.map((employee) => (
                                                            <button
                                                                key={employee.employee_id}
                                                                type="button"
                                                                className={`list-group-item list-group-item-action d-flex align-items-center gap-2 ${formData.employee === employee.employee_id ? 'active' : ''
                                                                    }`}
                                                                onClick={() => {
                                                                    setFormData(prev => ({
                                                                        ...prev,
                                                                        employee: employee.employee_id
                                                                    }));
                                                                    setEmployeeSearch(employee.employee_full_name);
                                                                    setShowEmployeeDropdown(false);
                                                                    if (formErrors.employee) {
                                                                        setFormErrors(prev => ({
                                                                            ...prev,
                                                                            employee: ''
                                                                        }));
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
                                                                        ID: {employee.employee_id} • {employee.employee_company_name}
                                                                    </small>
                                                                </div>
                                                                {formData.employee === employee.employee_id && (
                                                                    <IconifyIcon icon="solar:check-circle-bold" className=" fs-18" />
                                                                )}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* No Results Message */}
                                            {showEmployeeDropdown && employeeSearch && filteredEmployees.length === 0 && (
                                                <div className="position-absolute w-100 bg-white border rounded shadow-lg mt-1 z-3">
                                                    <div className="text-center py-3 text-muted">
                                                        <IconifyIcon icon="solar:user-cross-broken" className="fs-24 mb-2" />
                                                        <div>No employees found</div>
                                                        <small>Try a different search term</small>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Selected Employee Display */}
                                            {formData.employee && !showEmployeeDropdown && (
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
                                                            setEmployeeSearch('');
                                                        }}
                                                    >
                                                        <IconifyIcon icon="solar:close-circle-broken" className="fs-18" />
                                                    </AppButton>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="text-center p-3 bg-light rounded">
                                            <IconifyIcon icon="solar:buildings-2-broken" className="fs-24 text-muted mb-2" />
                                            <div className="text-muted">Select a company first to choose employees</div>
                                        </div>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Overtime Type <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="overtime_type"
                                        value={formData.overtime_type}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.overtime_type}
                                    >
                                        <option value="">Select Overtime Type</option>
                                        {overtimeTypes.map(type => (
                                            <option key={type.id} value={type.id}>
                                                {type.overtime_name} ({type.rate_multiplier}x)
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.overtime_type}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Pay Period <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="pay_period"
                                        value={formData.pay_period}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.pay_period}
                                    >
                                        <option value="">Select Pay Period</option>
                                        {payPeriods.map(period => (
                                            <option key={period.id} value={period.id}>
                                                {period.period_name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.pay_period}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Overtime Date <span className="text-danger">*</span></Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="overtime_date"
                                        value={formData.overtime_date}
                                        onChange={handleInputChange}
                                        isInvalid={!!formErrors.overtime_date}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.overtime_date}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Hours Worked <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="hours_worked"
                                        value={formData.hours_worked}
                                        onChange={handleInputChange}
                                        placeholder="8.00"
                                        step="0.01"
                                        min="0"
                                        max="24"
                                        isInvalid={!!formErrors.hours_worked}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.hours_worked}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Hourly Rate <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="hourly_rate"
                                        value={formData.hourly_rate}
                                        onChange={handleInputChange}
                                        placeholder="500.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.hourly_rate}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.hourly_rate}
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
                                        placeholder="Optional remarks"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        {/* Calculated Total Display */}
                        {formData.hours_worked && formData.hourly_rate && (
                            <div className="bg-light rounded p-3">
                                <div className="d-flex justify-content-between">
                                    <span>Estimated Total Amount:</span>
                                    <span className="fw-bold">
                                        ৳{formatCurrency(calculateTotalAmount(
                                            parseFloat(formData.hours_worked) || 0,
                                            parseFloat(formData.hourly_rate) || 0,
                                            1.5 // Default multiplier
                                        ))}
                                    </span>
                                </div>
                                <small className="text-muted">
                                    Calculation: {formData.hours_worked}h × ৳{formData.hourly_rate} × 1.5 (multiplier)
                                </small>
                            </div>
                        )}
                    </Modal.Body>

                    {/* API Validation Errors */}
                    {Object.keys(apiErrors).length > 0 && (
                        <div className="px-3 pb-3">
                            <Alert variant="danger" className="mb-0">
                                <div className="d-flex align-items-start">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger me-2 mt-1" />
                                    <div className="flex-grow-1">
                                        <ul className="mb-0 ps-3">
                                            {Object.entries(apiErrors).map(([field, messages]) => (
                                                Array.isArray(messages) ? messages.map((message, index) => (
                                                    <li key={`${field}-${index}`} className="text-danger">
                                                        <strong>{field.replace(/_/g, ' ').toUpperCase()}:</strong> {message}
                                                    </li>
                                                )) : (
                                                    <li key={field} className="text-danger">
                                                        <strong>{field.replace(/_/g, ' ').toUpperCase()}:</strong> {messages}
                                                    </li>
                                                )
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </Alert>
                        </div>
                    )}

                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => {
                            setShowEditModal(false);
                            setApiErrors({});
                        }} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleEditSubmit}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Overtime Record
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
                    
                    .hover-bg-light:hover {
                        background-color: #f8f9fa !important;
                    }

                    .z-3 {
                        z-index: 1030;
                    }

                    .cursor-pointer {
                        cursor: pointer;
                    }

                    /* Searchable Dropdown Styles */
                    .list-group-item-action:hover {
                        background-color: #f8f9fa;
                    }

                    .list-group-item-action.active {
                        background-color: #ffffff;
                        border-color: #ffffff;
                    }

                    .list-group-item-action.active:hover {
                        background-color: #e9ecef;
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

                    /* Selected employee badge */
                    .bg-light {
                        transition: all 0.2s ease;
                    }

                    .bg-light:hover {
                        background-color: #e9ecef !important;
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
                        background-color: #c3b9ff;
                        border-color: #c3b9ff;
                    }

                    .employee-filter-dropdown .list-group-item-action.active:hover {
                        background-color: #e9ecef;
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
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default OvertimeRecordPage;