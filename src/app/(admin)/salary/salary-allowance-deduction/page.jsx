'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Nav, Tab, ProgressBar, Table } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import { useState, useEffect, useMemo, useCallback } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';
import { secureTokenManager } from '@/utils/secureTokenManager';

const SalaryStructureAllowanceDeductionPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = secureTokenManager.getToken('access_token');

    // Basic States
    const [activeTab, setActiveTab] = useState('allowances');
    const [salaryStructures, setSalaryStructures] = useState([]);
    const [selectedStructure, setSelectedStructure] = useState(null);
    const [structureDetails, setStructureDetails] = useState(null);
    const [allowances, setAllowances] = useState([]);
    const [deductions, setDeductions] = useState([]);
    const [availableAllowances, setAvailableAllowances] = useState([]);
    const [availableDeductions, setAvailableDeductions] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [companyFilter, setCompanyFilter] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // Modal states
    const [showAddAllowanceModal, setShowAddAllowanceModal] = useState(false);
    const [showAddDeductionModal, setShowAddDeductionModal] = useState(false);
    const [showBulkAllowanceModal, setShowBulkAllowanceModal] = useState(false);
    const [showBulkDeductionModal, setShowBulkDeductionModal] = useState(false);
    const [showRemoveConfirmModal, setShowRemoveConfirmModal] = useState(false);
    const [showStructureSummaryModal, setShowStructureSummaryModal] = useState(false);
    const [showBreakdownModal, setShowBreakdownModal] = useState(false);

    // Form states
    const [selectedAllowanceIds, setSelectedAllowanceIds] = useState([]);
    const [selectedDeductionIds, setSelectedDeductionIds] = useState([]);
    const [bulkAllowanceData, setBulkAllowanceData] = useState({ allowance_ids: [] });
    const [bulkDeductionData, setBulkDeductionData] = useState({ deduction_ids: [] });
    const [removeItemData, setRemoveItemData] = useState({ type: '', id: '', name: '' });
    const [structureSummary, setStructureSummary] = useState(null);
    const [salaryBreakdown, setSalaryBreakdown] = useState(null);
    const [customBaseSalary, setCustomBaseSalary] = useState('');
    const [submitLoading, setSubmitLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState({});
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('salary-allowance-deduction', ['view', 'create', 'update', 'delete']);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canDelete: hasPermission('delete'),
        canManage: hasAnyPermission(['create', 'update', 'delete']),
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
                if (data.length > 0 && !selectedStructure) {
                    setSelectedStructure(data[0]);
                }
            }
        } catch (error) {
            // console.error('Error fetching salary structures:', error);
            showAlert('Failed to fetch salary structures', 'danger');
        } finally {
            setLoading(false);
        }
    }, [API_BASE_URL, API_TOKEN, showAlert, selectedStructure]);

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
                setCompanies(data);
            }
        } catch (error) {
            // console.error('Error fetching companies:', error);
        }
    }, [API_BASE_URL, API_TOKEN]);

    const fetchStructureDetails = useCallback(async () => {
        if (!selectedStructure) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/salary-structures/${selectedStructure.id}/fetch-salary-structure/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setStructureDetails(data);
            }
        } catch (error) {
            // console.error('Error fetching structure details:', error);
        }
    }, [API_BASE_URL, API_TOKEN, selectedStructure]);

    const fetchStructureAllowances = useCallback(async () => {
        if (!selectedStructure) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/structure-allowances/fetch/?structure_id=${selectedStructure.id}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAllowances(data.allowances || []);
            }
        } catch (error) {
            // console.error('Error fetching structure allowances:', error);
        }
    }, [API_BASE_URL, API_TOKEN, selectedStructure]);

    const fetchStructureDeductions = useCallback(async () => {
        if (!selectedStructure) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/structure-deductions/fetch/?structure_id=${selectedStructure.id}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDeductions(data.deductions || []);
            }
        } catch (error) {
            // console.error('Error fetching structure deductions:', error);
        }
    }, [API_BASE_URL, API_TOKEN, selectedStructure]);

    const fetchAvailableAllowances = useCallback(async () => {
        if (!selectedStructure) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/structure-allowances/available/?company_id=${selectedStructure.company}&structure_id=${selectedStructure.id}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAvailableAllowances(data);
            }
        } catch (error) {
            // console.error('Error fetching available allowances:', error);
        }
    }, [API_BASE_URL, API_TOKEN, selectedStructure]);

    const fetchAvailableDeductions = useCallback(async () => {
        if (!selectedStructure) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/structure-deductions/available/?company_id=${selectedStructure.company}&structure_id=${selectedStructure.id}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setAvailableDeductions(data);
            }
        } catch (error) {
            // console.error('Error fetching available deductions:', error);
        }
    }, [API_BASE_URL, API_TOKEN, selectedStructure]);

    useEffect(() => {
        if (!permissionsLoading && uiPermissions.canView) {
            fetchSalaryStructures();
            fetchCompanies();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView, fetchSalaryStructures, fetchCompanies]);

    useEffect(() => {
        if (selectedStructure) {
            fetchStructureAllowances();
            fetchStructureDeductions();
            fetchAvailableAllowances();
            fetchAvailableDeductions();
            fetchStructureDetails();
        }
    }, [selectedStructure, fetchStructureDetails, fetchStructureAllowances, fetchStructureDeductions, fetchAvailableAllowances, fetchAvailableDeductions]);

    const fetchStructureSummary = async () => {
        if (!selectedStructure) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/service_payroll/structure-summary/?structure_id=${selectedStructure.id}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${API_TOKEN}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setStructureSummary(data);
                setShowStructureSummaryModal(true);
            }
        } catch (error) {
            // console.error('Error fetching structure summary:', error);
            showAlert('Failed to fetch structure summary', 'danger');
        }
    };

    const calculateSalaryBreakdown = async (baseSalary = null) => {
        if (!selectedStructure) return;

        try {
            let url = `${API_BASE_URL}/api/service_payroll/salary-structures-advanced/salary-structures/${selectedStructure.id}/calculate-breakdown/`;
            if (baseSalary) {
                url += `?base_salary=${baseSalary}`;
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
            // console.error('Error calculating salary breakdown:', error);
            showAlert('Failed to calculate salary breakdown', 'danger');
        }
    };

    const addAllowanceToStructure = async (allowanceId) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/structure-allowances/add/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                structure_id: selectedStructure.id,
                allowance_id: allowanceId
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to add allowance');
        }

        return response.json();
    };

    const addDeductionToStructure = async (deductionId) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/structure-deductions/add/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                structure_id: selectedStructure.id,
                deduction_id: deductionId
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to add deduction');
        }

        return response.json();
    };

    const removeAllowanceFromStructure = async (allowanceId) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/structure-allowances/remove/`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                structure_id: selectedStructure.id,
                allowance_id: allowanceId
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to remove allowance');
        }

        return response.json();
    };

    const removeDeductionFromStructure = async (deductionId) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/structure-deductions/remove/`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                structure_id: selectedStructure.id,
                deduction_id: deductionId
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to remove deduction');
        }

        return response.json();
    };

    const bulkUpdateAllowances = async (allowanceIds) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/structure-allowances/bulk-update/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                structure_id: selectedStructure.id,
                allowance_ids: allowanceIds
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to bulk update allowances');
        }

        return response.json();
    };

    const bulkUpdateDeductions = async (deductionIds) => {
        const response = await fetch(`${API_BASE_URL}/api/service_payroll/structure-deductions/bulk-update/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_TOKEN}`,
            },
            body: JSON.stringify({
                structure_id: selectedStructure.id,
                deduction_ids: deductionIds
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to bulk update deductions');
        }

        return response.json();
    };

    // ==================== HELPER FUNCTIONS ====================

    const resetSelections = () => {
        setSelectedAllowanceIds([]);
        setSelectedDeductionIds([]);
    };

    const formatCurrency = (amount) => {
        if (!amount) return '0';
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    };

    const getCalculationTypeBadge = (type) => {
        return type === 'FIXED' ?
            <Badge bg="primary" className="fs-11">Fixed</Badge> :
            <Badge bg="info" className="fs-11">Percentage</Badge>;
    };

    const getCategoryBadge = (category) => {
        const categoryColors = {
            'TAX': 'danger',
            'STATUTORY': 'warning',
            'INSURANCE': 'info',
            'LOAN': 'secondary',
            'ADVANCE': 'dark',
            'VOLUNTARY': 'success',
            'OTHER': 'light'
        };
        return <Badge bg={categoryColors[category] || 'light'} className="fs-11 text-dark">{category}</Badge>;
    };

    const getStatusBadge = (isActive) => {
        return isActive ?
            <Badge bg="success" className="fs-12">Active</Badge> :
            <Badge bg="secondary" className="fs-12">Inactive</Badge>;
    };

    // ==================== EVENT HANDLERS ====================

    const handleStructureChange = (structureId) => {
        const structure = salaryStructures.find(s => s.id == structureId);
        setSelectedStructure(structure);
        resetSelections();
        setCustomBaseSalary('');
    };

    const handleAddAllowance = async (allowanceId) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to modify salary structures', 'warning');
            return;
        }

        setActionLoading({ ...actionLoading, [`allowance_${allowanceId}`]: true });
        try {
            await addAllowanceToStructure(allowanceId);
            await fetchStructureAllowances();
            await fetchAvailableAllowances();
            showAlert('Allowance added successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setActionLoading({ ...actionLoading, [`allowance_${allowanceId}`]: false });
        }
    };

    const handleAddDeduction = async (deductionId) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to modify salary structures', 'warning');
            return;
        }

        setActionLoading({ ...actionLoading, [`deduction_${deductionId}`]: true });
        try {
            await addDeductionToStructure(deductionId);
            await fetchStructureDeductions();
            await fetchAvailableDeductions();
            showAlert('Deduction added successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setActionLoading({ ...actionLoading, [`deduction_${deductionId}`]: false });
        }
    };

    const handleRemoveItem = (type, id, name) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to modify salary structures', 'warning');
            return;
        }
        setRemoveItemData({ type, id, name });
        setShowRemoveConfirmModal(true);
    };

    const handleRemoveConfirm = async () => {
        setSubmitLoading(true);
        try {
            if (removeItemData.type === 'allowance') {
                await removeAllowanceFromStructure(removeItemData.id);
                await fetchStructureAllowances();
                await fetchAvailableAllowances();
            } else {
                await removeDeductionFromStructure(removeItemData.id);
                await fetchStructureDeductions();
                await fetchAvailableDeductions();
            }
            setShowRemoveConfirmModal(false);
            showAlert(`${removeItemData.type === 'allowance' ? 'Allowance' : 'Deduction'} removed successfully!`, 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkAllowanceUpdate = async () => {
        setSubmitLoading(true);
        try {
            await bulkUpdateAllowances(bulkAllowanceData.allowance_ids);
            await fetchStructureAllowances();
            await fetchAvailableAllowances();
            setShowBulkAllowanceModal(false);
            setBulkAllowanceData({ allowance_ids: [] });
            showAlert('Allowances updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleBulkDeductionUpdate = async () => {
        setSubmitLoading(true);
        try {
            await bulkUpdateDeductions(bulkDeductionData.deduction_ids);
            await fetchStructureDeductions();
            await fetchAvailableDeductions();
            setShowBulkDeductionModal(false);
            setBulkDeductionData({ deduction_ids: [] });
            showAlert('Deductions updated successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleCalculateBreakdown = () => {
        calculateSalaryBreakdown(customBaseSalary || null);
    };

    // ==================== COMPUTED VALUES ====================

    const filteredStructures = useMemo(() => {
        return salaryStructures.filter(structure => {
            const matchesCompany = companyFilter === '' || structure.company_name === companyFilter;
            const matchesSearch = searchTerm === '' ||
                structure.structure_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                structure.company_name?.toLowerCase().includes(searchTerm.toLowerCase());
            return matchesCompany && matchesSearch;
        });
    }, [salaryStructures, companyFilter, searchTerm]);

    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(salaryStructures.map(structure => structure.company_name).filter(Boolean))];
        return { companyNames };
    }, [salaryStructures]);

    const filteredAvailableAllowances = useMemo(() => {
        return availableAllowances.filter(allowance =>
            searchTerm === '' ||
            allowance.allowance_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            allowance.allowance_code?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [availableAllowances, searchTerm]);

    const filteredAvailableDeductions = useMemo(() => {
        return availableDeductions.filter(deduction =>
            searchTerm === '' ||
            deduction.deduction_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            deduction.deduction_code?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [availableDeductions, searchTerm]);

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Salary Structure - Allowances & Deductions" />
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
                <PageTitle subName="Payroll Management" title="Salary Structure - Allowances & Deductions" />
                <Row>
                    <Col xl={12}>
                        <Card>
                            <CardBody className="text-center py-5">
                                <div className="d-flex justify-content-center align-items-center">
                                    <div className="spinner-border text-primary" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    <span className="ms-2">Loading data...</span>
                                </div>
                            </CardBody>
                        </Card>
                    </Col>
                </Row>
            </>
        );
    }

    return (
        <PageAccessGuard featureName="salary-allowance-deduction" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Salary Structure - Allowances & Deductions" />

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

                {/* Structure Selection */}
                <Row>
                    <Col xl={12}>
                        <Card className="mb-4">
                            <CardHeader>
                                <CardTitle as={'h5'} className="mb-0">
                                    <IconifyIcon icon="solar:settings-broken" className="me-2" />
                                    Structure Selection & Configuration
                                </CardTitle>
                            </CardHeader>
                            <CardBody>
                                <Row className="g-3">
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Company Filter</Form.Label>
                                            <Form.Select
                                                value={companyFilter}
                                                onChange={(e) => setCompanyFilter(e.target.value)}
                                            >
                                                <option value="">All Companies</option>
                                                {filterOptions.companyNames.map(company => (
                                                    <option key={company} value={company}>{company}</option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={3}>
                                        <Form.Group>
                                            <Form.Label>Search Structures</Form.Label>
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
                                        </Form.Group>
                                    </Col>
                                    <Col md={4}>
                                        <Form.Group>
                                            <Form.Label>Select Salary Structure <span className="text-danger">*</span></Form.Label>
                                            <Form.Select
                                                value={selectedStructure?.id || ''}
                                                onChange={(e) => handleStructureChange(e.target.value)}
                                            >
                                                <option value="">Select a structure to manage</option>
                                                {filteredStructures.map(structure => (
                                                    <option key={structure.id} value={structure.id}>
                                                        {structure.structure_name} - {structure.company_name}
                                                    </option>
                                                ))}
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={2}>
                                        <Form.Group>
                                            <Form.Label>&nbsp;</Form.Label>
                                            <div>
                                                <AppButton
                                                    variant="outline-secondary"
                                                    className="w-100"
                                                    onClick={() => {
                                                        setCompanyFilter('');
                                                        setSearchTerm('');
                                                        setSelectedStructure(null);
                                                        resetSelections();
                                                    }}
                                                    disabled={!companyFilter && !searchTerm && !selectedStructure}
                                                >
                                                    <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                                    Reset
                                                </AppButton>
                                            </div>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {selectedStructure && (
                                    <div className="mt-3 p-3 bg-light rounded">
                                        <Row className="align-items-center">
                                            <Col md={8}>
                                                <div className="d-flex align-items-center gap-3">
                                                    <div className="avatar-md bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                        <IconifyIcon icon="solar:three-squares-broken" className="text-primary fs-24" />
                                                    </div>
                                                    <div>
                                                        <h6 className="mb-1">{selectedStructure.structure_name}</h6>
                                                        <p className="text-muted mb-0">
                                                            <span className="me-3"><strong>Company:</strong> {selectedStructure.company_name}</span>
                                                            <span className="me-3"><strong>Allowances:</strong> {allowances.length}</span>
                                                            <span><strong>Deductions:</strong> {deductions.length}</span>
                                                        </p>
                                                    </div>
                                                </div>
                                            </Col>
                                            <Col md={4} className="text-end">
                                                <div className="d-flex gap-2 justify-content-end">
                                                    <AppButton
                                                        variant="outline-info"
                                                        size="sm"
                                                        onClick={fetchStructureSummary}
                                                        title="View Structure Summary"
                                                    >
                                                        <IconifyIcon icon="solar:chart-square-broken" className="me-1" />
                                                        Summary
                                                    </AppButton>
                                                    <AppButton
                                                        variant="outline-success"
                                                        size="sm"
                                                        onClick={handleCalculateBreakdown}
                                                        title="Calculate Salary Breakdown"
                                                    >
                                                        <IconifyIcon icon="solar:calculator-broken" className="me-1" />
                                                        Calculate
                                                    </AppButton>
                                                </div>
                                            </Col>
                                        </Row>
                                    </div>
                                )}
                            </CardBody>
                        </Card>
                    </Col>
                </Row>

                {selectedStructure ? (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardHeader className="border-bottom">
                                    <div className="d-flex justify-content-between align-items-center">
                                        <Nav variant="tabs" className="nav-tabs-custom">
                                            <Nav.Item>
                                                <Nav.Link
                                                    active={activeTab === 'allowances'}
                                                    onClick={() => setActiveTab('allowances')}
                                                    className="cursor-pointer"
                                                >
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Allowances ({allowances.length})
                                                </Nav.Link>
                                            </Nav.Item>
                                            <Nav.Item>
                                                <Nav.Link
                                                    active={activeTab === 'deductions'}
                                                    onClick={() => setActiveTab('deductions')}
                                                    className="cursor-pointer"
                                                >
                                                    <IconifyIcon icon="solar:minus-circle-broken" className="me-1" />
                                                    Deductions ({deductions.length})
                                                </Nav.Link>
                                            </Nav.Item>
                                        </Nav>

                                        <div className="d-flex gap-2">
                                            {activeTab === 'allowances' ? (
                                                <>
                                                    {selectedAllowanceIds.length > 0 && (
                                                        <Badge bg="primary" className="fs-12 px-2 py-1">
                                                            {selectedAllowanceIds.length} selected
                                                        </Badge>
                                                    )}
                                                    {uiPermissions.canUpdate && (
                                                        <>
                                                            <AppButton
                                                                variant="outline-primary"
                                                                size="sm"
                                                                onClick={() => {
                                                                    setBulkAllowanceData({ allowance_ids: allowances.map(a => a.id) });
                                                                    setShowBulkAllowanceModal(true);
                                                                }}
                                                                disabled={allowances.length === 0}
                                                            >
                                                                <IconifyIcon icon="solar:settings-broken" className="me-1" />
                                                                Bulk Manage
                                                            </AppButton>
                                                            <AppButton
                                                                variant="success"
                                                                size="sm"
                                                                onClick={() => setShowAddAllowanceModal(true)}
                                                                disabled={availableAllowances.length === 0}
                                                            >
                                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                                Add Allowance
                                                            </AppButton>
                                                        </>
                                                    )}
                                                </>
                                            ) : (
                                                <>
                                                    {selectedDeductionIds.length > 0 && (
                                                        <Badge bg="primary" className="fs-12 px-2 py-1">
                                                            {selectedDeductionIds.length} selected
                                                        </Badge>
                                                    )}
                                                    {uiPermissions.canUpdate && (
                                                        <>
                                                            <AppButton
                                                                variant="outline-primary"
                                                                size="sm"
                                                                onClick={() => {
                                                                    setBulkDeductionData({ deduction_ids: deductions.map(d => d.id) });
                                                                    setShowBulkDeductionModal(true);
                                                                }}
                                                                disabled={deductions.length === 0}
                                                            >
                                                                <IconifyIcon icon="solar:settings-broken" className="me-1" />
                                                                Bulk Manage
                                                            </AppButton>
                                                            <AppButton
                                                                variant="warning"
                                                                size="sm"
                                                                onClick={() => setShowAddDeductionModal(true)}
                                                                disabled={availableDeductions.length === 0}
                                                            >
                                                                <IconifyIcon icon="solar:minus-circle-broken" className="me-1" />
                                                                Add Deduction
                                                            </AppButton>
                                                        </>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </CardHeader>

                                <CardBody className="p-0">
                                    <Tab.Content>
                                        {/* Allowances Tab */}
                                        <Tab.Pane eventKey="allowances" active={activeTab === 'allowances'}>
                                            {allowances.length === 0 ? (
                                                <div className="text-center py-5">
                                                    <IconifyIcon icon="solar:add-circle-broken" className="fs-48 text-muted mb-3" />
                                                    <h5 className="text-muted">No Allowances Configured</h5>
                                                    <p className="text-muted mb-3">
                                                        This salary structure doesn&apos;t have any allowances configured yet.
                                                    </p>
                                                    {uiPermissions.canUpdate && availableAllowances.length > 0 && (
                                                        <AppButton
                                                            variant="success"
                                                            onClick={() => setShowAddAllowanceModal(true)}
                                                        >
                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                            Add First Allowance
                                                        </AppButton>
                                                    )}
                                                    {availableAllowances.length === 0 && (
                                                        <div className="alert alert-info mt-3 mx-5">
                                                            <small>
                                                                <strong>Note:</strong> No allowance types are available for this company.
                                                                Please create allowance types first in the Allowance Types management section.
                                                            </small>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="table-responsive">
                                                    <table className="table align-middle text-nowrap table-hover mb-0">
                                                        <thead className="bg-light-subtle">
                                                            <tr>
                                                                {uiPermissions.canUpdate && (
                                                                    <th style={{ width: '30px' }}>
                                                                        <Form.Check
                                                                            type="checkbox"
                                                                            checked={selectedAllowanceIds.length === allowances.length && allowances.length > 0}
                                                                            onChange={(e) => {
                                                                                if (e.target.checked) {
                                                                                    setSelectedAllowanceIds(allowances.map(a => a.id));
                                                                                } else {
                                                                                    setSelectedAllowanceIds([]);
                                                                                }
                                                                            }}
                                                                        />
                                                                    </th>
                                                                )}
                                                                <th>Allowance Details</th>
                                                                <th>Type</th>
                                                                <th>Default Amount</th>
                                                                <th>Properties</th>
                                                                <th>Status</th>
                                                                {uiPermissions.canUpdate && <th style={{ width: '100px' }}>Actions</th>}
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {allowances.map((allowance) => (
                                                                <tr key={allowance.id}>
                                                                    {uiPermissions.canUpdate && (
                                                                        <td>
                                                                            <Form.Check
                                                                                type="checkbox"
                                                                                checked={selectedAllowanceIds.includes(allowance.id)}
                                                                                onChange={(e) => {
                                                                                    if (e.target.checked) {
                                                                                        setSelectedAllowanceIds([...selectedAllowanceIds, allowance.id]);
                                                                                    } else {
                                                                                        setSelectedAllowanceIds(selectedAllowanceIds.filter(id => id !== allowance.id));
                                                                                    }
                                                                                }}
                                                                            />
                                                                        </td>
                                                                    )}
                                                                    <td>
                                                                        <div className="d-flex align-items-center gap-3">
                                                                            <div className="avatar-sm bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                                <IconifyIcon icon="solar:add-circle-broken" className="text-success fs-16" />
                                                                            </div>
                                                                            <div>
                                                                                <span className="text-dark fw-medium fs-15">
                                                                                    {allowance.allowance_name}
                                                                                </span>
                                                                                <small className="text-muted d-block">
                                                                                    Code: {allowance.allowance_code} • Company: {allowance.company_name}
                                                                                </small>
                                                                            </div>
                                                                        </div>
                                                                    </td>
                                                                    <td>{getCalculationTypeBadge(allowance.calculation_type)}</td>
                                                                    <td>
                                                                        <span className="fw-medium">
                                                                            {allowance.calculation_type === 'PERCENTAGE'
                                                                                ? `${allowance.default_amount}%`
                                                                                : `৳${formatCurrency(allowance.default_amount)}`
                                                                            }
                                                                        </span>
                                                                    </td>
                                                                    <td>
                                                                        <div className="d-flex gap-1 flex-wrap">
                                                                            {allowance.is_taxable && (
                                                                                <Badge bg="warning" className="fs-11">Taxable</Badge>
                                                                            )}
                                                                            {allowance.is_mandatory && (
                                                                                <Badge bg="danger" className="fs-11">Mandatory</Badge>
                                                                            )}
                                                                            {!allowance.is_taxable && !allowance.is_mandatory && (
                                                                                <Badge bg="secondary" className="fs-11">Optional</Badge>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                    <td>
                                                                        {allowance.is_active ? (
                                                                            <Badge bg="success" className="fs-11">Active</Badge>
                                                                        ) : (
                                                                            <Badge bg="secondary" className="fs-11">Inactive</Badge>
                                                                        )}
                                                                    </td>
                                                                    {uiPermissions.canUpdate && (
                                                                        <td>
                                                                            <AppButton
                                                                                variant="soft-danger"
                                                                                title="Remove Allowance"
                                                                                onClick={() => handleRemoveItem('allowance', allowance.id, allowance.allowance_name)}
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
                                                                            </AppButton>
                                                                        </td>
                                                                    )}
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                        </Tab.Pane>

                                        {/* Deductions Tab */}
                                        <Tab.Pane eventKey="deductions" active={activeTab === 'deductions'}>
                                            {deductions.length === 0 ? (
                                                <div className="text-center py-5">
                                                    <IconifyIcon icon="solar:minus-circle-broken" className="fs-48 text-muted mb-3" />
                                                    <h5 className="text-muted">No Deductions Configured</h5>
                                                    <p className="text-muted mb-3">
                                                        This salary structure doesn&apos;t have any deductions configured yet.
                                                    </p>
                                                    {uiPermissions.canUpdate && availableDeductions.length > 0 && (
                                                        <AppButton
                                                            variant="warning"
                                                            onClick={() => setShowAddDeductionModal(true)}
                                                        >
                                                            <IconifyIcon icon="solar:minus-circle-broken" className="me-1" />
                                                            Add First Deduction
                                                        </AppButton>
                                                    )}
                                                    {availableDeductions.length === 0 && (
                                                        <div className="alert alert-info mt-3 mx-5">
                                                            <small>
                                                                <strong>Note:</strong> No deduction types are available for this company.
                                                                Please create deduction types first in the Deduction Types management section.
                                                            </small>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="table-responsive">
                                                    <table className="table align-middle text-nowrap table-hover mb-0">
                                                        <thead className="bg-light-subtle">
                                                            <tr>
                                                                {uiPermissions.canUpdate && (
                                                                    <th style={{ width: '30px' }}>
                                                                        <Form.Check
                                                                            type="checkbox"
                                                                            checked={selectedDeductionIds.length === deductions.length && deductions.length > 0}
                                                                            onChange={(e) => {
                                                                                if (e.target.checked) {
                                                                                    setSelectedDeductionIds(deductions.map(d => d.id));
                                                                                } else {
                                                                                    setSelectedDeductionIds([]);
                                                                                }
                                                                            }}
                                                                        />
                                                                    </th>
                                                                )}
                                                                <th>Deduction Details</th>
                                                                <th>Category</th>
                                                                <th>Type</th>
                                                                <th>Default Amount</th>
                                                                <th>Properties</th>
                                                                <th>Status</th>
                                                                {uiPermissions.canUpdate && <th style={{ width: '100px' }}>Actions</th>}
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {deductions.map((deduction) => (
                                                                <tr key={deduction.id}>
                                                                    {uiPermissions.canUpdate && (
                                                                        <td>
                                                                            <Form.Check
                                                                                type="checkbox"
                                                                                checked={selectedDeductionIds.includes(deduction.id)}
                                                                                onChange={(e) => {
                                                                                    if (e.target.checked) {
                                                                                        setSelectedDeductionIds([...selectedDeductionIds, deduction.id]);
                                                                                    } else {
                                                                                        setSelectedDeductionIds(selectedDeductionIds.filter(id => id !== deduction.id));
                                                                                    }
                                                                                }}
                                                                            />
                                                                        </td>
                                                                    )}
                                                                    <td>
                                                                        <div className="d-flex align-items-center gap-3">
                                                                            <div className="avatar-sm bg-warning bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                                <IconifyIcon icon="solar:minus-circle-broken" className="text-warning fs-16" />
                                                                            </div>
                                                                            <div>
                                                                                <span className="text-dark fw-medium fs-15">
                                                                                    {deduction.deduction_name}
                                                                                </span>
                                                                                <small className="text-muted d-block">
                                                                                    Code: {deduction.deduction_code} • Company: {deduction.company_name}
                                                                                </small>
                                                                            </div>
                                                                        </div>
                                                                    </td>
                                                                    <td>{getCategoryBadge(deduction.category)}</td>
                                                                    <td>{getCalculationTypeBadge(deduction.calculation_type)}</td>
                                                                    <td>
                                                                        <div>
                                                                            <span className="fw-medium">
                                                                                {deduction.calculation_type === 'PERCENTAGE'
                                                                                    ? `${deduction.default_amount}%`
                                                                                    : `৳${formatCurrency(deduction.default_amount)}`
                                                                                }
                                                                            </span>
                                                                            {deduction.max_deduction_amount && (
                                                                                <small className="text-muted d-block">
                                                                                    Max: ৳{formatCurrency(deduction.max_deduction_amount)}
                                                                                </small>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                    <td>
                                                                        <div className="d-flex gap-1 flex-wrap">
                                                                            {deduction.is_mandatory && (
                                                                                <Badge bg="danger" className="fs-11">Mandatory</Badge>
                                                                            )}
                                                                            {!deduction.is_mandatory && (
                                                                                <Badge bg="secondary" className="fs-11">Optional</Badge>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                    <td>
                                                                        {deduction.is_active ? (
                                                                            <Badge bg="success" className="fs-11">Active</Badge>
                                                                        ) : (
                                                                            <Badge bg="secondary" className="fs-11">Inactive</Badge>
                                                                        )}
                                                                    </td>
                                                                    {uiPermissions.canUpdate && (
                                                                        <td>
                                                                            <AppButton
                                                                                variant="soft-danger"
                                                                                title="Remove Deduction"
                                                                                onClick={() => handleRemoveItem('deduction', deduction.id, deduction.deduction_name)}
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
                                                                            </AppButton>
                                                                        </td>
                                                                    )}
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                        </Tab.Pane>
                                    </Tab.Content>
                                </CardBody>

                                {/* Footer with Summary */}
                                {selectedStructure && (allowances.length > 0 || deductions.length > 0) && (
                                    <CardFooter className="bg-light">
                                        <Row className="text-center">
                                            <Col md={3}>
                                                <div>
                                                    <h6 className="text-success mb-1">{allowances.length}</h6>
                                                    <small className="text-muted">Total Allowances</small>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div>
                                                    <h6 className="text-warning mb-1">{deductions.length}</h6>
                                                    <small className="text-muted">Total Deductions</small>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div>
                                                    <h6 className="text-info mb-1">
                                                        {allowances.filter(a => a.is_mandatory).length + deductions.filter(d => d.is_mandatory).length}
                                                    </h6>
                                                    <small className="text-muted">Mandatory Items</small>
                                                </div>
                                            </Col>
                                            <Col md={3}>
                                                <div>
                                                    <h6 className="text-primary mb-1">
                                                        {allowances.filter(a => a.is_active).length + deductions.filter(d => d.is_active).length}
                                                    </h6>
                                                    <small className="text-muted">Active Items</small>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardFooter>
                                )}
                            </Card>
                        </Col>
                    </Row>
                ) : (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:three-squares-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">Select a Salary Structure</h5>
                                    <p className="text-muted mb-3">
                                        Choose a salary structure from the dropdown above to manage its allowances and deductions.
                                    </p>
                                    <div className="alert alert-info mx-5">
                                        <small>
                                            <strong>Getting Started:</strong>
                                            <br />1. Use the company filter to narrow down structures
                                            <br />2. Select a specific salary structure
                                            <br />3. Add or remove allowances and deductions
                                            <br />4. Use bulk operations for efficient management
                                        </small>
                                    </div>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* Add Allowance Modal */}
                <Modal show={showAddAllowanceModal} onHide={() => setShowAddAllowanceModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:add-circle-broken" className="me-2" />
                            Add Allowance to Structure
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Target Structure</label>
                            <div className="bg-light p-3 rounded">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:three-squares-broken" className="text-primary fs-18" />
                                    </div>
                                    <div>
                                        <h6 className="mb-1">{selectedStructure?.structure_name}</h6>
                                        <p className="text-muted mb-0">{selectedStructure?.company_name}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {filteredAvailableAllowances.length === 0 ? (
                            <div className="text-center py-4">
                                <IconifyIcon icon="solar:inbox-broken" className="fs-48 text-muted mb-3" />
                                <h6 className="text-muted">No Available Allowances</h6>
                                <p className="text-muted mb-0">
                                    {availableAllowances.length === 0
                                        ? "No allowance types exist for this company."
                                        : "All allowances for this company are already added to the structure."
                                    }
                                </p>
                            </div>
                        ) : (
                            <div>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Search Available Allowances</label>
                                    <InputGroup>
                                        <InputGroup.Text>
                                            <IconifyIcon icon="solar:magnifer-broken" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="text"
                                            placeholder="Search allowances..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </InputGroup>
                                </div>

                                <label className="form-label fw-semibold">Available Allowances ({filteredAvailableAllowances.length})</label>
                                <div className="border rounded p-3" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                                    {filteredAvailableAllowances.map((allowance) => (
                                        <div key={allowance.id} className="d-flex justify-content-between align-items-center py-2 border-bottom">
                                            <div className="d-flex align-items-center gap-3">
                                                <div className="avatar-sm bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:add-circle-broken" className="text-success fs-16" />
                                                </div>
                                                <div>
                                                    <span className="fw-medium d-block">{allowance.allowance_name}</span>
                                                    <small className="text-muted">
                                                        {allowance.allowance_code} • {getCalculationTypeBadge(allowance.calculation_type)}
                                                        {allowance.calculation_type === 'PERCENTAGE'
                                                            ? ` • ${allowance.default_amount}%`
                                                            : ` • ৳${formatCurrency(allowance.default_amount)}`
                                                        }
                                                    </small>
                                                    <div className="mt-1">
                                                        {allowance.is_taxable && (
                                                            <Badge bg="warning" className="fs-11 me-1">Taxable</Badge>
                                                        )}
                                                        {allowance.is_mandatory && (
                                                            <Badge bg="danger" className="fs-11">Mandatory</Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <AppButton
                                                variant="outline-success"
                                                size="sm"
                                                onClick={() => handleAddAllowance(allowance.id)}
                                                disabled={actionLoading[`allowance_${allowance.id}`]}
                                            >
                                                {actionLoading[`allowance_${allowance.id}`] ? (
                                                    <div className="spinner-border spinner-border-sm" role="status">
                                                        <span className="visually-hidden">Loading...</span>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add
                                                    </>
                                                )}
                                            </AppButton>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowAddAllowanceModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Add Deduction Modal */}
                <Modal show={showAddDeductionModal} onHide={() => setShowAddDeductionModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:minus-circle-broken" className="me-2" />
                            Add Deduction to Structure
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Target Structure</label>
                            <div className="bg-light p-3 rounded">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:three-squares-broken" className="text-primary fs-18" />
                                    </div>
                                    <div>
                                        <h6 className="mb-1">{selectedStructure?.structure_name}</h6>
                                        <p className="text-muted mb-0">{selectedStructure?.company_name}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {filteredAvailableDeductions.length === 0 ? (
                            <div className="text-center py-4">
                                <IconifyIcon icon="solar:inbox-broken" className="fs-48 text-muted mb-3" />
                                <h6 className="text-muted">No Available Deductions</h6>
                                <p className="text-muted mb-0">
                                    {availableDeductions.length === 0
                                        ? "No deduction types exist for this company."
                                        : "All deductions for this company are already added to the structure."
                                    }
                                </p>
                            </div>
                        ) : (
                            <div>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold">Search Available Deductions</label>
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
                                </div>

                                <label className="form-label fw-semibold">Available Deductions ({filteredAvailableDeductions.length})</label>
                                <div className="border rounded p-3" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                                    {filteredAvailableDeductions.map((deduction) => (
                                        <div key={deduction.id} className="d-flex justify-content-between align-items-center py-2 border-bottom">
                                            <div className="d-flex align-items-center gap-3">
                                                <div className="avatar-sm bg-warning bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:minus-circle-broken" className="text-warning fs-16" />
                                                </div>
                                                <div>
                                                    <span className="fw-medium d-block">{deduction.deduction_name}</span>
                                                    <small className="text-muted">
                                                        {deduction.deduction_code} • {getCategoryBadge(deduction.category)} • {getCalculationTypeBadge(deduction.calculation_type)}
                                                        {deduction.calculation_type === 'PERCENTAGE'
                                                            ? ` • ${deduction.default_amount}%`
                                                            : ` • ৳${formatCurrency(deduction.default_amount)}`
                                                        }
                                                    </small>
                                                    <div className="mt-1">
                                                        {deduction.is_mandatory && (
                                                            <Badge bg="danger" className="fs-11">Mandatory</Badge>
                                                        )}
                                                        {deduction.max_deduction_amount && (
                                                            <Badge bg="info" className="fs-11 ms-1">
                                                                Max: ৳{formatCurrency(deduction.max_deduction_amount)}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <AppButton
                                                variant="outline-warning"
                                                size="sm"
                                                onClick={() => handleAddDeduction(deduction.id)}
                                                disabled={actionLoading[`deduction_${deduction.id}`]}
                                            >
                                                {actionLoading[`deduction_${deduction.id}`] ? (
                                                    <div className="spinner-border spinner-border-sm" role="status">
                                                        <span className="visually-hidden">Loading...</span>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                        Add
                                                    </>
                                                )}
                                            </AppButton>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowAddDeductionModal(false)}>
                            Close
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Allowance Management Modal */}
                <Modal show={showBulkAllowanceModal} onHide={() => setShowBulkAllowanceModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:settings-broken" className="me-2" />
                            Bulk Manage Allowances
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Target Structure</label>
                            <div className="bg-light p-3 rounded">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:three-squares-broken" className="text-primary fs-18" />
                                    </div>
                                    <div>
                                        <h6 className="mb-1">{selectedStructure?.structure_name}</h6>
                                        <p className="text-muted mb-0">{selectedStructure?.company_name}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <Form.Group className="mb-3">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <Form.Label className="fw-semibold mb-0">Select Allowances</Form.Label>
                                <div>
                                    <AppButton
                                        variant="outline-primary"
                                        size="sm"
                                        onClick={() => {
                                            const allIds = [...allowances, ...availableAllowances].map(a => a.id);
                                            setBulkAllowanceData({ allowance_ids: allIds });
                                        }}
                                        className="me-2"
                                    >
                                        Select All
                                    </AppButton>
                                    <AppButton
                                        variant="outline-secondary"
                                        size="sm"
                                        onClick={() => setBulkAllowanceData({ allowance_ids: [] })}
                                    >
                                        Clear All
                                    </AppButton>
                                </div>
                            </div>
                            <div className="border rounded p-3" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                                {[...allowances, ...availableAllowances]
                                    .filter((allowance, index, self) => self.findIndex(a => a.id === allowance.id) === index)
                                    .map((allowance) => (
                                        <Form.Check
                                            key={allowance.id}
                                            type="checkbox"
                                            id={`bulk-allowance-${allowance.id}`}
                                            label={
                                                <div className="d-flex align-items-center gap-3 w-100">
                                                    <div className="avatar-xs bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                        <IconifyIcon icon="solar:add-circle-broken" className="text-success fs-12" />
                                                    </div>
                                                    <div className="flex-grow-1">
                                                        <span className="fw-medium d-block">{allowance.allowance_name}</span>
                                                        <small className="text-muted">
                                                            {allowance.allowance_code} • {allowance.calculation_type}
                                                            {allowance.calculation_type === 'PERCENTAGE'
                                                                ? ` • ${allowance.default_amount}%`
                                                                : ` • ৳${formatCurrency(allowance.default_amount)}`
                                                            }
                                                        </small>
                                                    </div>
                                                    <div>
                                                        {allowances.some(a => a.id === allowance.id) && (
                                                            <Badge bg="success" className="fs-11">Current</Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            }
                                            checked={bulkAllowanceData.allowance_ids.includes(allowance.id)}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setBulkAllowanceData({
                                                        ...bulkAllowanceData,
                                                        allowance_ids: [...bulkAllowanceData.allowance_ids, allowance.id]
                                                    });
                                                } else {
                                                    setBulkAllowanceData({
                                                        ...bulkAllowanceData,
                                                        allowance_ids: bulkAllowanceData.allowance_ids.filter(id => id !== allowance.id)
                                                    });
                                                }
                                            }}
                                            className="mb-2"
                                        />
                                    ))}
                            </div>
                            <Form.Text className="text-muted">
                                Select the allowances you want to keep in this structure. Unselected allowances will be removed.
                                Currently selected: {bulkAllowanceData.allowance_ids.length} allowances
                            </Form.Text>
                        </Form.Group>

                        <div className="alert alert-warning">
                            <small>
                                <strong>Warning:</strong> This will replace all current allowances with your selection.
                                Any allowances not selected will be removed from the structure.
                            </small>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowBulkAllowanceModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleBulkAllowanceUpdate}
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
                                    Update Allowances ({bulkAllowanceData.allowance_ids.length})
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Bulk Deduction Management Modal */}
                <Modal show={showBulkDeductionModal} onHide={() => setShowBulkDeductionModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:settings-broken" className="me-2" />
                            Bulk Manage Deductions
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div className="mb-3">
                            <label className="form-label fw-semibold">Target Structure</label>
                            <div className="bg-light p-3 rounded">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:three-squares-broken" className="text-primary fs-18" />
                                    </div>
                                    <div>
                                        <h6 className="mb-1">{selectedStructure?.structure_name}</h6>
                                        <p className="text-muted mb-0">{selectedStructure?.company_name}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <Form.Group className="mb-3">
                            <div className="d-flex justify-content-between align-items-center mb-2">
                                <Form.Label className="fw-semibold mb-0">Select Deductions</Form.Label>
                                <div>
                                    <AppButton
                                        variant="outline-primary"
                                        size="sm"
                                        onClick={() => {
                                            const allIds = [...deductions, ...availableDeductions].map(d => d.id);
                                            setBulkDeductionData({ deduction_ids: allIds });
                                        }}
                                        className="me-2"
                                    >
                                        Select All
                                    </AppButton>
                                    <AppButton
                                        variant="outline-secondary"
                                        size="sm"
                                        onClick={() => setBulkDeductionData({ deduction_ids: [] })}
                                    >
                                        Clear All
                                    </AppButton>
                                </div>
                            </div>
                            <div className="border rounded p-3" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                                {[...deductions, ...availableDeductions]
                                    .filter((deduction, index, self) => self.findIndex(d => d.id === deduction.id) === index)
                                    .map((deduction) => (
                                        <Form.Check
                                            key={deduction.id}
                                            type="checkbox"
                                            id={`bulk-deduction-${deduction.id}`}
                                            label={
                                                <div className="d-flex align-items-center gap-3 w-100">
                                                    <div className="avatar-xs bg-warning bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                        <IconifyIcon icon="solar:minus-circle-broken" className="text-warning fs-12" />
                                                    </div>
                                                    <div className="flex-grow-1">
                                                        <span className="fw-medium d-block">{deduction.deduction_name}</span>
                                                        <small className="text-muted">
                                                            {deduction.deduction_code} • {deduction.category} • {deduction.calculation_type}
                                                            {deduction.calculation_type === 'PERCENTAGE'
                                                                ? ` • ${deduction.default_amount}%`
                                                                : ` • ৳${formatCurrency(deduction.default_amount)}`
                                                            }
                                                        </small>
                                                    </div>
                                                    <div>
                                                        {deductions.some(d => d.id === deduction.id) && (
                                                            <Badge bg="success" className="fs-11">Current</Badge>
                                                        )}
                                                    </div>
                                                </div>
                                            }
                                            checked={bulkDeductionData.deduction_ids.includes(deduction.id)}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setBulkDeductionData({
                                                        ...bulkDeductionData,
                                                        deduction_ids: [...bulkDeductionData.deduction_ids, deduction.id]
                                                    });
                                                } else {
                                                    setBulkDeductionData({
                                                        ...bulkDeductionData,
                                                        deduction_ids: bulkDeductionData.deduction_ids.filter(id => id !== deduction.id)
                                                    });
                                                }
                                            }}
                                            className="mb-2"
                                        />
                                    ))}
                            </div>
                            <Form.Text className="text-muted">
                                Select the deductions you want to keep in this structure. Unselected deductions will be removed.
                                Currently selected: {bulkDeductionData.deduction_ids.length} deductions
                            </Form.Text>
                        </Form.Group>

                        <div className="alert alert-warning">
                            <small>
                                <strong>Warning:</strong> This will replace all current deductions with your selection.
                                Any deductions not selected will be removed from the structure.
                            </small>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowBulkDeductionModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={handleBulkDeductionUpdate}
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
                                    Update Deductions ({bulkDeductionData.deduction_ids.length})
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Remove Confirmation Modal */}
                <Modal show={showRemoveConfirmModal} onHide={() => setShowRemoveConfirmModal(false)} centered>
                    <Modal.Header closeButton>
                        <Modal.Title className="text-danger">
                            <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                            Confirm Remove
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <div>
                            <p className="mb-3">
                                Are you sure you want to remove this {removeItemData.type} from the salary structure?
                            </p>
                            <div className="bg-light p-3 rounded">
                                <div className="d-flex align-items-center gap-3">
                                    <div className={`avatar-md ${removeItemData.type === 'allowance' ? 'bg-success' : 'bg-warning'} bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center`}>
                                        <IconifyIcon
                                            icon={removeItemData.type === 'allowance' ? "solar:add-circle-broken" : "solar:minus-circle-broken"}
                                            className={`${removeItemData.type === 'allowance' ? 'text-success' : 'text-warning'} fs-24`}
                                        />
                                    </div>
                                    <div>
                                        <h6 className="mb-1">{removeItemData.name}</h6>
                                        <p className="text-muted mb-0">
                                            {removeItemData.type === 'allowance' ? 'Allowance' : 'Deduction'} • {selectedStructure?.structure_name}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <div className="alert alert-info mt-3 mb-0">
                                <small>
                                    <strong>Note:</strong> This will only remove the {removeItemData.type} from this structure.
                                    The {removeItemData.type} type itself will remain available for other structures.
                                </small>
                            </div>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowRemoveConfirmModal(false)}>
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="danger"
                            onClick={handleRemoveConfirm}
                            disabled={submitLoading}
                        >
                            {submitLoading ? (
                                <>
                                    <div className="spinner-border spinner-border-sm me-2" role="status">
                                        <span className="visually-hidden">Loading...</span>
                                    </div>
                                    Removing...
                                </>
                            ) : (
                                <>
                                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="me-1" />
                                    Remove {removeItemData.type === 'allowance' ? 'Allowance' : 'Deduction'}
                                </>
                            )}
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Structure Summary Modal */}
                <Modal show={showStructureSummaryModal} onHide={() => setShowStructureSummaryModal(false)} size="lg" centered>
                    <Modal.Header closeButton>
                        <Modal.Title>
                            <IconifyIcon icon="solar:chart-square-broken" className="me-2" />
                            Structure Summary - {selectedStructure?.structure_name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        {structureSummary ? (
                            <div>
                                {/* Structure Details */}
                                <Row className="mb-4">
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Structure Name</label>
                                            <p className="text-muted mb-0">{structureSummary.structure_name}</p>
                                        </div>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Company</label>
                                            <p className="text-muted mb-0">{structureSummary.company_name}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Base Salary</label>
                                            <p className="text-muted mb-0">৳{formatCurrency(structureSummary.base_salary || 0)}</p>
                                        </div>
                                        <div className="mb-3">
                                            <label className="form-label fw-semibold">Status</label>
                                            <div>{getStatusBadge(structureSummary.is_active)}</div>
                                        </div>
                                    </Col>
                                </Row>

                                {/* Components Summary */}
                                <Row>
                                    <Col md={6}>
                                        <Card className="h-100">
                                            <CardHeader className="bg-success bg-opacity-10 border-success border-opacity-25">
                                                <h6 className="mb-0 text-success">
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Allowances ({structureSummary.allowances_count || 0})
                                                </h6>
                                            </CardHeader>
                                            <CardBody className="p-0">
                                                {structureSummary.allowances && structureSummary.allowances.length > 0 ? (
                                                    <Table size="sm" className="mb-0">
                                                        <tbody>
                                                            {structureSummary.allowances.map((allowance, index) => (
                                                                <tr key={index}>
                                                                    <td>{allowance.allowance_name}</td>
                                                                    <td>{getCalculationTypeBadge(allowance.calculation_type)}</td>
                                                                    <td className="text-end">
                                                                        {allowance.calculation_type === 'PERCENTAGE'
                                                                            ? `${allowance.default_amount}%`
                                                                            : `৳${formatCurrency(allowance.default_amount)}`
                                                                        }
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </Table>
                                                ) : (
                                                    <div className="text-center py-3 text-muted">
                                                        <p className="mb-0">No allowances configured</p>
                                                    </div>
                                                )}
                                            </CardBody>
                                        </Card>
                                    </Col>
                                    <Col md={6}>
                                        <Card className="h-100">
                                            <CardHeader className="bg-warning bg-opacity-10 border-warning border-opacity-25">
                                                <h6 className="mb-0 text-warning">
                                                    <IconifyIcon icon="solar:minus-circle-broken" className="me-1" />
                                                    Deductions ({structureSummary.deductions_count || 0})
                                                </h6>
                                            </CardHeader>
                                            <CardBody className="p-0">
                                                {structureSummary.deductions && structureSummary.deductions.length > 0 ? (
                                                    <Table size="sm" className="mb-0">
                                                        <tbody>
                                                            {structureSummary.deductions.map((deduction, index) => (
                                                                <tr key={index}>
                                                                    <td>{deduction.deduction_name}</td>
                                                                    <td>{getCategoryBadge(deduction.category)}</td>
                                                                    <td className="text-end">
                                                                        {deduction.calculation_type === 'PERCENTAGE'
                                                                            ? `${deduction.default_amount}%`
                                                                            : `৳${formatCurrency(deduction.default_amount)}`
                                                                        }
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </Table>
                                                ) : (
                                                    <div className="text-center py-3 text-muted">
                                                        <p className="mb-0">No deductions configured</p>
                                                    </div>
                                                )}
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>
                            </div>
                        ) : (
                            <div className="text-center py-4">
                                <div className="spinner-border text-primary" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                <p className="text-muted mt-2">Loading structure summary...</p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowStructureSummaryModal(false)}>
                            Close
                        </AppButton>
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
                        {salaryBreakdown ? (
                            <div>
                                {/* Custom Base Salary Input */}
                                <Row className="mb-4">
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label>Custom Base Salary (Optional)</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text>৳</InputGroup.Text>
                                                <Form.Control
                                                    type="number"
                                                    placeholder="Enter custom amount"
                                                    value={customBaseSalary}
                                                    onChange={(e) => setCustomBaseSalary(e.target.value)}
                                                    step="0.01"
                                                    min="0"
                                                />
                                                <AppButton
                                                    variant="outline-primary"
                                                    onClick={handleCalculateBreakdown}
                                                >
                                                    <IconifyIcon icon="solar:calculator-broken" className="me-1" />
                                                    Recalculate
                                                </AppButton>
                                            </InputGroup>
                                            <Form.Text className="text-muted">
                                                {salaryBreakdown.calculation_base === 'custom'
                                                    ? 'Using custom base salary for calculations'
                                                    : 'Using structure default base salary'
                                                }
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                {/* Summary Cards */}
                                <Row className="mb-4">
                                    <Col md={3}>
                                        <Card className="border-0 bg-primary bg-opacity-10">
                                            <CardBody className="text-center">
                                                <div className="avatar-md bg-primary bg-opacity-20 rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:dollar-minimalistic-broken" className="text-primary fs-20" />
                                                </div>
                                                <h5 className="mb-1 text-primary">৳{formatCurrency(salaryBreakdown.breakdown?.base_salary || 0)}</h5>
                                                <p className="text-muted mb-0 fs-12">Base Salary</p>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                    <Col md={3}>
                                        <Card className="border-0 bg-success bg-opacity-10">
                                            <CardBody className="text-center">
                                                <div className="avatar-md bg-success bg-opacity-20 rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:add-circle-broken" className="text-success fs-20" />
                                                </div>
                                                <h5 className="mb-1 text-success">৳{formatCurrency(salaryBreakdown.breakdown?.total_allowances || 0)}</h5>
                                                <p className="text-muted mb-0 fs-12">Total Allowances</p>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                    <Col md={3}>
                                        <Card className="border-0 bg-warning bg-opacity-10">
                                            <CardBody className="text-center">
                                                <div className="avatar-md bg-warning bg-opacity-20 rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:minus-circle-broken" className="text-warning fs-20" />
                                                </div>
                                                <h5 className="mb-1 text-warning">৳{formatCurrency(salaryBreakdown.breakdown?.total_deductions || 0)}</h5>
                                                <p className="text-muted mb-0 fs-12">Total Deductions</p>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                    <Col md={3}>
                                        <Card className="border-0 bg-info bg-opacity-10">
                                            <CardBody className="text-center">
                                                <div className="avatar-md bg-info bg-opacity-20 rounded-circle mx-auto mb-2 d-flex align-items-center justify-content-center">
                                                    <IconifyIcon icon="solar:hand-money-broken" className="text-info fs-20" />
                                                </div>
                                                <h5 className="mb-1 text-info">৳{formatCurrency(salaryBreakdown.breakdown?.net_salary || 0)}</h5>
                                                <p className="text-muted mb-0 fs-12">Net Salary</p>
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>

                                {/* Detailed Breakdown */}
                                <Row>
                                    <Col md={6}>
                                        <Card className="h-100">
                                            <CardHeader className="bg-success bg-opacity-10 border-success border-opacity-25">
                                                <h6 className="mb-0 text-success">
                                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                    Allowance Breakdown
                                                </h6>
                                            </CardHeader>
                                            <CardBody className="p-0">
                                                {salaryBreakdown.breakdown?.allowance_details?.length > 0 ? (
                                                    <Table size="sm" className="mb-0">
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
                                                                    <td className="text-end fw-medium">৳{formatCurrency(allowance.amount)}</td>
                                                                    <td className="text-center">
                                                                        {allowance.is_taxable ? (
                                                                            <IconifyIcon icon="solar:check-circle-broken" className="text-success" />
                                                                        ) : (
                                                                            <IconifyIcon icon="solar:close-circle-broken" className="text-danger" />
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                            <tr className="bg-light">
                                                                <td colSpan="2"><strong>Total Allowances</strong></td>
                                                                <td className="text-end"><strong>৳{formatCurrency(salaryBreakdown.breakdown.total_allowances)}</strong></td>
                                                                <td></td>
                                                            </tr>
                                                        </tbody>
                                                    </Table>
                                                ) : (
                                                    <div className="text-center py-3 text-muted">
                                                        <IconifyIcon icon="solar:inbox-broken" className="fs-24 mb-2" />
                                                        <p className="mb-0">No allowances configured</p>
                                                    </div>
                                                )}
                                            </CardBody>
                                        </Card>
                                    </Col>

                                    <Col md={6}>
                                        <Card className="h-100">
                                            <CardHeader className="bg-warning bg-opacity-10 border-warning border-opacity-25">
                                                <h6 className="mb-0 text-warning">
                                                    <IconifyIcon icon="solar:minus-circle-broken" className="me-1" />
                                                    Deduction Breakdown
                                                </h6>
                                            </CardHeader>
                                            <CardBody className="p-0">
                                                {salaryBreakdown.breakdown?.deduction_details?.length > 0 ? (
                                                    <Table size="sm" className="mb-0">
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
                                                                    <td className="text-end fw-medium">৳{formatCurrency(deduction.amount)}</td>
                                                                </tr>
                                                            ))}
                                                            <tr className="bg-light">
                                                                <td colSpan="3"><strong>Total Deductions</strong></td>
                                                                <td className="text-end"><strong>৳{formatCurrency(salaryBreakdown.breakdown.total_deductions)}</strong></td>
                                                            </tr>
                                                        </tbody>
                                                    </Table>
                                                ) : (
                                                    <div className="text-center py-3 text-muted">
                                                        <IconifyIcon icon="solar:inbox-broken" className="fs-24 mb-2" />
                                                        <p className="mb-0">No deductions configured</p>
                                                    </div>
                                                )}
                                            </CardBody>
                                        </Card>
                                    </Col>
                                </Row>

                                {/* Final Summary */}
                                <Card className="mt-4 border-primary">
                                    <CardBody>
                                        <Row className="text-center">
                                            <Col md={4}>
                                                <div>
                                                    <h6 className="text-muted mb-1">Gross Salary</h6>
                                                    <h4 className="text-primary mb-0">৳{formatCurrency(salaryBreakdown.breakdown?.gross_salary || 0)}</h4>
                                                    <small className="text-muted">Base + Allowances</small>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div>
                                                    <h6 className="text-muted mb-1">Total Deductions</h6>
                                                    <h4 className="text-warning mb-0">৳{formatCurrency(salaryBreakdown.breakdown?.total_deductions || 0)}</h4>
                                                    <small className="text-muted">All Deductions</small>
                                                </div>
                                            </Col>
                                            <Col md={4}>
                                                <div>
                                                    <h6 className="text-muted mb-1">Net Salary</h6>
                                                    <h4 className="text-success mb-0">৳{formatCurrency(salaryBreakdown.breakdown?.net_salary || 0)}</h4>
                                                    <small className="text-muted">Take-home Amount</small>
                                                </div>
                                            </Col>
                                        </Row>
                                    </CardBody>
                                </Card>
                            </div>
                        ) : (
                            <div className="text-center py-4">
                                <div className="spinner-border text-primary" role="status">
                                    <span className="visually-hidden">Loading...</span>
                                </div>
                                <p className="text-muted mt-2">Calculating salary breakdown...</p>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton variant="secondary" onClick={() => setShowBreakdownModal(false)}>
                            Close
                        </AppButton>
                        <AppButton
                            variant="primary"
                            onClick={() => {
                                // TODO: Implement payslip preview
                                showAlert('Payslip preview feature coming soon!', 'info');
                            }}
                        >
                            <IconifyIcon icon="solar:document-text-broken" className="me-1" />
                            Generate Payslip
                        </AppButton>
                        <AppButton
                            variant="outline-primary"
                            onClick={() => {
                                // TODO: Implement export functionality
                                showAlert('Export feature coming soon!', 'info');
                            }}
                        >
                            <IconifyIcon icon="solar:export-broken" className="me-1" />
                            Export
                        </AppButton>
                    </Modal.Footer>
                </Modal>

                {/* Custom Styles */}
                <style jsx>{`
                    .nav-tabs-custom .nav-link {
                        border: none;
                        border-bottom: 2px solid transparent;
                        background: none;
                        color: #6c757d;
                        padding: 12px 16px;
                        transition: all 0.2s ease;
                    }

                    .nav-tabs-custom .nav-link:hover {
                        border-bottom-color: #dee2e6;
                        color: #495057;
                    }

                    .nav-tabs-custom .nav-link.active {
                        border-bottom-color: #0d6efd;
                        color: #0d6efd;
                        background: none;
                        font-weight: 500;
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

                    .fs-11 {
                        font-size: 0.6875rem;
                    }

                    .fs-12 {
                        font-size: 0.75rem;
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

                    .border-start {
                        border-left: 3px solid !important;
                    }

                    .transition {
                        transition: all 0.2s ease;
                    }

                    .hover-shadow:hover {
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                        transform: translateY(-1px);
                    }

                    .bg-light-subtle {
                        background-color: rgba(248, 249, 250, 0.5) !important;
                    }

                    .text-decoration-none:hover {
                        text-decoration: none !important;
                    }

                    .btn-soft-primary {
                        background-color: rgba(13, 110, 253, 0.1);
                        border-color: rgba(13, 110, 253, 0.1);
                        color: #0d6efd;
                    }

                    .btn-soft-primary:hover {
                        background-color: rgba(13, 110, 253, 0.2);
                        border-color: rgba(13, 110, 253, 0.2);
                        color: #0d6efd;
                    }

                    .btn-soft-success {
                        background-color: rgba(25, 135, 84, 0.1);
                        border-color: rgba(25, 135, 84, 0.1);
                        color: #198754;
                    }

                    .btn-soft-success:hover {
                        background-color: rgba(25, 135, 84, 0.2);
                        border-color: rgba(25, 135, 84, 0.2);
                        color: #198754;
                    }

                    .btn-soft-warning {
                        background-color: rgba(255, 193, 7, 0.1);
                        border-color: rgba(255, 193, 7, 0.1);
                        color: #ffc107;
                    }

                    .btn-soft-warning:hover {
                        background-color: rgba(255, 193, 7, 0.2);
                        border-color: rgba(255, 193, 7, 0.2);
                        color: #ffc107;
                    }

                    .btn-soft-danger {
                        background-color: rgba(220, 53, 69, 0.1);
                        border-color: rgba(220, 53, 69, 0.1);
                        color: #dc3545;
                    }

                    .btn-soft-danger:hover {
                        background-color: rgba(220, 53, 69, 0.2);
                        border-color: rgba(220, 53, 69, 0.2);
                        color: #dc3545;
                    }

                    .btn-soft-info {
                        background-color: rgba(13, 202, 240, 0.1);
                        border-color: rgba(13, 202, 240, 0.1);
                        color: #0dcaf0;
                    }

                    .btn-soft-info:hover {
                        background-color: rgba(13, 202, 240, 0.2);
                        border-color: rgba(13, 202, 240, 0.2);
                        color: #0dcaf0;
                    }

                    .flex-wrap {
                        flex-wrap: wrap !important;
                    }

                    .gap-1 {
                        gap: 0.25rem !important;
                    }

                    .gap-2 {
                        gap: 0.5rem !important;
                    }

                    .gap-3 {
                        gap: 1rem !important;
                    }

                    .border-opacity-25 {
                        --bs-border-opacity: 0.25;
                    }

                    .bg-opacity-5 {
                        --bs-bg-opacity: 0.05;
                    }

                    .bg-opacity-10 {
                        --bs-bg-opacity: 0.1;
                    }

                    .bg-opacity-20 {
                        --bs-bg-opacity: 0.2;
                    }
                `}</style>
            </>
        </PageAccessGuard>
    );
};

export default SalaryStructureAllowanceDeductionPage;