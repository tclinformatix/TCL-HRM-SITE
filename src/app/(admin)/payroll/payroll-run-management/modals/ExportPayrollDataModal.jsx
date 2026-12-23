'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Form, Row, Col, Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { payrollRunApi } from '../utils/payrollRunApi';
import { showToast } from '@/utils/toast';
import { usePayrollGroups } from '@/components/payroll/groups/PayrollGroupFilter';
import { designationOptions, selectedEmployeeIds as pickSelectedEmployees } from '../utils/exportEmployeeSelection';

export const ExportPayrollDataModal = ({
    show,
    onHide,
    initialData,
    exportFormat = 'pdf', // 'pdf' or 'excel'
}) => {
    const [exportType, setExportType] = useState('basic_export');
    const [systemGenerated, setSystemGenerated] = useState(false);
    const [includeZeroTaxEmployees, setIncludeZeroTaxEmployees] = useState(false);
    const [exportLocations, setExportLocations] = useState([]);
    const [runEmployees, setRunEmployees] = useState([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    // Designations unticked by the user. Tracking exclusions keeps every designation ticked
    // by default, including those of a location ticked later.
    const [excludedDesignations, setExcludedDesignations] = useState([]);
    // Payment statuses to list: 'paid' and/or 'unpaid' (partly paid counts as unpaid,
    // as in the export's Is Paid column). Both by default.
    const [paymentStatuses, setPaymentStatuses] = useState(['paid', 'unpaid']);
    // Payroll groups picked by the user; none picked = all employees.
    const [selectedGroups, setSelectedGroups] = useState([]);
    // The user's own ticks/unticks in the Employees list ({ id: bool }), applied over the
    // designation and group filters. Cleared whenever those filters change.
    const [employeeOverrides, setEmployeeOverrides] = useState({});
    const [comparePayrollRuns, setComparePayrollRuns] = useState([]);
    const [selectedCompareRuns, setSelectedCompareRuns] = useState([]);
    const [loadingCompareRuns, setLoadingCompareRuns] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState('');
    // Payroll Report over several locations: asked after Export whether to print one table
    // per location ('location') or every selected employee in one table ('none').
    const [showLayoutChoice, setShowLayoutChoice] = useState(false);
    const [layoutChoice, setLayoutChoice] = useState('location');

    useEffect(() => {
        if (show) {
            // Reset to defaults on open
            setExportType('basic_export');
            setSystemGenerated(false);
            setIncludeZeroTaxEmployees(false);
            setExportLocations([]);
            setExcludedDesignations([]);
            setPaymentStatuses(['paid', 'unpaid']);
            setSelectedGroups([]);
            setEmployeeOverrides({});
            setComparePayrollRuns([]);
            setSelectedCompareRuns([]);
            setError('');
            setShowLayoutChoice(false);
            setLayoutChoice('location');
        }
    }, [show]);

    useEffect(() => {
        if (show && exportType === 'compare_payroll' && initialData) {
            const companyId = initialData.company_id || initialData.company;
            if (companyId) {
                setLoadingCompareRuns(true);
                payrollRunApi.fetchCompareRuns(companyId)
                    .then(data => {
                        const runs = (data?.payroll_run?.results || []).map(run => ({
                            id: run.id,
                            run_name: run.run_name,
                            pay_period_name: run.pay_period__period_name,
                            company_name: initialData?.company_name
                        }));
                        setComparePayrollRuns(runs);
                    })
                    .catch(err => {
                        console.error('Failed to fetch comparison payroll runs:', err);
                        showToast('Failed to load payroll runs for comparison', 'danger');
                    })
                    .finally(() => {
                        setLoadingCompareRuns(false);
                    });
            }
        }
    }, [show, exportType, initialData]);

    useEffect(() => {
        if (!show || exportType !== 'basic_export' || !initialData?.id) return;
        setLoadingEmployees(true);
        payrollRunApi.fetchPayrollEmployees(initialData.id)
            .then(data => {
                setRunEmployees(Object.entries(data || {}).map(([employeeId, emp]) => ({
                    id: employeeId,
                    name: emp.employee_full_name || employeeId,
                    subtitle: [employeeId, emp.employee_designation, emp.location_name].filter(Boolean).join(' • '),
                    designation: emp.employee_designation || null,
                    location_id: emp.location_id != null ? emp.location_id.toString() : null,
                    is_paid: !!emp.is_paid,
                })));
            })
            .catch(err => {
                console.error('Failed to fetch payroll run employees:', err);
                showToast('Failed to load employees for this payroll run', 'danger');
            })
            .finally(() => setLoadingEmployees(false));
    }, [show, exportType, initialData?.id]);

    // Everyone in the ticked locations. The export narrows to the ticked employees against
    // this list, so anyone the payment filter hides is left out of the file too.
    const allLocationEmployees = useMemo(
        () => runEmployees.filter(emp => exportLocations.includes(emp.location_id)),
        [runEmployees, exportLocations]
    );

    // Those of them the payment filter keeps: the ones listed and ticked below.
    const locationEmployees = useMemo(
        () => allLocationEmployees.filter(emp => paymentStatuses.includes(emp.is_paid ? 'paid' : 'unpaid')),
        [allLocationEmployees, paymentStatuses]
    );

    const togglePaymentStatus = (value) => {
        setPaymentStatuses(prev => prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]);
        setEmployeeOverrides({});
    };

    const companyId = initialData?.company_id || initialData?.company;
    const payrollGroups = usePayrollGroups(show ? companyId : null);

    const designations = useMemo(() => designationOptions(locationEmployees), [locationEmployees]);
    const selectedDesignationIds = useMemo(() => {
        const excluded = new Set(excludedDesignations);
        return designations.filter(d => !excluded.has(d.id)).map(d => d.id);
    }, [designations, excludedDesignations]);

    const selectedEmployeeIds = useMemo(() => pickSelectedEmployees({
        employees: locationEmployees,
        excludedDesignations,
        groups: payrollGroups,
        selectedGroups,
        overrides: employeeOverrides,
    }), [locationEmployees, excludedDesignations, payrollGroups, selectedGroups, employeeOverrides]);

    // A filter change re-decides who is ticked, so earlier manual ticks no longer apply.
    const changeDesignations = (updater) => {
        setExcludedDesignations(updater);
        setEmployeeOverrides({});
    };
    const changeGroups = (ids) => {
        setSelectedGroups(ids);
        setEmployeeOverrides({});
    };

    const groupOptions = useMemo(() => payrollGroups.map(g => ({
        value: String(g.id),
        label: `${g.name} (${(g.employee_ids || []).length})`,
    })), [payrollGroups]);
    const handleGroupChange = (e) => changeGroups((e.target.value || []).map(String));

    const getAvailableExportLocations = () => {
        const allLocations = initialData?.locations || [];
        return allLocations.filter(location => 
            !exportLocations.includes(location.id.toString())
        );
    };

    const handleSelectAll = () => {
        const allLocationIds = (initialData?.locations || []).map(loc => loc.id.toString());
        setExportLocations(allLocationIds);
    };

    const handleDeselectAll = () => {
        setExportLocations([]);
    };

    const handleExport = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (!initialData) return;

        // With one location the two layouts are the same, so only ask when there are several.
        if (exportType === 'basic_export' && exportLocations.length > 1) {
            setLayoutChoice('location');
            setShowLayoutChoice(true);
            return;
        }
        runExport();
    };

    const runExport = async (groupBy = 'location') => {
        if (!initialData) return;

        setExporting(true);
        setError('');

        try {
            const companyId = initialData.company_id || initialData.company;
            const payrollRunId = initialData.id;

            let response;
            if (exportType === 'compare_payroll') {
                if (selectedCompareRuns.length === 0) {
                    showToast('Please select payroll runs to compare', 'warning');
                    setExporting(false);
                    return;
                }
                response = await payrollRunApi.exportCompareRuns(
                    payrollRunId,
                    selectedCompareRuns,
                    exportFormat,
                    systemGenerated
                );
            } else {
                if (exportType === 'basic_export' && exportLocations.length === 0) {
                    showToast('Please select at least one location', 'warning');
                    setExporting(false);
                    return;
                }

                if (exportType === 'basic_export' && allLocationEmployees.length > 0 && selectedEmployeeIds.length === 0) {
                    showToast('Please select at least one employee', 'warning');
                    setExporting(false);
                    return;
                }

                const params = {
                    company: companyId,
                    payroll_run: payrollRunId,
                    system_generated: systemGenerated
                };

                if (exportType === 'basic_export' || exportType === 'location_reports' || exportType === 'tax_report') {
                    if (exportLocations.length > 0) {
                        params.locations = exportLocations.join(',');
                    }
                }

                // Only when some are unticked; send the shorter list to keep the URL short
                if (exportType === 'basic_export' && selectedEmployeeIds.length < allLocationEmployees.length) {
                    const selected = new Set(selectedEmployeeIds);
                    const unselectedIds = allLocationEmployees.filter(emp => !selected.has(emp.id)).map(emp => emp.id);
                    if (selectedEmployeeIds.length <= unselectedIds.length) {
                        params.employee_ids = selectedEmployeeIds.join(',');
                    } else {
                        params.exclude_employee_ids = unselectedIds.join(',');
                    }
                }

                if (exportType === 'basic_export' && groupBy === 'none') {
                    params.group_by = 'none';
                }

                if (exportType === 'tax_report') {
                    params.include_zero_tax = includeZeroTaxEmployees;
                    params.export_format = exportFormat;
                } else {
                    params.type = exportFormat;
                }

                response = await payrollRunApi.exportReport(exportType, params);
            }

            if (response.ok) {
                const contentType = response.headers.get('content-type');

                if (contentType && contentType.includes('application/json')) {
                    const data = await response.json();
                    const jsonBlob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                    const downloadUrl = window.URL.createObjectURL(jsonBlob);
                    const a = document.createElement('a');
                    a.href = downloadUrl;

                    const contentDisposition = response.headers.get('content-disposition');
                    let filename = `${exportType}_${initialData.run_name}_${new Date().toISOString().split('T')[0]}.json`;
                    if (contentDisposition) {
                        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                        if (filenameMatch && filenameMatch[1]) {
                            filename = filenameMatch[1].replace(/['"]/g, '');
                        }
                    }

                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    window.URL.revokeObjectURL(downloadUrl);
                    document.body.removeChild(a);
                } else {
                    const blob = await response.blob();
                    const downloadUrl = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = downloadUrl;

                    const contentDisposition = response.headers.get('content-disposition');
                    let filename = `${exportType}_${initialData.run_name}_${new Date().toISOString().split('T')[0]}.${exportFormat === 'excel' ? 'xlsx' : 'pdf'}`;
                    if (contentDisposition) {
                        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
                        if (filenameMatch && filenameMatch[1]) {
                            filename = filenameMatch[1].replace(/['"]/g, '');
                        }
                    }

                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    window.URL.revokeObjectURL(downloadUrl);
                    document.body.removeChild(a);
                }

                showToast('Export completed successfully', 'success');
                setShowLayoutChoice(false);
                onHide();
            } else {
                const errorData = await response.json().catch(() => ({}));
                const msg = errorData.error || errorData.detail || errorData.message || 'Export failed';
                setError(msg);
                showToast(msg, 'danger');
            }
        } catch (err) {
            console.error('Export error:', err);
            setError(err.message || 'Network error occurred during export.');
            showToast(err.message || 'Network error occurred during export.', 'danger');
        } finally {
            setExporting(false);
        }
    };

    const isSubmitDisabled = exporting ||
        (exportType === 'basic_export' && exportLocations.length === 0) ||
        (exportType === 'basic_export' && (loadingEmployees || (allLocationEmployees.length > 0 && selectedEmployeeIds.length === 0))) ||
        (exportType === 'compare_payroll' && selectedCompareRuns.length === 0);

    return (
        <>
        {/* Hidden, not closed, while the layout question is open: its picks stay, and
            Cancel there brings it back. */}
        <AppModal
            show={show && !showLayoutChoice}
            onHide={onHide}
            title={
                <span className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:download-broken" />
                    <span>Export Payroll Data</span>
                </span>
            }
            size="lg"
            centered={true}
            onSubmit={handleExport}
            submitLabel={exportFormat === 'excel' ? 'Export Excel' : 'Export PDF'}
            submitting={exporting}
            submitDisabled={isSubmitDisabled}
        >
            <div className="mb-3">
                <div className="text-muted fs-13 mb-1">
                    <strong>Payroll Run:</strong> {initialData?.run_name}
                </div>
                <div className="text-muted fs-13">
                    <strong>Company:</strong> {initialData?.company_name}
                </div>
            </div>

            {error && (
                <div className="alert alert-danger py-2 px-3 fs-13 mb-3" role="alert">
                    {error}
                </div>
            )}

            <Row className="g-3">
                {/* Use System Generated Records */}
                <Col md={12}>
                    <Form.Group className="mb-1">
                        <Form.Check
                            type="checkbox"
                            id="use-system-generated"
                            label="Use System Generated Records"
                            checked={systemGenerated}
                            onChange={(e) => setSystemGenerated(e.target.checked)}
                            className="fw-semibold text-dark"
                        />
                        <Form.Text className="text-muted d-block ms-4 mt-0">
                            Check this to export system-generated payroll records instead of regular records
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* Export Type */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold text-dark mb-1">Export Type <span className="text-danger">*</span></Form.Label>
                        <UniversalSearchableDropdown
                            options={[
                                { value: 'basic_export', label: 'Payroll Report' },
                                { value: 'main_report', label: 'Disbursement Report' },
                                { value: 'location_reports', label: 'Location-wise Reports' },
                                { value: 'tax_report', label: 'Tax Reports by Location' },
                                { value: 'compare_payroll', label: 'Compare Payroll Runs' }
                            ]}
                            value={exportType}
                            onChange={(e) => setExportType(e.target.value || 'basic_export')}
                            placeholder="Select Export Type"
                            name="export_type"
                            valueKey="value"
                            labelKey="label"
                            showIcon={false}
                            isClearable={false}
                            required
                        />
                        <Form.Text className="text-muted">
                            {exportType === 'basic_export' && "Export payroll records with salary details"}
                            {exportType === 'main_report' && "Comprehensive report with employee breakdown and summary totals"}
                            {exportType === 'location_reports' && "Location-wise payroll summary for the company"}
                            {exportType === 'tax_report' && "Tax deduction reports grouped by location and payroll run"}
                            {exportType === 'compare_payroll' && "Compare this payroll run with other payroll runs"}
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* Compare Payroll Run fields */}
                {exportType === 'compare_payroll' && (
                    <>
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark mb-1">Base Payroll Run (Selected)</Form.Label>
                                <div className="p-2 bg-light rounded border">
                                    <div className="d-flex align-items-center justify-content-between">
                                        <div className="d-flex align-items-center">
                                            <div className="avatar-sm bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center me-3" style={{ width: '36px', height: '36px' }}>
                                                <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-18" />
                                            </div>
                                            <div>
                                                <div className="fw-medium text-dark fs-13">{initialData?.run_name}</div>
                                                <small className="text-muted fs-11">
                                                    {initialData?.pay_period_name} • {initialData?.company_name}
                                                </small>
                                            </div>
                                        </div>
                                        <Badge bg="primary" className="px-2 py-1 fs-10">
                                            Base Run
                                        </Badge>
                                    </div>
                                </div>
                                <Form.Text className="text-muted">
                                    This payroll run will be used as the base for comparison
                                </Form.Text>
                            </Form.Group>
                        </Col>

                        <Col md={12}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark mb-1">Select Payroll Runs to Compare <span className="text-danger">*</span></Form.Label>
                                {loadingCompareRuns ? (
                                    <div className="py-2 text-muted fs-13">
                                        <IconifyIcon icon="eos-icons:loading" className="me-2" />
                                        Loading available payroll runs...
                                    </div>
                                ) : (
                                    <SearchableCheckboxList
                                        items={comparePayrollRuns
                                            .filter(run => run.id !== initialData?.id)
                                            .map(run => ({
                                                id: run.id.toString(),
                                                name: run.run_name,
                                                subtitle: `${run.pay_period_name || 'N/A'} - ${run.company_name || 'N/A'}`
                                            }))
                                        }
                                        selectedIds={selectedCompareRuns.map(String)}
                                        onToggle={(id) => {
                                            setSelectedCompareRuns(prev => {
                                                const idStr = id.toString();
                                                if (prev.includes(idStr)) {
                                                    return prev.filter(x => x !== idStr);
                                                } else {
                                                    return [...prev, idStr];
                                                }
                                            });
                                        }}
                                        onSelectAll={(ids, select) => {
                                            if (select) {
                                                setSelectedCompareRuns(ids);
                                            } else {
                                                setSelectedCompareRuns([]);
                                            }
                                        }}
                                        placeholder="Search and select payroll runs to compare..."
                                        maxHeight="200px"
                                        showIdBadge={false}
                                    />
                                )}
                                <Form.Text className="text-muted">
                                    Search and select payroll runs to compare with <strong>{initialData?.run_name}</strong>
                                    {selectedCompareRuns.length > 0 && (
                                        <span className="text-success ms-2">
                                            • {selectedCompareRuns.length} run{selectedCompareRuns.length > 1 ? 's' : ''} selected
                                        </span>
                                    )}
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    </>
                )}

                {/* Include Zero Tax checkbox for Tax Report */}
                {exportType === 'tax_report' && (
                    <Col md={12}>
                        <Form.Group className="mb-1">
                            <Form.Check
                                type="checkbox"
                                id="include-zero-tax"
                                label="Include Zero Tax Employees"
                                checked={includeZeroTaxEmployees}
                                onChange={(e) => setIncludeZeroTaxEmployees(e.target.checked)}
                                className="fw-semibold text-dark"
                            />
                            <Form.Text className="text-muted d-block ms-4 mt-0">
                                Check this to include employees with zero tax
                            </Form.Text>
                        </Form.Group>
                    </Col>
                )}

                {/* Locations Selection Dropdown */}
                {(exportType === 'basic_export' || exportType === 'location_reports' || exportType === 'tax_report') && (
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark mb-1">
                                Locations {exportType === 'basic_export' ? <span className="text-danger">*</span> : '(Optional)'}
                            </Form.Label>

                            <SearchableCheckboxList
                                items={(initialData?.locations || []).map(loc => ({
                                    id: loc.id.toString(),
                                    name: loc.name
                                }))}
                                selectedIds={exportLocations.map(String)}
                                onToggle={(id) => {
                                    setExportLocations(prev => {
                                        const idStr = id.toString();
                                        if (prev.includes(idStr)) {
                                            return prev.filter(x => x !== idStr);
                                        } else {
                                            return [...prev, idStr];
                                        }
                                    });
                                }}
                                onSelectAll={(ids, select) => {
                                    if (select) {
                                        setExportLocations(ids);
                                    } else {
                                        setExportLocations([]);
                                    }
                                }}
                                placeholder="Search locations..."
                                maxHeight="200px"
                                showIdBadge={false}
                            />

                            <Form.Text className="text-muted d-block mt-1">
                                {exportType === 'basic_export' ?
                                    (exportLocations.length === 0 ? "Select locations to export data for" : `${exportLocations.length} location(s) selected`) :
                                    (exportLocations.length === 0 ? "Leave empty to include all locations" : `${exportLocations.length} location(s) selected`)
                                }
                            </Form.Text>
                        </Form.Group>
                    </Col>
                )}

                {/* Payment status: lists only paid and/or unpaid employees */}
                {exportType === 'basic_export' && (
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark mb-1">Payment Status</Form.Label>
                            <div>
                                {[
                                    { value: 'paid', label: 'Paid' },
                                    { value: 'unpaid', label: 'Unpaid' },
                                ].map(option => (
                                    <Form.Check
                                        key={option.value}
                                        inline
                                        type="checkbox"
                                        id={`export-payment-${option.value}`}
                                        label={option.label}
                                        checked={paymentStatuses.includes(option.value)}
                                        onChange={() => togglePaymentStatus(option.value)}
                                    />
                                ))}
                            </div>
                            <Form.Text className="text-muted d-block mt-1">
                                {paymentStatuses.length === 0
                                    ? "Tick Paid, Unpaid or both"
                                    : "Partly paid employees count as unpaid."}
                            </Form.Text>
                        </Form.Group>
                    </Col>
                )}

                {/* Designations of the selected locations' employees */}
                {exportType === 'basic_export' && (
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark mb-1">Designations</Form.Label>

                            {loadingEmployees ? (
                                <div className="py-2 text-muted fs-13">
                                    <IconifyIcon icon="eos-icons:loading" className="me-2" />
                                    Loading designations...
                                </div>
                            ) : (
                                <SearchableCheckboxList
                                    items={designations}
                                    selectedIds={selectedDesignationIds}
                                    onToggle={(id) => {
                                        const idStr = id.toString();
                                        changeDesignations(prev => prev.includes(idStr)
                                            ? prev.filter(x => x !== idStr)
                                            : [...prev, idStr]);
                                    }}
                                    onSelectAll={(ids, select) => {
                                        const idSet = new Set(ids.map(String));
                                        changeDesignations(prev => select
                                            ? prev.filter(x => !idSet.has(x))
                                            : [...new Set([...prev, ...idSet])]);
                                    }}
                                    placeholder="Search designations..."
                                    maxHeight="200px"
                                    showIdBadge={false}
                                    disabled={exportLocations.length === 0}
                                    emptyText="No designations in the selected locations"
                                />
                            )}

                            <Form.Text className="text-muted d-block mt-1">
                                {exportLocations.length === 0
                                    ? "Select locations first"
                                    : `${selectedDesignationIds.length} of ${designations.length} designation(s) selected`}
                            </Form.Text>
                        </Form.Group>
                    </Col>
                )}

                {/* Payroll groups: pre-tick only their members; shown when the company has any */}
                {exportType === 'basic_export' && payrollGroups.length > 0 && (
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark mb-1">Payroll Groups</Form.Label>
                            <UniversalSearchableDropdown
                                name="export_payroll_groups"
                                isMulti
                                options={groupOptions}
                                value={selectedGroups}
                                onChange={handleGroupChange}
                                placeholder="Select groups (optional)"
                                valueKey="value"
                                labelKey="label"
                                showIcon={false}
                                disabled={exportLocations.length === 0}
                            />
                            <Form.Text className="text-muted d-block mt-1">
                                {selectedGroups.length === 0
                                    ? "All employees are selected. Pick groups to select only their members."
                                    : "Members of the selected groups are ticked; tick others below to add them."}
                            </Form.Text>
                        </Form.Group>
                    </Col>
                )}

                {/* Employees of the selected locations */}
                {exportType === 'basic_export' && (
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark mb-1">
                                Employees <span className="text-danger">*</span>
                            </Form.Label>

                            {loadingEmployees ? (
                                <div className="py-2 text-muted fs-13">
                                    <IconifyIcon icon="eos-icons:loading" className="me-2" />
                                    Loading employees...
                                </div>
                            ) : (
                                <SearchableCheckboxList
                                    items={locationEmployees}
                                    selectedIds={selectedEmployeeIds}
                                    onToggle={(id) => {
                                        const idStr = id.toString();
                                        const ticked = selectedEmployeeIds.includes(idStr);
                                        setEmployeeOverrides(prev => ({ ...prev, [idStr]: !ticked }));
                                    }}
                                    onSelectAll={(ids, select) => {
                                        setEmployeeOverrides(prev => {
                                            const next = { ...prev };
                                            ids.forEach(id => { next[String(id)] = select; });
                                            return next;
                                        });
                                    }}
                                    placeholder="Search employees..."
                                    maxHeight="200px"
                                    showIdBadge={false}
                                    disabled={exportLocations.length === 0}
                                    emptyText={allLocationEmployees.length > 0 ? "No employees match the payment status" : "No employees in the selected locations"}
                                />
                            )}

                            <Form.Text className="text-muted d-block mt-1">
                                {exportLocations.length === 0
                                    ? "Select locations first"
                                    : `${selectedEmployeeIds.length} of ${locationEmployees.length} employee(s) selected`}
                            </Form.Text>
                        </Form.Group>
                    </Col>
                )}
            </Row>
        </AppModal>

        <AppModal
            show={showLayoutChoice}
            onHide={() => { if (!exporting) setShowLayoutChoice(false); }}
            title={
                <span className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:widget-broken" />
                    <span>Employee Table Layout</span>
                </span>
            }
            centered={true}
            onSubmit={() => runExport(layoutChoice)}
            submitLabel={exportFormat === 'excel' ? 'Export Excel' : 'Export PDF'}
            submitting={exporting}
            submitDisabled={exporting}
        >
            <p className="text-muted fs-13 mb-3">
                The summary comes first either way. How should the selected employees be laid out after it?
            </p>
            {[
                {
                    value: 'location',
                    label: 'Separate tables by location',
                    help: exportFormat === 'excel'
                        ? 'One sheet per location, each with its own totals.'
                        : 'One table per location, each on its own page with its own totals.',
                },
                {
                    value: 'none',
                    label: 'All employees in one table',
                    help: `Every selected employee in a single table titled ${initialData?.company_name || 'with the company name'}, with a Location column.`,
                },
            ].map(option => (
                <Form.Check
                    key={option.value}
                    type="radio"
                    id={`export-layout-${option.value}`}
                    name="export-layout"
                    className="mb-2"
                    checked={layoutChoice === option.value}
                    onChange={() => setLayoutChoice(option.value)}
                    disabled={exporting}
                    label={
                        <span>
                            <span className="fw-semibold text-dark d-block">{option.label}</span>
                            <span className="text-muted fs-12">{option.help}</span>
                        </span>
                    }
                />
            ))}
        </AppModal>
        </>
    );
};
