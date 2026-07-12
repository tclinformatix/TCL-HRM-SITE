'use client';

import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Table, Spinner, Nav, ProgressBar, Dropdown } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const SearchableEmployeeDropdown = ({
    employees,
    value,
    onChange,
    placeholder = "Select Employee",
    isInvalid = false,
    name = "employee",
    disabled = false
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedEmployee, setSelectedEmployee] = useState(null);

    useEffect(() => {
        if (value) {
            const employee = employees.find(emp => emp.employee_id.toString() === value.toString());
            setSelectedEmployee(employee);
        } else {
            setSelectedEmployee(null);
        }
    }, [value, employees]);

    const filteredEmployees = useMemo(() => {
        if (!searchTerm) return employees;
        return employees.filter(employee =>
            `${employee.employee_full_name}`
                .toLowerCase().includes(searchTerm.toLowerCase()) ||
            employee.employee_id?.toString().includes(searchTerm) ||
            employee.employee_designation_name?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [employees, searchTerm]);

    const handleSelect = (employee) => {
        setSelectedEmployee(employee);
        onChange({
            target: {
                name: name,
                value: employee.employee_id
            }
        });
        setIsOpen(false);
        setSearchTerm('');
    };

    const handleClear = (e) => {
        e.stopPropagation();
        setSelectedEmployee(null);
        onChange({
            target: {
                name: name,
                value: ''
            }
        });
        setSearchTerm('');
    };

    return (
        <div className="position-relative">
            <div
                className={`form-control d-flex align-items-center justify-content-between ${isInvalid ? 'is-invalid' : ''} ${disabled ? 'bg-light' : ''}`}
                style={{ cursor: disabled ? 'not-allowed' : 'pointer' }}
                onClick={() => !disabled && setIsOpen(!isOpen)}
            >
                <span className={selectedEmployee ? 'text-dark' : 'text-muted'}>
                    {selectedEmployee ? (
                        <div>
                            <div>{selectedEmployee.employee_full_name} (ID: {selectedEmployee.employee_id})</div>
                            {selectedEmployee.employee_designation_name && (
                                <small className="text-muted">{selectedEmployee.employee_designation_name}</small>
                            )}
                        </div>
                    ) : placeholder}
                </span>
                <div className="d-flex align-items-center gap-2">
                    {selectedEmployee && !disabled && (
                        <IconifyIcon
                            icon="solar:close-circle-broken"
                            className="text-danger"
                            style={{
 cursor: 'pointer',
fontSize: '18px' 
}}
                            onClick={handleClear}
                        />
                    )}
                    <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
                </div>
            </div>

            {isOpen && !disabled && (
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
                            placeholder="Search by name, ID, or designation..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                    </div>

                    {filteredEmployees.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            No employees found
                        </div>
                    ) : (
                        filteredEmployees.map(employee => (
                            <button
                                key={employee.employee_id}
                                type="button"
                                className="dropdown-item d-flex align-items-center"
                                onClick={() => handleSelect(employee)}
                            >
                                <div className="me-2">
                                    <div className="avatar-xs bg-light rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:user-broken" className="text-muted fs-12" />
                                    </div>
                                </div>
                                <div className="flex-grow-1">
                                    <div className="fw-medium">
                                        {employee.employee_full_name}
                                    </div>
                                    <small className="text-muted">
                                        ID: {employee.employee_id}
                                        {employee.employee_designation_name && (
                                            <> • {employee.employee_designation_name}</>
                                        )}
                                    </small>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

const SalaryAdvanceManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('salary-advance-management', [
        'view', 'create', 'update', 'delete', 'approve', 'reject', 'excel_export', 'export'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canExport: hasPermission('export'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete', 'approve', 'reject']),
        isSuperUser: isSuperUser,
        canExportExcel: hasPermission('excel_export')  // ✅ Add this
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    // Add these new states after existing modal states
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportFilters, setExportFilters] = useState({
        company_id: '',
        employee_id: '',
        status: '',
        start_date: '',
        end_date: '',
        location_id: '',
        detailed_breakdown: false
    });
    const [locations, setLocations] = useState([]);
    const [exportLoading, setExportLoading] = useState(false);
    const [showExportEmployeeDropdown, setShowExportEmployeeDropdown] = useState(false);
    const [exportEmployeeSearchTerm, setExportEmployeeSearchTerm] = useState('');
    const [showMarkAsPaidModal, setShowMarkAsPaidModal] = useState(false);

    const [showPeriodicExportModal, setShowPeriodicExportModal] = useState(false);
    const [periodicExportLoading, setPeriodicExportLoading] = useState(false);
    const [periodicExportError, setPeriodicExportError] = useState('');
    const [periodicExportFilters, setPeriodicExportFilters] = useState({
        company: '',
        status: '',
        employee_id: '',
        location_id: '',
        pay_period_id: ''
    });
    const [periodicPayPeriods, setPeriodicPayPeriods] = useState([]);

    // States
    const [loading, setLoading] = useState(true);
    const [salaryAdvances, setSalaryAdvances] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [payPeriods, setPayPeriods] = useState([]);
    const [statistics, setStatistics] = useState({});
    const [showTableModal, setShowTableModal] = useState(false);
    const [tableData, setTableData] = useState(null);
    const [tableLoading, setTableLoading] = useState(false);
    const [formErrors, setFormErrors] = useState({});
    const [downloadingPDF, setDownloadingPDF] = useState(false);


    // Filter states
    const [filters, setFilters] = useState({
        status: '',
        employeeId: '',
        startDate: '',
        endDate: '',
        companyId: ''
    });

    const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
    const [showCreateEmployeeDropdown, setShowCreateEmployeeDropdown] = useState(false);
    const [showEditEmployeeDropdown, setShowEditEmployeeDropdown] = useState(false);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [createEmployeeSearchTerm, setCreateEmployeeSearchTerm] = useState('');
    const [editEmployeeSearchTerm, setEditEmployeeSearchTerm] = useState('');

    // Modal states
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [selectedAdvance, setSelectedAdvance] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);

    // Form states
    const [formData, setFormData] = useState({
        employee: '',
        advance_amount: '',
        advance_date: new Date().toISOString().split('T')[0],
        recovery_start_period: '',
        recovery_installments: 1,
        reason: '',
        remarks: ''
    });

    // Approval form states
    const [approvalData, setApprovalData] = useState({
        approved_by: '',
        remarks: ''
    });

    const [rejectionData, setRejectionData] = useState({
        remarks: ''
    });

    const today = new Date().toISOString().split('T')[0];

    // Processing states
    const [submitting, setSubmitting] = useState(false);

    // Alert state
    const [alert, setAlert] = useState({
 show: false,
message: '',
type: '' 
});

    // Active tab
    const [activeTab, setActiveTab] = useState('advances');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Search
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // Server-side pagination
    const [totalCount, setTotalCount] = useState(0);
    const [backendPageSize, setBackendPageSize] = useState(10);
    const [tableRefreshing, setTableRefreshing] = useState(false);
    const [dataReady, setDataReady] = useState(false);

    // ==================== API FUNCTIONS ====================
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
}), 4000);
    }, []);

    const fetchPeriodicPayPeriods = useCallback(async (companyId) => {
        if (!companyId) return;
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/utils/?company_id=${companyId}`, {
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                    'Content-Type': 'application/json',
                },
            });
            if (response.ok) {
                const data = await response.json();
                setPeriodicPayPeriods(data.payperiods || []);
            }
        } catch (error) {
            console.error('Error fetching pay periods:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);


    const fetchLocations = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/business_company/company-location/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setLocations(data || []);
            }
        } catch (error) {
            // console.error('Error fetching locations:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchSalaryAdvances = useCallback(async (page = 1) => {
        try {
            setTableRefreshing(true);
            const params = new URLSearchParams();
            if (filters.status) params.append('status', filters.status);
            if (filters.employeeId) params.append('employee_id', filters.employeeId);
            if (filters.startDate) params.append('start_date', filters.startDate);
            if (filters.endDate) params.append('end_date', filters.endDate);
            if (filters.companyId) params.append('company_id', filters.companyId);
            if (debouncedSearch.trim()) params.append('search', debouncedSearch.trim());
            params.append('page', page);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-advances/fetch-all/?${params.toString()}`,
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
                setSalaryAdvances(data.results || []);
                setTotalCount(data.count || 0);
                // Detect actual backend page size from a non-last page response
                if (data.next && data.results?.length > 0) {
                    setBackendPageSize(data.results.length);
                }
            } else {
                throw new Error('Failed to fetch salary advances');
            }
        } catch (error) {
            showAlert('Failed to fetch salary advances', 'danger');
        } finally {
            setTableRefreshing(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [API_BASE_URL, API_TOKEN, showAlert, filters, debouncedSearch]);

    const fetchEmployees = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/employee/employees/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setEmployees(data || []);
            }
        } catch (error) {
            // console.error('Error fetching employees:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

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
            // console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchPayPeriods = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/utils/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setPayPeriods(data.payperiods || []);
            }
        } catch (error) {
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchAdvanceTable = async (employeeId = null) => {
        try {
            setTableLoading(true);

            // Get company ID from local storage or user data
            const companyId = filters.companyId;

            if (!companyId) {
                showAlert('Select Company from filter', 'danger');
                return;
            }

            let url = `${API_BASE_URL}/api/service_payroll/salary-advances/salary-table/?company_id=${companyId}`;

            if (employeeId) {
                url += `&employee_id=${employeeId}`;
            }

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setTableData(data);
                setShowTableModal(true);
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to fetch advance table data', 'danger');
            }
        } catch (error) {
            console.error('Error fetching advance table:', error);
            showAlert('Failed to fetch advance table data', 'danger');
        } finally {
            setTableLoading(false);
        }
    };

    const fetchStatistics = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/statistics/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setStatistics(data || {});
            }
        } catch (error) {
            // console.error('Error fetching statistics:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchAdvanceDetail = async (advanceId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/${advanceId}/fetch-advance/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSelectedAdvance(data);
                return data;
            }
        } catch (error) {
            // console.error('Error fetching advance detail:', error);
            showAlert('Failed to fetch advance details', 'danger');
        }
    };

    const fetchInitialData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([
                fetchEmployees(),
                fetchCompanies(),
                fetchPayPeriods(),
                fetchStatistics(),
                fetchLocations()
            ]);
        } catch (error) {
            showAlert('Failed to load initial data', 'danger');
        } finally {
            setLoading(false);
        }
    }, [fetchEmployees, fetchCompanies, fetchPayPeriods, fetchStatistics, fetchLocations, showAlert]);

    const createSalaryAdvance = async () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create salary advances', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            setFormErrors({});
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/create/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                showAlert('Salary advance created successfully', 'success');
                setShowCreateModal(false);
                resetForm();
                fetchSalaryAdvances();
                fetchStatistics();
            } else {
                const error = await response.json();
                if (response.status === 400) {
                    if (typeof error === 'object' && !error.detail && !error.error && !error.message) {
                        console.log(error)
                        setFormErrors(error[0].non_field_errors);
                        showAlert('Please correct the errors in the form', 'danger');
                    } else {
                        const errorMessage = error.detail || error.error || error.non_field_errors || error.message || 'Validation error occurred';
                        showAlert(errorMessage, 'danger');
                    }
                } else {
                    showAlert(error.error || 'Failed to create salary advance', 'danger');
                }
            }
        } catch (error) {
            console.error('Error creating salary advance:', error);
            showAlert('Failed to create salary advance', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const updateSalaryAdvance = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update salary advances', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            setFormErrors({});
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/${selectedAdvance.id}/update/`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                showAlert('Salary advance updated successfully', 'success');
                setShowEditModal(false);
                resetForm();
                fetchSalaryAdvances();
                fetchStatistics();
            } else {
                const error = await response.json();
                if (response.status === 400) {
                    // Check if it's field-specific errors
                    if (typeof error === 'object' && !error.detail && !error.error && !error.message) {
                        setFormErrors(error);
                    } else {
                        const errorMessage = error.detail || error.error || error.non_field_errors || error.message || 'Validation error occurred';
                        showAlert(errorMessage, 'danger');
                    }
                } else {
                    showAlert(error.error || 'Failed to update salary advance', 'danger');
                }
            }
        } catch (err) {
            // console.error('Error updating salary advance:', err);
            showAlert('Failed to update salary advance', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDownloadIndividualPDF = async (advance) => {
        try {
            setDownloadingPDF(true);

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/${advance.id}/export-signatory-details/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });
            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Salary_Advance_${advance.employee_id}_${advance.employee_name}.pdf`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);

                showAlert('PDF downloaded successfully', 'success');
            } else {
                const error = await response.json();
                showAlert(`Failed to download PDF: ${error.error || 'Unknown error'}`, 'danger');
            }
        } catch (error) {
            console.error('Error downloading PDF:', error);
            showAlert('Failed to download PDF', 'danger');
        } finally {
            setDownloadingPDF(false);
        }
    };

    const approveAdvance = async () => {
        if (!uiPermissions.canApprove) {
            showAlert('You do not have permission to approve salary advances', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const loggedInEmployeeId = localStorage.getItem('employee_id') || localStorage.getItem('user_employee_id');

            const approvalPayload = {
                approved_by: loggedInEmployeeId,
                remarks: approvalData.remarks
            };

            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/${selectedAdvance.id}/approve/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify(approvalPayload)
            });

            if (response.ok) {
                showAlert('Salary advance approved successfully', 'success');
                setShowApprovalModal(false);
                setApprovalData({ remarks: '' });
                fetchSalaryAdvances();
                fetchStatistics();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to approve salary advance', 'danger');
            }
        } catch (error) {
            // console.error('Error approving salary advance:', error);
            showAlert('Failed to approve salary advance', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const rejectAdvance = async () => {
        if (!uiPermissions.canReject) {
            showAlert('You do not have permission to reject salary advances', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/${selectedAdvance.id}/reject/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({ remarks: rejectionData.remarks })
            });

            if (response.ok) {
                showAlert('Salary advance rejected successfully', 'success');
                setShowRejectModal(false);
                setRejectionData({ remarks: '' });
                fetchSalaryAdvances();
                fetchStatistics();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to reject salary advance', 'danger');
            }
        } catch (error) {
            // console.error('Error rejecting salary advance:', error);
            showAlert('Failed to reject salary advance', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const markAsPaid = async () => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to mark advances as paid', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/${selectedAdvance.id}/mark-paid/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                showAlert('Salary advance marked as paid successfully', 'success');
                setShowMarkAsPaidModal(false);
                fetchSalaryAdvances();
                fetchStatistics();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to mark advance as paid', 'danger');
            }
        } catch (error) {
            // console.error('Error marking advance as paid:', error);
            showAlert('Failed to mark advance as paid', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const deleteAdvance = async () => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete salary advances', 'warning');
            return;
        }

        try {
            setSubmitting(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-advances/${selectedAdvance.id}/delete/`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                showAlert('Salary advance deleted successfully', 'success');
                setShowDeleteModal(false);
                fetchSalaryAdvances();
                fetchStatistics();
            } else {
                const error = await response.json();
                showAlert(error.error || 'Failed to delete salary advance', 'danger');
            }
        } catch (error) {
            // console.error('Error deleting salary advance:', error);
            showAlert('Failed to delete salary advance', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleExportFilterChange = (e) => {
        const { name, value } = e.target;

        if (name === "company_id") {
            setExportFilters(prev => ({
                ...prev,
                company_id: value,
                employee_id: "",
                location_id: ""
            }));
            setExportEmployeeSearchTerm("");
        } else if (name === "location_id") {
            setExportFilters(prev => ({
                ...prev,
                location_id: value,
                employee_id: ""
            }));
            setExportEmployeeSearchTerm("");
        } else {
            setExportFilters(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    const handleExportEmployeeSelect = (employeeId) => {
        setExportFilters(prev => ({
 ...prev,
employee_id: employeeId 
}));
        setExportEmployeeSearchTerm('');
        setShowExportEmployeeDropdown(false);
    };

    const getFilteredLocations = () => {
        if (!exportFilters.company_id) return [];
        return locations.filter(loc => String(loc.company) === String(exportFilters.company_id));
    };

    const getFilteredEmployeesForExport = (searchTerm) => {
        let filtered = employees;

        // Filter by company
        if (exportFilters.company_id) {
            filtered = filtered.filter(emp => String(emp.employee_company) === String(exportFilters.company_id));
        }

        // Filter by location if selected
        if (exportFilters.location_id) {
            filtered = filtered.filter(emp => String(emp.employee_working_location) === String(exportFilters.location_id));
        }

        // Apply search if provided
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(employee =>
                `${employee.employee_full_name}`.toLowerCase().includes(searchLower) ||
                employee.employee_id.toLowerCase().includes(searchLower)
            );
        }

        return filtered;
    };

    const exportAdvances = async (format = 'pdf') => {
        if (!exportFilters.company_id) {
            showAlert('Please select a company', 'warning');
            return;
        }

        try {
            setExportLoading(true);

            const params = new URLSearchParams();
            params.append('company_id', exportFilters.company_id);

            if (exportFilters.employee_id) params.append('employee_id', exportFilters.employee_id);
            if (exportFilters.status) params.append('status', exportFilters.status);
            if (exportFilters.start_date) params.append('start_date', exportFilters.start_date);
            if (exportFilters.end_date) params.append('end_date', exportFilters.end_date);
            if (exportFilters.location_id) params.append('location_id', exportFilters.location_id);
            params.append('detailed_breakdown', exportFilters.detailed_breakdown);

            const endpoint = format === 'excel' ? 'export-excel' : 'export-pdf';
            const url = `${API_BASE_URL}/api/service_payroll/salary-advances/${endpoint}/?${params.toString()}`;

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const blob = await response.blob();
                const downloadUrl = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = downloadUrl;

                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = `Salary_Advances_${new Date().getTime()}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename="(.+)"/);
                    if (filenameMatch) filename = filenameMatch[1];
                }

                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(downloadUrl);

                showAlert(`${format.toUpperCase()} exported successfully`, 'success');
                setShowExportModal(false);
            } else {
                const error = await response.json();
                showAlert(error.error || error.non_field_errors || `Failed to export ${format.toUpperCase()}`, 'danger');
            }
        } catch (error) {
            console.error(`Error exporting ${format}:`, error);
            showAlert(`Failed to export ${format.toUpperCase()}`, 'danger');
        } finally {
            setExportLoading(false);
        }
    };

    const openExportModalForEmployee = (employeeId) => {
        const employee = employees.find(emp => emp.employee_id === employeeId);

        if (employee) {
            setExportFilters({
                company_id: String(employee.employee_company),
                location_id: String(employee.employee_working_location),
                employee_id: employeeId,
                status: '',
                start_date: '',
                end_date: ''
            });
        } else {
            setExportFilters({
                company_id: filters.companyId || '',
                employee_id: employeeId,
                status: '',
                start_date: '',
                end_date: '',
                location_id: ''
            });
        }

        setExportEmployeeSearchTerm('');
        setShowExportModal(true);
    };

    const clearExportFilters = () => {
        setExportFilters({
            company_id: '',
            employee_id: '',
            status: '',
            start_date: '',
            end_date: '',
            location_id: ''
        });
        setExportEmployeeSearchTerm('');
    };

    const handleRejectionChange = (e) => {
        const { name, value } = e.target;
        setRejectionData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const filteredEmployeesForFilter = useMemo(() => {
        if (!employeeSearchTerm.trim()) return employees;
        const searchLower = employeeSearchTerm.toLowerCase();
        return employees.filter(employee =>
            `${employee.employee_full_name}`.toLowerCase().includes(searchLower) ||
            employee.employee_id.toLowerCase().includes(searchLower)
        );
    }, [employees, employeeSearchTerm]);

    const filteredEmployeesForCreate = useMemo(() => {
        if (!createEmployeeSearchTerm.trim()) return employees;
        const searchLower = createEmployeeSearchTerm.toLowerCase();
        return employees.filter(employee =>
            `${employee.employee_full_name}`.toLowerCase().includes(searchLower) ||
            employee.employee_id.toLowerCase().includes(searchLower)
        );
    }, [employees, createEmployeeSearchTerm]);


    const getEmployeeName = (employeeId) => {
        const employee = employees.find(emp => emp.employee_id === employeeId);
        return employee ? `${employee.employee_full_name} (${employee.employee_id})` : '';
    };

    const handleEmployeeSelect = (employeeId, type) => {
        if (type === 'filter') {
            setFilters(prev => ({
 ...prev,
employeeId 
}));
            setEmployeeSearchTerm('');
            setShowEmployeeDropdown(false);
        } else if (type === 'create') {
            setFormData(prev => ({
 ...prev,
employee: employeeId 
}));
            setCreateEmployeeSearchTerm('');
            setShowCreateEmployeeDropdown(false);
        } else if (type === 'edit') {
            setFormData(prev => ({
 ...prev,
employee: employeeId 
}));
            setEditEmployeeSearchTerm('');
            setShowEditEmployeeDropdown(false);
        }
    };

    // 6. Add filtered employees functions
    const getFilteredEmployees = (searchTerm) => {
        let filtered = employees;

        // ✅ Filter employees by selected company
        if (filters.companyId) {
            filtered = filtered.filter(emp => String(emp.employee_company) === String(filters.companyId));
        }

        // ✅ Apply search if provided
        if (searchTerm.trim()) {
            const searchLower = searchTerm.toLowerCase();
            filtered = filtered.filter(employee =>
                `${employee.employee_full_name}`.toLowerCase().includes(searchLower) ||
                employee.employee_id.toLowerCase().includes(searchLower)
            );
        }

        return filtered;
    };


    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            employee: '',
            advance_amount: '',
            advance_date: new Date().toISOString().split('T')[0],
            recovery_start_period: '',
            recovery_installments: 1,
            reason: '',
            remarks: ''
        });
        setCreateEmployeeSearchTerm('');
        setEditEmployeeSearchTerm('');
        setFormErrors({});
    };

    const clearFilters = () => {
        setFilters({
            status: '',
            employeeId: '',
            startDate: '',
            endDate: '',
            companyId: companies.length > 0 ? String(companies[0].id) : ''
        });
        setSearchTerm('');
        setEmployeeSearchTerm('');
        setCurrentPage(1);
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;

        if (name === "companyId") {
            setFilters(prev => ({
                ...prev,
                companyId: value,
                employeeId: ""   // ✅ reset employee when company changes
            }));
            setEmployeeSearchTerm(""); // ✅ reset search box
        } else {
            setFilters(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleApprovalChange = (e) => {
        const { name, value } = e.target;
        setApprovalData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleEdit = async (advance) => {
        const advanceDetail = await fetchAdvanceDetail(advance.id);
        if (advanceDetail) {
            setFormData({
                employee: advanceDetail.employee,
                advance_amount: advanceDetail.advance_amount,
                advance_date: advanceDetail.advance_date,
                recovery_start_period: advanceDetail.recovery_start_period,
                recovery_installments: advanceDetail.recovery_installments,
                reason: advanceDetail.reason || '',
                remarks: advanceDetail.remarks || ''
            });
            setEditEmployeeSearchTerm('');
            setShowEditModal(true);
        }
    };

    const handlePeriodicExportPDF = async () => {
        if (!periodicExportFilters.company) {
            setPeriodicExportError('Please select a company');
            return;
        }

        try {
            setPeriodicExportLoading(true);
            setPeriodicExportError('');

            const params = new URLSearchParams();
            params.append('company_id', periodicExportFilters.company);
            params.append('export_type', 'PDF');

            if (periodicExportFilters.employee_id) params.append('employee_id', periodicExportFilters.employee_id);
            if (periodicExportFilters.status) params.append('status', periodicExportFilters.status);
            if (periodicExportFilters.location_id) params.append('location_id', periodicExportFilters.location_id);
            if (periodicExportFilters.pay_period_id) params.append('pay_period_id', periodicExportFilters.pay_period_id);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-advances/export-periodic-report/?${params.toString()}`,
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
                const a = document.createElement('a');
                a.href = url;

                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = 'Advance_Period_Details.pdf';
                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename="?(.+)"?/i);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/"/g, '');
                    }
                }
                a.download = filename;

                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                showAlert('PDF exported successfully', 'success');
                setShowPeriodicExportModal(false);
            } else {
                const errorData = await response.json();
                setPeriodicExportError(errorData.error || errorData.non_field_errors || 'Failed to export PDF');
            }
        } catch (error) {
            setPeriodicExportError('Error exporting PDF. Please try again.');
        } finally {
            setPeriodicExportLoading(false);
        }
    };

    const handlePeriodicExportExcel = async () => {
        if (!periodicExportFilters.company) {
            setPeriodicExportError('Please select a company');
            return;
        }

        try {
            setPeriodicExportLoading(true);
            setPeriodicExportError('');

            const params = new URLSearchParams();
            params.append('company_id', periodicExportFilters.company);
            params.append('export_type', 'EXCEL');

            if (periodicExportFilters.employee_id) params.append('employee_id', periodicExportFilters.employee_id);
            if (periodicExportFilters.status) params.append('status', periodicExportFilters.status);
            if (periodicExportFilters.location_id) params.append('location_id', periodicExportFilters.location_id);
            if (periodicExportFilters.pay_period_id) params.append('pay_period_id', periodicExportFilters.pay_period_id);

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-advances/export-periodic-report/?${params.toString()}`,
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
                const a = document.createElement('a');
                a.href = url;

                const contentDisposition = response.headers.get('Content-Disposition');
                let filename = 'Advance_Period_Details.xlsx';
                if (contentDisposition) {
                    const filenameMatch = contentDisposition.match(/filename="?(.+)"?/i);
                    if (filenameMatch && filenameMatch[1]) {
                        filename = filenameMatch[1].replace(/"/g, '');
                    }
                }
                a.download = filename;

                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                showAlert('Excel file exported successfully', 'success');
                setShowPeriodicExportModal(false);
            } else {
                const errorData = await response.json();
                setPeriodicExportError(errorData.error || 'Failed to export Excel');
            }
        } catch (error) {
            setPeriodicExportError('Error exporting Excel file. Please try again.');
        } finally {
            setPeriodicExportLoading(false);
        }
    };

    const handlePeriodicExportModalClose = () => {
        setShowPeriodicExportModal(false);
        setPeriodicExportError('');
        setPeriodicPayPeriods([]);
        setPeriodicExportFilters({
            company: '',
            status: '',
            employee_id: '',
            location_id: '',
            pay_period_id: ''
        });
    };

    const formatCurrency = (amount) => {
        if (!amount) return '৳0.00';
        return `৳${parseFloat(amount).toLocaleString('en-US', {
 minimumFractionDigits: 2,
maximumFractionDigits: 2 
})}`;
    };

    const getStatusColor = (status) => {
        const statusColors = {
            'PENDING': 'warning',
            'APPROVED': 'info',
            'PAID': 'primary',
            'RECOVERED': 'success',
            'REJECTED': 'danger',
            'CANCELLED': 'secondary'
        };
        return statusColors[status] || 'secondary';
    };

    const calculateInstallmentAmount = () => {
        if (formData.advance_amount && formData.recovery_installments) {
            return parseFloat(formData.advance_amount) / parseInt(formData.recovery_installments);
        }
        return 0;
    };

    // Server-side pagination — use backend's actual page size to avoid showing non-existent pages
    const totalPages = Math.ceil(totalCount / backendPageSize);
    const hasActiveFilters = !!(filters.status || filters.employeeId || filters.startDate || filters.endDate || debouncedSearch.trim());

    // Effects

    // Initial page load: fetch employees, companies, etc. (once)
    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchInitialData().then(() => setDataReady(true));
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [permissionsLoading, uiPermissions.canView]);

    // Auto-select first company after companies load
    useEffect(() => {
        if (companies.length > 0 && !filters.companyId) {
            setFilters(prev => ({
 ...prev,
companyId: String(companies[0].id) 
}));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [companies]);

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(searchTerm), 400);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Reload only the table when any filter or debounced search changes
    useEffect(() => {
        if (dataReady) {
            setCurrentPage(1);
            fetchSalaryAdvances(1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dataReady, filters.status, filters.employeeId, filters.startDate, filters.endDate, filters.companyId, debouncedSearch]);

    useEffect(() => {
        if (periodicExportFilters.company && showPeriodicExportModal) {
            fetchPeriodicPayPeriods(periodicExportFilters.company);
        } else {
            setPeriodicPayPeriods([]);
        }
    }, [periodicExportFilters.company, showPeriodicExportModal, fetchPeriodicPayPeriods]);

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Salary Advance Management" />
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
                <PageTitle title="Salary Advance Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading salary advance data...</p>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="salary-advance-management" requiredAction="view">
            <>
                <PageTitle title="Salary Advance Management" />

                {/* Alert */}
                {alert.show && (
                    <Row>
                        <Col xl={12}>
                            <Alert variant={alert.type} dismissible onClose={() => setAlert({
 show: false,
message: '',
type: '' 
})}>
                                {alert.message}
                            </Alert>
                        </Col>
                    </Row>
                )}

                {/* Statistics Cards */}
                {statistics && Object.keys(statistics).length > 0 && (
                    <Row className="mb-4">
                        <Col md={3}>
                            <Card className="border-0 bg-primary bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-24 mb-2" />
                                    <h4 className="mb-1 text-primary">{statistics.total_advances || 0}</h4>
                                    <p className="text-muted mb-0 fs-12">Total Advances</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 bg-warning bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:clock-circle-broken" className="text-warning fs-24 mb-2" />
                                    <h4 className="mb-1 text-warning">{statistics.status_breakdown?.pending || 0}</h4>
                                    <p className="text-muted mb-0 fs-12">Pending Approval</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 bg-success bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-success fs-24 mb-2" />
                                    <h4 className="mb-1 text-success">{formatCurrency(statistics.financial_summary?.total_advance_amount || 0)}</h4>
                                    <p className="text-muted mb-0 fs-12">Total Amount</p>
                                </CardBody>
                            </Card>
                        </Col>
                        <Col md={3}>
                            <Card className="border-0 bg-info bg-opacity-10">
                                <CardBody className="text-center">
                                    <IconifyIcon icon="solar:wallet-broken" className="text-info fs-24 mb-2" />
                                    <h4 className="mb-1 text-info">{formatCurrency(statistics.financial_summary?.total_outstanding || 0)}</h4>
                                    <p className="text-muted mb-0 fs-12">Outstanding</p>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Main Content */}
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardHeader>
                                <div className="d-flex justify-content-between align-items-center">
                                    <CardTitle as={'h4'} className="mb-0">
                                        Salary Advances
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {uiPermissions.canExport && (
                                            <>
                                                <AppButton
                                                    variant="info"
                                                    onClick={() => setShowPeriodicExportModal(true)}
                                                >
                                                    <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                                    Export Periodic Breakdown
                                                </AppButton>
                                            </>
                                        )}
                                        {uiPermissions.canExport && (
                                            <AppButton
                                                variant="outline-primary"
                                                onClick={() => {
                                                    setExportFilters(prev => ({
                                                        ...prev,
                                                        company_id: filters.companyId || ''
                                                    }));
                                                    setShowExportModal(true);
                                                }}
                                            >
                                                <IconifyIcon icon="solar:download-minimalistic-broken" className="me-1" />
                                                Export Report
                                            </AppButton>
                                        )}
                                        <Dropdown>
                                            <Dropdown.Toggle variant="outline-primary" id="table-dropdown">
                                                <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                                Advance Table
                                            </Dropdown.Toggle>
                                            <Dropdown.Menu>
                                                <Dropdown.Item onClick={() => fetchAdvanceTable()}>
                                                    <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
                                                    All Employees Table
                                                </Dropdown.Item>
                                                {filters.employeeId && (
                                                    <Dropdown.Item onClick={() => fetchAdvanceTable(filters.employeeId)}>
                                                        <IconifyIcon icon="solar:user-broken" className="me-2" />
                                                        Selected Employee Table
                                                    </Dropdown.Item>
                                                )}
                                            </Dropdown.Menu>
                                        </Dropdown>
                                        {uiPermissions.canCreate && (
                                            <AppButton
                                                variant="primary"
                                                onClick={() => setShowCreateModal(true)}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create Salary Advance
                                            </AppButton>
                                        )}
                                    </div>
                                </div>

                                {/* Filters - Row 1 */}
                                <Row className="g-3 mt-3">
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Company</Form.Label>
                                            <Form.Select
                                                name="companyId"
                                                value={filters.companyId}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="">All Companies</option>
                                                {companies.map((company) => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label className="small text-muted">Employee</Form.Label>
                                            <SearchableEmployeeDropdown
                                                employees={employees}
                                                value={filters.employeeId}
                                                onChange={(e) => setFilters(prev => ({
 ...prev,
employeeId: e.target.value 
}))}
                                                placeholder="All Employees"
                                                name="employeeId"
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Start Date</Form.Label>
                                            <Form.Control
                                                type="date"
                                                name="startDate"
                                                value={filters.startDate}
                                                onChange={handleFilterChange}
                                                max={filters.endDate || undefined}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>End Date</Form.Label>
                                            <Form.Control
                                                type="date"
                                                name="endDate"
                                                value={filters.endDate}
                                                onChange={handleFilterChange}
                                                min={filters.startDate || undefined}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>Status</Form.Label>
                                            <Form.Select
                                                name="status"
                                                value={filters.status}
                                                onChange={handleFilterChange}
                                            >
                                                <option value="">All Status</option>
                                                <option value="PENDING">Pending</option>
                                                <option value="APPROVED">Approved</option>
                                                <option value="PAID">Paid</option>
                                                <option value="RECOVERED">Recovered</option>
                                                <option value="REJECTED">Rejected</option>
                                                <option value="CANCELLED">Cancelled</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={1}>
                                        <Form.Group>
                                            <Form.Label>&nbsp;</Form.Label>
                                            <div className="d-grid">
                                                <AppButton
                                                    variant="outline-secondary"
                                                    onClick={clearFilters}
                                                    disabled={!filters.status && !filters.employeeId && !filters.startDate && !filters.endDate && !searchTerm.trim()}
                                                    title="Clear Filters"
                                                >
                                                    <IconifyIcon icon="solar:refresh-broken" />
                                                </AppButton>
                                            </div>
                                        </Form.Group>
                                    </Col>
                                </Row>
                                {/* Filters - Row 2: Search */}
                                <Row className="g-3 mt-1">
                                    <Col md={4}>
                                        <Form.Group>
                                            <InputGroup>
                                                <InputGroup.Text>
                                                    <IconifyIcon icon="solar:magnifer-broken" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Search by name or employee ID..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </CardHeader>

                            <CardBody>
                                {tableRefreshing ? (
                                    <div className="text-center py-5">
                                        <Spinner animation="border" variant="primary" size="sm" />
                                        <span className="ms-2">Loading...</span>
                                    </div>
                                ) : salaryAdvances.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:money-bag-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Salary Advances Found</h5>
                                        <p className="text-muted">
                                            {hasActiveFilters
                                                ? 'No salary advances match your current filters.'
                                                : 'No salary advances have been created yet.'
                                            }
                                        </p>
                                        {uiPermissions.canCreate && (
                                            <AppButton
                                                variant="primary"
                                                onClick={() => setShowCreateModal(true)}
                                            >
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Create Salary Advance
                                            </AppButton>
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        <div className="table-responsive">
                                            <Table striped hover>
                                                <thead>
                                                    <tr>
                                                        <th>Employee</th>
                                                        <th>Advance Amount</th>
                                                        <th>Advance Date</th>
                                                        <th>Recovery Period</th>
                                                        <th>Installments</th>
                                                        <th>Recovery Status</th>
                                                        <th>Status</th>
                                                        <th>Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {salaryAdvances.map((advance) => (
                                                        <tr key={advance.id}>
                                                            <td>
                                                                <div>
                                                                    <div className="fw-medium">{advance.employee_name}</div>
                                                                    <small className="text-muted">ID: {advance.employee_id}</small>
                                                                </div>
                                                            </td>
                                                            <td className="fw-bold text-primary">{formatCurrency(advance.advance_amount)}</td>
                                                            <td>{formatDate(advance.advance_date)}</td>
                                                            <td>
                                                                <div>
                                                                    <div className="fw-medium">{advance.recovery_period_name}</div>
                                                                    <small className="text-muted">
                                                                        {formatCurrency(advance.installment_amount)} per installment
                                                                    </small>
                                                                </div>
                                                            </td>
                                                            <td>{advance.recovery_installments}</td>
                                                            <td>
                                                                <div>
                                                                    <div>Recovered: {formatCurrency(advance.total_recovered)}</div>
                                                                    <div className="text-warning">Remaining: {formatCurrency(advance.remaining_balance)}</div>
                                                                    <div className="mt-1">
                                                                        <ProgressBar
                                                                            now={((advance.total_recovered / advance.advance_amount) * 100) || 0}
                                                                            style={{ height: '6px' }}
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td>
                                                                <Badge bg={getStatusColor(advance.status)}>
                                                                    {advance.status}
                                                                </Badge>
                                                            </td>
                                                            <td>
                                                                <div className="d-flex gap-1">
                                                                    <AppButton
                                                                        variant="light"
                                                                        title="View Details"
                                                                        onClick={async () => {
                                                                            await fetchAdvanceDetail(advance.id);
                                                                            setShowDetailModal(true);
                                                                        }}
                                                                    >
                                                                        <IconifyIcon icon="solar:eye-broken" />
                                                                    </AppButton>

                                                                    {advance.status === 'PENDING' && uiPermissions.canUpdate && (
                                                                        <AppButton
                                                                            variant="soft-primary"
                                                                            title="Edit"
                                                                            onClick={() => handleEdit(advance)}>
                                                                            <IconifyIcon icon="solar:pen-2-broken" />
                                                                        </AppButton>
                                                                    )}

                                                                    {/* {advance.status === 'PENDING' && uiPermissions.canApprove && (
                                                                        <AppButton
                                                                            variant="soft-success"
                                                                            title="Approve"
                                                                            onClick={async () => {
                                                                                await fetchAdvanceDetail(advance.id);
                                                                                setShowApprovalModal(true);
                                                                            }}
                                                                        >
                                                                            <IconifyIcon icon="solar:check-circle-broken" />
                                                                        </AppButton>
                                                                    )} */}

                                                                    {/* {advance.status === 'PENDING' && uiPermissions.canReject && (
                                                                        <AppButton
                                                                            variant="soft-warning"
                                                                            title="Reject"
                                                                            onClick={async () => {
                                                                                await fetchAdvanceDetail(advance.id);
                                                                                setShowRejectModal(true);
                                                                            }}
                                                                        >
                                                                            <IconifyIcon icon="solar:close-circle-broken" />
                                                                        </AppButton>
                                                                    )} */}

                                                                    {advance.status === 'APPROVED' && uiPermissions.canUpdate && (
                                                                        <AppButton
                                                                            variant="soft-primary"
                                                                            title="Mark as Paid"
                                                                            onClick={async () => {
                                                                                await fetchAdvanceDetail(advance.id);
                                                                                setShowMarkAsPaidModal(true);
                                                                            }}
                                                                        >
                                                                            <IconifyIcon icon="solar:card-broken" />
                                                                        </AppButton>
                                                                    )}

                                                                    {advance.status === 'PENDING' && uiPermissions.canDelete && (
                                                                        <AppButton
                                                                            variant="soft-danger"
                                                                            title="Delete"
                                                                            onClick={async () => {
                                                                                await fetchAdvanceDetail(advance.id);
                                                                                setShowDeleteModal(true);
                                                                            }}
                                                                        >
                                                                            <IconifyIcon icon="solar:trash-bin-trash-broken" />
                                                                        </AppButton>
                                                                    )}
                                                                    {uiPermissions.canExport && (
                                                                        <AppButton
                                                                            variant="soft-info"
                                                                            title="Export Employee Report"
                                                                            onClick={() => handleDownloadIndividualPDF(advance)}
                                                                        >
                                                                            <IconifyIcon icon="solar:download-minimalistic-broken" />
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
                                            <div className="d-flex justify-content-end mt-3">
                                                <nav>
                                                    <ul className="pagination">
                                                        <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                                            <button
                                                                className="page-link"
                                                                onClick={() => { const p = Math.max(currentPage - 1, 1); setCurrentPage(p); fetchSalaryAdvances(p); }}
                                                                disabled={currentPage === 1}
                                                            >
                                                                Previous
                                                            </button>
                                                        </li>
                                                        {[...Array(totalPages)].map((_, index) => (
                                                            <li key={index} className={`page-item ${currentPage === index + 1 ? 'active' : ''}`}>
                                                                <button
                                                                    className="page-link"
                                                                    onClick={() => { setCurrentPage(index + 1); fetchSalaryAdvances(index + 1); }}
                                                                >
                                                                    {index + 1}
                                                                </button>
                                                            </li>
                                                        ))}
                                                        <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                                            <button
                                                                className="page-link"
                                                                onClick={() => { const p = Math.min(currentPage + 1, totalPages); setCurrentPage(p); fetchSalaryAdvances(p); }}
                                                                disabled={currentPage === totalPages}
                                                            >
                                                                Next
                                                            </button>
                                                        </li>
                                                    </ul>
                                                </nav>
                                            </div>
                                        )}
                                    </>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {/* Create Salary Advance Modal */}
                <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Create Salary Advance
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row className="g-3">
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                        <SearchableEmployeeDropdown
                                            employees={employees}
                                            value={formData.employee}
                                            onChange={handleFormChange}
                                            placeholder="Select Employee"
                                            name="employee"
                                            isInvalid={!!formErrors.employee}
                                        />
                                        {formErrors.employee && (
                                            <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                                                {formErrors.employee}
                                            </Form.Control.Feedback>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Advance Amount <span className="text-danger">*</span></Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text>৳</InputGroup.Text>
                                            <Form.Control
                                                type="number"
                                                step="0.01"
                                                name="advance_amount"
                                                value={formData.advance_amount}
                                                onChange={handleFormChange}
                                                required
                                            />
                                        </InputGroup>
                                        {formErrors.advance_amount && (
                                            <Col md={12}>
                                                <Alert variant="danger" className="py-2">
                                                    <small>{formErrors.advance_amount[0]}</small>
                                                </Alert>
                                            </Col>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Advance Date <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="advance_date"
                                            value={formData.advance_date}
                                            onChange={handleFormChange}
                                            max={today}
                                            required
                                        />
                                        <Form.Text className="text-muted">
                                            Advance date cannot be in the future
                                        </Form.Text>
                                        {formErrors.advance_date && (
                                            <Col md={12}>
                                                <Alert variant="danger" className="py-2">
                                                    <small>{formErrors.advance_date[0]}</small>
                                                </Alert>
                                            </Col>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Recovery Start Period <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="recovery_start_period"
                                            value={formData.recovery_start_period}
                                            onChange={handleFormChange}
                                            required
                                        >
                                            <option value="">Select Pay Period</option>
                                            {payPeriods.map(period => (
                                                <option key={period.id} value={period.id}>
                                                    {period.period_name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        {formErrors.recovery_start_period && (
                                            <Col md={12}>
                                                <Alert variant="danger" className="py-2">
                                                    <small>{formErrors.recovery_start_period[0]}</small>
                                                </Alert>
                                            </Col>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Recovery Installments <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            min="1"
                                            name="recovery_installments"
                                            value={formData.recovery_installments}
                                            onChange={handleFormChange}
                                            required
                                        />
                                        {formData.advance_amount && formData.recovery_installments && (
                                            <Form.Text className="text-muted">
                                                Installment Amount: {formatCurrency(calculateInstallmentAmount())}
                                            </Form.Text>
                                        )}
                                        {formErrors.recovery_installments && (
                                            <Col md={12}>
                                                <Alert variant="danger" className="py-2">
                                                    <small>{formErrors.recovery_installments[0]}</small>
                                                </Alert>
                                            </Col>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Reason for Advance</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="reason"
                                            value={formData.reason}
                                            onChange={handleFormChange}
                                            placeholder="Specify the reason for salary advance..."
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Remarks</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={2}
                                            name="remarks"
                                            value={formData.remarks}
                                            onChange={handleFormChange}
                                            placeholder="Additional notes..."
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCreateModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={createSalaryAdvance}
                            disabled={submitting || !formData.employee || !formData.advance_amount || !formData.recovery_start_period}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Create Salary Advance
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Salary Advance Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Salary Advance
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row className="g-3">
                                <Col md={12}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                        <SearchableEmployeeDropdown
                                            employees={employees}
                                            value={formData.employee}
                                            onChange={handleFormChange}
                                            placeholder="Select Employee"
                                            name="employee"
                                            isInvalid={!!formErrors.employee}
                                            disabled={true}
                                        />
                                        {formErrors.employee && (
                                            <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                                                {formErrors.employee}
                                            </Form.Control.Feedback>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Advance Amount <span className="text-danger">*</span></Form.Label>
                                        <InputGroup>
                                            <InputGroup.Text>৳</InputGroup.Text>
                                            <Form.Control
                                                type="number"
                                                step="0.01"
                                                name="advance_amount"
                                                value={formData.advance_amount}
                                                onChange={handleFormChange}
                                                required
                                            />
                                        </InputGroup>
                                        {formErrors.advance_amount && (
                                            <Col md={12}>
                                                <Alert variant="danger" className="py-2">
                                                    <small>{formErrors.advance_amount[0]}</small>
                                                </Alert>
                                            </Col>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Advance Date <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="advance_date"
                                            value={formData.advance_date}
                                            onChange={handleFormChange}
                                            max={today}
                                            required
                                        />
                                        <Form.Text className="text-muted">
                                            Advance date cannot be in the future
                                        </Form.Text>
                                        {formErrors.advance_date && (
                                            <Col md={12}>
                                                <Alert variant="danger" className="py-2">
                                                    <small>{formErrors.advance_date[0]}</small>
                                                </Alert>
                                            </Col>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Recovery Start Period <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="recovery_start_period"
                                            value={formData.recovery_start_period}
                                            onChange={handleFormChange}
                                            required
                                        >
                                            <option value="">Select Pay Period</option>
                                            {payPeriods.map(period => (
                                                <option key={period.id} value={period.id}>
                                                    {period.period_name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        {formErrors.recovery_start_period && (
                                            <Col md={12}>
                                                <Alert variant="danger" className="py-2">
                                                    <small>{formErrors.recovery_start_period[0]}</small>
                                                </Alert>
                                            </Col>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Recovery Installments <span className="text-danger">*</span></Form.Label>
                                        <Form.Control
                                            type="number"
                                            min="1"
                                            name="recovery_installments"
                                            value={formData.recovery_installments}
                                            onChange={handleFormChange}
                                            required
                                        />
                                        {formData.advance_amount && formData.recovery_installments && (
                                            <Form.Text className="text-muted">
                                                Installment Amount: {formatCurrency(calculateInstallmentAmount())}
                                            </Form.Text>
                                        )}
                                        {formErrors.recovery_installments && (
                                            <Col md={12}>
                                                <Alert variant="danger" className="py-2">
                                                    <small>{formErrors.recovery_installments[0]}</small>
                                                </Alert>
                                            </Col>
                                        )}
                                    </Form.Group>
                                </Col>

                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Reason for Advance</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            name="reason"
                                            value={formData.reason}
                                            onChange={handleFormChange}
                                            placeholder="Specify the reason for salary advance..."
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={12}>
                                    <Form.Group>
                                        <Form.Label>Remarks</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={2}
                                            name="remarks"
                                            value={formData.remarks}
                                            onChange={handleFormChange}
                                            placeholder="Additional notes..."
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowEditModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={updateSalaryAdvance}
                            disabled={submitting || !formData.advance_amount || !formData.recovery_start_period}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Update Salary Advance
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Salary Advance Table Modal */}
                <Modal show={showTableModal} onHide={() => setShowTableModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Salary Advance Report
                            {tableData?.filters?.employee_id && (
                                <Badge bg="info" className="ms-2">Single Employee</Badge>
                            )}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {tableLoading ? (
                            <div className="text-center py-5">
                                <Spinner animation="border" variant="primary" />
                                <p className="mt-2">Loading advance table data...</p>
                            </div>
                        ) : tableData ? (
                            <>
                                {/* Summary Statistics */}
                                <Row className="mb-4">
                                    <Col md={12}>
                                        <Card className="border-0 bg-light">
                                            <CardBody>
                                                <h6 className="mb-3">Summary Statistics</h6>
                                                <Row className='mt-3'>
                                                    <Col md={2}>
                                                        <div className="text-center">
                                                            <h5 className="text-primary mb-1">{tableData.summary?.total_advances}</h5>
                                                            <small className="text-muted">Total Advances</small>
                                                        </div>
                                                    </Col>
                                                    <Col md={2}>
                                                        <div className="text-center">
                                                            <h5 className="text-success mb-1">{formatCurrency(tableData.summary?.total_amount_taken)}</h5>
                                                            <small className="text-muted">Total Amount</small>
                                                        </div>
                                                    </Col>
                                                    <Col md={2}>
                                                        <div className="text-center">
                                                            <h5 className="text-info mb-1">{formatCurrency(tableData.summary?.total_recovered)}</h5>
                                                            <small className="text-muted">Total Recovered</small>
                                                        </div>
                                                    </Col>
                                                    <Col md={2}>
                                                        <div className="text-center">
                                                            <h5 className="text-warning mb-1">{formatCurrency(tableData.summary?.total_outstanding)}</h5>
                                                            <small className="text-muted">Outstanding</small>
                                                        </div>
                                                    </Col>
                                                    <Col md={2}>
                                                        <div className="text-center">
                                                            <h5 className="text-secondary mb-1">{tableData.summary?.recovery_rate}%</h5>
                                                            <small className="text-muted">Recovery Rate</small>
                                                        </div>
                                                    </Col>

                                                </Row>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>

                                {/* Status Breakdown */}
                                <Row className="mb-4">
                                    <Col md={12}>
                                        <Card className="border-0 bg-light">
                                            <CardBody>
                                                <h6 className="mb-3">Status Breakdown</h6>
                                                <Row>
                                                    {tableData.summary?.status_breakdown && Object.entries(tableData.summary.status_breakdown).map(([key, value]) => (
                                                        <Col md={2} key={key}>
                                                            <div className="text-center">
                                                                <Badge bg={getStatusColor(key)} className="p-2 mb-2">
                                                                    {value.count}
                                                                </Badge>
                                                                <div>
                                                                    <small className="text-muted">{value.name}</small>
                                                                </div>
                                                            </div>
                                                        </Col>
                                                    ))}
                                                    {(!tableData.summary?.status_breakdown || Object.keys(tableData.summary.status_breakdown).length === 0) && (
                                                        <Col md={12}>
                                                            <div className="text-center text-muted">
                                                                <em>No status breakdown data available</em>
                                                            </div>
                                                        </Col>
                                                    )}
                                                </Row>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>

                                {/* Detailed Table */}
                                {tableData.advance_data.length > 0 ? (
                                    <div className="table-responsive" style={{
 maxHeight: '500px',
overflowY: 'auto' 
}}>
                                        <Table striped hover size="sm">
                                            <thead className="bg-light sticky-top">
                                                <tr>
                                                    <th>Employee</th>
                                                    <th>Department</th>
                                                    <th>Amount Taken</th>
                                                    <th>Date</th>
                                                    <th>Status</th>
                                                    <th>Recovery Status</th>
                                                    <th>Recovery %</th>
                                                    <th>Installments</th>
                                                    <th>Reason</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {tableData.advance_data.map((advance) => (
                                                    <tr key={advance.advance_id}>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium">{advance.employee_name}</div>
                                                                <small className="text-muted">ID: {advance.employee_id}</small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <small className="text-muted">{advance.department || 'N/A'}</small>
                                                        </td>
                                                        <td className="fw-bold text-primary">
                                                            {formatCurrency(advance.amount_taken)}
                                                        </td>
                                                        <td>
                                                            <small>{formatDate(advance.advance_date)}</small>
                                                        </td>
                                                        <td>
                                                            <Badge bg={getStatusColor(advance.status)} size="sm">
                                                                {advance.status_display}
                                                            </Badge>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <small className="text-muted">{advance.repayment_status}</small>
                                                                <div className="mt-1">
                                                                    <ProgressBar
                                                                        now={advance.recovery_percentage}
                                                                        style={{ height: '4px' }}
                                                                        variant={advance.recovery_percentage === 100 ? 'success' : 'info'}
                                                                    />
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className={`fw-bold ${advance.recovery_percentage === 100 ? 'text-success' : 'text-info'}`}>
                                                                {advance.recovery_percentage}%
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <small className="text-muted">
                                                                    {advance.recovery_installments} × {formatCurrency(advance.installment_amount)}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <small className="text-muted">
                                                                {advance.reason ? (
                                                                    advance.reason.length > 50
                                                                        ? `${advance.reason.substring(0, 50)}...`
                                                                        : advance.reason
                                                                ) : 'N/A'}
                                                            </small>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </div>
                                ) : (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:document-text-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Advance Data Found</h5>
                                        <p className="text-muted">{tableData.message}</p>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="text-center py-5">
                                <IconifyIcon icon="solar:close-circle-broken" className="fs-48 text-muted mb-3" />
                                <h5 className="text-muted">Failed to Load Data</h5>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowTableModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Detail Modal */}
                <Modal show={showDetailModal} onHide={() => setShowDetailModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Salary Advance Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedAdvance && (
                            <>
                                {/* Employee and Advance Information */}
                                <Row className="mb-4">
                                    <Col md={6}>
                                        <Card className="h-100 border">
                                            <CardHeader className="bg-light">
                                                <h6 className="mb-0">
                                                    <IconifyIcon icon="solar:user-id-bold-duotone" className="me-2" />
                                                    Employee Information
                                                </h6>
                                            </CardHeader>
                                            <CardBody>
                                                <Table size="sm" bordered>
                                                    <tbody>
                                                        <tr>
                                                            <td className="fw-bold bg-light" style={{ width: '40%' }}>Name</td>
                                                            <td>{selectedAdvance.employee_full_name}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Employee ID</td>
                                                            <td>{selectedAdvance.employee}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Company</td>
                                                            <td>{companies.find(c => c.id === selectedAdvance.company)?.name || 'N/A'}</td>
                                                        </tr>
                                                    </tbody>
                                                </Table>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                    <Col md={6}>
                                        <Card className="h-100 border">
                                            <CardHeader className="bg-light">
                                                <h6 className="mb-0">
                                                    <IconifyIcon icon="solar:wallet-money-bold-duotone" className="me-2" />
                                                    Advance Details
                                                </h6>
                                            </CardHeader>
                                            <CardBody>
                                                <Table size="sm" bordered>
                                                    <tbody>
                                                        <tr>
                                                            <td className="fw-bold bg-light" style={{ width: '40%' }}>Amount</td>
                                                            <td className="text-success fw-bold">{formatCurrency(selectedAdvance.advance_amount)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Advance Date</td>
                                                            <td>{formatDate(selectedAdvance.advance_date)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Total Recovered</td>
                                                            <td>{formatCurrency(selectedAdvance.total_recovered)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Remaining</td>
                                                            <td className="text-warning fw-bold">{formatCurrency(selectedAdvance.remaining_balance)}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className="fw-bold bg-light">Status</td>
                                                            <td>
                                                                <Badge bg={getStatusColor(selectedAdvance.status)}>
                                                                    {selectedAdvance.status}
                                                                </Badge>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </Table>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>

                                {/* Recovery Information */}
                                <Row className="mb-4">
                                    <Col md={12}>
                                        <Card className="border">
                                            <CardHeader className="bg-light">
                                                <h6 className="mb-0">
                                                    <IconifyIcon icon="solar:chart-2-bold-duotone" className="me-2" />
                                                    Recovery Information
                                                </h6>
                                            </CardHeader>
                                            <CardBody>
                                                <Row>
                                                    <Col md={4}>
                                                        <div className="mb-2">
                                                            <strong>Recovery Period:</strong> {selectedAdvance.recovery_period_name}
                                                        </div>
                                                    </Col>
                                                    <Col md={4}>
                                                        <div className="mb-2">
                                                            <strong>Total Installments:</strong> {selectedAdvance.recovery_installments}
                                                        </div>
                                                    </Col>
                                                    <Col md={4}>
                                                        <div className="mb-2">
                                                            <strong>Installment Amount:</strong> {formatCurrency(selectedAdvance.installment_amount)}
                                                        </div>
                                                    </Col>
                                                </Row>
                                                <div className="mt-3">
                                                    <div className="d-flex justify-content-between mb-2">
                                                        <span>Recovery Progress</span>
                                                        <span className="fw-bold">
                                                            {((selectedAdvance.total_recovered / selectedAdvance.advance_amount) * 100).toFixed(1)}%
                                                        </span>
                                                    </div>
                                                    <ProgressBar
                                                        now={((selectedAdvance.total_recovered / selectedAdvance.advance_amount) * 100) || 0}
                                                        style={{ height: '10px' }}
                                                        variant={selectedAdvance.remaining_balance === 0 ? 'success' : 'info'}
                                                    />
                                                </div>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>

                                {/* Reason and Remarks */}
                                {(selectedAdvance.reason || selectedAdvance.remarks) && (
                                    <Row className="mb-4">
                                        <Col md={12}>
                                            <Card className="border-info">
                                                <CardHeader className="bg-light">
                                                    <h6 className="mb-0">
                                                        <IconifyIcon icon="solar:document-text-bold-duotone" className="me-2" />
                                                        Additional Information
                                                    </h6>
                                                </CardHeader>
                                                <CardBody>
                                                    {selectedAdvance.reason && (
                                                        <div className="mb-3">
                                                            <h6 className="text-primary">Reason for Advance:</h6>
                                                            <p className="mb-0 bg-light p-3 rounded">{selectedAdvance.reason}</p>
                                                        </div>
                                                    )}
                                                    {selectedAdvance.remarks && (
                                                        <div>
                                                            <h6 className="text-primary">Remarks:</h6>
                                                            <p className="mb-0 bg-light p-3 rounded">{selectedAdvance.remarks}</p>
                                                        </div>
                                                    )}
                                                </CardBody>
                                            </Card>
                                        </Col>
                                    </Row>
                                )}

                                {/* Approval Layers - NEW SECTION */}
                                {selectedAdvance.approvals && selectedAdvance.approvals.length > 0 && (
                                    <Row className="mb-4">
                                        <Col md={12}>
                                            <Card className="border">
                                                <CardHeader className="bg-light">
                                                    <h6 className="mb-0">
                                                        <IconifyIcon icon="solar:layers-minimalistic-broken" className="me-2" />
                                                        Approval Workflow
                                                    </h6>
                                                </CardHeader>
                                                <CardBody>
                                                    <div className="table-responsive">
                                                        <Table bordered hover responsive>
                                                            <thead className="bg-light">
                                                                <tr>
                                                                    <th>Layer</th>
                                                                    <th>Type</th>
                                                                    <th>Signatories</th>
                                                                    <th>Status</th>
                                                                    <th>Action By</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {selectedAdvance.approvals.map((layer, idx) => (
                                                                    <tr key={idx}>
                                                                        <td>
                                                                            <Badge bg="primary">{layer.layer_name}</Badge>
                                                                        </td>
                                                                        <td>
                                                                            <small>{layer.layer_type}</small>
                                                                        </td>
                                                                        <td>
                                                                            <div className="d-flex flex-wrap gap-1">
                                                                                {layer.all_signatories?.slice(0, 2).map((sig, sigIdx) => (
                                                                                    <Badge key={sigIdx} bg="info" className="me-1">
                                                                                        {sig.employee_name}
                                                                                    </Badge>
                                                                                ))}
                                                                                {layer.all_signatories?.length > 2 && (
                                                                                    <Badge bg="secondary">
                                                                                        +{layer.all_signatories.length - 2} more
                                                                                    </Badge>
                                                                                )}
                                                                            </div>
                                                                            <small className="text-muted d-block mt-1">
                                                                                Total: {layer.total_signatories}
                                                                            </small>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={getStatusColor(layer.layer_status)}>
                                                                                {layer.layer_status}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <div>
                                                                                <div className="fw-medium">
                                                                                    {layer.action_by?.employee_name || 'Pending'}
                                                                                </div>
                                                                                {layer.action_by?.employee_id && (
                                                                                    <small className="text-muted">
                                                                                        ID: {layer.action_by.employee_id}
                                                                                    </small>
                                                                                )}
                                                                            </div>
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </Table>
                                                    </div>
                                                </CardBody>
                                            </Card>
                                        </Col>
                                    </Row>
                                )}

                                {/* Comments History - NEW SECTION */}
                                {selectedAdvance.comments && Object.keys(selectedAdvance.comments).length > 0 && (
                                    <Row className="mb-4">
                                        <Col md={12}>
                                            <Card className="border">
                                                <CardHeader className="bg-light">
                                                    <h6 className="mb-0">
                                                        <IconifyIcon icon="solar:chat-line-broken" className="me-2" />
                                                        Comments History
                                                    </h6>
                                                </CardHeader>
                                                <CardBody>
                                                    {Object.entries(selectedAdvance.comments).map(([timestamp, comment], idx) => (
                                                        <div key={idx} className="mb-3 pb-3 border-bottom">
                                                            <small className="text-muted d-block mb-1">
                                                                <IconifyIcon icon="solar:calendar-broken" className="me-1" />
                                                                {timestamp}
                                                            </small>
                                                            <div className="bg-light p-2 rounded">{comment}</div>
                                                        </div>
                                                    ))}
                                                </CardBody>
                                            </Card>
                                        </Col>
                                    </Row>
                                )}

                                {/* Approval Information */}
                                {(selectedAdvance.approved_by_name || selectedAdvance.approved_at) && (
                                    <Row>
                                        <Col md={12}>
                                            <Card className="border">
                                                <CardHeader className="bg-light">
                                                    <h6 className="mb-0">
                                                        <IconifyIcon icon="solar:check-circle-bold-duotone" className="me-2" />
                                                        Approval Information
                                                    </h6>
                                                </CardHeader>
                                                <CardBody>
                                                    {selectedAdvance.approved_by_name && (
                                                        <div className="mb-2">
                                                            <strong>Approved By:</strong> {selectedAdvance.approved_by_name}
                                                        </div>
                                                    )}
                                                    {selectedAdvance.approved_at && (
                                                        <div className="mb-2">
                                                            <strong>Approved At:</strong> {new Date(selectedAdvance.approved_at).toLocaleString()}
                                                        </div>
                                                    )}
                                                </CardBody>
                                            </Card>
                                        </Col>
                                    </Row>
                                )}
                            </>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDetailModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Delete Modal */}
                <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-2" />
                            Delete Salary Advance
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedAdvance && (
                            <div>
                                <div className="text-center mb-3">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger fs-48 mb-2" />
                                    <h5 className="text-danger">Confirm Deletion</h5>
                                </div>

                                <div className="bg-light p-3 rounded mb-3">
                                    <h6>Advance Details</h6>
                                    <div>Employee: <strong>{selectedAdvance.employee_full_name}</strong></div>
                                    <div>Amount: <strong>{formatCurrency(selectedAdvance.advance_amount)}</strong></div>
                                    <div>Date: <strong>{formatDate(selectedAdvance.advance_date)}</strong></div>
                                    <div>Status: <Badge bg={getStatusColor(selectedAdvance.status)}>{selectedAdvance.status}</Badge></div>
                                </div>

                                <Alert variant="danger">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                    <strong>Warning!</strong> This action cannot be undone. The salary advance record will be permanently deleted.
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowDeleteModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={deleteAdvance}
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
                                    Delete Permanently
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Export Modal */}
                <Modal show={showExportModal} onHide={() => setShowExportModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:download-minimalistic-broken" className="me-2" />
                            Export Salary Advances Report
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Row className="g-3">
                                <Col md={12}>
                                    <Alert variant="info">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                        Fill in the filters below to generate your report. PDF export is always available,
                                        Excel export requires additional permission.
                                    </Alert>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            name="company_id"
                                            value={exportFilters.company_id}
                                            onChange={handleExportFilterChange}
                                            required
                                        >
                                            <option value="">Select Company</option>
                                            {companies.map((company) => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Location (Optional)</Form.Label>
                                        <Form.Select
                                            name="location_id"
                                            value={exportFilters.location_id}
                                            onChange={handleExportFilterChange}
                                            disabled={!exportFilters.company_id}
                                        >
                                            <option value="">All Locations</option>
                                            {getFilteredLocations().map((location) => (
                                                <option key={location.id} value={location.id}>
                                                    {location.name}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            Select location to filter employees
                                        </Form.Text>
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Employee</Form.Label>
                                        <SearchableEmployeeDropdown
                                            employees={employees}
                                            value={exportFilters.employee_id}
                                            onChange={(e) => setExportFilters({
 ...exportFilters,
employee_id: e.target.value 
})}
                                            placeholder="All Employees"
                                            name="employee_id"
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Status (Optional)</Form.Label>
                                        <Form.Select
                                            name="status"
                                            value={exportFilters.status}
                                            onChange={handleExportFilterChange}
                                        >
                                            <option value="">All Status</option>
                                            <option value="PENDING">Pending</option>
                                            <option value="APPROVED">Approved</option>
                                            <option value="PAID">Paid</option>
                                            <option value="RECOVERED">Recovered</option>
                                            <option value="REJECTED">Rejected</option>
                                            <option value="CANCELLED">Cancelled</option>
                                        </Form.Select>
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Start Date (Optional)</Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="start_date"
                                            value={exportFilters.start_date}
                                            onChange={handleExportFilterChange}
                                            max={today}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>End Date (Optional)</Form.Label>
                                        <Form.Control
                                            type="date"
                                            name="end_date"
                                            value={exportFilters.end_date}
                                            onChange={handleExportFilterChange}
                                            max={today}
                                            min={exportFilters.start_date || undefined}
                                        />
                                    </Form.Group>
                                </Col>

                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Check
                                            type="checkbox"
                                            id="detailed-breakdown"
                                            name="detailed_breakdown"
                                            label="Detailed Breakdown"
                                            checked={exportFilters.detailed_breakdown}
                                            onChange={(e) =>
                                                setExportFilters({
                                                    ...exportFilters,
                                                    detailed_breakdown: e.target.checked,
                                                })
                                            }
                                        />
                                        <Form.Text className="text-muted">
                                            Includes installment-wise and transaction-level details in the export.
                                        </Form.Text>
                                    </Form.Group>
                                </Col>

                                {exportFilters.employee_id && (
                                    <Col md={12}>
                                        <Alert variant="success">
                                            <IconifyIcon icon="solar:user-check-broken" className="me-1" />
                                            <strong>Exporting for:</strong>
                                            <div className="mt-2">
                                                <div>Employee: <strong>{getEmployeeName(exportFilters.employee_id)}</strong></div>
                                                {exportFilters.company_id && (
                                                    <div>Company: <strong>{companies.find(c => String(c.id) === String(exportFilters.company_id))?.name}</strong></div>
                                                )}
                                                {exportFilters.location_id && (
                                                    <div>Location: <strong>{locations.find(l => String(l.id) === String(exportFilters.location_id))?.name}</strong></div>
                                                )}
                                            </div>
                                        </Alert>
                                    </Col>
                                )}
                            </Row>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={clearExportFilters}>
                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                            Clear Filters
                        </AppButton>
                        <AppButton variant="secondary" onClick={() => setShowExportModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={() => exportAdvances('pdf')}
                            disabled={exportLoading || !exportFilters.company_id}
                        >
                            {exportLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Exporting...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:file-text-broken" className="me-1" />
                                    Export PDF
                                </>
                            )}
                        </AppButton>
                        {uiPermissions.canExportExcel && (
                            <AppButton
                                variant="success"
                                onClick={() => exportAdvances('excel')}
                                disabled={exportLoading || !exportFilters.company_id}
                            >
                                {exportLoading ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-1" />
                                        Exporting...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:file-download-broken" className="me-1" />
                                        Export Excel
                                    </>
                                )}
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Mark as Paid Modal */}
                <Modal show={showMarkAsPaidModal} onHide={() => setShowMarkAsPaidModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:card-broken" className="me-2" />
                            Mark as Paid
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedAdvance && (
                            <div>
                                <Alert variant="warning" className="mb-3">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    Are you sure you want to mark this salary advance as paid?
                                </Alert>

                                <div className="bg-light p-3 rounded">
                                    <h6 className="mb-3">Advance Details</h6>
                                    <div className="mb-2">
                                        <strong>Employee:</strong> {selectedAdvance.employee_full_name}
                                    </div>
                                    <div className="mb-2">
                                        <strong>Employee ID:</strong> {selectedAdvance.employee}
                                    </div>
                                    <div className="mb-2">
                                        <strong>Amount:</strong> <span className="text-primary">{formatCurrency(selectedAdvance.advance_amount)}</span>
                                    </div>
                                    <div className="mb-2">
                                        <strong>Advance Date:</strong> {formatDate(selectedAdvance.advance_date)}
                                    </div>
                                    <div className="mb-2">
                                        <strong>Recovery:</strong> {selectedAdvance.recovery_installments} installments of {formatCurrency(selectedAdvance.installment_amount)}
                                    </div>
                                    {selectedAdvance.reason && (
                                        <div className="mb-2">
                                            <strong>Reason:</strong> {selectedAdvance.reason}
                                        </div>
                                    )}
                                </div>

                                <Alert variant="info" className="mt-3 mb-0">
                                    <small>
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                                        This action will update the status to &quot;PAID&quot; and the amount will be scheduled for recovery in the employee&apos;s salary.
                                    </small>
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowMarkAsPaidModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={markAsPaid}
                            disabled={submitting}
                        >
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-1" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                                    Confirm Mark as Paid
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Periodic Export Modal */}
                <Modal show={showPeriodicExportModal} onHide={handlePeriodicExportModalClose} centered size="lg">
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:calendar-broken" className="me-2" />
                            Export Advance Periodic Breakdown
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {periodicExportError && (
                            <Alert variant="danger" dismissible onClose={() => setPeriodicExportError('')}>
                                <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                                {periodicExportError}
                            </Alert>
                        )}

                        <Alert variant="info" className="mb-3">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            This report shows past recoveries and upcoming recovery schedules for each employee salary advance.
                        </Alert>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        value={periodicExportFilters.company}
                                        onChange={(e) => setPeriodicExportFilters({
                                            ...periodicExportFilters,
                                            company: e.target.value,
                                            pay_period_id: ''
                                        })}
                                        required
                                        isInvalid={!periodicExportFilters.company && periodicExportError}
                                    >
                                        <option value="">Select Company</option>
                                        {companies.map(company => (
                                            <option key={company.id} value={company.id}>
                                                {company.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Employee</Form.Label>
                                    <SearchableEmployeeDropdown
                                        employees={employees}
                                        value={periodicExportFilters.employee_id}
                                        onChange={(e) => setPeriodicExportFilters({
 ...periodicExportFilters,
employee_id: e.target.value 
})}
                                        placeholder="All Employees"
                                        name="employee_id"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Select
                                        value={periodicExportFilters.status}
                                        onChange={(e) => setPeriodicExportFilters({
 ...periodicExportFilters,
status: e.target.value 
})}
                                    >
                                        <option value="">All Status</option>
                                        <option value="PENDING">Pending</option>
                                        <option value="APPROVED">Approved</option>
                                        <option value="PAID">Paid</option>
                                        <option value="RECOVERED">Recovered</option>
                                        <option value="REJECTED">Rejected</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Pay Period</Form.Label>
                                    <Form.Select
                                        value={periodicExportFilters.pay_period_id}
                                        onChange={(e) => setPeriodicExportFilters({
 ...periodicExportFilters,
pay_period_id: e.target.value 
})}
                                        disabled={!periodicExportFilters.company}
                                    >
                                        <option value="">All Periods</option>
                                        {periodicPayPeriods.map(period => (
                                            <option key={period.id} value={period.id}>
                                                {period.period_name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Text className="text-muted">
                                        Show recoveries up to selected period
                                    </Form.Text>
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={handlePeriodicExportModalClose} disabled={periodicExportLoading}>
                            Cancel
                        </AppButton>
                        {uiPermissions.canExport && (
                            <AppButton
                                variant="danger"
                                onClick={handlePeriodicExportPDF}
                                disabled={periodicExportLoading || !periodicExportFilters.company}
                            >
                                {periodicExportLoading ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Exporting...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:file-text-broken" className="me-1" />
                                        Export PDF
                                    </>
                                )}
                            </AppButton>
                        )}
                        {uiPermissions.canExportExcel && (
                            <AppButton
                                variant="success"
                                onClick={handlePeriodicExportExcel}
                                disabled={periodicExportLoading || !periodicExportFilters.company}
                            >
                                {periodicExportLoading ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Exporting...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:file-check-broken" className="me-1" />
                                        Export Excel
                                    </>
                                )}
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                <style jsx>{`
                    .cursor-pointer {
                        cursor: pointer;
                    }
                    .hover-bg-light:hover {
                        background-color: #f8f9fa;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default SalaryAdvanceManagementPage;