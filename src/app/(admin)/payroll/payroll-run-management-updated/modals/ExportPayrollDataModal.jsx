'use client';

import React, { useState, useEffect } from 'react';
import { Form, Row, Col, Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import SearchablePayrollRunDropdown from '../components/SearchablePayrollRunDropdown';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { payrollRunApi } from '../utils/payrollRunApi';
import { showToast } from '@/utils/toast';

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
    const [comparePayrollRuns, setComparePayrollRuns] = useState([]);
    const [selectedCompareRuns, setSelectedCompareRuns] = useState([]);
    const [loadingCompareRuns, setLoadingCompareRuns] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (show) {
            // Reset to defaults on open
            setExportType('basic_export');
            setSystemGenerated(false);
            setIncludeZeroTaxEmployees(false);
            setExportLocations([]);
            setComparePayrollRuns([]);
            setSelectedCompareRuns([]);
            setError('');
        }
    }, [show]);

    useEffect(() => {
        if (show && exportType === 'compare_payroll' && initialData) {
            const companyId = initialData.company_id || initialData.company;
            if (companyId) {
                setLoadingCompareRuns(true);
                payrollRunApi.fetchCompareRuns(companyId)
                    .then(data => {
                        setComparePayrollRuns(data || []);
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

    const handleExport = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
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
        (exportType === 'compare_payroll' && selectedCompareRuns.length === 0);

    return (
        <AppModal
            show={show}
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
                                    <SearchablePayrollRunDropdown
                                        payrollRuns={comparePayrollRuns}
                                        selectedRuns={selectedCompareRuns}
                                        onSelect={(runId) => {
                                            setSelectedCompareRuns(prev => [...prev, runId]);
                                        }}
                                        onRemove={(runId) => {
                                            setSelectedCompareRuns(prev => prev.filter(id => id !== runId));
                                        }}
                                        placeholder="Search and select payroll runs to compare..."
                                        baseRunId={initialData?.id}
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
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark mb-1">
                                Locations {exportType === 'basic_export' ? <span className="text-danger">*</span> : '(Optional)'}
                            </Form.Label>

                            {initialData && (
                                <div className="d-flex gap-2 mb-2">
                                    <AppButton
                                        variant="outline-primary"
                                        size="xs"
                                        onClick={handleSelectAll}
                                        disabled={getAvailableExportLocations().length === 0}
                                        type="button"
                                    >
                                        <IconifyIcon icon="solar:check-square-broken" className="me-1" />
                                        Select All
                                    </AppButton>
                                    <AppButton
                                        variant="outline-secondary"
                                        size="xs"
                                        onClick={handleDeselectAll}
                                        disabled={exportLocations.length === 0}
                                        type="button"
                                    >
                                        <IconifyIcon icon="solar:square-broken" className="me-1" />
                                        Deselect All
                                    </AppButton>
                                    <div className="ms-auto text-muted small align-self-center">
                                        {exportLocations.length} of {(initialData?.locations || []).length} selected
                                    </div>
                                </div>
                            )}

                            <UniversalSearchableDropdown
                                options={getAvailableExportLocations().map(location => ({
                                    value: location.id.toString(),
                                    label: location.name
                                }))}
                                value={null}
                                onChange={(e) => {
                                    const selectedId = e?.target?.value;
                                    if (selectedId && !exportLocations.includes(selectedId)) {
                                        setExportLocations(prev => [...prev, selectedId]);
                                    }
                                }}
                                placeholder="Select Location to Export"
                                name="export_locations"
                                valueKey="value"
                                labelKey="label"
                                showIcon={false}
                                isClearable={true}
                            />

                            {exportLocations.length > 0 && (
                                <div className="mt-2">
                                    <div className="d-flex flex-wrap gap-2">
                                        {exportLocations.map(locationId => {
                                            const location = (initialData?.locations || []).find(
                                                loc => loc.id.toString() === locationId.toString()
                                            );
                                            return location ? (
                                                <Badge
                                                    key={locationId}
                                                    bg="primary"
                                                    className="d-flex align-items-center gap-1 px-2 py-1"
                                                >
                                                    <span>{location.name}</span>
                                                    <button
                                                        type="button"
                                                        className="btn-close btn-close-white"
                                                        style={{ fontSize: '0.65rem' }}
                                                        onClick={() => {
                                                            setExportLocations(prev => prev.filter(id => id !== locationId));
                                                        }}
                                                        aria-label="Remove location"
                                                    />
                                                </Badge>
                                            ) : null;
                                        })}
                                    </div>
                                </div>
                            )}

                            <Form.Text className="text-muted d-block mt-1">
                                {exportType === 'basic_export' ?
                                    (exportLocations.length === 0 ? "Select locations to export data for" : `${exportLocations.length} location(s) selected`) :
                                    (exportLocations.length === 0 ? "Leave empty to include all locations" : `${exportLocations.length} location(s) selected`)
                                }
                            </Form.Text>
                        </Form.Group>
                    </Col>
                )}
            </Row>
        </AppModal>
    );
};
