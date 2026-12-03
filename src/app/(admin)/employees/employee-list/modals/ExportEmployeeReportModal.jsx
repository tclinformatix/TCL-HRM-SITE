'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { Row, Col, Form, Dropdown, Button, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import CustomColumnPicker from './CustomColumnPicker';
import { employeeApi } from '../utils/employeeApi';
import { downloadBlobResponse } from '@/utils/downloadBlob';
import { showToast } from '@/utils/toast';
import { guideAnchor } from '@/guidance/anchor';

const CUSTOM_REPORT_TYPE = 'employee_custom';

const ExportEmployeeReportModal = ({
    show,
    onHide,
    guideId,
    selectedCompany = '',
    companies = [],
    uiPermissions = {},
}) => {
    const searchParams = useSearchParams();

    // Permission checks
    const canExportPdf = uiPermissions?.canExport || uiPermissions?.export || false;
    const canExportExcel = uiPermissions?.canExportExcel || uiPermissions?.excel_export || uiPermissions?.excelExport || false;
    const showExport = canExportPdf || canExportExcel;

    // Form state
    const [reportType, setReportType] = useState('employee_summary');
    const [selectedLocations, setSelectedLocations] = useState([]);
    const [selectedDepartments, setSelectedDepartments] = useState([]);
    const [selectedStatuses, setSelectedStatuses] = useState([]);
    const [hiringStartDate, setHiringStartDate] = useState('');
    const [hiringEndDate, setHiringEndDate] = useState('');
    const [customColumns, setCustomColumns] = useState([]);

    // Options from utils
    const [reportTypeOptions, setReportTypeOptions] = useState([]);
    const [customColumnOptions, setCustomColumnOptions] = useState({ groups: [], fixed_columns: [], max_columns: 10 });
    const [locations, setLocations] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [statuses, setStatuses] = useState([]);

    // Loading state
    const [loadingUtils, setLoadingUtils] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Reset and fetch utils data when modal opens
    const fetchModalUtils = useCallback(async () => {
        if (!selectedCompany) return;
        setLoadingUtils(true);

        try {
            const [reportTypesRes, locationsRes, departmentsRes, staticRes] = await Promise.allSettled([
                employeeApi.getUtils({ export_type: 'true', company_id: selectedCompany }),
                employeeApi.getUtils({ location: 'true', company_id: selectedCompany }),
                employeeApi.getUtils({ department: 'true', company_id: selectedCompany }),
                employeeApi.getUtils({ static: 'true' }),
            ]);

            // 1. Report Types
            if (reportTypesRes.status === 'fulfilled' && reportTypesRes.value?.export_report_types) {
                const typesObj = reportTypesRes.value.export_report_types;
                const opts = Object.entries(typesObj).map(([value, label]) => ({
                    value,
                    label,
                }));
                setReportTypeOptions(opts);
                if (opts.length > 0 && !opts.some((o) => o.value === 'employee_summary')) {
                    setReportType(opts[0].value);
                } else {
                    setReportType('employee_summary');
                }
                if (reportTypesRes.value.export_custom_columns) {
                    setCustomColumnOptions(reportTypesRes.value.export_custom_columns);
                }
            }

            // 2. Locations
            if (locationsRes.status === 'fulfilled' && locationsRes.value) {
                const locData = locationsRes.value.locations?.results || locationsRes.value.locations || locationsRes.value.results || [];
                const locList = Array.isArray(locData) ? locData : [];
                setLocations(locList.map((loc) => ({
                    id: String(loc.id),
                    name: loc.name || 'Unnamed Location',
                    subtitle: loc.location_code || '',
                })));
            }

            // 3. Departments
            if (departmentsRes.status === 'fulfilled' && departmentsRes.value) {
                const deptData = departmentsRes.value.departments?.results || departmentsRes.value.departments || departmentsRes.value.results || [];
                const deptList = Array.isArray(deptData) ? deptData : [];
                setDepartments(deptList.map((dept) => ({
                    id: String(dept.id),
                    name: dept.name || 'Unnamed Department',
                    subtitle: dept.department_code || '',
                })));
            }

            // 4. Statuses (Static)
            let statusList = [
                { id: 'Active', name: 'Active' },
                { id: 'Inactive', name: 'Inactive' },
                { id: 'On Leave', name: 'On Leave' },
                { id: 'Resigned', name: 'Resigned' },
                { id: 'Terminated', name: 'Terminated' },
                { id: 'Retired', name: 'Retired' },
            ];
            if (staticRes.status === 'fulfilled' && staticRes.value) {
                const statusData = staticRes.value.status || staticRes.value.statuses || staticRes.value.status_choices;
                if (Array.isArray(statusData) && statusData.length > 0) {
                    statusList = statusData.map((item) => {
                        if (typeof item === 'object' && item !== null) {
                            return {
                                id: String(item.id || item.value || item.name),
                                name: item.name || item.label || String(item.id || item.value),
                            };
                        }
                        return { id: String(item), name: String(item) };
                    });
                } else if (typeof statusData === 'object' && statusData !== null && Object.keys(statusData).length > 0) {
                    statusList = Object.entries(statusData).map(([val, name]) => ({
                        id: String(val),
                        name: String(name),
                    }));
                }
            }
            setStatuses(statusList);
        } catch (err) {
            console.error('Error fetching export report modal utils:', err);
            showToast('Failed to load export options. Please try again.', 'danger');
        } finally {
            setLoadingUtils(false);
        }
    }, [selectedCompany]);

    useEffect(() => {
        if (show) {
            // Autofill from URL search params
            const locParam = searchParams.get('location_id') || searchParams.get('location') || '';
            const deptParam = searchParams.get('department_id') || searchParams.get('department') || '';
            const statusParam = searchParams.get('status') || '';
            const startParam = searchParams.get('hiring_start_date') || searchParams.get('start_date') || '';
            const endParam = searchParams.get('hiring_end_date') || searchParams.get('end_date') || '';

            const parseIds = (param) => {
                if (!param) return [];
                return param.split(',').map((s) => s.trim()).filter(Boolean);
            };

            setSelectedLocations(parseIds(locParam));
            setSelectedDepartments(parseIds(deptParam));
            setSelectedStatuses(parseIds(statusParam));
            setHiringStartDate(startParam);
            setHiringEndDate(endParam);
            setCustomColumns([]);
            fetchModalUtils();
        }
    }, [show, searchParams, fetchModalUtils]);

    const handleExport = async (format) => {
        if (!selectedCompany) {
            showToast('Please select a company first.', 'warning');
            return;
        }

        if (!reportType) {
            showToast('Please select a report type.', 'warning');
            return;
        }

        const isCustom = reportType === CUSTOM_REPORT_TYPE;
        if (isCustom && customColumns.length === 0) {
            showToast('Please select at least one column for the custom report.', 'warning');
            return;
        }

        setSubmitting(true);

        try {
            const params = {
                company_id: selectedCompany,
                report_type: reportType,
                export_format: format,
            };

            if (isCustom) {
                params.columns = customColumns.join(',');
            }

            if (selectedLocations.length > 0) {
                params.location_ids = selectedLocations.join(',');
            }
            if (selectedDepartments.length > 0) {
                params.department_ids = selectedDepartments.join(',');
            }
            if (selectedStatuses.length > 0) {
                params.statuses = selectedStatuses.join(',');
            }
            if (hiringStartDate) {
                params.hiring_start_date = hiringStartDate;
            }
            if (hiringEndDate) {
                params.hiring_end_date = hiringEndDate;
            }

            const response = await employeeApi.exportReport(params);

            const timestamp = new Date().toISOString().split('T')[0];
            const fallbackExt = format === 'excel' ? 'xlsx' : 'pdf';
            const fallbackName = `${reportType}_${timestamp}.${fallbackExt}`;

            await downloadBlobResponse(response, fallbackName);
            showToast(`Report exported successfully as ${format.toUpperCase()}`, 'success');
        } catch (err) {
            console.error('Export report error:', err);
            const msg = err?.message || 'Failed to export report.';
            showToast(msg, 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    // Helper to toggle checkbox list IDs
    const handleToggle = (setter) => (id) => {
        setter((prev) => {
            const idStr = String(id);
            return prev.includes(idStr) ? prev.filter((x) => x !== idStr) : [...prev, idStr];
        });
    };

    // Helper to select all / deselect all
    const handleSelectAll = (setter) => (ids, select) => {
        if (select) {
            setter(ids.map(String));
        } else {
            setter([]);
        }
    };

    const companyObj = companies.find(
        (c) => c && c.id && String(c.id) === String(selectedCompany)
    );
    const companyName = companyObj?.name || 'Selected Company';

    // Footer export dropdown matching attendance record modals & Photo 3
    const exportDropdown = showExport && (
        <Dropdown className="custom-export-dropdown">
            <Dropdown.Toggle
                as={Button}
                variant="primary"
                size="sm"
                className="arrow-none d-inline-flex align-items-center gap-1 px-3"
                style={{ minHeight: '34px' }}
                disabled={submitting || loadingUtils}
                {...guideAnchor('employee.export.export-button')}
            >
                {submitting ? (
                    <Spinner animation="border" size="sm" className="me-1" />
                ) : (
                    <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-16" />
                )}
                <span>{submitting ? 'Exporting...' : 'Export'}</span>
                {!submitting && <IconifyIcon icon="solar:alt-arrow-down-linear" className="fs-14 ms-1" />}
            </Dropdown.Toggle>
            <Dropdown.Menu align="end">
                {canExportPdf && (
                    <Dropdown.Item onClick={() => handleExport('pdf')} disabled={submitting}>
                        <IconifyIcon icon="solar:document-bold" className="me-2 text-danger fs-16 align-middle" />
                        Export PDF
                    </Dropdown.Item>
                )}
                {canExportPdf && canExportExcel && <Dropdown.Divider className="my-1" />}
                {canExportExcel && (
                    <Dropdown.Item onClick={() => handleExport('excel')} disabled={submitting}>
                        <IconifyIcon icon="solar:document-bold" className="me-2 text-success fs-16 align-middle" />
                        Export Excel
                    </Dropdown.Item>
                )}
            </Dropdown.Menu>
        </Dropdown>
    );

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <span className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:document-text-broken" className="fs-20 text-primary" />
                    <span>Export Employee Report</span>
                </span>
            }
            size="lg"
            centered={true}
            showSubmit={false}
            cancelLabel="Close"
            extraRight={exportDropdown}
            submitting={submitting}
            guideId={guideId}
        >
            {/* Header info banner */}
            <div className="text-center mb-3">
                <div
                    className="d-inline-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary rounded-circle mb-2"
                    style={{ width: '48px', height: '48px' }}
                >
                    <IconifyIcon icon="solar:file-download-bold-duotone" className="fs-28" />
                </div>
                <h5 className="fw-semibold mb-1">Employee Export Report</h5>
                <p className="text-muted fs-13 mb-0">
                    Generate and download employee report for <strong>{companyName}</strong>
                </p>
            </div>

            {loadingUtils ? (
                <div className="text-center py-4 text-muted fs-13">
                    <Spinner animation="border" size="sm" className="me-2" />
                    Loading report configurations and filter options...
                </div>
            ) : (
                <Row className="g-3">
                    {/* Report Type */}
                    <Col xs={12} {...guideAnchor('employee.export.field.report_type')}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13 mb-1">
                                Report Type <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={reportTypeOptions}
                                value={reportType}
                                onChange={(e) => setReportType(e.target.value)}
                                placeholder="Select Report Type"
                                name="report_type"
                                valueKey="value"
                                labelKey="label"
                                showIcon={false}
                                isClearable={false}
                                required
                            />
                        </Form.Group>
                    </Col>

                    {/* Custom report column picker */}
                    {reportType === CUSTOM_REPORT_TYPE && (
                        <Col xs={12}>
                            <CustomColumnPicker
                                groups={customColumnOptions.groups}
                                fixedColumns={customColumnOptions.fixed_columns}
                                maxColumns={customColumnOptions.max_columns}
                                selected={customColumns}
                                onChange={setCustomColumns}
                            />
                        </Col>
                    )}

                    {/* Locations */}
                    <Col xs={12} md={6} {...guideAnchor('employee.export.field.locations')}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13 mb-1">
                                Locations <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <SearchableCheckboxList
                                items={locations}
                                selectedIds={selectedLocations}
                                onToggle={handleToggle(setSelectedLocations)}
                                onSelectAll={handleSelectAll(setSelectedLocations)}
                                placeholder="Search locations..."
                                maxHeight="200px"
                                showIdBadge={false}
                                emptyText="No locations found"
                            />
                            <Form.Text className="text-muted fs-11 mt-1 d-block">
                                {selectedLocations.length === 0
                                    ? 'All locations included by default'
                                    : `${selectedLocations.length} location(s) selected`}
                            </Form.Text>
                        </Form.Group>
                    </Col>

                    {/* Departments */}
                    <Col xs={12} md={6} {...guideAnchor('employee.export.field.departments')}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13 mb-1">
                                Departments <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <SearchableCheckboxList
                                items={departments}
                                selectedIds={selectedDepartments}
                                onToggle={handleToggle(setSelectedDepartments)}
                                onSelectAll={handleSelectAll(setSelectedDepartments)}
                                placeholder="Search departments..."
                                maxHeight="200px"
                                showIdBadge={false}
                                emptyText="No departments found"
                            />
                            <Form.Text className="text-muted fs-11 mt-1 d-block">
                                {selectedDepartments.length === 0
                                    ? 'All departments included by default'
                                    : `${selectedDepartments.length} department(s) selected`}
                            </Form.Text>
                        </Form.Group>
                    </Col>

                    {/* Statuses (Static with frontend search) */}
                    <Col xs={12} {...guideAnchor('employee.export.field.statuses')}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13 mb-1">
                                Statuses <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <SearchableCheckboxList
                                items={statuses}
                                selectedIds={selectedStatuses}
                                onToggle={handleToggle(setSelectedStatuses)}
                                onSelectAll={handleSelectAll(setSelectedStatuses)}
                                placeholder="Search statuses (e.g. Active, Inactive, Retired)..."
                                maxHeight="160px"
                                showIdBadge={false}
                                emptyText="No statuses found"
                            />
                            <Form.Text className="text-muted fs-11 mt-1 d-block">
                                {selectedStatuses.length === 0
                                    ? 'All employee statuses included by default'
                                    : `${selectedStatuses.length} status(es) selected`}
                            </Form.Text>
                        </Form.Group>
                    </Col>

                    {/* Hiring Start Date & End Date */}
                    <Col xs={12} md={6} {...guideAnchor('employee.export.field.hiring_start')}>
                        <UniversalDatePicker
                            label="Hiring Start Date"
                            value={hiringStartDate}
                            onChange={(e) => setHiringStartDate(e.target.value)}
                            max={hiringEndDate || undefined}
                            placeholder="Select start date"
                        />
                    </Col>

                    <Col xs={12} md={6} {...guideAnchor('employee.export.field.hiring_end')}>
                        <UniversalDatePicker
                            label="Hiring End Date"
                            value={hiringEndDate}
                            onChange={(e) => setHiringEndDate(e.target.value)}
                            min={hiringStartDate || undefined}
                            placeholder="Select end date"
                        />
                    </Col>

                    {/* Export Details info note */}
                    <Col xs={12}>
                        <div
                            className="rounded-3 p-3 bg-body-tertiary border fs-12"
                            style={{
                                backgroundColor: 'var(--bs-tertiary-bg, rgba(var(--bs-primary-rgb), 0.04))',
                                borderColor: 'var(--bs-border-color)',
                            }}
                        >
                            <div className="d-flex align-items-start gap-2.5">
                                <IconifyIcon icon="solar:info-circle-broken" className="text-primary fs-18 mt-0.5 flex-shrink-0" />
                                <div>
                                    <div className="fw-semibold text-body mb-1">Export Details:</div>
                                    <div className="text-muted fs-12 lh-sm">
                                        The exported file will contain employee records filtered by the configured criteria. If no locations, departments, or statuses are selected, all matching records will be exported.
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Col>
                </Row>
            )}
        </AppModal>
    );
};

export default ExportEmployeeReportModal;
