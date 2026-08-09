'use client';
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import PageTitle from '@/components/ui/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, ProgressBar, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/utils/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const SalaryStructureManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Basic States
    const [salaryStructures, setSalaryStructures] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [salaryGrades, setSalaryGrades] = useState([]);
    const [allowanceTypes, setAllowanceTypes] = useState([]);
    const [deductionTypes, setDeductionTypes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [companyFilter, setCompanyFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    // Modal states
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showCopyModal, setShowCopyModal] = useState(false);
    const [showValidationModal, setShowValidationModal] = useState(false);
    const [showBreakdownModal, setShowBreakdownModal] = useState(false);
    const [showCompareModal, setShowCompareModal] = useState(false);
    const [showBulkAllowanceModal, setShowBulkAllowanceModal] = useState(false);
    const [showBulkDeductionModal, setShowBulkDeductionModal] = useState(false);
    const [showCompanySummaryModal, setShowCompanySummaryModal] = useState(false);
    const [showCompanySelectModal, setShowCompanySelectModal] = useState(false);
    const [showPayslipPreviewModal, setShowPayslipPreviewModal] = useState(false);

    // Form states
    const [selectedStructure, setSelectedStructure] = useState(null);
    const [selectedStructures, setSelectedStructures] = useState([]);
    const [validationResult, setValidationResult] = useState(null);
    const [salaryBreakdown, setSalaryBreakdown] = useState(null);
    const [comparisonResult, setComparisonResult] = useState(null);
    const [companySummary, setCompanySummary] = useState(null);
    const [payslipPreview, setPayslipPreview] = useState(null);
    const [selectedCompanyForSummary, setSelectedCompanyForSummary] = useState('');

    const [formData, setFormData] = useState({
        company: '',
        structure_name: '',
        salary_grade: '',
        base_salary: '',
        hourly_rate: '',
        description: '',
        is_active: true,
        allowances: [],
        deductions: []
    });

    const [copyData, setCopyData] = useState({
        new_name: '',
        company_id: '',
        copy_allowances: true,
        copy_deductions: true
    });

    const [compareData, setCompareData] = useState({
        structure_ids: [],
        base_salary: ''
    });

    const [bulkAllowanceData, setBulkAllowanceData] = useState({
        allowance_ids: []
    });

    const [bulkDeductionData, setBulkDeductionData] = useState({
        deduction_ids: []
    });

    const [payslipData, setPayslipData] = useState({
        base_salary: '',
        employee_name: 'Sample Employee'
    });

    const [formErrors, setFormErrors] = useState({});
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // Employee Assignment States
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
    const [selectedSalaryStructureForAssign, setSelectedSalaryStructureForAssign] = useState(null);
    const [employees, setEmployees] = useState([]);
    const [selectedEmployees, setSelectedEmployees] = useState([]);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [employeeStatusFilter, setEmployeeStatusFilter] = useState('Active');
    const [assignmentLoading, setAssignmentLoading] = useState(false);
    const [employeesLoading, setEmployeesLoading] = useState(false);
    const [alreadyAssignedEmployees, setAlreadyAssignedEmployees] = useState([]);
    const [loadingSalaryStructureEmployees, setLoadingSalaryStructureEmployees] = useState(false);
    const [salaryStructureEmployees, setSalaryStructureEmployees] = useState([]);

    // Assignment form data
    const [assignmentFormData, setAssignmentFormData] = useState({
        effective_from: '',
        custom_base_salary: '',
        custom_hourly_rate: ''
    });

    // Remove employee modal
    const [showRemoveEmployeeModal, setShowRemoveEmployeeModal] = useState(false);
    const [employeeToRemove, setEmployeeToRemove] = useState(null);
    const [previousModal, setPreviousModal] = useState(null);
    const [removeEffectiveTo, setRemoveEffectiveTo] = useState('');

    // ✅ PERMISSIONS: Enhanced permission handling with all available actions
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('salary-structures', [
        'view', 'create', 'update', 'delete', 'export', 'import',
        'approve', 'reject', 'analysis', 'generate', 'preview', 'assign'
    ]);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canExport: hasPermission('export'),
        canImport: hasPermission('import'),
        canAssign: hasPermission('assign'), // Add this
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canAnalysis: hasPermission('analysis'),
        canGenerate: hasPermission('generate'),
        canPreview: hasPermission('preview'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
        canAdvanced: hasAnyPermission(['analysis', 'generate', 'preview']),
        isReadOnly: hasPermission('view') && !hasAnyPermission(['create', 'update', 'delete']),
        isSuperUser: isSuperUser
    }), [hasPermission, hasAnyPermission, isSuperUser]);

    const showAlert = useCallback((message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 4000);
    }, []);

    // ==================== API FUNCTIONS ====================

    const fetchSalaryStructures = useCallback(async () => {
        try {
            setLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/fetch-all/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setSalaryStructures(data);
            } else {
                throw new Error('Failed to fetch salary structures');
            }
        } catch (error) {
            // console.error('Error fetching salary structures:', error);
            showAlert('Failed to fetch salary structures', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchEmployees = useCallback(async () => {
        try {
            setEmployeesLoading(true);
            const response = await fetch(
                `${API_BASE_URL}/api/employee/employees/fetch-all/`,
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
                setEmployees(data);
            } else {
                throw new Error('Failed to fetch employees');
            }
        } catch (error) {
            console.error('Error fetching employees:', error);
            showAlert('Failed to fetch employees', 'danger');
        } finally {
            setEmployeesLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    const fetchRelatedData = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/get-related-data/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCompanies(data.companies || []);
                setSalaryGrades(data.salary_grades || []);
            }
        } catch (error) {
            // console.error('Error fetching related data:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchSalaryStructureEmployees = useCallback(async (salaryStructureId) => {
        try {
            setLoadingSalaryStructureEmployees(true);
            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-structures/${salaryStructureId}/get-employees/`,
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
                setSalaryStructureEmployees(data.employees || []);
                setAlreadyAssignedEmployees(data.employees.map(emp => emp.employee_id));
            } else {
                throw new Error('Failed to fetch salary structure employees');
            }
        } catch (error) {
            console.error('Error fetching salary structure employees:', error);
            showAlert('Failed to fetch assigned employees', 'danger');
            // Reset states on error
            setSalaryStructureEmployees([]);
            setAlreadyAssignedEmployees([]);
        } finally {
            setLoadingSalaryStructureEmployees(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchSalaryStructures();
            fetchRelatedData();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchSalaryStructures, fetchRelatedData]);

    const fetchAllowanceTypes = async (companyId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/allowance-types/fetch-all/?company_id=${companyId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAllowanceTypes(data);
            }
        } catch (error) {
            // console.error('Error fetching allowance types:', error);
        }
    };

    const fetchDeductionTypes = async (companyId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/deduction-types/fetch-all/?company_id=${companyId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDeductionTypes(data);
            }
        } catch (error) {
            // console.error('Error fetching deduction types:', error);
        }
    };

    const fetchStructureDetails = async (id) => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/${id}/fetch-salary-structure/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                return await response.json();
            }
        } catch (error) {
            // console.error('Error fetching structure details:', error);
        }
        return null;
    };

    const validateStructure = async (id) => {
        if (!uiPermissions.canAnalysis) {
            showAlert('You do not have permission to validate structures', 'warning');
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures-advanced/salary-structures/${id}/validate/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setValidationResult(data.validation);
                setShowValidationModal(true);
            }
        } catch (error) {
            // console.error('Error validating structure:', error);
            showAlert('Failed to validate structure', 'danger');
        }
    };

    const calculateBreakdown = async (id, customBaseSalary = null) => {
        if (!uiPermissions.canAnalysis) {
            showAlert('You do not have permission to calculate breakdowns', 'warning');
            return;
        }

        try {
            let url = `${API_BASE_URL}/api/service_payroll/salary-structures-advanced/salary-structures/${id}/calculate-breakdown/`;
            if (customBaseSalary) {
                url += `?base_salary=${customBaseSalary}`;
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
                setSalaryBreakdown(data);
                setShowBreakdownModal(true);
            }
        } catch (error) {
            // console.error('Error calculating breakdown:', error);
            showAlert('Failed to calculate salary breakdown', 'danger');
        }
    };

    const compareStructures = async () => {
        if (!uiPermissions.canAnalysis) {
            showAlert('You do not have permission to compare structures', 'warning');
            return;
        }

        try {
            setSubmitLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures-advanced/salary-structures/compare/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({
                    structure_ids: compareData.structure_ids,
                    base_salary: compareData.base_salary || null
                })
            });

            if (response.ok) {
                const data = await response.json();
                setComparisonResult(data);
            } else {
                throw new Error('Failed to compare structures');
            }
        } catch (error) {
            // console.error('Error comparing structures:', error);
            showAlert('Failed to compare structures', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkAssignEmployees = async () => {
        if (selectedEmployees.length === 0) {
            showAlert('Please select at least one employee', 'warning');
            return;
        }

        if (!assignmentFormData.effective_from) {
            showAlert('Please select an effective date', 'warning');
            return;
        }

        try {
            setAssignmentLoading(true);

            const requestData = {
                employee_ids: selectedEmployees,
                salary_structure_id: selectedSalaryStructureForAssign.id,
                effective_from: assignmentFormData.effective_from,
                custom_base_salary: assignmentFormData.custom_base_salary || null,
                custom_hourly_rate: assignmentFormData.custom_hourly_rate || null
            };

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-structures/bulk-assign-employees/`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                    body: JSON.stringify(requestData),
                }
            );

            if (response.ok) {
                const data = await response.json();
                showAlert(data.message || 'Employees assigned successfully', 'success');

                // Refresh the employees list
                await fetchSalaryStructureEmployees(selectedSalaryStructureForAssign.id);

                // Close modal and reset
                setShowAssignModal(false);
                setSelectedEmployees([]);
                setAssignmentFormData({
                    effective_from: '',
                    custom_base_salary: '',
                    custom_hourly_rate: ''
                });
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to assign employees');
            }
        } catch (error) {
            console.error('Error assigning employees:', error);
            showAlert(error.message || 'Failed to assign employees', 'danger');
        } finally {
            setAssignmentLoading(false);
        }
    };

    const handleRemoveEmployee = async () => {
        if (!employeeToRemove) return;

        try {
            setAssignmentLoading(true);

            const requestData = {
                assignment_ids: [employeeToRemove.assignment_id],
                effective_to: removeEffectiveTo || null
            };

            const response = await fetch(
                `${API_BASE_URL}/api/service_payroll/salary-structures/bulk-remove-employees/`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${API_TOKEN}`,
                    },
                    body: JSON.stringify(requestData),
                }
            );

            if (response.ok) {
                const data = await response.json();
                showAlert(data.message || 'Employee removed successfully', 'success');

                // Determine which structure ID to use for refresh
                const structureIdToRefresh = selectedSalaryStructureForAssign?.id || selectedStructure?.id;

                if (structureIdToRefresh) {
                    // Refresh the employees list
                    await fetchSalaryStructureEmployees(structureIdToRefresh);
                }

                // Close modal and reset
                setShowRemoveEmployeeModal(false);
                setEmployeeToRemove(null);
                setRemoveEffectiveTo('');

                // Return to previous modal if it exists
                if (previousModal === 'view') {
                    setShowViewModal(true);
                } else if (previousModal === 'assign') {
                    setShowAssignModal(true);
                }
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to remove employee');
            }
        } catch (error) {
            console.error('Error removing employee:', error);
            showAlert(error.message || 'Failed to remove employee', 'danger');
        } finally {
            setAssignmentLoading(false);
        }
    };

    const handleOpenAssignModal = async (salaryStructure) => {
        setSelectedSalaryStructureForAssign(salaryStructure);
        setShowAssignModal(true);

        // Fetch employees if not already loaded
        if (employees.length === 0) {
            await fetchEmployees();
        }

        // Fetch already assigned employees
        await fetchSalaryStructureEmployees(salaryStructure.id);
    };

    const fetchCompanySummary = async (companyId) => {
        if (!uiPermissions.canAnalysis) {
            showAlert('You do not have permission to view company summary', 'warning');
            return;
        }

        try {
            setSubmitLoading(true);
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures-advanced/salary-structures/company-summary/?company_id=${companyId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setCompanySummary(data);
                setShowCompanySummaryModal(true);
            } else {
                throw new Error('Failed to fetch company summary');
            }
        } catch (error) {
            // console.error('Error fetching company summary:', error);
            showAlert('Failed to fetch company summary', 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const generatePayslipPreview = async (structureId) => {
        if (!uiPermissions.canPreview) {
            showAlert('You do not have permission to generate payslip previews', 'warning');
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures-advanced/salary-structures/${structureId}/payslip-preview/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({
                    base_salary: payslipData.base_salary || null,
                    employee_name: payslipData.employee_name
                })
            });

            if (response.ok) {
                const data = await response.json();
                setPayslipPreview(data);
                setShowPayslipPreviewModal(true);
            }
        } catch (error) {
            // console.error('Error generating payslip preview:', error);
            showAlert('Failed to generate payslip preview', 'danger');
        }
    };

    const bulkUpdateAllowances = async (structureId, allowanceIds) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update allowances', 'warning');
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures-advanced/salary-structures/${structureId}/bulk-update-allowances/`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({
                    allowance_ids: allowanceIds
                })
            });

            if (response.ok) {
                showAlert('Allowances updated successfully!', 'success');
                await fetchSalaryStructures();
            } else {
                throw new Error('Failed to update allowances');
            }
        } catch (error) {
            // console.error('Error updating allowances:', error);
            showAlert('Failed to update allowances', 'danger');
        }
    };

    const bulkUpdateDeductions = async (structureId, deductionIds) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update deductions', 'warning');
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures-advanced/salary-structures/${structureId}/bulk-update-deductions/`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({
                    deduction_ids: deductionIds
                })
            });

            if (response.ok) {
                showAlert('Deductions updated successfully!', 'success');
                await fetchSalaryStructures();
            } else {
                throw new Error('Failed to update deductions');
            }
        } catch (error) {
            // console.error('Error updating deductions:', error);
            showAlert('Failed to update deductions', 'danger');
        }
    };

    const createSalaryStructure = async (structureData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/create/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(structureData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create salary structure');
        }

        return response.json();
    };

    const updateSalaryStructure = async (id, structureData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/${id}/update/`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(structureData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update salary structure');
        }

        return response.json();
    };

    const deleteSalaryStructure = async (id) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/${id}/delete/`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${API_TOKEN}`,
            },
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete salary structure');
        }
    };

    const copyStructure = async (id, copyData) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures-advanced/salary-structures/${id}/copy/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify(copyData),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to copy salary structure');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetForm = () => {
        setFormData({
            company: '',
            structure_name: '',
            salary_grade: '',
            base_salary: '',
            hourly_rate: '',
            description: '',
            is_active: true,
            allowances: [],
            deductions: []
        });
        setFormErrors({});
        setSelectedStructure(null);
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required';
        }
        if (!formData.structure_name) {
            errors.structure_name = 'Structure name is required';
        }
        if (!formData.base_salary && !formData.hourly_rate) {
            errors.salary = 'Either base salary or hourly rate is required';
        }
        if (formData.base_salary && formData.hourly_rate) {
            errors.salary = 'Cannot provide both base salary and hourly rate';
        }
        if (formData.base_salary && formData.base_salary <= 0) {
            errors.base_salary = 'Base salary must be greater than zero';
        }
        if (formData.hourly_rate && formData.hourly_rate <= 0) {
            errors.hourly_rate = 'Hourly rate must be greater than zero';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // ==================== MODAL HANDLERS ====================

    const handleAddClick = () => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to create salary structures', 'warning');
            return;
        }
        resetForm();
        setShowAddModal(true);
    };

    const handleEditClick = async (structure) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update salary structures', 'warning');
            return;
        }

        const details = await fetchStructureDetails(structure.id);
        if (details) {
            setSelectedStructure(details);
            setFormData({
                company: details.company || '',
                structure_name: details.structure_name || '',
                salary_grade: details.salary_grade || '',
                base_salary: details.base_salary || '',
                hourly_rate: details.hourly_rate || '',
                description: details.description || '',
                is_active: details.is_active ?? true,
                allowances: details.allowances || [],
                deductions: details.deductions || []
            });
            setFormErrors({});
            setShowEditModal(true);
        }
    };

    const handleViewClick = async (structure) => {
        const details = await fetchStructureDetails(structure.id);
        if (details) {
            setSelectedStructure(details);
            setShowViewModal(true);
            // Fetch assigned employees when viewing
            await fetchSalaryStructureEmployees(details.id);
        }
    };

    const handleDeleteClick = (structure) => {
        if (!uiPermissions.canDelete) {
            showAlert('You do not have permission to delete salary structures', 'warning');
            return;
        }
        setSelectedStructure(structure);
        setShowDeleteModal(true);
    };

    const handleCopyClick = (structure) => {
        if (!uiPermissions.canCreate) {
            showAlert('You do not have permission to copy salary structures', 'warning');
            return;
        }
        setSelectedStructure(structure);
        setCopyData({
            new_name: structure.structure_name + ' (Copy)',
            company_id: '',
            copy_allowances: true,
            copy_deductions: true
        });
        setShowCopyModal(true);
    };

    const handleValidateClick = (structure) => {
        validateStructure(structure.id);
    };

    const handleBreakdownClick = (structure) => {
        calculateBreakdown(structure.id);
    };

    const handleBulkAllowanceClick = async (structure) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update allowances', 'warning');
            return;
        }

        setSelectedStructure(structure);
        await fetchAllowanceTypes(structure.company);
        setBulkAllowanceData({
            allowance_ids: structure.allowances || []
        });
        setShowBulkAllowanceModal(true);
    };

    const handleBulkDeductionClick = async (structure) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to update deductions', 'warning');
            return;
        }

        setSelectedStructure(structure);
        await fetchDeductionTypes(structure.company);
        setBulkDeductionData({
            deduction_ids: structure.deductions || []
        });
        setShowBulkDeductionModal(true);
    };

    const handleCompanySummaryClick = () => {
        if (!uiPermissions.canAnalysis) {
            showAlert('You do not have permission to view company summary', 'warning');
            return;
        }
        setSelectedCompanyForSummary('');
        setShowCompanySelectModal(true);
    };

    const handlePayslipPreviewClick = (structure) => {
        setSelectedStructure(structure);
        setPayslipData({
            base_salary: structure.base_salary || '',
            employee_name: 'Sample Employee'
        });
        generatePayslipPreview(structure.id);
    };

    // Form handlers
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

    const handleAddSubmit = async () => {
        if (!validateForm()) return;

        setSubmitLoading(true);
        try {
            await createSalaryStructure(formData);
            setShowAddModal(false);
            resetForm();
            await fetchSalaryStructures();
            showAlert('Salary structure created successfully!', 'success');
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
            await updateSalaryStructure(selectedStructure.id, formData);
            setShowEditModal(false);
            resetForm();
            await fetchSalaryStructures();
            showAlert('Salary structure updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteConfirm = async () => {
        setSubmitLoading(true);
        try {
            await deleteSalaryStructure(selectedStructure.id);
            setShowDeleteModal(false);
            await fetchSalaryStructures();
            showAlert('Salary structure deleted successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
            setSelectedStructure(null);
        }
    };

    const handleCopySubmit = async () => {
        if (!copyData.new_name) {
            showAlert('Please provide a name for the new structure', 'warning');
            return;
        }

        setSubmitLoading(true);
        try {
            await copyStructure(selectedStructure.id, copyData);
            setShowCopyModal(false);
            await fetchSalaryStructures();
            showAlert('Salary structure copied successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkAllowanceSubmit = async () => {
        setSubmitLoading(true);
        try {
            await bulkUpdateAllowances(selectedStructure.id, bulkAllowanceData.allowance_ids);
            setShowBulkAllowanceModal(false);
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkDeductionSubmit = async () => {
        setSubmitLoading(true);
        try {
            await bulkUpdateDeductions(selectedStructure.id, bulkDeductionData.deduction_ids);
            setShowBulkDeductionModal(false);
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleCompareSubmit = () => {
        if (selectedStructures.length < 2) {
            showAlert('Please select at least 2 structures to compare', 'warning');
            return;
        }

        setCompareData({
            ...compareData,
            structure_ids: selectedStructures
        });
        setComparisonResult(null); // Reset previous results
        setShowCompareModal(true);
    };

    // ==================== COMPUTED VALUES ====================

    const filteredStructures = useMemo(() => {
        return salaryStructures.filter(structure => {
            const matchesSearch = searchTerm === '' ||
                structure.structure_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                structure.company_name?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesCompany = companyFilter === '' || structure.company_name === companyFilter;
            const matchesStatus = statusFilter === '' ||
                (statusFilter === 'active' && structure.is_active) ||
                (statusFilter === 'inactive' && !structure.is_active);

            return matchesSearch && matchesCompany && matchesStatus;
        });
    }, [salaryStructures, searchTerm, companyFilter, statusFilter]);

    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(salaryStructures.map(structure => structure.company_name).filter(Boolean))];
        return { companyNames };
    }, [salaryStructures]);

    // Pagination
    const totalPages = Math.ceil(filteredStructures.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentStructures = filteredStructures.slice(startIndex, endIndex);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, companyFilter, statusFilter]);

    const clearFilters = () => {
        setSearchTerm('');
        setCompanyFilter('');
        setStatusFilter('');
        setCurrentPage(1);
    };

    const getStatusBadge = (isActive) => {
        return isActive ?
            <Badge bg="success" className="fs-12">
                <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                Active
            </Badge> :
            <Badge bg="secondary" className="fs-12">
                <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                Inactive
            </Badge>;
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const getSalaryDisplay = (structure) => {
        if (structure.base_salary) {
            return `৳${formatCurrency(structure.base_salary)} (Base)`;
        } else if (structure.hourly_rate) {
            return `৳${formatCurrency(structure.hourly_rate)}/hr`;
        }
        return 'Not set';
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Salary Structure Management" />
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
                <PageTitle title="Salary Structure Management" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <Spinner animation="border" variant="primary" />
                                    <span className="ms-2">Loading salary structures...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="salary-structures" requiredAction="view">
            <>
                <PageTitle title="Salary Structure Management" />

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
                                    <CardTitle as={'h4'} className="mb-0">
                                        Salary Structures
                                    </CardTitle>
                                    <div className="d-flex gap-2">
                                        {selectedStructures.length > 0 && uiPermissions.canAnalysis && (
                                            <AppButton variant="outline-info" size="sm" onClick={handleCompareSubmit}>
                                                <IconifyIcon icon="solar:chart-2-broken" className="me-1" />
                                                Compare ({selectedStructures.length})
                                            </AppButton>
                                        )}
                                        {uiPermissions.canAnalysis && (
                                            <AppButton variant="outline-primary" size="sm" onClick={handleCompanySummaryClick}>
                                                <IconifyIcon icon="solar:chart-square-broken" className="me-1" />
                                                Company Summary
                                            </AppButton>
                                        )}
                                        {uiPermissions.canCreate && (
                                            <AppButton variant="primary" size="sm" onClick={handleAddClick}>
                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                Add Structure
                                            </AppButton>
                                        )}
                                    </div>
                                </div>

                                {/* Search and Filters */}
                                <Row className="g-3">
                                    <Col md={4}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="solar:magnifer-broken" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search structures..."
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Select
                                            value={companyFilter}
                                            onChange={(e) => setCompanyFilter(e.target.value)}
                                        >
                                            <option value="">All Companies</option>
                                            {filterOptions.companyNames.map(company => (
                                                <option key={company} value={company}>{company}</option>
                                            ))}
                                        </Form.Select>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Select
                                            value={statusFilter}
                                            onChange={(e) => setStatusFilter(e.target.value)}
                                        >
                                            <option value="">All Status</option>
                                            <option value="active">Active</option>
                                            <option value="inactive">Inactive</option>
                                        </Form.Select>
                                    </Col>
                                    <Col md={2}>
                                        <AppButton
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={clearFilters}
                                            disabled={!searchTerm && !companyFilter && !statusFilter}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </AppButton>
                                    </Col>
                                </Row>

                                {/* Filter Summary */}
                                {(searchTerm || companyFilter || statusFilter) && (
                                    <div className="mt-3">
                                        <small className="text-muted">
                                            Showing {filteredStructures.length} of {salaryStructures.length} salary structures
                                            {searchTerm && <span className="ms-1">• Search: &quot;{searchTerm}&quot;</span>}
                                            {companyFilter && <span className="ms-1">• Company: {companyFilter}</span>}
                                            {statusFilter && <span className="ms-1">• Status: {statusFilter}</span>}
                                        </small>
                                    </div>
                                )}
                            </CardHeader>

                            <CardBody className="p-0">
                                {currentStructures.length === 0 ? (
                                    <div className="text-center py-5">
                                        <IconifyIcon icon="solar:three-squares-broken" className="fs-48 text-muted mb-3" />
                                        <h5 className="text-muted">No Salary Structures Found</h5>
                                        <p className="text-muted mb-3">
                                            {filteredStructures.length === 0 && salaryStructures.length > 0
                                                ? "Try adjusting your search or filter criteria"
                                                : "Get started by creating salary structures for your companies"
                                            }
                                        </p>
                                        {filteredStructures.length === 0 && salaryStructures.length > 0 ? (
                                            <AppButton variant="outline-primary" onClick={clearFilters}>
                                                <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                Clear Filters
                                            </AppButton>
                                        ) : (
                                            <>
                                                {uiPermissions.canCreate && (
                                                    <AppButton variant="primary" onClick={handleAddClick}>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add Structure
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
                                                    <th style={{ width: '30px' }}>
                                                        <Form.Check
                                                            type="checkbox"
                                                            checked={selectedStructures.length === currentStructures.length && currentStructures.length > 0}
                                                            onChange={(e) => {
                                                                if (e.target.checked) {
                                                                    setSelectedStructures(currentStructures.map(s => s.id));
                                                                } else {
                                                                    setSelectedStructures([]);
                                                                }
                                                            }}
                                                        />
                                                    </th>
                                                    <th style={{ width: '50px' }}>#</th>
                                                    <th>Structure</th>
                                                    <th>Company</th>
                                                    <th>Salary</th>
                                                    <th>Components</th>
                                                    <th>Status</th>
                                                    <th style={{ width: '300px' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {currentStructures.map((structure, idx) => (
                                                    <tr key={structure.id}>
                                                        <td>
                                                            <Form.Check
                                                                type="checkbox"
                                                                checked={selectedStructures.includes(structure.id)}
                                                                onChange={(e) => {
                                                                    if (e.target.checked) {
                                                                        setSelectedStructures([...selectedStructures, structure.id]);
                                                                    } else {
                                                                        setSelectedStructures(selectedStructures.filter(id => id !== structure.id));
                                                                    }
                                                                }}
                                                            />
                                                        </td>
                                                        <td>{startIndex + idx + 1}</td>
                                                        <td>
                                                            <div className="d-flex align-items-center gap-2">
                                                                <div>
                                                                    <span className="text-dark fw-medium fs-15">
                                                                        {structure.structure_name}
                                                                    </span>
                                                                    {structure.salary_grade_name && (
                                                                        <small className="text-muted d-block">
                                                                            <IconifyIcon icon="solar:medal-star-broken" className="me-1" />
                                                                            Grade: {structure.salary_grade_name}
                                                                        </small>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className="text-muted">
                                                                <IconifyIcon icon="solar:buildings-broken" className="me-1" />
                                                                {structure.company_name}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div>
                                                                <div className="fw-medium text-dark">
                                                                    {getSalaryDisplay(structure)}
                                                                </div>
                                                                <small className="text-muted">
                                                                    Type: {structure.salary_type === 'BASE_SALARY' ? 'Monthly' : 'Hourly'}
                                                                </small>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1">
                                                                <Badge bg="info" className="fs-11">
                                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                                    {structure.allowances_count || 0} Allowances
                                                                </Badge>
                                                                <Badge bg="warning" className="fs-11">
                                                                    <IconifyIcon icon="solar:minus-circle-broken" className="me-1" />
                                                                    {structure.deductions_count || 0} Deductions
                                                                </Badge>
                                                            </div>
                                                        </td>
                                                        <td>
                                                            {getStatusBadge(structure.is_active)}
                                                        </td>
                                                        <td>
                                                            <div className="d-flex gap-1 flex-wrap">
                                                                <AppButton
                                                                    variant="light"
                                                                    size="sm"
                                                                    title="View Structure"
                                                                    onClick={() => handleViewClick(structure)}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="fs-16" />
                                                                </AppButton>
                                                                {uiPermissions.canAssign && (
                                                                    <AppButton
                                                                        variant="soft-success"
                                                                        size="sm"
                                                                        onClick={() => handleOpenAssignModal(structure)}
                                                                        title="Assign Employees"
                                                                    >
                                                                        <IconifyIcon icon="mdi:account-multiple-plus" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canAnalysis && (
                                                                    <AppButton
                                                                        variant="soft-info"
                                                                        size="sm"
                                                                        title="Calculate Breakdown"
                                                                        onClick={() => handleBreakdownClick(structure)}
                                                                    >
                                                                        <IconifyIcon icon="solar:calculator-broken" className="fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canAnalysis && (
                                                                    <AppButton
                                                                        variant="soft-success"
                                                                        size="sm"
                                                                        title="Validate Structure"
                                                                        onClick={() => handleValidateClick(structure)}
                                                                    >
                                                                        <IconifyIcon icon="solar:shield-check-broken" className="fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canUpdate && (
                                                                    <AppButton
                                                                        variant="soft-secondary"
                                                                        size="sm"
                                                                        title="Manage Allowances"
                                                                        onClick={() => handleBulkAllowanceClick(structure)}
                                                                    >
                                                                        <IconifyIcon icon="solar:add-square-broken" className="fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canUpdate && (
                                                                    <AppButton
                                                                        variant="soft-dark"
                                                                        size="sm"
                                                                        title="Manage Deductions"
                                                                        onClick={() => handleBulkDeductionClick(structure)}
                                                                    >
                                                                        <IconifyIcon icon="solar:minus-square-broken" className="fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canPreview && (
                                                                    <AppButton
                                                                        variant="soft-purple"
                                                                        size="sm"
                                                                        title="Payslip Preview"
                                                                        onClick={() => handlePayslipPreviewClick(structure)}
                                                                    >
                                                                        <IconifyIcon icon="solar:document-text-broken" className="fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canUpdate && (
                                                                    <AppButton
                                                                        variant="soft-primary"
                                                                        size="sm"
                                                                        title="Edit Structure"
                                                                        onClick={() => handleEditClick(structure)}
                                                                    >
                                                                        <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canCreate && (
                                                                    <AppButton
                                                                        variant="soft-warning"
                                                                        size="sm"
                                                                        title="Copy Structure"
                                                                        onClick={() => handleCopyClick(structure)}
                                                                    >
                                                                        <IconifyIcon icon="solar:copy-broken" className="fs-16" />
                                                                    </AppButton>
                                                                )}
                                                                {uiPermissions.canDelete && (
                                                                    <AppButton
                                                                        variant="soft-danger"
                                                                        size="sm"
                                                                        title="Delete Structure"
                                                                        onClick={() => handleDeleteClick(structure)}
                                                                    >
                                                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="fs-16" />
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
                                            Showing {startIndex + 1} to {Math.min(endIndex, filteredStructures.length)} of {filteredStructures.length} structures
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

                {/* View Structure Modal */}
                <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:eye-broken" className="me-2" />
                            Salary Structure Details
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedStructure && (
                            <Row>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Structure Name</label>
                                        <p className="text-muted mb-0">{selectedStructure.structure_name}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Company</label>
                                        <p className="text-muted mb-0">{selectedStructure.company_name}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Salary Grade</label>
                                        <p className="text-muted mb-0">{selectedStructure.salary_grade_name || 'Not assigned'}</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Status</label>
                                        <div>{getStatusBadge(selectedStructure.is_active)}</div>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Base Salary</label>
                                        <p className="text-muted mb-0">
                                            {selectedStructure.base_salary ? `৳${formatCurrency(selectedStructure.base_salary)}` : 'Not set'}
                                        </p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Hourly Rate</label>
                                        <p className="text-muted mb-0">
                                            {selectedStructure.hourly_rate ? `৳${formatCurrency(selectedStructure.hourly_rate)}/hr` : 'Not set'}
                                        </p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Allowances</label>
                                        <p className="text-muted mb-0">{selectedStructure.allowances_count || 0} configured</p>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label fw-semibold">Deductions</label>
                                        <p className="text-muted mb-0">{selectedStructure.deductions_count || 0} configured</p>
                                    </div>
                                </Col>
                                {selectedStructure.description && (
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Description</label>
                                            <p className="text-muted mb-0">{selectedStructure.description}</p>
                                        </div>
                                    </Col>
                                )}
                            </Row>
                        )}

                        {/* Inside your View Modal */}
                        <Card className="mb-3">
                            <Card.Header className="bg-light">
                                <div className="d-flex justify-content-between align-items-center">
                                    <h6 className="mb-0">
                                        <IconifyIcon icon="mdi:account-group" className="me-2" />
                                        Assigned Employees ({salaryStructureEmployees.length})
                                    </h6>
                                    {uiPermissions.canAssign && (
                                        <AppButton
                                            variant="primary"
                                            size="sm"
                                            onClick={async () => {
                                                setShowViewModal(false);
                                                await handleOpenAssignModal(selectedStructure);
                                            }}
                                        >
                                            <IconifyIcon icon="mdi:plus" className="me-1" />
                                            Assign More
                                        </AppButton>
                                    )}
                                </div>
                            </Card.Header>
                            <Card.Body>
                                {loadingSalaryStructureEmployees ? (
                                    <div className="text-center py-3">
                                        <div className="spinner-border spinner-border-sm text-primary" />
                                    </div>
                                ) : salaryStructureEmployees.length > 0 ? (
                                    <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                        <table className="table table-sm table-hover">
                                            <thead className="table-light">
                                                <tr>
                                                    <th>Employee ID</th>
                                                    <th>Name</th>
                                                    <th>Department</th>
                                                    <th>Effective From</th>
                                                    <th>Salary Amount</th>
                                                    <th>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {salaryStructureEmployees.map(employee => (
                                                    <tr key={employee.assignment_id}>
                                                        <td>{employee.employee_id}</td>
                                                        <td>{employee.full_name}</td>
                                                        <td>{employee.department || 'N/A'}</td>
                                                        <td>{employee.effective_from}</td>
                                                        <td>৳{employee.salary_amount?.toLocaleString() || 'N/A'}</td>
                                                        <td>
                                                            {uiPermissions.canAssign && (
                                                                <AppButton
                                                                    variant="outline-danger"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        setEmployeeToRemove(employee);
                                                                        setSelectedSalaryStructureForAssign(selectedStructure); // Add this line
                                                                        setShowViewModal(false);
                                                                        setPreviousModal('view');
                                                                        setShowRemoveEmployeeModal(true);
                                                                    }}
                                                                    title="Remove"
                                                                >
                                                                    <IconifyIcon icon="mdi:delete" />
                                                                </AppButton>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <Alert variant="info" className="mb-0">
                                        <IconifyIcon icon="mdi:information" className="me-2" />
                                        No employees assigned to this salary structure yet.
                                    </Alert>
                                )}
                            </Card.Body>
                        </Card>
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
                                    handleEditClick(selectedStructure);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Edit Structure
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Add Structure Modal */}
                <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Salary Structure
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
                                    <Form.Label>Structure Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="structure_name"
                                        value={formData.structure_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., Executive Structure"
                                        isInvalid={!!formErrors.structure_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.structure_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Salary Grade</Form.Label>
                                    <Form.Select
                                        name="salary_grade"
                                        value={formData.salary_grade}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Select Salary Grade (Optional)</option>
                                        {salaryGrades
                                            .filter(grade => grade.company == formData.company)
                                            .map(grade => (
                                                <option key={grade.id} value={grade.id}>
                                                    {grade.grade_name} ({grade.grade_code})
                                                </option>
                                            ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Check
                                        type="switch"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Base Salary</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="base_salary"
                                        value={formData.base_salary}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.base_salary}
                                        disabled={!!formData.hourly_rate}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.base_salary}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Hourly Rate</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="hourly_rate"
                                        value={formData.hourly_rate}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.hourly_rate}
                                        disabled={!!formData.base_salary}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.hourly_rate}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        {formErrors.salary && (
                            <Row>
                                <Col md={12}>
                                    <Alert variant="danger" className="py-2">
                                        <IconifyIcon icon="solar:danger-broken" className="me-2" />
                                        {formErrors.salary}
                                    </Alert>
                                </Col>
                            </Row>
                        )}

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
                        <AppButton variant="secondary" onClick={() => setShowAddModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleAddSubmit}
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
                                    Create Structure
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Edit Structure Modal */}
                <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                            Edit Salary Structure
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Company</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={selectedStructure?.company_name || ''}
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
                                    <Form.Label>Structure Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="structure_name"
                                        value={formData.structure_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., Executive Structure"
                                        isInvalid={!!formErrors.structure_name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.structure_name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Salary Grade</Form.Label>
                                    <Form.Select
                                        name="salary_grade"
                                        value={formData.salary_grade}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Select Salary Grade (Optional)</option>
                                        {salaryGrades
                                            .filter(grade => grade.company == formData.company)
                                            .map(grade => (
                                                <option key={grade.id} value={grade.id}>
                                                    {grade.grade_name} ({grade.grade_code})
                                                </option>
                                            ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Status</Form.Label>
                                    <Form.Check
                                        type="switch"
                                        name="is_active"
                                        checked={formData.is_active}
                                        onChange={handleInputChange}
                                        label="Active"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Base Salary</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="base_salary"
                                        value={formData.base_salary}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.base_salary}
                                        disabled={!!formData.hourly_rate}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.base_salary}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Hourly Rate</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="hourly_rate"
                                        value={formData.hourly_rate}
                                        onChange={handleInputChange}
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        isInvalid={!!formErrors.hourly_rate}
                                        disabled={!!formData.base_salary}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.hourly_rate}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>
                        </Row>

                        {formErrors.salary && (
                            <Row>
                                <Col md={12}>
                                    <Alert variant="danger" className="py-2">
                                        <IconifyIcon icon="solar:danger-broken" className="me-2" />
                                        {formErrors.salary}
                                    </Alert>
                                </Col>
                            </Row>
                        )}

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
                        <AppButton variant="secondary" onClick={() => setShowEditModal(false)} disabled={submitLoading}>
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
                                    Update Structure
                                </>
                            )}
                        </AppButton>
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
                        {selectedStructure && (
                            <div>
                                <p className="mb-3">Are you sure you want to delete this salary structure? This action cannot be undone.</p>
                                <div className="bg-light p-3 rounded">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="avatar-md bg-danger bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                            <IconifyIcon icon="solar:trash-bin-trash-outline" className="text-danger fs-24" />
                                        </div>
                                        <div>
                                            <h6 className="mb-1">{selectedStructure.structure_name}</h6>
                                            <p className="text-muted mb-0">
                                                <IconifyIcon icon="solar:buildings-broken" className="me-1" />
                                                {selectedStructure.company_name}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="alert alert-warning mt-3 mb-0">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
                                    <small>
                                        <strong>Warning:</strong> Deleting this salary structure may affect related employee assignments.
                                    </small>
                                </div>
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
                                    Delete Structure
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Copy Structure Modal */}
                <Modal show={showCopyModal} onHide={() => setShowCopyModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:copy-broken" className="me-2" />
                            Copy Salary Structure
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedStructure && (
                            <div>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Source Structure</label>
                                    <div className="bg-light p-3 rounded">
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:three-squares-broken" className="text-primary fs-18" />
                                            </div>
                                            <div>
                                                <h6 className="mb-1">{selectedStructure.structure_name}</h6>
                                                <p className="text-muted mb-0">
                                                    <IconifyIcon icon="solar:buildings-broken" className="me-1" />
                                                    {selectedStructure.company_name}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <Form.Group className="mb-3">
                                    <Form.Label>New Structure Name <span className="text-danger">*</span></Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={copyData.new_name}
                                        onChange={(e) => setCopyData({ ...copyData, new_name: e.target.value })}
                                        placeholder="Enter new structure name"
                                    />
                                </Form.Group>

                                <Form.Group className="mb-3">
                                    <Form.Label>Target Company</Form.Label>
                                    <Form.Select
                                        value={copyData.company_id}
                                        onChange={(e) => setCopyData({ ...copyData, company_id: e.target.value })}
                                    >
                                        <option value="">Same Company</option>
                                        {companies
                                            .filter(company => company.id !== selectedStructure.company)
                                            .map(company => (
                                                <option key={company.id} value={company.id}>
                                                    {company.name}
                                                </option>
                                            ))}
                                    </Form.Select>
                                    <Form.Text className="text-muted">
                                        Leave blank to copy within the same company
                                    </Form.Text>
                                </Form.Group>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Copy Options</label>
                                    <Form.Check
                                        type="checkbox"
                                        label="Copy Allowances"
                                        checked={copyData.copy_allowances}
                                        onChange={(e) => setCopyData({ ...copyData, copy_allowances: e.target.checked })}
                                    />
                                    <Form.Check
                                        type="checkbox"
                                        label="Copy Deductions"
                                        checked={copyData.copy_deductions}
                                        onChange={(e) => setCopyData({ ...copyData, copy_deductions: e.target.checked })}
                                    />
                                </div>

                                <div className="alert alert-info">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <small>
                                        <strong>Note:</strong> The structure configuration will be copied.
                                        You can modify the new structure after creation.
                                    </small>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCopyModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="warning"
                            onClick={handleCopySubmit}
                            disabled={submitLoading || !copyData.new_name}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Copying...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:copy-broken" className="me-1" />
                                    Copy Structure
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Validation Results Modal */}
                <Modal show={showValidationModal} onHide={() => setShowValidationModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:shield-check-broken" className="me-2" />
                            Structure Validation Results
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {validationResult && (
                            <div>
                                <div className="mb-4">
                                    <div className={`alert ${validationResult.is_valid ? 'alert-success' : 'alert-warning'} d-flex align-items-center`}>
                                        <IconifyIcon
                                            icon={validationResult.is_valid ? "solar:check-circle-broken" : "solar:danger-triangle-broken"}
                                            className={`fs-20 me-2 ${validationResult.is_valid ? 'text-success' : 'text-warning'}`}
                                        />
                                        <div>
                                            <strong>
                                                {validationResult.is_valid ? 'Structure is Valid' : 'Structure has Issues'}
                                            </strong>
                                            <br />
                                            <small>
                                                {validationResult.is_valid
                                                    ? 'This structure is ready for use and assignment to employees.'
                                                    : 'Please review the issues below and make necessary corrections.'
                                                }
                                            </small>
                                        </div>
                                    </div>
                                </div>

                                {validationResult.errors && validationResult.errors.length > 0 && (
                                    <div className="mb-3">
                                        <h6 className="text-danger mb-2">
                                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                                            Errors ({validationResult.errors.length})
                                        </h6>
                                        <div className="list-group list-group-flush">
                                            {validationResult.errors.map((error, index) => (
                                                <div key={index} className="list-group-item border-start border-danger border-3 bg-danger bg-opacity-5 d-flex align-items-start">
                                                    <IconifyIcon icon="solar:close-circle-broken" className="text-danger me-2 mt-1 flex-shrink-0" />
                                                    <small className="text-dark validation-item-text">{error}</small>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {validationResult.warnings && validationResult.warnings.length > 0 && (
                                    <div className="mb-3">
                                        <h6 className="text-warning mb-2">
                                            <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
                                            Warnings ({validationResult.warnings.length})
                                        </h6>
                                        <div className="list-group list-group-flush">
                                            {validationResult.warnings.map((warning, index) => (
                                                <div key={index} className="list-group-item border-start border-warning border-3 bg-warning bg-opacity-5 d-flex align-items-start">
                                                    <IconifyIcon icon="solar:danger-triangle-broken" className="text-warning me-2 mt-1 flex-shrink-0" />
                                                    <small className="text-dark validation-item-text">{warning}</small>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {validationResult.recommendations && validationResult.recommendations.length > 0 && (
                                    <div className="mb-3">
                                        <h6 className="text-info mb-2">
                                            <IconifyIcon icon="solar:lightbulb-broken" className="me-1" />
                                            Recommendations ({validationResult.recommendations.length})
                                        </h6>
                                        <div className="list-group list-group-flush">
                                            {validationResult.recommendations.map((recommendation, index) => (
                                                <div key={index} className="list-group-item border-start border-info border-3 bg-info bg-opacity-5 d-flex align-items-start">
                                                    <IconifyIcon icon="solar:lightbulb-broken" className="text-info me-2 mt-1 flex-shrink-0" />
                                                    <small className="text-dark validation-item-text">{recommendation}</small>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowValidationModal(false)}>
                            Close
                        </AppButton>
                        {selectedStructure && !validationResult?.is_valid && uiPermissions.canUpdate && (
                            <AppButton
                                variant="primary"
                                onClick={() => {
                                    setShowValidationModal(false);
                                    handleEditClick(selectedStructure);
                                }}
                            >
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                                Fix Issues
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Salary Breakdown Modal */}
                <Modal show={showBreakdownModal} onHide={() => setShowBreakdownModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:calculator-broken" className="me-2" />
                            Salary Breakdown - {salaryBreakdown?.structure_name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {salaryBreakdown && (
                            <div>
                                {/* Summary Cards */}
                                <Row className="mb-4">
                                    <Col md={3}>
                                        <Card className="border-0 bg-primary bg-opacity-10">
                                            <Card.Body className="text-center">
                                                <div className="avatar-md bg-primary bg-opacity-20 rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-primary fs-20" />
                                                </div>
                                                <h5 className="mb-1 text-primary">৳{formatCurrency(salaryBreakdown.breakdown.base_salary)}</h5>
                                                <p className="text-muted mb-0 fs-12">Base Salary</p>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col md={3}>
                                        <Card className="border-0 bg-success bg-opacity-10">
                                            <Card.Body className="text-center">
                                                <div className="avatar-md bg-success bg-opacity-20 rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:add-circle-broken" className="text-success fs-20" />
                                                </div>
                                                <h5 className="mb-1 text-success">৳{formatCurrency(salaryBreakdown.breakdown.total_allowances)}</h5>
                                                <p className="text-muted mb-0 fs-12">Total Allowances</p>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col md={3}>
                                        <Card className="border-0 bg-warning bg-opacity-10">
                                            <Card.Body className="text-center">
                                                <div className="avatar-md bg-warning bg-opacity-20 rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:minus-circle-broken" className="text-warning fs-20" />
                                                </div>
                                                <h5 className="mb-1 text-warning">৳{formatCurrency(salaryBreakdown.breakdown.total_deductions)}</h5>
                                                <p className="text-muted mb-0 fs-12">Total Deductions</p>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col md={3}>
                                        <Card className="border-0 bg-info bg-opacity-10">
                                            <Card.Body className="text-center">
                                                <div className="avatar-md bg-info bg-opacity-20 rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:hand-money-broken" className="text-info fs-20" />
                                                </div>
                                                <h5 className="mb-1 text-info">৳{formatCurrency(salaryBreakdown.breakdown.net_salary)}</h5>
                                                <p className="text-muted mb-0 fs-12">Net Salary</p>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                </Row>

                                <Row>
                                    {/* Allowances */}
                                    <Col md={6}>
                                        <Card className="h-100">
                                            <Card.Header className="bg-success bg-opacity-10 border-success border-opacity-25">
                                                <h6 className="mb-0 text-success">
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Allowances ({salaryBreakdown.breakdown.allowance_details?.length || 0})
                                                </h6>
                                            </Card.Header>
                                            <Card.Body className="p-0">
                                                {salaryBreakdown.breakdown.allowance_details && salaryBreakdown.breakdown.allowance_details.length > 0 ? (
                                                    <div className="table-responsive">
                                                        <table className="table table-sm mb-0">
                                                            <thead className="bg-light">
                                                                <tr>
                                                                    <th>Allowance</th>
                                                                    <th>Type</th>
                                                                    <th className="text-end">Amount</th>
                                                                    <th className="text-center">Taxable</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {salaryBreakdown.breakdown.allowance_details.map((allowance, index) => (
                                                                    <tr key={index}>
                                                                        <td>
                                                                            <span className="fw-medium">{allowance.name}</span>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={allowance.type === 'FIXED' ? 'primary' : 'info'} className="fs-11">
                                                                                {allowance.type}
                                                                            </Badge>
                                                                        </td>
                                                                        <td className="text-end">৳{formatCurrency(allowance.amount)}</td>
                                                                        <td className="text-center">
                                                                            {allowance.is_taxable ? (
                                                                                <IconifyIcon icon="solar:check-circle-broken" className="text-success" />
                                                                            ) : (
                                                                                <IconifyIcon icon="solar:close-circle-broken" className="text-danger" />
                                                                            )}
                                                                        </td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-3 text-muted">
                                                        <IconifyIcon icon="solar:inbox-broken" className="fs-24 mb-2" />
                                                        <p className="mb-0">No allowances configured</p>
                                                    </div>
                                                )}
                                            </Card.Body>
                                        </Card>
                                    </Col>

                                    {/* Deductions */}
                                    <Col md={6}>
                                        <Card className="h-100">
                                            <Card.Header className="bg-warning bg-opacity-10 border-warning border-opacity-25">
                                                <h6 className="mb-0 text-warning">
                                                    <IconifyIcon icon="solar:minus-circle-broken" className="me-1" />
                                                    Deductions ({salaryBreakdown.breakdown.deduction_details?.length || 0})
                                                </h6>
                                            </Card.Header>
                                            <Card.Body className="p-0">
                                                {salaryBreakdown.breakdown.deduction_details && salaryBreakdown.breakdown.deduction_details.length > 0 ? (
                                                    <div className="table-responsive">
                                                        <table className="table table-sm mb-0">
                                                            <thead className="bg-light">
                                                                <tr>
                                                                    <th>Deduction</th>
                                                                    <th>Category</th>
                                                                    <th>Type</th>
                                                                    <th className="text-end">Amount</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {salaryBreakdown.breakdown.deduction_details.map((deduction, index) => (
                                                                    <tr key={index}>
                                                                        <td>
                                                                            <span className="fw-medium">{deduction.name}</span>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg="secondary" className="fs-11">
                                                                                {deduction.category}
                                                                            </Badge>
                                                                        </td>
                                                                        <td>
                                                                            <Badge bg={deduction.type === 'FIXED' ? 'primary' : 'info'} className="fs-11">
                                                                                {deduction.type}
                                                                            </Badge>
                                                                        </td>
                                                                        <td className="text-end">৳{formatCurrency(deduction.amount)}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-3 text-muted">
                                                        <IconifyIcon icon="solar:inbox-broken" className="fs-24 mb-2" />
                                                        <p className="mb-0">No deductions configured</p>
                                                    </div>
                                                )}
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                </Row>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowBreakdownModal(false)}>
                            Close
                        </AppButton>
                        {uiPermissions.canPreview && (
                            <AppButton
                                variant="primary"
                                onClick={() => {
                                    setShowBreakdownModal(false);
                                    handlePayslipPreviewClick(selectedStructure);
                                }}
                            >
                                <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                                Preview Payslip
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Compare Structures Modal */}
                <Modal show={showCompareModal} onHide={() => { setShowCompareModal(false); setComparisonResult(null); }} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:chart-2-broken" className="me-2" />
                            Compare Salary Structures
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {comparisonResult ? (
                            <div>
                                {/* Comparison Summary */}
                                <div className="mb-4">
                                    <h6 className="mb-3">
                                        <IconifyIcon icon="solar:chart-square-broken" className="me-1" />
                                        Comparison Summary
                                    </h6>
                                    <Row>
                                        <Col md={3}>
                                            <Card className="border-0 bg-success bg-opacity-10">
                                                <Card.Body className="text-center p-3">
                                                    <IconifyIcon icon="solar:arrow-up-broken" className="text-success fs-20 mb-1" />
                                                    <h6 className="mb-1 text-success">৳{formatCurrency(comparisonResult.summary.highest_net_salary)}</h6>
                                                    <small className="text-muted">Highest Net</small>
                                                </Card.Body>
                                            </Card>
                                        </Col>
                                        <Col md={3}>
                                            <Card className="border-0 bg-danger bg-opacity-10">
                                                <Card.Body className="text-center p-3">
                                                    <IconifyIcon icon="solar:arrow-down-broken" className="text-danger fs-20 mb-1" />
                                                    <h6 className="mb-1 text-danger">৳{formatCurrency(comparisonResult.summary.lowest_net_salary)}</h6>
                                                    <small className="text-muted">Lowest Net</small>
                                                </Card.Body>
                                            </Card>
                                        </Col>
                                        <Col md={3}>
                                            <Card className="border-0 bg-info bg-opacity-10">
                                                <Card.Body className="text-center p-3">
                                                    <IconifyIcon icon="solar:chart-broken" className="text-info fs-20 mb-1" />
                                                    <h6 className="mb-1 text-info">৳{formatCurrency(comparisonResult.summary.average_net_salary)}</h6>
                                                    <small className="text-muted">Average Net</small>
                                                </Card.Body>
                                            </Card>
                                        </Col>
                                        <Col md={3}>
                                            <Card className="border-0 bg-warning bg-opacity-10">
                                                <Card.Body className="text-center p-3">
                                                    <IconifyIcon icon="solar:scale-broken" className="text-warning fs-20 mb-1" />
                                                    <h6 className="mb-1 text-warning">৳{formatCurrency(comparisonResult.summary.difference_highest_lowest)}</h6>
                                                    <small className="text-muted">Difference</small>
                                                </Card.Body>
                                            </Card>
                                        </Col>
                                    </Row>
                                </div>

                                {/* Detailed Comparison */}
                                <div className="table-responsive">
                                    <table className="table table-hover">
                                        <thead className="bg-light">
                                            <tr>
                                                <th>Structure</th>
                                                <th>Company</th>
                                                <th className="text-end">Base Salary</th>
                                                <th className="text-end">Allowances</th>
                                                <th className="text-end">Deductions</th>
                                                <th className="text-end">Net Salary</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {comparisonResult.comparison.map((item, index) => (
                                                <tr key={item.structure_id}>
                                                    <td>
                                                        <div className="d-flex align-items-center gap-2">
                                                            <span className="fw-medium">{item.structure_name}</span>
                                                        </div>
                                                    </td>
                                                    <td>{item.company_name}</td>
                                                    <td className="text-end">৳{formatCurrency(item.breakdown.base_salary)}</td>
                                                    <td className="text-end text-success">+৳{formatCurrency(item.breakdown.total_allowances)}</td>
                                                    <td className="text-end text-danger">-৳{formatCurrency(item.breakdown.total_deductions)}</td>
                                                    <td className="text-end">
                                                        <span className="fw-bold">৳{formatCurrency(item.breakdown.net_salary)}</span>
                                                    </td>
                                                    <td>{getStatusBadge(item.is_active)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-4">
                                <IconifyIcon icon="solar:chart-2-broken" className="fs-48 text-muted mb-3" />
                                <h5 className="text-muted">Ready to Compare</h5>
                                <p className="text-muted">
                                    Comparing {selectedStructures.length} selected structures.
                                    Click &quot;Compare Now&quot; to see detailed comparison.
                                </p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => { setShowCompareModal(false); setComparisonResult(null); }}>
                            Close
                        </AppButton>
                        {!comparisonResult && (
                            <AppButton
                                variant="primary"
                                onClick={compareStructures}
                                disabled={submitLoading}
                            >
                                {submitLoading ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Comparing...
                                    </>
                                ) : (
                                    <>
                                        <IconifyIcon icon="solar:chart-2-broken" className="me-1" />
                                        Compare Now
                                    </>
                                )}
                            </AppButton>
                        )}
                    </Modal.Footer>
                </Modal>

                {/* Bulk Allowance Management Modal */}
                <Modal show={showBulkAllowanceModal} onHide={() => setShowBulkAllowanceModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-square-broken" className="me-2" />
                            Manage Allowances - {selectedStructure?.structure_name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedStructure && (
                            <div>
                                <div className="mb-3">
                                    <Alert variant="info" className="py-2">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        <small>Select allowances to assign to this salary structure.</small>
                                    </Alert>
                                </div>

                                <Form.Group>
                                    <Form.Label className="fw-semibold">Available Allowances</Form.Label>
                                    <div className="border rounded p-3" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                        {allowanceTypes.length > 0 ? (
                                            allowanceTypes.map(allowance => (
                                                <Form.Check
                                                    key={allowance.id}
                                                    type="checkbox"
                                                    id={`allowance-${allowance.id}`}
                                                    checked={bulkAllowanceData.allowance_ids.includes(allowance.id)}
                                                    onChange={(e) => {
                                                        if (e.target.checked) {
                                                            setBulkAllowanceData({
                                                                allowance_ids: [...bulkAllowanceData.allowance_ids, allowance.id]
                                                            });
                                                        } else {
                                                            setBulkAllowanceData({
                                                                allowance_ids: bulkAllowanceData.allowance_ids.filter(id => id !== allowance.id)
                                                            });
                                                        }
                                                    }}
                                                    label={
                                                        <div className="d-flex justify-content-between align-items-center w-100">
                                                            <div>
                                                                <span className="fw-medium">{allowance.allowance_name}</span>
                                                                <br />
                                                                <small className="text-muted">
                                                                    {allowance.calculation_type} • ৳{formatCurrency(allowance.default_amount)}
                                                                    {allowance.is_mandatory && <Badge bg="warning" className="ms-2 fs-11">Mandatory</Badge>}
                                                                    {allowance.is_taxable && <Badge bg="info" className="ms-1 fs-11">Taxable</Badge>}
                                                                </small>
                                                            </div>
                                                        </div>
                                                    }
                                                    className="mb-2"
                                                />
                                            ))
                                        ) : (
                                            <div className="text-center py-3 text-muted">
                                                <IconifyIcon icon="solar:inbox-broken" className="fs-24 mb-2" />
                                                <p className="mb-0">No allowances available</p>
                                            </div>
                                        )}
                                    </div>
                                    <Form.Text className="text-muted">
                                        Selected: {bulkAllowanceData.allowance_ids.length} allowance(s)
                                    </Form.Text>
                                </Form.Group>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowBulkAllowanceModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleBulkAllowanceSubmit}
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
                                    Update Allowances
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Deduction Management Modal */}
                <Modal show={showBulkDeductionModal} onHide={() => setShowBulkDeductionModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:minus-square-broken" className="me-2" />
                            Manage Deductions - {selectedStructure?.structure_name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {selectedStructure && (
                            <div>
                                <div className="mb-3">
                                    <Alert variant="info" className="py-2">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        <small>Select deductions to assign to this salary structure.</small>
                                    </Alert>
                                </div>

                                <Form.Group>
                                    <Form.Label className="fw-semibold">Available Deductions</Form.Label>
                                    <div className="border rounded p-3" style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                        {deductionTypes.length > 0 ? (
                                            deductionTypes.map(deduction => (
                                                <Form.Check
                                                    key={deduction.id}
                                                    type="checkbox"
                                                    id={`deduction-${deduction.id}`}
                                                    checked={bulkDeductionData.deduction_ids.includes(deduction.id)}
                                                    onChange={(e) => {
                                                        if (e.target.checked) {
                                                            setBulkDeductionData({
                                                                deduction_ids: [...bulkDeductionData.deduction_ids, deduction.id]
                                                            });
                                                        } else {
                                                            setBulkDeductionData({
                                                                deduction_ids: bulkDeductionData.deduction_ids.filter(id => id !== deduction.id)
                                                            });
                                                        }
                                                    }}
                                                    label={
                                                        <div className="d-flex justify-content-between align-items-center w-100">
                                                            <div>
                                                                <span className="fw-medium">{deduction.deduction_name}</span>
                                                                <br />
                                                                <small className="text-muted">
                                                                    {deduction.calculation_type} • {deduction.category} • ৳{formatCurrency(deduction.default_amount)}
                                                                    {deduction.is_mandatory && <Badge bg="warning" className="ms-2 fs-11">Mandatory</Badge>}
                                                                </small>
                                                            </div>
                                                        </div>
                                                    }
                                                    className="mb-2"
                                                />
                                            ))
                                        ) : (
                                            <div className="text-center py-3 text-muted">
                                                <IconifyIcon icon="solar:inbox-broken" className="fs-24 mb-2" />
                                                <p className="mb-0">No deductions available</p>
                                            </div>
                                        )}
                                    </div>
                                    <Form.Text className="text-muted">
                                        Selected: {bulkDeductionData.deduction_ids.length} deduction(s)
                                    </Form.Text>
                                </Form.Group>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowBulkDeductionModal(false)} disabled={submitLoading}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleBulkDeductionSubmit}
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
                                    Update Deductions
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Company Selection Modal */}
                <Modal show={showCompanySelectModal} onHide={() => setShowCompanySelectModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:buildings-broken" className="me-2" />
                            Select Company for Summary
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form.Group>
                            <Form.Label>Company <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={selectedCompanyForSummary}
                                onChange={(e) => setSelectedCompanyForSummary(e.target.value)}
                            >
                                <option value="">Select a company...</option>
                                {companies.map(company => (
                                    <option key={company.id} value={company.id}>
                                        {company.name}
                                    </option>
                                ))}
                            </Form.Select>
                            <Form.Text className="text-muted">
                                Select a company to view its salary structure summary and statistics.
                            </Form.Text>
                        </Form.Group>

                        {selectedCompanyForSummary && (
                            <div className="mt-3">
                                <Alert variant="info" className="py-2">
                                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                    <small>
                                        You will see detailed statistics including total structures, payroll costs, and breakdown analysis.
                                    </small>
                                </Alert>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCompanySelectModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={() => {
                                if (selectedCompanyForSummary) {
                                    setShowCompanySelectModal(false);
                                    fetchCompanySummary(selectedCompanyForSummary);
                                }
                            }}
                            disabled={!selectedCompanyForSummary || submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Loading...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:chart-square-broken" className="me-1" />
                                    View Summary
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Company Summary Modal */}
                <Modal show={showCompanySummaryModal} onHide={() => setShowCompanySummaryModal(false)} size="xl" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:chart-square-broken" className="me-2" />
                            Company Salary Structures Summary
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {companySummary && (
                            <div>
                                {/* Statistics Cards */}
                                <Row className="mb-4">
                                    <Col md={3}>
                                        <Card className="border-0 bg-primary bg-opacity-10">
                                            <Card.Body className="text-center">
                                                <IconifyIcon icon="solar:three-squares-broken" className="text-primary fs-24 mb-2" />
                                                <h4 className="mb-1 text-primary">{companySummary.statistics.total_structures}</h4>
                                                <p className="text-muted mb-0 fs-12">Total Structures</p>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col md={3}>
                                        <Card className="border-0 bg-success bg-opacity-10">
                                            <Card.Body className="text-center">
                                                <IconifyIcon icon="solar:check-circle-broken" className="text-success fs-24 mb-2" />
                                                <h4 className="mb-1 text-success">{companySummary.statistics.active_structures}</h4>
                                                <p className="text-muted mb-0 fs-12">Active Structures</p>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col md={3}>
                                        <Card className="border-0 bg-info bg-opacity-10">
                                            <Card.Body className="text-center">
                                                <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-info fs-24 mb-2" />
                                                <h5 className="mb-1 text-info">৳{formatCurrency(companySummary.statistics.average_gross_salary)}</h5>
                                                <p className="text-muted mb-0 fs-12">Avg Gross Salary</p>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col md={3}>
                                        <Card className="border-0 bg-warning bg-opacity-10">
                                            <Card.Body className="text-center">
                                                <IconifyIcon icon="solar:hand-money-broken" className="text-warning fs-24 mb-2" />
                                                <h5 className="mb-1 text-warning">৳{formatCurrency(companySummary.statistics.total_gross_payroll)}</h5>
                                                <p className="text-muted mb-0 fs-12">Total Payroll</p>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                </Row>

                                {/* Structures List */}
                                <div className="table-responsive">
                                    <table className="table table-hover">
                                        <thead className="bg-light">
                                            <tr>
                                                <th>Structure</th>
                                                <th>Grade</th>
                                                <th className="text-end">Base Salary</th>
                                                <th className="text-end">Gross Salary</th>
                                                <th className="text-end">Net Salary</th>
                                                <th>Components</th>
                                                <th>Status</th>
                                                <th>Created</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {companySummary.structures.map((structure, index) => (
                                                <tr key={structure.id}>
                                                    <td>
                                                        <div className="d-flex align-items-center gap-2">
                                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                <IconifyIcon icon="solar:three-squares-broken" className="text-primary" />
                                                            </div>
                                                            <span className="fw-medium">{structure.structure_name}</span>
                                                        </div>
                                                    </td>
                                                    <td>{structure.salary_grade || '--'}</td>
                                                    <td className="text-end">৳{formatCurrency(structure.base_salary)}</td>
                                                    <td className="text-end">৳{formatCurrency(structure.gross_salary)}</td>
                                                    <td className="text-end">৳{formatCurrency(structure.net_salary)}</td>
                                                    <td>
                                                        <div className="d-flex gap-1">
                                                            <Badge bg="info" className="fs-11">{structure.allowances_count}A</Badge>
                                                            <Badge bg="warning" className="fs-11">{structure.deductions_count}D</Badge>
                                                        </div>
                                                    </td>
                                                    <td>{getStatusBadge(structure.is_active)}</td>
                                                    <td>
                                                        <small className="text-muted">
                                                            {new Date(structure.created_at).toLocaleDateString()}
                                                        </small>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowCompanySummaryModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Payslip Preview Modal */}
                <Modal show={showPayslipPreviewModal} onHide={() => setShowPayslipPreviewModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
                            Payslip Preview
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {payslipPreview && (
                            <div>
                                {/* Payslip Header */}
                                <div className="border rounded p-4 mb-4 bg-light">
                                    <div className="text-center mb-3">
                                        <h5 className="mb-1">{payslipPreview.header.company_name}</h5>
                                        <p className="text-muted mb-0">Salary Slip</p>
                                    </div>
                                    <Row>
                                        <Col md={6}>
                                            <small className="text-muted">Employee Name:</small>
                                            <p className="fw-medium mb-2">{payslipPreview.header.employee_name}</p>
                                        </Col>
                                        <Col md={6}>
                                            <small className="text-muted">Generated Date:</small>
                                            <p className="fw-medium mb-2">{new Date(payslipPreview.header.generated_date).toLocaleDateString()}</p>
                                        </Col>
                                        <Col md={12}>
                                            <small className="text-muted">Salary Structure:</small>
                                            <p className="fw-medium mb-0">{payslipPreview.header.structure_name}</p>
                                        </Col>
                                    </Row>
                                </div>

                                {/* Earnings and Deductions */}
                                <Row>
                                    <Col md={6}>
                                        <Card className="h-100">
                                            <Card.Header className="bg-success bg-opacity-10">
                                                <h6 className="mb-0 text-success">
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Earnings
                                                </h6>
                                            </Card.Header>
                                            <Card.Body className="p-0">
                                                <table className="table table-sm mb-0">
                                                    <tbody>
                                                        <tr>
                                                            <td>Base Salary</td>
                                                            <td className="text-end">৳{formatCurrency(payslipPreview.earnings.base_salary)}</td>
                                                        </tr>
                                                        {payslipPreview.earnings.allowances.map((allowance, index) => (
                                                            <tr key={index}>
                                                                <td>{allowance.name}</td>
                                                                <td className="text-end">৳{formatCurrency(allowance.amount)}</td>
                                                            </tr>
                                                        ))}
                                                        <tr className="border-top">
                                                            <td className="fw-bold">Total Earnings</td>
                                                            <td className="text-end fw-bold">৳{formatCurrency(payslipPreview.earnings.gross_salary)}</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                    <Col md={6}>
                                        <Card className="h-100">
                                            <Card.Header className="bg-danger bg-opacity-10">
                                                <h6 className="mb-0 text-danger">
                                                    <IconifyIcon icon="solar:minus-circle-broken" className="me-1" />
                                                    Deductions
                                                </h6>
                                            </Card.Header>
                                            <Card.Body className="p-0">
                                                <table className="table table-sm mb-0">
                                                    <tbody>
                                                        {payslipPreview.deductions.deduction_details.length > 0 ? (
                                                            payslipPreview.deductions.deduction_details.map((deduction, index) => (
                                                                <tr key={index}>
                                                                    <td>{deduction.name}</td>
                                                                    <td className="text-end">৳{formatCurrency(deduction.amount)}</td>
                                                                </tr>
                                                            ))
                                                        ) : (
                                                            <tr>
                                                                <td colSpan="2" className="text-center text-muted">No deductions</td>
                                                            </tr>
                                                        )}
                                                        <tr className="border-top">
                                                            <td className="fw-bold">Total Deductions</td>
                                                            <td className="text-end fw-bold">৳{formatCurrency(payslipPreview.deductions.total_deductions)}</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </Card.Body>
                                        </Card>
                                    </Col>
                                </Row>

                                {/* Net Salary */}
                                <div className="border rounded p-3 mt-4 bg-primary bg-opacity-10">
                                    <Row className="align-items-center">
                                        <Col md={6}>
                                            <h5 className="mb-0 text-primary">
                                                <IconifyIcon icon="solar:hand-money-broken" className="me-2" />
                                                Net Salary
                                            </h5>
                                        </Col>
                                        <Col md={6} className="text-end">
                                            <h4 className="mb-0 text-primary">৳{formatCurrency(payslipPreview.summary.net_salary)}</h4>
                                        </Col>
                                    </Row>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowPayslipPreviewModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Assign Employees Modal */}
                <Modal
                    show={showAssignModal}
                    onHide={() => {
                        setShowAssignModal(false);
                        setSelectedEmployees([]);
                        setEmployeeSearchTerm('');
                        setAssignmentFormData({
                            effective_from: '',
                            custom_base_salary: '',
                            custom_hourly_rate: ''
                        });
                    }}
                    size="xl"
                    backdrop="static"
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="mdi:account-multiple-plus" className="me-2" />
                            Assign Employees to {selectedSalaryStructureForAssign?.structure_name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                        {/* Already Assigned Employees Section */}
                        {salaryStructureEmployees.length > 0 && (
                            <Card className="mb-3 border-info">
                                <Card.Header className="bg-info bg-opacity-10">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <h6 className="mb-0 text-info">
                                            <IconifyIcon icon="mdi:account-check" className="me-2" />
                                            Already Assigned Employees ({salaryStructureEmployees.length})
                                        </h6>
                                    </div>
                                </Card.Header>
                                <Card.Body className="p-0">
                                    <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                        <table className="table table-sm table-hover mb-0">
                                            <thead className="table-light" style={{ position: 'sticky', top: 0, zIndex: 1 }}>
                                                <tr>
                                                    <th>Employee ID</th>
                                                    <th>Name</th>
                                                    <th>Department</th>
                                                    <th>Effective From</th>
                                                    <th>Salary Amount</th>
                                                    <th>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {salaryStructureEmployees.map(employee => (
                                                    <tr key={employee.assignment_id}>
                                                        <td>{employee.employee_id}</td>
                                                        <td>{employee.full_name}</td>
                                                        <td>{employee.department || 'N/A'}</td>
                                                        <td>{employee.effective_from}</td>
                                                        <td>৳{employee.salary_amount?.toLocaleString() || 'N/A'}</td>
                                                        <td>
                                                            {uiPermissions.canAssign && (
                                                                <AppButton
                                                                    variant="outline-danger"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        setEmployeeToRemove(employee);
                                                                        setSelectedSalaryStructureForAssign(selectedStructure); // Add this line
                                                                        setShowAssignModal(false);
                                                                        setPreviousModal('assign');
                                                                        setShowRemoveEmployeeModal(true);
                                                                    }}
                                                                    title="Remove"
                                                                >
                                                                    <IconifyIcon icon="mdi:delete" />
                                                                </AppButton>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </Card.Body>
                            </Card>
                        )}

                        {/* Assignment Form */}
                        <Card className="mb-3">
                            <Card.Header className="bg-light">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="mdi:form-select" className="me-2" />
                                    Assignment Details
                                </h6>
                            </Card.Header>
                            <Card.Body>
                                <Row>
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label>
                                                Effective From <span className="text-danger">*</span>
                                            </Form.Label>
                                            <UniversalDatePicker
                                                type="date"
                                                value={assignmentFormData.effective_from}
                                                onChange={(e) => setAssignmentFormData({
                                                    ...assignmentFormData,
                                                    effective_from: e.target.value
                                                })}
                                                required
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label>Custom Base Salary (Optional)</Form.Label>
                                            <Form.Control
                                                type="number"
                                                step="0.01"
                                                placeholder="Leave empty for default"
                                                value={assignmentFormData.custom_base_salary}
                                                onChange={(e) => setAssignmentFormData({
                                                    ...assignmentFormData,
                                                    custom_base_salary: e.target.value
                                                })}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label>Custom Hourly Rate (Optional)</Form.Label>
                                            <Form.Control
                                                type="number"
                                                step="0.01"
                                                placeholder="Leave empty for default"
                                                value={assignmentFormData.custom_hourly_rate}
                                                onChange={(e) => setAssignmentFormData({
                                                    ...assignmentFormData,
                                                    custom_hourly_rate: e.target.value
                                                })}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>
                            </Card.Body>
                        </Card>

                        {/* Available Employees Section */}
                        <Card>
                            <Card.Header className="bg-light">
                                <h6 className="mb-0">
                                    <IconifyIcon icon="mdi:account-plus" className="me-2" />
                                    Available Employees to Assign
                                </h6>
                            </Card.Header>
                            <Card.Body>
                                {/* Search and Filter */}
                                <Row className="mb-3">
                                    <Col md={8}>
                                        <InputGroup>
                                            <InputGroup.Text>
                                                <IconifyIcon icon="mdi:magnify" />
                                            </InputGroup.Text>
                                            <Form.Control
                                                type="text"
                                                placeholder="Search employees by name or ID..."
                                                value={employeeSearchTerm}
                                                onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Select
                                            value={employeeStatusFilter}
                                            onChange={(e) => setEmployeeStatusFilter(e.target.value)}
                                        >
                                            <option value="">All Status</option>
                                            <option value="Active">Active</option>
                                            <option value="Inactive">Inactive</option>
                                        </Form.Select>
                                    </Col>
                                </Row>

                                {/* Employee Selection */}
                                {employeesLoading ? (
                                    <div className="text-center py-4">
                                        <div className="spinner-border text-primary" role="status">
                                            <span className="visually-hidden">Loading...</span>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <div className="d-flex justify-content-between align-items-center mb-2">
                                            <span className="text-muted">
                                                {selectedEmployees.length} employee(s) selected
                                            </span>
                                            <div>
                                                <AppButton
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={() => {
                                                        const availableEmployees = employees
                                                            .filter(emp =>
                                                                !alreadyAssignedEmployees.includes(emp.employee_id) &&
                                                                (employeeStatusFilter === '' || emp.employee_status === employeeStatusFilter) &&
                                                                (employeeSearchTerm === '' ||
                                                                    emp.employee_full_name.toLowerCase().includes(employeeSearchTerm.toLowerCase()) ||
                                                                    emp.employee_id.toLowerCase().includes(employeeSearchTerm.toLowerCase()))
                                                            )
                                                            .map(emp => emp.employee_id);
                                                        setSelectedEmployees(availableEmployees);
                                                    }}
                                                    className="me-2"
                                                >
                                                    Select All
                                                </AppButton>
                                                <AppButton
                                                    variant="outline-secondary"
                                                    size="sm"
                                                    onClick={() => setSelectedEmployees([])}
                                                >
                                                    Clear All
                                                </AppButton>
                                            </div>
                                        </div>

                                        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                            <table className="table table-hover table-sm">
                                                <thead className="table-light" style={{ position: 'sticky', top: 0, zIndex: 1 }}>
                                                    <tr>
                                                        <th style={{ width: '50px' }}>

                                                        </th>
                                                        <th>Employee ID</th>
                                                        <th>Name</th>
                                                        <th>Department</th>
                                                        <th>Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {employees
                                                        .filter(emp =>
                                                            !alreadyAssignedEmployees.includes(emp.employee_id) &&
                                                            (employeeStatusFilter === '' || emp.employee_status === employeeStatusFilter) &&
                                                            (employeeSearchTerm === '' ||
                                                                emp.employee_full_name.toLowerCase().includes(employeeSearchTerm.toLowerCase()) ||
                                                                emp.employee_id.toLowerCase().includes(employeeSearchTerm.toLowerCase()))
                                                        )
                                                        .map(employee => (
                                                            <tr key={employee.employee_id}>
                                                                <td>
                                                                    <Form.Check
                                                                        type="checkbox"
                                                                        checked={selectedEmployees.includes(employee.employee_id)}
                                                                        onChange={(e) => {
                                                                            if (e.target.checked) {
                                                                                setSelectedEmployees([...selectedEmployees, employee.employee_id]);
                                                                            } else {
                                                                                setSelectedEmployees(
                                                                                    selectedEmployees.filter(id => id !== employee.employee_id)
                                                                                );
                                                                            }
                                                                        }}
                                                                    />
                                                                </td>
                                                                <td>{employee.employee_id}</td>
                                                                <td>{employee.employee_full_name}</td>
                                                                <td>{employee.employee_department_name || 'N/A'}</td>
                                                                <td>
                                                                    <Badge bg={employee.employee_status === 'Active' ? 'success' : 'secondary'}>
                                                                        {employee.employee_status}
                                                                    </Badge>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                </tbody>
                                            </table>
                                        </div>

                                        {employees.filter(emp =>
                                            !alreadyAssignedEmployees.includes(emp.employee_id) &&
                                            (employeeStatusFilter === '' || emp.employee_status === employeeStatusFilter) &&
                                            (employeeSearchTerm === '' ||
                                                emp.employee_full_name.toLowerCase().includes(employeeSearchTerm.toLowerCase()) ||
                                                emp.employee_id.toLowerCase().includes(employeeSearchTerm.toLowerCase()))
                                        ).length === 0 && (
                                                <Alert variant="info" className="text-center">
                                                    <IconifyIcon icon="mdi:information" className="me-2" />
                                                    No available employees found
                                                </Alert>
                                            )}
                                    </>
                                )}
                            </Card.Body>
                        </Card>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton
                            variant="secondary"
                            onClick={() => {
                                setShowAssignModal(false);
                                setSelectedEmployees([]);
                                setEmployeeSearchTerm('');
                            }}
                            disabled={assignmentLoading}
                        >
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleBulkAssignEmployees}
                            disabled={assignmentLoading || selectedEmployees.length === 0}
                        >
                            {assignmentLoading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2" />
                                    Assigning...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="mdi:check" className="me-2" />
                                    Assign Selected ({selectedEmployees.length})
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Remove Employee Modal */}
                <Modal
                    show={showRemoveEmployeeModal}
                    onHide={() => {
                        setShowRemoveEmployeeModal(false);
                        setEmployeeToRemove(null);
                        setRemoveEffectiveTo('');
                        if (previousModal === 'view') {
                            setShowViewModal(true);
                        }
                    }}
                    backdrop="static"
                >
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="mdi:account-remove" className="me-2" />
                            Remove Employee from Salary Structure
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Alert variant="warning">
                            <IconifyIcon icon="mdi:alert" className="me-2" />
                            Are you sure you want to remove this employee from the salary structure?
                        </Alert>

                        {employeeToRemove && (
                            <div className="mb-3">
                                <strong>Employee:</strong> {employeeToRemove.full_name} ({employeeToRemove.employee_id})
                                <br />
                                <strong>Current Effective From:</strong> {employeeToRemove.effective_from}
                            </div>
                        )}

                        <Form.Group>
                            <Form.Label>Effective To Date (Optional)</Form.Label>
                            <UniversalDatePicker
                                type="date"
                                value={removeEffectiveTo}
                                onChange={(e) => setRemoveEffectiveTo(e.target.value)}
                            />
                            <Form.Text className="text-muted">
                                Leave empty to delete the assignment immediately, or set a date to deactivate it.
                            </Form.Text>
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton
                            variant="secondary"
                            onClick={() => {
                                setShowRemoveEmployeeModal(false);
                                setEmployeeToRemove(null);
                                setRemoveEffectiveTo('');
                                if (previousModal === 'view') {
                                    setShowViewModal(true);
                                } else if (previousModal === 'assign') {
                                    setShowAssignModal(true);
                                }
                            }}
                            disabled={assignmentLoading}
                        >
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={handleRemoveEmployee}
                            disabled={assignmentLoading}
                        >
                            {assignmentLoading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2" />
                                    Removing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="mdi:delete" className="me-2" />
                                    Remove Employee
                                </>
                            )}
                        </AppButton>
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

                    /* Avatar fixes */
                    .avatar-xs {
                        width: 24px;
                        height: 24px;
                        font-size: 0.75rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .avatar-sm {
                        width: 32px;
                        height: 32px;
                        font-size: 0.875rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .avatar-md {
                        width: 48px;
                        height: 48px;
                        font-size: 1.25rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    .avatar-lg {
                        width: 64px;
                        height: 64px;
                        font-size: 1.5rem;
                        display: flex !important;
                        align-items: center;
                        justify-content: center;
                    }

                    /* Font size utilities */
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

                    .fs-20 {
                        font-size: 1.25rem;
                    }

                    .fs-24 {
                        font-size: 1.5rem;
                    }

                    .fs-48 {
                        font-size: 3rem;
                    }

                    /* Icon fixes */
                    .iconify {
                        display: inline-block;
                        vertical-align: middle;
                    }

                    /* Validation list item fixes */
                    .list-group-item {
                        padding: 0.75rem 1rem;
                        border: 1px solid rgba(0,0,0,.125);
                        background-color: var(--bs-list-group-bg);
                    }

                    .list-group-item.bg-danger.bg-opacity-5 {
                        background-color: rgba(220, 53, 69, 0.05) !important;
                        color: #212529 !important;
                    }

                    .list-group-item.bg-warning.bg-opacity-5 {
                        background-color: rgba(255, 193, 7, 0.05) !important;
                        color: #212529 !important;
                    }

                    .list-group-item.bg-info.bg-opacity-5 {
                        background-color: rgba(13, 202, 240, 0.05) !important;
                        color: #212529 !important;
                    }

                    /* Flex utilities */
                    .flex-shrink-0 {
                        flex-shrink: 0 !important;
                    }

                    /* Custom button variants */
                    .btn-soft-purple {
                        background-color: rgba(123, 97, 255, 0.1);
                        border-color: rgba(123, 97, 255, 0.2);
                        color: #7b61ff;
                    }

                    .btn-soft-purple:hover {
                        background-color: rgba(123, 97, 255, 0.2);
                        border-color: rgba(123, 97, 255, 0.3);
                        color: #7b61ff;
                    }

                    /* Ensure text is visible in all validation items */
                    .validation-item-text {
                        color: #212529 !important;
                        font-weight: 400;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default SalaryStructureManagementPage;