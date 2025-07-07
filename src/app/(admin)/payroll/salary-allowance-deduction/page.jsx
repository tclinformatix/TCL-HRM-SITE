'use client';

import PageTitle from '@/components/PageTitle';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Button, Card, CardBody, CardFooter, CardHeader, CardTitle, Col, Row, Form, Modal, InputGroup, Alert, Badge, Nav, Tab } from 'react-bootstrap';
import { useState, useEffect, useMemo } from 'react';
import BaseURL from '@/components/BaseURL';
import { usePagePermissions } from '@/hooks/usePermissions';
import PageAccessGuard from '@/components/PageAccessGuard';

const AllowanceDeductionManagementPage = () => {
    const API_BASE_URL = BaseURL;
    const API_TOKEN = localStorage.getItem('access_token') || '';

    // Basic States
    const [activeTab, setActiveTab] = useState('allowances');
    const [salaryStructures, setSalaryStructures] = useState([]);
    const [selectedStructure, setSelectedStructure] = useState(null);
    const [allowances, setAllowances] = useState([]);
    const [deductions, setDeductions] = useState([]);
    const [availableAllowances, setAvailableAllowances] = useState([]);
    const [availableDeductions, setAvailableDeductions] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [companyFilter, setCompanyFilter] = useState('');

    // Modal states
    const [showAddAllowanceModal, setShowAddAllowanceModal] = useState(false);
    const [showAddDeductionModal, setShowAddDeductionModal] = useState(false);
    const [showBulkAllowanceModal, setShowBulkAllowanceModal] = useState(false);
    const [showBulkDeductionModal, setShowBulkDeductionModal] = useState(false);
    const [showRemoveConfirmModal, setShowRemoveConfirmModal] = useState(false);

    // Form states
    const [selectedAllowanceIds, setSelectedAllowanceIds] = useState([]);
    const [selectedDeductionIds, setSelectedDeductionIds] = useState([]);
    const [bulkAllowanceData, setBulkAllowanceData] = useState({ allowance_ids: [] });
    const [bulkDeductionData, setBulkDeductionData] = useState({ deduction_ids: [] });
    const [removeItemData, setRemoveItemData] = useState({ type: '', id: '', name: '' });
    const [submitLoading, setSubmitLoading] = useState(false);
    const [alert, setAlert] = useState({ show: false, message: '', type: '' });

    // ✅ PERMISSIONS
    const {
        permissions,
        loading: permissionsLoading,
        hasPermission,
        hasAnyPermission,
        isSuperUser
    } = usePagePermissions('salary-structures', ['view', 'create', 'update', 'delete']);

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
            fetchSalaryStructures();
            fetchCompanies();
        } else if (!permissionsLoading && !uiPermissions.canView) {
            setLoading(false);
        }
    }, [permissionsLoading, uiPermissions.canView]);

    useEffect(() => {
        if (selectedStructure) {
            fetchStructureAllowances();
            fetchStructureDeductions();
            fetchAvailableAllowances();
            fetchAvailableDeductions();
        }
    }, [selectedStructure]);

    // ==================== API FUNCTIONS ====================

    const fetchSalaryStructures = async () => {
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
            console.error('Error fetching salary structures:', error);
            showAlert('Failed to fetch salary structures', 'danger');
        } finally {
            setLoading(false);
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

    const fetchStructureAllowances = async () => {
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
            console.error('Error fetching structure allowances:', error);
        }
    };

    const fetchStructureDeductions = async () => {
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
            console.error('Error fetching structure deductions:', error);
        }
    };

    const fetchAvailableAllowances = async () => {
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
            console.error('Error fetching available allowances:', error);
        }
    };

    const fetchAvailableDeductions = async () => {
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
            console.error('Error fetching available deductions:', error);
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

    const showAlert = (message, type) => {
        setAlert({ show: true, message, type });
        setTimeout(() => setAlert({ show: false, message: '', type: '' }), 5000);
    };

    const resetSelections = () => {
        setSelectedAllowanceIds([]);
        setSelectedDeductionIds([]);
    };

    // ==================== EVENT HANDLERS ====================

    const handleStructureChange = (structureId) => {
        const structure = salaryStructures.find(s => s.id == structureId);
        setSelectedStructure(structure);
        resetSelections();
    };

    const handleAddAllowance = async (allowanceId) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to modify salary structures', 'warning');
            return;
        }

        try {
            await addAllowanceToStructure(allowanceId);
            await fetchStructureAllowances();
            await fetchAvailableAllowances();
            showAlert('Allowance added successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
        }
    };

    const handleAddDeduction = async (deductionId) => {
        if (!uiPermissions.canUpdate) {
            showAlert('You do not have permission to modify salary structures', 'warning');
            return;
        }

        try {
            await addDeductionToStructure(deductionId);
            await fetchStructureDeductions();
            await fetchAvailableDeductions();
            showAlert('Deduction added successfully!', 'success');
        } catch (error) {
            showAlert(error.message, 'danger');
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

    // ==================== COMPUTED VALUES ====================

    const filteredStructures = useMemo(() => {
        return salaryStructures.filter(structure => {
            const matchesCompany = companyFilter === '' || structure.company_name === companyFilter;
            return matchesCompany;
        });
    }, [salaryStructures, companyFilter]);

    const filterOptions = useMemo(() => {
        const companyNames = [...new Set(salaryStructures.map(structure => structure.company_name).filter(Boolean))];
        return { companyNames };
    }, [salaryStructures]);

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
        return <Badge bg={categoryColors[category] || 'light'} className="fs-11">{category}</Badge>;
    };

    // Loading states
    if (permissionsLoading) {
        return (
            <>
                <PageTitle subName="Payroll Management" title="Allowance & Deduction Management" />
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
                <PageTitle subName="Payroll Management" title="Allowance & Deduction Management" />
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
        <PageAccessGuard featureName="salary-structures" requiredAction="view">
            <>
                <PageTitle subName="Payroll Management" title="Allowance & Deduction Management" />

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
                                    Structure Selection
                                </CardTitle>
                            </CardHeader>
                            <CardBody>
                                <Row className="g-3 align-items-end">
                                    <Col md={4}>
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
                                    <Col md={6}>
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
                                        <Button
                                            variant="outline-secondary"
                                            className="w-100"
                                            onClick={() => {
                                                setCompanyFilter('');
                                                setSelectedStructure(null);
                                                resetSelections();
                                            }}
                                            disabled={!companyFilter && !selectedStructure}
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" className="me-1" />
                                            Clear
                                        </Button>
                                    </Col>
                                </Row>

                                {selectedStructure && (
                                    <div className="mt-3 p-3 bg-light rounded">
                                        <div className="d-flex align-items-center gap-3">
                                            <div className="avatar-md bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                <IconifyIcon icon="solar:hierarchy-square-broken" className="text-primary fs-24" />
                                            </div>
                                            <div>
                                                <h6 className="mb-1">{selectedStructure.structure_name}</h6>
                                                <p className="text-muted mb-0">
                                                    {selectedStructure.company_name} • {allowances.length} Allowances • {deductions.length} Deductions
                                                </p>
                                            </div>
                                        </div>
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
                                                    {uiPermissions.canUpdate && (
                                                        <>
                                                            <Button
                                                                variant="outline-primary"
                                                                size="sm"
                                                                onClick={() => {
                                                                    setBulkAllowanceData({ allowance_ids: allowances.map(a => a.id) });
                                                                    setShowBulkAllowanceModal(true);
                                                                }}
                                                            >
                                                                <IconifyIcon icon="solar:settings-broken" className="me-1" />
                                                                Bulk Manage
                                                            </Button>
                                                            <Button
                                                                variant="success"
                                                                size="sm"
                                                                onClick={() => setShowAddAllowanceModal(true)}
                                                                disabled={availableAllowances.length === 0}
                                                            >
                                                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                                Add Allowance
                                                            </Button>
                                                        </>
                                                    )}
                                                </>
                                            ) : (
                                                <>
                                                    {uiPermissions.canUpdate && (
                                                        <>
                                                            <Button
                                                                variant="outline-primary"
                                                                size="sm"
                                                                onClick={() => {
                                                                    setBulkDeductionData({ deduction_ids: deductions.map(d => d.id) });
                                                                    setShowBulkDeductionModal(true);
                                                                }}
                                                            >
                                                                <IconifyIcon icon="solar:settings-broken" className="me-1" />
                                                                Bulk Manage
                                                            </Button>
                                                            <Button
                                                                variant="warning"
                                                                size="sm"
                                                                onClick={() => setShowAddDeductionModal(true)}
                                                                disabled={availableDeductions.length === 0}
                                                            >
                                                                <IconifyIcon icon="solar:minus-circle-broken" className="me-1" />
                                                                Add Deduction
                                                            </Button>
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
                                                        This salary structure doesn't have any allowances configured yet.
                                                    </p>
                                                    {uiPermissions.canUpdate && availableAllowances.length > 0 && (
                                                        <Button
                                                            variant="success"
                                                            onClick={() => setShowAddAllowanceModal(true)}
                                                        >
                                                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                                                            Add First Allowance
                                                        </Button>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="table-responsive">
                                                    <table className="table align-middle text-nowrap table-hover mb-0">
                                                        <thead className="bg-light-subtle">
                                                            <tr>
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
                                                                <th>Allowance</th>
                                                                <th>Type</th>
                                                                <th>Default Amount</th>
                                                                <th>Taxable</th>
                                                                <th>Mandatory</th>
                                                                <th style={{ width: '100px' }}>Actions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {allowances.map((allowance) => (
                                                                <tr key={allowance.id}>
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
                                                                    <td>
                                                                        <div className="d-flex align-items-center gap-2">
                                                                            <div className="avatar-sm bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                                <IconifyIcon icon="solar:add-circle-broken" className="text-success fs-16" />
                                                                            </div>
                                                                            <div>
                                                                                <span className="text-dark fw-medium fs-15">
                                                                                    {allowance.allowance_name}
                                                                                </span>
                                                                                <small className="text-muted d-block">
                                                                                    Code: {allowance.allowance_code}
                                                                                </small>
                                                                            </div>
                                                                        </div>
                                                                    </td>
                                                                    <td>{getCalculationTypeBadge(allowance.calculation_type)}</td>
                                                                    <td>
                                                                        <span className="fw-medium">
                                                                            {allowance.calculation_type === 'PERCENTAGE'
                                                                                ? `${allowance.default_amount}%`
                                                                                : `₹${formatCurrency(allowance.default_amount)}`
                                                                            }
                                                                        </span>
                                                                    </td>
                                                                    <td>
                                                                        {allowance.is_taxable ? (
                                                                            <Badge bg="warning" className="fs-11">Yes</Badge>
                                                                        ) : (
                                                                            <Badge bg="success" className="fs-11">No</Badge>
                                                                        )}
                                                                    </td>
                                                                    <td>
                                                                        {allowance.is_mandatory ? (
                                                                            <Badge bg="danger" className="fs-11">Yes</Badge>
                                                                        ) : (
                                                                            <Badge bg="secondary" className="fs-11">No</Badge>
                                                                        )}
                                                                    </td>
                                                                    <td>
                                                                        {uiPermissions.canUpdate && (
                                                                            <Button
                                                                                variant="soft-danger"
                                                                                size="sm"
                                                                                title="Remove Allowance"
                                                                                onClick={() => handleRemoveItem('allowance', allowance.id, allowance.allowance_name)}
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
                                                                            </Button>
                                                                        )}
                                                                    </td>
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
                                                        This salary structure doesn't have any deductions configured yet.
                                                    </p>
                                                    {uiPermissions.canUpdate && availableDeductions.length > 0 && (
                                                        <Button
                                                            variant="warning"
                                                            onClick={() => setShowAddDeductionModal(true)}
                                                        >
                                                            <IconifyIcon icon="solar:minus-circle-broken" className="me-1" />
                                                            Add First Deduction
                                                        </Button>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="table-responsive">
                                                    <table className="table align-middle text-nowrap table-hover mb-0">
                                                        <thead className="bg-light-subtle">
                                                            <tr>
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
                                                                <th>Deduction</th>
                                                                <th>Category</th>
                                                                <th>Type</th>
                                                                <th>Default Amount</th>
                                                                <th>Mandatory</th>
                                                                <th style={{ width: '100px' }}>Actions</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {deductions.map((deduction) => (
                                                                <tr key={deduction.id}>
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
                                                                    <td>
                                                                        <div className="d-flex align-items-center gap-2">
                                                                            <div className="avatar-sm bg-warning bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                                                                <IconifyIcon icon="solar:minus-circle-broken" className="text-warning fs-16" />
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
                                                                    <td>{getCategoryBadge(deduction.category)}</td>
                                                                    <td>{getCalculationTypeBadge(deduction.calculation_type)}</td>
                                                                    <td>
                                                                        <span className="fw-medium">
                                                                            {deduction.calculation_type === 'PERCENTAGE'
                                                                                ? `${deduction.default_amount}%`
                                                                                : `₹${formatCurrency(deduction.default_amount)}`
                                                                            }
                                                                        </span>
                                                                    </td>
                                                                    <td>
                                                                        {deduction.is_mandatory ? (
                                                                            <Badge bg="danger" className="fs-11">Yes</Badge>
                                                                        ) : (
                                                                            <Badge bg="secondary" className="fs-11">No</Badge>
                                                                        )}
                                                                    </td>
                                                                    <td>
                                                                        {uiPermissions.canUpdate && (
                                                                            <Button
                                                                                variant="soft-danger"
                                                                                size="sm"
                                                                                title="Remove Deduction"
                                                                                onClick={() => handleRemoveItem('deduction', deduction.id, deduction.deduction_name)}
                                                                            >
                                                                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-16" />
                                                                            </Button>
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                        </Tab.Pane>
                                    </Tab.Content>
                                </CardBody>
                            </Card>
                        </Col>
                    </Row>
                ) : (
                    <Row>
                        <Col xl={12}>
                            <Card>
                                <CardBody className="text-center py-5">
                                    <IconifyIcon icon="solar:hierarchy-square-broken" className="fs-48 text-muted mb-3" />
                                    <h5 className="text-muted">Select a Salary Structure</h5>