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
import { employeeBenefitApi } from '../utils/employeeBenefitApi';

const BulkCreateEmployeeBenefitModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    allowanceTypeOptions = [],
    submitting = false,
}) => {
    // Mode: 'batch' (multi-employee) or 'custom' (multi-row table)
    const [activeTab, setActiveTab] = useState('batch');

    // Shared / batch mode state
    const [batchForm, setBatchForm] = useState({
        allowance_type: '',
        effective_from: new Date().toISOString().split('T')[0],
        amount: '',
    });
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);

    // Custom line items mode state: array of rows
    const [customRows, setCustomRows] = useState([
        {
            id: 'row-1',
            employee: '',
            allowance_type: '',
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
    const [localAllowanceOptions, setLocalAllowanceOptions] = useState([]);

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

            const res = await employeeBenefitApi.getUtils(params);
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
            console.error('[BulkCreateEmployeeBenefitModal] Failed to load employees:', err);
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

    // Load allowance types for company
    const loadAllowanceTypes = useCallback(async (companyId) => {
        if (!companyId) {
            setLocalAllowanceOptions([]);
            return;
        }
        try {
            const res = await employeeBenefitApi.getUtils({
                allowance_type: 'true',
                company_id: companyId,
            });
            const rawList =
                res?.allowance_type?.results ||
                (Array.isArray(res?.allowance_type) ? res.allowance_type : []);
            const opts = rawList.map((item) => ({
                value: String(item.id),
                label: `${item.allowance_name} (${item.allowance_code})`,
            }));
            setLocalAllowanceOptions(opts);
        } catch (err) {
            console.error('[BulkCreateEmployeeBenefitModal] Failed to load allowance types:', err);
            setLocalAllowanceOptions([]);
        }
    }, []);

    useEffect(() => {
        if (show) {
            setValidated(false);
            setBatchForm({
                allowance_type: '',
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
                    allowance_type: '',
                    effective_from: new Date().toISOString().split('T')[0],
                    amount: '',
                },
            ]);
            if (preselectedCompany) {
                fetchEmployeesData(preselectedCompany, 1, '', false);
                if (!allowanceTypeOptions || allowanceTypeOptions.length === 0) {
                    loadAllowanceTypes(preselectedCompany);
                }
            } else {
                setEmployeeOptions([]);
                setEmployeesHasMore(false);
            }
        }
    }, [show, preselectedCompany, fetchEmployeesData, loadAllowanceTypes, allowanceTypeOptions]);

    const resolvedAllowanceOptions = useMemo(() => {
        return allowanceTypeOptions && allowanceTypeOptions.length > 0
            ? allowanceTypeOptions
            : localAllowanceOptions;
    }, [allowanceTypeOptions, localAllowanceOptions]);

    // Handle Custom Line Items
    const handleAddRow = () => {
        setCustomRows((prev) => [
            ...prev,
            {
                id: `row-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                employee: '',
                allowance_type: batchForm.allowance_type || (prev[prev.length - 1]?.allowance_type || ''),
                effective_from: batchForm.effective_from || (prev[prev.length - 1]?.effective_from || new Date().toISOString().split('T')[0]),
                amount: batchForm.amount || '',
            },
        ]);
    };

    const handleRemoveRow = (id) => {
        setCustomRows((prev) => {
            if (prev.length <= 1) return prev;
            return prev.filter((r) => r.id !== id);
        });
    };

    const handleRowChange = (id, field, value) => {
        setCustomRows((prev) =>
            prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
        );
    };

    // Calculate total count of payload items
    const payloadAllowances = useMemo(() => {
        if (activeTab === 'batch') {
            if (!batchForm.allowance_type || !batchForm.effective_from || !batchForm.amount) {
                return [];
            }
            return selectedEmployeeIds.map((empId) => ({
                employee: empId,
                allowance_type: Number(batchForm.allowance_type),
                effective_from: batchForm.effective_from,
                amount: Number(batchForm.amount),
            }));
        } else {
            return customRows
                .filter((r) => r.employee && r.allowance_type && r.effective_from && Number(r.amount) > 0)
                .map((r) => ({
                    employee: r.employee,
                    allowance_type: Number(r.allowance_type),
                    effective_from: r.effective_from,
                    amount: Number(r.amount),
                }));
        }
    }, [activeTab, batchForm, selectedEmployeeIds, customRows]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setValidated(true);

        if (payloadAllowances.length === 0) {
            return;
        }

        const payload = {
            allowances: payloadAllowances,
        };

        onSubmit(payload);
    };

    const isSubmitDisabled = payloadAllowances.length === 0 || submitting;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Bulk Assign Employee Benefits"
            size="xl"
            onSubmit={handleSubmit}
            submitLabel={`Bulk Create (${payloadAllowances.length})`}
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <div className="d-flex flex-column gap-3">
                {/* 1. Preselected Company Display */}
                {companies.length > 0 && (
                    <CompanyFilter
                        options={companies}
                        value={preselectedCompany}
                        onChange={() => {}}
                        disabled
                        placeholder="Selected Company"
                    />
                )}

                {/* 2. Mode Navigation Tabs */}
                <Nav variant="pills" className="bg-light p-1 rounded-3 nav-justified">
                    <Nav.Item>
                        <Nav.Link
                            active={activeTab === 'batch'}
                            onClick={() => setActiveTab('batch')}
                            className="py-2 cursor-pointer fw-semibold fs-13 d-flex align-items-center justify-content-center gap-2"
                        >
                            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-16" />
                            Multi-Employee Batch Assign
                        </Nav.Link>
                    </Nav.Item>
                    <Nav.Item>
                        <Nav.Link
                            active={activeTab === 'custom'}
                            onClick={() => setActiveTab('custom')}
                            className="py-2 cursor-pointer fw-semibold fs-13 d-flex align-items-center justify-content-center gap-2"
                        >
                            <IconifyIcon icon="solar:list-check-broken" className="fs-16" />
                            Custom Line Items Table
                        </Nav.Link>
                    </Nav.Item>
                </Nav>

                {/* 3. Tab 1 Content: Multi-Employee Batch Assign */}
                {activeTab === 'batch' && (
                    <Card className="border shadow-none mb-0">
                        <Card.Body className="p-3">
                            <Row className="g-3 mb-3">
                                <Col md={4}>
                                    <UniversalSearchableDropdown
                                        label="Benefit / Allowance Type"
                                        required
                                        placeholder="Select benefit..."
                                        options={resolvedAllowanceOptions}
                                        value={batchForm.allowance_type}
                                        onChange={(e) =>
                                            setBatchForm((prev) => ({ ...prev, allowance_type: e.target.value }))
                                        }
                                        showIcon={false}
                                        isInvalid={validated && !batchForm.allowance_type}
                                    />
                                    {validated && !batchForm.allowance_type && (
                                        <div className="text-danger fs-12 mt-1">Benefit type is required.</div>
                                    )}
                                </Col>
                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label className="fw-medium">
                                            Effective From <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={batchForm.effective_from}
                                            onChange={(e) =>
                                                setBatchForm((prev) => ({ ...prev, effective_from: e.target.value }))
                                            }
                                            required
                                            isInvalid={validated && !batchForm.effective_from}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label className="fw-medium">
                                            Amount (BDT) <span className="text-danger">*</span>
                                        </Form.Label>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            placeholder="5000"
                                            value={batchForm.amount}
                                            onChange={(e) =>
                                                setBatchForm((prev) => ({ ...prev, amount: e.target.value }))
                                            }
                                            required
                                            isInvalid={validated && (!batchForm.amount || Number(batchForm.amount) <= 0)}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>

                            <Form.Label className="fw-semibold text-dark fs-13 mb-1">
                                Select Target Employees <span className="text-danger">*</span>
                                {selectedEmployeeIds.length > 0 && (
                                    <Badge bg="primary" className="ms-2">
                                        {selectedEmployeeIds.length} Selected
                                    </Badge>
                                )}
                            </Form.Label>

                            <SearchableCheckboxList
                                items={employeeOptions}
                                selectedIds={selectedEmployeeIds}
                                onToggle={(id) => {
                                    const idStr = String(id);
                                    setSelectedEmployeeIds((prev) =>
                                        prev.some((x) => String(x) === idStr)
                                            ? prev.filter((x) => String(x) !== idStr)
                                            : [...prev, id]
                                    );
                                }}
                                onSelectAll={(ids, selectAll) => {
                                    if (selectAll) {
                                        setSelectedEmployeeIds((prev) => {
                                            const existingSet = new Set(prev.map(String));
                                            const newItems = ids.filter((id) => !existingSet.has(String(id)));
                                            return [...prev, ...newItems];
                                        });
                                    } else {
                                        const removeSet = new Set(ids.map(String));
                                        setSelectedEmployeeIds((prev) => prev.filter((x) => !removeSet.has(String(x))));
                                    }
                                }}
                                onSearchChange={handleEmployeeSearchChange}
                                hasMore={employeesHasMore}
                                onLoadMore={handleLoadMoreEmployees}
                                loadMoreLoading={loadingMore}
                                loading={employeesLoading}
                                placeholder="Search active employees by name, ID, or designation..."
                                searchPlaceholder="Search active employees by name, ID, or designation..."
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
                            {validated && selectedEmployeeIds.length === 0 && (
                                <div className="text-danger fs-12 mt-1">
                                    Please select at least one employee.
                                </div>
                            )}
                        </Card.Body>
                    </Card>
                )}

                {/* 4. Tab 2 Content: Custom Line Items Table */}
                {activeTab === 'custom' && (
                    <Card className="border shadow-none mb-0">
                        <Card.Body className="p-2 p-sm-3">
                            <div className="table-responsive" style={{ maxHeight: '360px' }}>
                                <Table hover size="sm" className="align-middle mb-2">
                                    <thead className="table-light">
                                        <tr>
                                            <th style={{ minWidth: '220px' }}>Employee *</th>
                                            <th style={{ minWidth: '180px' }}>Benefit Type *</th>
                                            <th style={{ width: '150px' }}>Effective From *</th>
                                            <th style={{ width: '130px' }}>Amount *</th>
                                            <th style={{ width: '40px' }} className="text-center"></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {customRows.map((row, idx) => (
                                            <tr key={row.id}>
                                                <td>
                                                    <UniversalSearchableDropdown
                                                        placeholder="Select employee..."
                                                        options={employeeOptions}
                                                        value={row.employee}
                                                        onChange={(e) => handleRowChange(row.id, 'employee', e.target.value)}
                                                        showIcon={false}
                                                        isInvalid={validated && !row.employee}
                                                    />
                                                </td>
                                                <td>
                                                    <UniversalSearchableDropdown
                                                        placeholder="Select benefit..."
                                                        options={resolvedAllowanceOptions}
                                                        value={row.allowance_type}
                                                        onChange={(e) => handleRowChange(row.id, 'allowance_type', e.target.value)}
                                                        showIcon={false}
                                                        isInvalid={validated && !row.allowance_type}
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
                                    Total Valid Entries: <strong>{payloadAllowances.length}</strong>
                                </span>
                            </div>
                        </Card.Body>
                    </Card>
                )}

                {/* 5. Summary Info Banner */}
                {payloadAllowances.length > 0 && (
                    <div className="alert alert-info py-2 px-3 fs-13 mb-0 d-flex justify-content-between align-items-center">
                        <div className="d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:info-circle-broken" className="fs-18 text-info" />
                            <span>
                                Ready to assign <strong>{payloadAllowances.length}</strong> benefits to employees.
                            </span>
                        </div>
                        <span className="fw-semibold font-monospace">
                            Total: {formatCurrency(payloadAllowances.reduce((acc, x) => acc + (Number(x.amount) || 0), 0))}
                        </span>
                    </div>
                )}
            </div>
        </AppModal>
    );
};

export default BulkCreateEmployeeBenefitModal;
