'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Form, Table, Card, Badge, Nav } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import { employeeDeductionApi } from '../utils/employeeDeductionApi';

const BulkCreateEmployeeDeductionModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    deductionTypeOptions = [],
    submitting = false,
}) => {
    // Mode: 'batch' (multi-employee with shared deduction type) or 'custom' (multi-row table)
    const [activeTab, setActiveTab] = useState('batch');

    // Shared / batch mode state
    const [batchForm, setBatchForm] = useState({
        deduction_type: '',
        effective_from: new Date().toISOString().split('T')[0],
        amount: '',
    });
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);

    // Custom line items mode state: array of rows
    const [customRows, setCustomRows] = useState([
        {
            id: 'row-1',
            employee: '',
            deduction_type: '',
            effective_from: new Date().toISOString().split('T')[0],
            amount: '',
        },
    ]);

    const [validated, setValidated] = useState(false);
    const [employeeOptions, setEmployeeOptions] = useState([]);
    const [employeesLoading, setEmployeesLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [employeesHasMore, setEmployeesHasMore] = useState(false);
    const [employeesPage, setEmployeesPage] = useState(1);
    const [employeesSearchTerm, setEmployeesSearchTerm] = useState('');
    const [localDeductionOptions, setLocalDeductionOptions] = useState([]);

    // Fetch employees with pagination and optional search query
    const fetchEmployeesData = useCallback(async (companyId, page = 1, search = '', append = false) => {
        if (!companyId) {
            setEmployeeOptions([]);
            setEmployeesHasMore(false);
            return;
        }

        if (append) {
            setLoadingMore(true);
        } else {
            setEmployeesLoading(true);
        }

        try {
            const params = {
                employee: 'true',
                company_id: companyId,
                employees_page: page,
            };
            if (search) {
                params.search = search;
                params.employee_search = search;
            }

            const res = await employeeDeductionApi.getUtils(params);
            const employeeData = res?.employees;
            const rawList = employeeData?.results || (Array.isArray(employeeData) ? employeeData : []);
            const hasNext = Boolean(employeeData?.next);

            setEmployeesHasMore(hasNext);
            setEmployeesPage(page);

            const newOpts = rawList.map((emp) => {
                const name = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                    .filter(Boolean)
                    .join(' ');
                const meta = [emp.employee_designation__title, emp.employee_department__name]
                    .filter(Boolean)
                    .join(' • ');
                return {
                    id: emp.employee_id,
                    value: emp.employee_id,
                    name: `${name} (${emp.employee_id})`,
                    subtitle: meta,
                    label: `${name} (${emp.employee_id})${meta ? ' — ' + meta : ''}`,
                    badgeText: emp.employee_id,
                    raw: emp,
                };
            });

            setEmployeeOptions((prev) => {
                if (!append) return newOpts;
                const existingIds = new Set(prev.map((e) => String(e.id)));
                const filteredNew = newOpts.filter((e) => !existingIds.has(String(e.id)));
                return [...prev, ...filteredNew];
            });
        } catch (err) {
            console.error('[BulkCreateEmployeeDeductionModal] Failed to load employees:', err);
            if (!append) setEmployeeOptions([]);
        } finally {
            setEmployeesLoading(false);
            setLoadingMore(false);
        }
    }, []);

    const handleLoadMoreEmployees = () => {
        if (loadingMore || !employeesHasMore || !preselectedCompany) return;
        const nextPage = employeesPage + 1;
        fetchEmployeesData(preselectedCompany, nextPage, employeesSearchTerm, true);
    };

    const handleEmployeeSearchChange = (searchTerm) => {
        setEmployeesSearchTerm(searchTerm);
        setEmployeesPage(1);
        if (preselectedCompany) {
            fetchEmployeesData(preselectedCompany, 1, searchTerm, false);
        }
    };

    // Load deduction types for company
    const loadDeductionTypes = useCallback(async (companyId) => {
        if (!companyId) {
            setLocalDeductionOptions([]);
            return;
        }
        try {
            const res = await employeeDeductionApi.getUtils({
                deduction_type: 'true',
                company_id: companyId,
            });
            const rawList =
                res?.deduction_type?.results ||
                (Array.isArray(res?.deduction_type) ? res.deduction_type : []);
            const opts = rawList.map((item) => ({
                value: String(item.id),
                label: `${item.deduction_name} (${item.deduction_code})`,
            }));
            setLocalDeductionOptions(opts);
        } catch (err) {
            console.error('[BulkCreateEmployeeDeductionModal] Failed to load deduction types:', err);
        }
    }, []);

    const effectiveDeductionOptions = useMemo(() => {
        if (deductionTypeOptions?.length) return deductionTypeOptions;
        return localDeductionOptions;
    }, [deductionTypeOptions, localDeductionOptions]);

    useEffect(() => {
        if (show) {
            setValidated(false);
            setBatchForm({
                deduction_type: '',
                effective_from: new Date().toISOString().split('T')[0],
                amount: '',
            });
            setSelectedEmployeeIds([]);
            setEmployeesSearchTerm('');
            setEmployeesPage(1);
            setCustomRows([
                {
                    id: 'row-1',
                    employee: '',
                    deduction_type: '',
                    effective_from: new Date().toISOString().split('T')[0],
                    amount: '',
                },
            ]);

            if (preselectedCompany) {
                fetchEmployeesData(preselectedCompany, 1, '', false);
                if (!deductionTypeOptions?.length) {
                    loadDeductionTypes(preselectedCompany);
                }
            } else {
                setEmployeeOptions([]);
                setEmployeesHasMore(false);
            }
        }
    }, [show, preselectedCompany, deductionTypeOptions, fetchEmployeesData, loadDeductionTypes]);

    // Batch form change
    const handleBatchChange = (field, val) => {
        setBatchForm((prev) => ({ ...prev, [field]: val }));
    };

    // Custom rows handlers
    const handleAddRow = () => {
        setCustomRows((prev) => [
            ...prev,
            {
                id: `row-${Date.now()}-${Math.random()}`,
                employee: '',
                deduction_type: batchForm.deduction_type || '',
                effective_from: batchForm.effective_from || new Date().toISOString().split('T')[0],
                amount: batchForm.amount || '',
            },
        ]);
    };

    const handleRemoveRow = (rowId) => {
        if (customRows.length <= 1) return;
        setCustomRows((prev) => prev.filter((r) => r.id !== rowId));
    };

    const handleRowChange = (rowId, field, val) => {
        setCustomRows((prev) =>
            prev.map((r) => (r.id === rowId ? { ...r, [field]: val } : r))
        );
    };

    // Employee checkbox selection handlers
    const handleToggleEmployee = (employeeId) => {
        setSelectedEmployeeIds((prev) => {
            const idStr = String(employeeId);
            if (prev.some((id) => String(id) === idStr)) {
                return prev.filter((id) => String(id) !== idStr);
            }
            return [...prev, employeeId];
        });
    };

    const handleSelectAllEmployees = (ids, select) => {
        if (select) {
            setSelectedEmployeeIds((prev) => {
                const existingSet = new Set(prev.map(String));
                const newItems = ids.filter((id) => !existingSet.has(String(id)));
                return [...prev, ...newItems];
            });
        } else {
            const removeSet = new Set(ids.map(String));
            setSelectedEmployeeIds((prev) => prev.filter((id) => !removeSet.has(String(id))));
        }
    };

    // Prepare payload
    const payloadDeductions = useMemo(() => {
        if (activeTab === 'batch') {
            if (
                !batchForm.deduction_type ||
                !batchForm.amount ||
                !batchForm.effective_from ||
                !selectedEmployeeIds.length
            ) {
                return [];
            }
            return selectedEmployeeIds.map((empId) => ({
                employee: empId,
                deduction_type: Number(batchForm.deduction_type),
                effective_from: batchForm.effective_from,
                amount: Number(batchForm.amount),
            }));
        } else {
            return customRows
                .filter(
                    (r) =>
                        r.employee &&
                        r.deduction_type &&
                        r.amount &&
                        Number(r.amount) > 0 &&
                        r.effective_from
                )
                .map((r) => ({
                    employee: r.employee,
                    deduction_type: Number(r.deduction_type),
                    effective_from: r.effective_from,
                    amount: Number(r.amount),
                }));
        }
    }, [activeTab, batchForm, selectedEmployeeIds, customRows]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setValidated(true);

        if (!payloadDeductions.length) {
            return;
        }

        const payload = {
            deductions: payloadDeductions,
        };

        onSubmit(payload);
    };

    const isSubmitDisabled = !payloadDeductions.length || submitting;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Bulk Assign Employee Deductions"
            size="xl"
            onSubmit={handleSubmit}
            submitLabel={`Bulk Assign (${payloadDeductions.length} Deductions)`}
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <div className="d-flex flex-column gap-3">
                {/* 1. Preselected Company Info */}
                <Row className="g-2 align-items-center">
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={preselectedCompany}
                            valueKey="id"
                            labelKey="name"
                            disabled
                            placeholder="Target Company"
                        />
                    </Col>
                </Row>

                {/* 2. Mode Selector Navigation Tabs */}
                <Nav variant="pills" className="bg-light p-1 rounded border">
                    <Nav.Item className="flex-fill text-center">
                        <Nav.Link
                            active={activeTab === 'batch'}
                            onClick={() => setActiveTab('batch')}
                            className="cursor-pointer py-1 fs-13 fw-semibold"
                        >
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-1 fs-16" />
                            Multi-Employee Batch Mode
                        </Nav.Link>
                    </Nav.Item>
                    <Nav.Item className="flex-fill text-center">
                        <Nav.Link
                            active={activeTab === 'custom'}
                            onClick={() => setActiveTab('custom')}
                            className="cursor-pointer py-1 fs-13 fw-semibold"
                        >
                            <IconifyIcon icon="solar:list-check-broken" className="me-1 fs-16" />
                            Custom Line Items Mode
                        </Nav.Link>
                    </Nav.Item>
                </Nav>

                {/* 3. Batch Mode View */}
                {activeTab === 'batch' && (
                    <Row className="g-3">
                        <Col lg={5} md={12}>
                            <Card className="border shadow-none h-100">
                                <Card.Header className="bg-light py-2 px-3 border-bottom">
                                    <h6 className="mb-0 fs-13 fw-bold text-dark">
                                        1. Shared Deduction Parameters
                                    </h6>
                                </Card.Header>
                                <Card.Body className="p-3">
                                    <div className="d-flex flex-column gap-3">
                                        <UniversalSearchableDropdown
                                            label="Deduction Type"
                                            required
                                            options={effectiveDeductionOptions}
                                            value={batchForm.deduction_type}
                                            onChange={(e) => handleBatchChange('deduction_type', e.target.value)}
                                            placeholder="Select deduction type"
                                            isInvalid={validated && !batchForm.deduction_type}
                                            feedback="Deduction type is required."
                                        />

                                        <Form.Group controlId="batch-deduction-amount">
                                            <Form.Label className="fs-13 fw-semibold">
                                                Amount <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                placeholder="0.00"
                                                value={batchForm.amount}
                                                onChange={(e) => handleBatchChange('amount', e.target.value)}
                                                isInvalid={validated && (!batchForm.amount || Number(batchForm.amount) <= 0)}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                Valid deduction amount is required.
                                            </Form.Control.Feedback>
                                        </Form.Group>

                                        <Form.Group controlId="batch-deduction-effective-from">
                                            <Form.Label className="fs-13 fw-semibold">
                                                Effective From <span className="text-danger">*</span>
                                            </Form.Label>
                                            <Form.Control
                                                type="date"
                                                value={batchForm.effective_from}
                                                onChange={(e) => handleBatchChange('effective_from', e.target.value)}
                                                isInvalid={validated && !batchForm.effective_from}
                                            />
                                            <Form.Control.Feedback type="invalid">
                                                Effective start date is required.
                                            </Form.Control.Feedback>
                                        </Form.Group>
                                    </div>
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col lg={7} md={12}>
                            <Card className="border shadow-none h-100">
                                <Card.Header className="bg-light py-2 px-3 border-bottom d-flex justify-content-between align-items-center">
                                    <h6 className="mb-0 fs-13 fw-bold text-dark">
                                        2. Select Beneficiary Employees
                                    </h6>
                                    <Badge bg="primary" className="font-monospace">
                                        {selectedEmployeeIds.length} Selected
                                    </Badge>
                                </Card.Header>
                                <Card.Body className="p-2">
                                    <SearchableCheckboxList
                                        items={employeeOptions}
                                        selectedIds={selectedEmployeeIds}
                                        onToggle={handleToggleEmployee}
                                        onSelectAll={handleSelectAllEmployees}
                                        onSearchChange={handleEmployeeSearchChange}
                                        hasMore={employeesHasMore}
                                        onLoadMore={handleLoadMoreEmployees}
                                        loadMoreLoading={loadingMore}
                                        loading={employeesLoading}
                                        placeholder="Search active employees by name, ID, department..."
                                        searchPlaceholder="Search active employees by name, ID, department..."
                                        maxHeight="320px"
                                        dropdown={false}
                                        showIdBadge={true}
                                        disabled={employeesLoading || !preselectedCompany}
                                        emptyText={
                                            !preselectedCompany
                                                ? 'Select a company first to load active employees.'
                                                : employeesLoading
                                                ? 'Loading employees...'
                                                : 'No active employees found.'
                                        }
                                    />
                                    {validated && !selectedEmployeeIds.length && (
                                        <div className="text-danger fs-12 mt-1 px-1">
                                            Please select at least one employee.
                                        </div>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                )}

                {/* 4. Custom Line Items Table View */}
                {activeTab === 'custom' && (
                    <Card className="border shadow-none">
                        <Card.Header className="bg-light py-2 px-3 border-bottom d-flex justify-content-between align-items-center">
                            <h6 className="mb-0 fs-13 fw-bold text-dark">
                                Individual Employee Deduction Entries
                            </h6>
                            <Badge bg="secondary" className="font-monospace">
                                {customRows.length} Row{customRows.length === 1 ? '' : 's'}
                            </Badge>
                        </Card.Header>
                        <Card.Body className="p-2">
                            <div className="table-responsive" style={{ maxHeight: '380px' }}>
                                <Table bordered hover size="sm" className="align-middle mb-0">
                                    <thead className="table-light sticky-top">
                                        <tr className="fs-12">
                                            <th style={{ width: '40px' }} className="text-center">#</th>
                                            <th style={{ minWidth: '220px' }}>Employee</th>
                                            <th style={{ minWidth: '180px' }}>Deduction Type</th>
                                            <th style={{ width: '150px' }}>Effective From</th>
                                            <th style={{ width: '130px' }}>Amount</th>
                                            <th style={{ width: '50px' }} className="text-center">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {customRows.map((row, idx) => (
                                            <tr key={row.id}>
                                                <td className="text-center text-muted fs-12 font-monospace">
                                                    {idx + 1}
                                                </td>
                                                <td>
                                                    <UniversalSearchableDropdown
                                                        options={employeeOptions}
                                                        value={row.employee}
                                                        onChange={(e) => handleRowChange(row.id, 'employee', e.target.value)}
                                                        placeholder="Select employee"
                                                        size="sm"
                                                        isInvalid={validated && !row.employee}
                                                    />
                                                </td>
                                                <td>
                                                    <UniversalSearchableDropdown
                                                        options={effectiveDeductionOptions}
                                                        value={row.deduction_type}
                                                        onChange={(e) => handleRowChange(row.id, 'deduction_type', e.target.value)}
                                                        placeholder="Select type"
                                                        size="sm"
                                                        isInvalid={validated && !row.deduction_type}
                                                    />
                                                </td>
                                                <td>
                                                    <Form.Control
                                                        type="date"
                                                        size="sm"
                                                        value={row.effective_from}
                                                        onChange={(e) => handleRowChange(row.id, 'effective_from', e.target.value)}
                                                        isInvalid={validated && !row.effective_from}
                                                    />
                                                </td>
                                                <td>
                                                    <Form.Control
                                                        type="number"
                                                        size="sm"
                                                        step="0.01"
                                                        min="0"
                                                        placeholder="0.00"
                                                        value={row.amount}
                                                        onChange={(e) => handleRowChange(row.id, 'amount', e.target.value)}
                                                        isInvalid={validated && (!row.amount || Number(row.amount) <= 0)}
                                                    />
                                                </td>
                                                <td className="text-center">
                                                    <AppButton
                                                        variant="ghost-danger"
                                                        size="sm"
                                                        className="p-1"
                                                        onClick={() => handleRemoveRow(row.id)}
                                                        disabled={customRows.length <= 1}
                                                    >
                                                        <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                                                    </AppButton>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>

                            <div className="d-flex justify-content-between align-items-center mt-2">
                                <AppButton
                                    variant="soft-secondary"
                                    size="sm"
                                    onClick={handleAddRow}
                                    icon="solar:add-circle-broken"
                                >
                                    Add Another Row
                                </AppButton>
                                <span className="text-muted fs-12 font-monospace">
                                    Total Valid Entries: <strong>{payloadDeductions.length}</strong>
                                </span>
                            </div>
                        </Card.Body>
                    </Card>
                )}

                {/* 5. Summary Info Banner */}
                {payloadDeductions.length > 0 && (
                    <div className="alert alert-info py-2 px-3 fs-13 mb-0 d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:info-circle-broken" className="fs-18 text-info" />
                            <span>
                                Ready to assign <strong>{payloadDeductions.length}</strong> employee deduction record{payloadDeductions.length === 1 ? '' : 's'}.
                            </span>
                        </div>
                        <span className="fw-semibold font-monospace">
                            Total Value: {formatCurrency(payloadDeductions.reduce((sum, d) => sum + (Number(d.amount) || 0), 0))}
                        </span>
                    </div>
                )}
            </div>
        </AppModal>
    );
};

export default BulkCreateEmployeeDeductionModal;
