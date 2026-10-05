'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import useOpt from '@/hooks/useOpt';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { payrollRunApi } from '../utils/payrollRunApi';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { showToast } from '@/utils/toast';

// The location the run selected an employee by (salary location, else working). Rows from
// the verify endpoints carry it as `payroll_location`; rows already normalised for the
// tables carry it in `working_location`.
const employeeLocationName = (emp) => emp.payroll_location || emp.working_location || '';

// `locationNames` empty means every location.
const matchesEmployeeFilters = (emp, searchTerm, locationNames) => {
    if (locationNames.size > 0 && !locationNames.has(employeeLocationName(emp))) return false;
    const search = searchTerm.trim().toLowerCase();
    if (!search) return true;
    return (
        emp.employee_full_name?.toLowerCase().includes(search) ||
        String(emp.employee_id).toLowerCase().includes(search) ||
        emp.designation?.toLowerCase().includes(search) ||
        emp.department?.toLowerCase().includes(search)
    );
};

const CreatePayrollRunModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    // Refs
    const includedScrollRef = useRef(null);

    // 1. Local Form States
    const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
    const [selectedLocations, setSelectedLocations] = useState([]);
    const [selectedPayPeriod, setSelectedPayPeriod] = useState('');
    const [formData, setFormData] = useState({
        run_name: '',
        notes: '',
    });

    const [verificationResult, setVerificationResult] = useState(null);
    const [verifyLoading, setVerifyLoading] = useState(false);

    // States for manually included employees and table lists
    const [manuallyIncludedEmployees, setManuallyIncludedEmployees] = useState([]);
    const [manuallyExcludedEmployeeIds, setManuallyExcludedEmployeeIds] = useState([]);
    const [excludedEmployees, setExcludedEmployees] = useState([]);
    const [hasMore, setHasMore] = useState(false);
    const [excludedPage, setExcludedPage] = useState(1);
    const [excludedSearch, setExcludedSearch] = useState('');
    const [debouncedExcludedSearch, setDebouncedExcludedSearch] = useState('');
    const [excludedLoading, setExcludedLoading] = useState(false);
    const [loadMoreLoading, setLoadMoreLoading] = useState(false);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
    const [excludedTotalCount, setExcludedTotalCount] = useState(0);
    const [includedLocationFilter, setIncludedLocationFilter] = useState([]);
    const [excludedLocationFilter, setExcludedLocationFilter] = useState([]);

    // Drag-over hover states
    const [isDragOverIncluded, setIsDragOverIncluded] = useState(false);
    const [isDragOverExcluded, setIsDragOverExcluded] = useState(false);

    // Scroll to bottom when an employee is manually included
    useEffect(() => {
        if (manuallyIncludedEmployees.length > 0 && includedScrollRef.current) {
            setTimeout(() => {
                if (includedScrollRef.current) {
                    includedScrollRef.current.scrollTo({
                        top: includedScrollRef.current.scrollHeight,
                        behavior: 'smooth',
                    });
                }
            }, 100);
        }
    }, [manuallyIncludedEmployees.length]);

    // Debounce the excluded search, which goes to the server. The included search does
    // not: that list is fully loaded and filtered locally, see filteredIncludedEmployees.
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedExcludedSearch(excludedSearch);
        }, 400);
        return () => clearTimeout(timer);
    }, [excludedSearch]);

    const handleExcludeEmployee = (emp) => {
        const empId = String(emp.employee_id);
        setManuallyIncludedEmployees((prev) =>
            prev.filter((item) => String(item.employee_id) !== empId)
        );

        const defaultIncluded = verificationResult?.included_employees || [];
        const isDefault = defaultIncluded.some((item) => String(item.employee_id) === empId);
        if (isDefault) {
            setManuallyExcludedEmployeeIds((prev) => {
                if (prev.includes(empId)) return prev;
                return [...prev, empId];
            });
        }
    };

    // 2. Cascading Dropdown States via hook
    const {
        fields,
        handleFilterChange,
        handleClearFilters,
    } = useDependencyDropdowns(
        payrollRunApi.getUtils,
        {
            company: { value: preselectedCompany, queryParamKey: 'company_id' },
            location: {
                dependsOn: 'company',
                apiKey: 'location',
                queryParamKey: 'location_id',
                responseKey: 'locations',
                pageParam: 'locations_page',
                searchParam: 'location_search',
                label: 'Location',
                valueKey: 'id',
                labelKey: 'name',
            },
            pay_period: {
                dependsOn: 'company',
                value: selectedPayPeriod,
                apiKey: 'pay_period',
                queryParamKey: 'pay_period_id',
                responseKey: 'payperiods',
                pageParam: 'payperiods_page',
                searchParam: 'pay_period_search',
                label: 'Pay Period',
                valueKey: 'id',
                labelKey: 'period_name',
            }
        },
        { syncUrl: false }
    );

    const locationField = fields.find((f) => f.queryParamKey === 'location_id');
    const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');

    // 3. Memoized Mappings
    const checkboxItems = useMemo(() => {
        const rawLocations = locationField?.options || [];
        return rawLocations.map((loc) => ({
            id: String(loc.value),
            name: loc.label || '',
            subtitle: '',
        }));
    }, [locationField?.options]);

    const companyOptions = useOpt(companies, 'id', 'name');

    // Only the locations picked for this run can appear in either table.
    const selectedLocationItems = useMemo(() => {
        const selected = new Set(selectedLocations.map(String));
        return checkboxItems.filter((loc) => selected.has(loc.id));
    }, [checkboxItems, selectedLocations]);

    const locationFilterOptions = useMemo(
        () => selectedLocationItems.map((loc) => ({ value: loc.id, label: loc.name })),
        [selectedLocationItems]
    );

    const locationNamesFor = (ids) => {
        const picked = new Set(ids.map(String));
        return new Set(selectedLocationItems.filter((loc) => picked.has(loc.id)).map((loc) => loc.name));
    };
    const includedLocationNames = useMemo(
        () => locationNamesFor(includedLocationFilter),
        [selectedLocationItems, includedLocationFilter]
    );
    const excludedLocationNames = useMemo(
        () => locationNamesFor(excludedLocationFilter),
        [selectedLocationItems, excludedLocationFilter]
    );

    // 4. Modal Open Reset Hook
    useEffect(() => {
        if (show) {
            setIsEmployeeModalOpen(false);
            handleClearFilters();
            setSelectedLocations([]);
            setSelectedPayPeriod('');
            setFormData({
                run_name: '',
                notes: '',
            });
            setVerificationResult(null);
            setVerifyLoading(false);
            setManuallyIncludedEmployees([]);
            setManuallyExcludedEmployeeIds([]);
            setExcludedEmployees([]);
            setExcludedSearch('');
            setExcludedPage(1);
            setEmployeeSearchTerm('');
            setExcludedTotalCount(0);
            setIncludedLocationFilter([]);
            setExcludedLocationFilter([]);
        }
    }, [show]);

    // Reset manually included employees, excluded list when locations or pay period change
    useEffect(() => {
        setManuallyIncludedEmployees([]);
        setManuallyExcludedEmployeeIds([]);
        setExcludedEmployees([]);
        setEmployeeSearchTerm('');
        setExcludedSearch('');
        setVerificationResult(null);
        setExcludedTotalCount(0);
        setIncludedLocationFilter([]);
        setExcludedLocationFilter([]);
    }, [selectedLocations, selectedPayPeriod]);

    // Fetch Excluded Employees
    const fetchExcludedEmployees = async (searchVal = '', pageNum = 1, isLoadMore = false) => {
        const payPeriodId = payPeriodField?.value;
        if (!preselectedCompany || selectedLocations.length === 0 || !payPeriodId) return;

        if (pageNum === 1) {
            setExcludedLoading(true);
        } else {
            setLoadMoreLoading(true);
        }
        try {
            const res = await payrollRunApi.fetchExcluded({
                company_id: preselectedCompany,
                pay_period_id: payPeriodId,
                // Narrowed server-side so the count and "Load More" paging follow the filter.
                location_ids: excludedLocationFilter.length > 0 ? excludedLocationFilter : selectedLocations,
                page: pageNum,
                employee_search: searchVal,
            });
            
            const mappedResults = (res?.results || []).map(emp => ({
                employee_id: String(emp.employee_id),
                employee_full_name: emp.employee_full_name,
                designation: emp.designation || '',
                department: emp.department || '',
                // Shown under "Location": the payroll location the run selected by.
                working_location: emp.payroll_location || emp.working_location || '',
                excluded_reason: emp.excluded_reason || '',
            }));

            if (isLoadMore) {
                setExcludedEmployees(prev => {
                    const existingIds = new Set(prev.map(emp => String(emp.employee_id)));
                    const filteredNew = mappedResults.filter(emp => !existingIds.has(String(emp.employee_id)));
                    return [...prev, ...filteredNew];
                });
            } else {
                setExcludedEmployees(mappedResults);
            }
            setExcludedTotalCount(res?.count || 0);
            setHasMore(!!res?.next);
            setExcludedPage(pageNum);
        } catch (err) {
            console.error('Failed to fetch excluded employees:', err);
            showToast('Failed to load excluded employees.', 'danger');
        } finally {
            setExcludedLoading(false);
            setLoadMoreLoading(false);
        }
    };

    // Auto-fetch Excluded Employees when dependencies change
    useEffect(() => {
        const payPeriodId = payPeriodField?.value;
        if (preselectedCompany && selectedLocations.length > 0 && payPeriodId) {
            fetchExcludedEmployees(debouncedExcludedSearch, 1, false);
        } else {
            setExcludedEmployees([]);
        }
    }, [preselectedCompany, selectedLocations, payPeriodField?.value, debouncedExcludedSearch, excludedLocationFilter]);

    // 5. Verification Auto-Trigger Effect
    // No employee_search here: the result is the run's whole eligible list, and it is what
    // Create Run submits. Narrowing it by the search box dropped everyone not matching the
    // search from the run, and hid hand-excluded employees from the excluded table.
    useEffect(() => {
        const verifyRun = async () => {
            const companyId = preselectedCompany;
            const payPeriodId = payPeriodField?.value;

            if (companyId && selectedLocations.length > 0 && payPeriodId) {
                setVerifyLoading(true);
                try {
                    const res = await payrollRunApi.verify({
                        company_id: companyId,
                        location_ids: selectedLocations,
                        pay_period_id: payPeriodId,
                    });
                    setVerificationResult(res);
                } catch (err) {
                    console.error('Verification failed:', err);
                } finally {
                    setVerifyLoading(false);
                }
            } else {
                setVerificationResult(null);
            }
        };

        verifyRun();
    }, [preselectedCompany, selectedLocations, payPeriodField?.value]);

    // Computed total list of included employees
    const allIncludedEmployees = useMemo(() => {
        const defaultIncluded = verificationResult?.included_employees || [];
        const excludedIdsSet = new Set(manuallyExcludedEmployeeIds.map(String));
        const filteredDefault = defaultIncluded.filter(emp => !excludedIdsSet.has(String(emp.employee_id)));
        // Normalised the same way the excluded table maps its rows: the run selected these
        // people by their payroll location (salary, else working), so that is what the
        // Location column has to show. Spreading the row raw left this table reading
        // `working_location` while the excluded table beside it read the payroll location,
        // so the two disagreed for exactly the transferred employees the rule exists for.
        const defaultMapped = filteredDefault.map(emp => ({
            ...emp,
            working_location: emp.payroll_location || emp.working_location || '',
            isManuallyIncluded: false,
        }));

        const defaultIds = new Set(defaultMapped.map(emp => String(emp.employee_id)));
        const filteredManual = manuallyIncludedEmployees.filter(emp => !defaultIds.has(String(emp.employee_id)));
        const manualMapped = filteredManual.map(emp => ({ ...emp, isManuallyIncluded: true }));

        return [...defaultMapped, ...manualMapped];
    }, [verificationResult?.included_employees, manuallyIncludedEmployees, manuallyExcludedEmployeeIds]);

    // Filtered employees for frontend search on Included Employees
    const filteredIncludedEmployees = useMemo(() => {
        return allIncludedEmployees.filter(emp =>
            matchesEmployeeFilters(emp, employeeSearchTerm, includedLocationNames)
        );
    }, [allIncludedEmployees, employeeSearchTerm, includedLocationNames]);

    // Filtered visible Excluded Employees (hide any employee who is currently manually included)
    const visibleExcludedEmployees = useMemo(() => {
        const defaultIncluded = verificationResult?.included_employees || [];
        const excludedDefaultSet = new Set(manuallyExcludedEmployeeIds.map(String));
        // These were eligible and the operator took them out by hand, so they carry no
        // reason from the server. Saying so beats leaving the column blank next to rows
        // that explain themselves.
        const manuallyExcludedObjects = defaultIncluded
            .filter(emp => excludedDefaultSet.has(String(emp.employee_id)))
            .map(emp => ({ ...emp, excluded_reason: 'Removed from this run by you' }));

        const combined = [...excludedEmployees, ...manuallyExcludedObjects];
        const includedIds = new Set(allIncludedEmployees.map(emp => String(emp.employee_id)));

        const result = [];
        const seenIds = new Set();
        for (const emp of combined) {
            const idStr = String(emp.employee_id);
            if (!includedIds.has(idStr) && !seenIds.has(idStr)) {
                seenIds.add(idStr);
                result.push(emp);
            }
        }

        return result.filter(emp =>
            matchesEmployeeFilters(emp, excludedSearch, excludedLocationNames)
        );
    }, [excludedEmployees, manuallyExcludedEmployeeIds, verificationResult?.included_employees, allIncludedEmployees, excludedSearch, excludedLocationNames]);

    // The server count already honours the search and location filter, so only the local
    // moves (excluded by hand, or pulled across into the included list) that match the
    // same filters adjust it.
    const visibleExcludedCount = useMemo(() => {
        const defaultIncluded = verificationResult?.included_employees || [];
        const defaultIncludedSet = new Set(defaultIncluded.map(emp => String(emp.employee_id)));
        const manuallyExcludedSet = new Set(manuallyExcludedEmployeeIds.map(String));
        const matches = (emp) => matchesEmployeeFilters(emp, excludedSearch, excludedLocationNames);

        const matchingManuallyExcludedCount = defaultIncluded.filter(emp =>
            manuallyExcludedSet.has(String(emp.employee_id)) && matches(emp)
        ).length;

        const matchingManuallyIncludedFromExcludedCount = manuallyIncludedEmployees.filter(emp =>
            !defaultIncludedSet.has(String(emp.employee_id)) && matches(emp)
        ).length;

        return Math.max(0, excludedTotalCount + matchingManuallyExcludedCount - matchingManuallyIncludedFromExcludedCount);
    }, [excludedTotalCount, manuallyExcludedEmployeeIds, manuallyIncludedEmployees, verificationResult?.included_employees, excludedSearch, excludedLocationNames]);

    const renderLocationFilter = (value, onChange) => (
        <div style={{ width: '240px' }}>
            <UniversalSearchableDropdown
                isMulti
                options={locationFilterOptions}
                value={value}
                onChange={(e) => onChange((e.target.value || []).map(String))}
                placeholder="All Locations"
                valueKey="value"
                labelKey="label"
                size="sm"
                truncateLength={18}
            />
        </div>
    );

    const handleInputChange = (field, value) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        const payPeriodId = payPeriodField?.value;
        if (!preselectedCompany || !formData.run_name.trim() || selectedLocations.length === 0 || !payPeriodId) return;

        const employeeIds = allIncludedEmployees.map(emp => emp.employee_id);

        onSubmit({
            company: preselectedCompany,
            location: selectedLocations,
            pay_period: payPeriodId,
            run_name: formData.run_name,
            notes: formData.notes,
            employees: employeeIds,
        });
    };

    // Drag-and-drop helpers
    const includeEmployee = (emp) => {
        const empId = String(emp.employee_id);
        if (manuallyExcludedEmployeeIds.includes(empId)) {
            setManuallyExcludedEmployeeIds(prev => prev.filter(id => id !== empId));
            return;
        }

        setManuallyIncludedEmployees(prev => {
            const exists = prev.some(item => String(item.employee_id) === empId);
            if (exists) return prev;
            return [...prev, {
                employee_id: emp.employee_id,
                employee_full_name: emp.employee_full_name,
                designation: emp.designation,
                department: emp.department,
                working_location: emp.payroll_location || emp.working_location || '',
            }];
        });
    };

    const handleDragStartFromExcluded = (e, employee) => {
        e.dataTransfer.setData('application/json', JSON.stringify({
            source: 'excluded',
            employeeId: employee.employee_id,
            employee: employee
        }));
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragStartFromIncluded = (e, employee) => {
        e.dataTransfer.setData('application/json', JSON.stringify({
            source: 'included',
            employeeId: employee.employee_id,
            employee: employee
        }));
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOverIncluded = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleDragEnterIncluded = (e) => {
        e.preventDefault();
        setIsDragOverIncluded(true);
    };

    const handleDragLeaveIncluded = () => {
        setIsDragOverIncluded(false);
    };

    const handleDropOnIncluded = (e) => {
        e.preventDefault();
        setIsDragOverIncluded(false);
        try {
            const dataStr = e.dataTransfer.getData('application/json');
            if (!dataStr) return;
            const data = JSON.parse(dataStr);
            if (data.source === 'excluded') {
                includeEmployee(data.employee);
            }
        } catch (err) {
            console.error('Drop on included failed:', err);
        }
    };

    const handleDragOverExcluded = (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleDragEnterExcluded = (e) => {
        e.preventDefault();
        setIsDragOverExcluded(true);
    };

    const handleDragLeaveExcluded = () => {
        setIsDragOverExcluded(false);
    };

    const handleDropOnExcluded = (e) => {
        e.preventDefault();
        setIsDragOverExcluded(false);
        try {
            const dataStr = e.dataTransfer.getData('application/json');
            if (!dataStr) return;
            const data = JSON.parse(dataStr);
            if (data.source === 'included') {
                const emp = data.employee;
                handleExcludeEmployee(emp);
            }
        } catch (err) {
            console.error('Drop on excluded failed:', err);
        }
    };

    const isSubmitDisabled = 
        !preselectedCompany || 
        !formData.run_name.trim() || 
        selectedLocations.length === 0 || 
        !payPeriodField?.value || 
        verifyLoading || 
        submitting;

    // Header styling helper
    const tableHeaderStyle = {
        whiteSpace: 'nowrap',
        fontWeight: 600,
        fontSize: '0.78rem',
        letterSpacing: '0.05em',
        color: '#8a929d',
        backgroundColor: 'var(--bs-light)',
        paddingTop: '0.5rem',
        paddingBottom: '0.5rem',
        position: 'sticky',
        top: 0,
        zIndex: 1,
    };

    return (
        <>
            {/* 1. Parent Modal: Create Payroll Run (Compact size) */}
            <AppModal
                show={show && !isEmployeeModalOpen}
                onHide={onHide}
                title="Create Payroll Run"
                size="lg"
                onSubmit={handleSubmit}
                submitLabel="Create Run"
                submitting={submitting}
                submitDisabled={isSubmitDisabled}
            >
                <Row className="g-3">
                    <Col md={6}>
                        <UniversalSearchableDropdown
                            label="Company"
                            options={companyOptions}
                            value={preselectedCompany}
                            onChange={() => {}}
                            disabled={true}
                            placeholder="Select Company"
                            valueKey="value"
                            labelKey="label"
                            showIcon={false}
                        />
                    </Col>

                    {/* Locations multi-select search list */}
                    <Col md={6}>
                        {locationField?.loading ? (
                            <div className="d-flex align-items-center gap-2 py-3 border rounded bg-light bg-opacity-25 px-3">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <small className="text-muted">Loading locations...</small>
                            </div>
                        ) : (
                            <SearchableCheckboxList
                                label="Locations"
                                items={checkboxItems}
                                selectedIds={selectedLocations.map(String)}
                                onToggle={(id) => {
                                    setSelectedLocations((prev) => {
                                        const idStr = String(id);
                                        const exists = prev.map(String).includes(idStr);
                                        return exists 
                                            ? prev.filter((val) => String(val) !== idStr)
                                            : [...prev, idStr];
                                    });
                                }}
                                onSelectAll={(ids, select) => {
                                    setSelectedLocations((prev) => {
                                        if (select) {
                                            return Array.from(new Set([...prev.map(String), ...ids.map(String)]));
                                        } else {
                                            return prev.filter((val) => !ids.map(String).includes(String(val)));
                                        }
                                    });
                                }}
                                placeholder="Search locations..."
                                maxHeight="240px"
                                required
                                disabled={!preselectedCompany}
                                showIdBadge={false}
                                emptyText="No locations available"
                            />
                        )}
                    </Col>

                    {/* Pay Period dropdown selector */}
                    <Col md={6}>
                        {payPeriodField?.loading ? (
                            <div className="d-flex align-items-center gap-2 py-3 border rounded bg-light bg-opacity-25 px-3">
                                <Spinner animation="border" size="sm" variant="primary" />
                                <small className="text-muted">Loading pay periods...</small>
                            </div>
                        ) : (
                            <UniversalSearchableDropdown
                                label="Pay Period"
                                options={payPeriodField?.options || []}
                                value={payPeriodField?.value || ''}
                                onChange={(e) => {
                                    setSelectedPayPeriod(e.target.value);
                                    handleFilterChange(payPeriodField?.queryParamKey, e.target.value);
                                }}
                                disabled={!preselectedCompany || payPeriodField?.disabled}
                                placeholder="Select Pay Period"
                                valueKey="value"
                                labelKey="label"
                                showIcon={false}
                            />
                        )}
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold">Run Name <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="e.g. Regular Payroll - July 2026"
                                value={formData.run_name}
                                onChange={(e) => handleInputChange('run_name', e.target.value)}
                                required
                            />
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold">Notes</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                placeholder="Monthly payroll."
                                value={formData.notes}
                                onChange={(e) => handleInputChange('notes', e.target.value)}
                            />
                        </Form.Group>
                    </Col>

                    {/* Employee Inclusion & Exclusion Action Card */}
                    <Col md={12}>
                        <div className="border border-secondary-subtle rounded p-3 bg-body-secondary bg-opacity-25 mt-1">
                            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                                <div className="d-flex align-items-center gap-3">
                                    <div 
                                        className="avatar-sm flex-shrink-0 d-flex align-items-center justify-content-center bg-primary-subtle text-primary rounded-circle"
                                        style={{ width: '40px', height: '40px' }}
                                    >
                                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-20" />
                                    </div>
                                    <div>
                                        <div className="fw-semibold fs-14 text-body">
                                            Employee Selection & Exclusions
                                        </div>
                                        <div className="fs-12 text-muted mt-0.5">
                                            {!preselectedCompany || selectedLocations.length === 0 || !payPeriodField?.value ? (
                                                <span>Select location(s) and pay period to review employee list.</span>
                                            ) : verifyLoading ? (
                                                <span className="d-inline-flex align-items-center gap-1.5">
                                                    <Spinner animation="border" size="sm" style={{ width: '12px', height: '12px' }} />
                                                    Verifying and loading employees...
                                                </span>
                                            ) : (
                                                <div className="d-flex align-items-center gap-2 flex-wrap">
                                                    <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-0.5 fs-11">
                                                        {allIncludedEmployees.length} Included
                                                    </span>
                                                    <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-0.5 fs-11">
                                                        {visibleExcludedCount} Excluded
                                                    </span>
                                                    {manuallyIncludedEmployees.length > 0 && (
                                                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-0.5 fs-11">
                                                            {manuallyIncludedEmployees.length} Manually Added
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <AppButton
                                    type="button"
                                    variant="outline-primary"
                                    size="sm"
                                    icon="solar:users-group-rounded-broken"
                                    onClick={() => setIsEmployeeModalOpen(true)}
                                    disabled={!preselectedCompany || selectedLocations.length === 0 || !payPeriodField?.value || verifyLoading}
                                >
                                    Include / Exclude Employees
                                </AppButton>
                            </div>
                        </div>
                    </Col>
                </Row>
            </AppModal>

            {/* 2. Child Modal: Dedicated Include & Exclude Employees View */}
            <AppModal
                show={show && isEmployeeModalOpen}
                onHide={() => setIsEmployeeModalOpen(false)}
                title="Include / Exclude Employees"
                size="xl"
                dialogClassName="modal-full-width"
                bodyClassName="create-run-modal-body"
                onSubmit={(e) => {
                    if (e?.preventDefault) e.preventDefault();
                    setIsEmployeeModalOpen(false);
                }}
                submitLabel="Done"
                cancelLabel="Back to Run Details"
            >
                <style>{`
                    .create-run-modal-body {
                        min-height: 450px !important;
                    }
                    .sticky-action-header {
                        position: sticky !important;
                        right: 0 !important;
                        top: 0 !important;
                        background-color: var(--bs-light, #f8fafc) !important;
                        z-index: 12 !important;
                        box-shadow: -4px 0 8px -4px rgba(0,0,0,0.15) !important;
                        border-left: 1px solid var(--bs-border-color, #e2e8f0) !important;
                        width: 100px !important;
                        min-width: 100px !important;
                        max-width: 100px !important;
                        white-space: nowrap !important;
                    }
                    .sticky-action-col {
                        position: sticky !important;
                        right: 0 !important;
                        background-color: var(--bs-light-bg-subtle, var(--bs-tertiary-bg, #f8fafc)) !important;
                        z-index: 10 !important;
                        box-shadow: -4px 0 8px -4px rgba(0,0,0,0.15) !important;
                        border-left: 1px solid var(--bs-border-color, #e2e8f0) !important;
                        width: 100px !important;
                        min-width: 100px !important;
                        max-width: 100px !important;
                    }
                    .table-hover tbody tr:hover .sticky-action-col {
                        background-color: var(--bs-tertiary-bg, #e9ecef) !important;
                    }
                    .employee-table th, .employee-table td {
                        white-space: normal !important;
                        word-break: break-word !important;
                    }
                `}</style>

                {/* Side-by-side Tables for Included & Excluded Employees */}
                <Row className="g-3">
                    {/* Included Employees Table */}
                    <Col lg={6}>
                        <div className="d-flex flex-column h-100">
                            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-2">
                                <h6 className="fw-bold mb-0 text-dark">
                                    Included Employees ({filteredIncludedEmployees.length})
                                </h6>
                                <div className="d-flex flex-wrap align-items-center gap-2">
                                    {renderLocationFilter(includedLocationFilter, setIncludedLocationFilter)}
                                    <div className="position-relative" style={{ width: '220px' }}>
                                        <Form.Control
                                            type="text"
                                            placeholder="Search Included..."
                                            value={employeeSearchTerm}
                                            onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                                            size="sm"
                                            style={{ paddingRight: '24px' }}
                                        />
                                        {employeeSearchTerm && (
                                            <button
                                                type="button"
                                                onClick={() => setEmployeeSearchTerm('')}
                                                className="position-absolute end-0 top-50 translate-middle-y border-0 bg-transparent text-muted px-2 py-0"
                                                style={{ zIndex: 5 }}
                                            >
                                                <IconifyIcon icon="solar:close-circle-broken" className="fs-12" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div 
                                ref={includedScrollRef}
                                className={`border rounded p-1 flex-grow-1 ${isDragOverIncluded ? 'bg-light border-primary' : 'bg-light bg-opacity-25'}`} 
                                style={{ 
                                    height: '500px', 
                                    overflowY: 'auto',
                                    borderStyle: isDragOverIncluded ? 'dashed' : 'solid',
                                    borderWidth: '2px',
                                    transition: 'all 0.2s ease-in-out'
                                }}
                                onDragOver={handleDragOverIncluded}
                                onDragEnter={handleDragEnterIncluded}
                                onDragLeave={handleDragLeaveIncluded}
                                onDrop={handleDropOnIncluded}
                            >
                                {verifyLoading && filteredIncludedEmployees.length === 0 ? (
                                    <div className="d-flex flex-column align-items-center justify-content-center h-100 py-4">
                                        <Spinner animation="border" variant="primary" size="sm" className="mb-2" />
                                        <span className="text-muted fs-12">Verifying employees...</span>
                                    </div>
                                ) : filteredIncludedEmployees.length > 0 ? (
                                    <div className="table-responsive">
                                        <table className="table align-middle table-hover mb-0 employee-table" style={{ fontSize: '0.825rem' }}>
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={tableHeaderStyle}>Employee</th>
                                                    <th style={tableHeaderStyle}>Role & Department</th>
                                                    <th style={tableHeaderStyle}>Payroll Location</th>
                                                    <th className="sticky-action-header" style={{ ...tableHeaderStyle, width: '100px', textAlign: 'center' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {filteredIncludedEmployees.map((emp) => (
                                                    <tr 
                                                        key={emp.employee_id}
                                                        draggable={true}
                                                        onDragStart={(e) => handleDragStartFromIncluded(e, emp)}
                                                        style={{
                                                            cursor: 'grab',
                                                            backgroundColor: emp.isManuallyIncluded ? 'rgba(var(--bs-primary-rgb), 0.04)' : 'transparent',
                                                        }}
                                                    >
                                                        <td className="py-2">
                                                            <div className="d-flex align-items-center">
                                                                <IconifyIcon 
                                                                    icon="solar:menu-dots-bold" 
                                                                    className="text-muted me-2" 
                                                                    style={{ cursor: 'grab', fontSize: '14px' }} 
                                                                />
                                                                <div className="d-flex flex-column">
                                                                    <span className="fw-semibold text-dark fs-13">{emp.employee_full_name}</span>
                                                                    <span className="text-muted fs-11 font-monospace">{emp.employee_id}</span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="py-2">
                                                            <div className="d-flex flex-column">
                                                                <span className="text-dark fs-13">{emp.designation || '—'}</span>
                                                                <span className="text-muted fs-11">{emp.department || '—'}</span>
                                                            </div>
                                                        </td>
                                                        <td className="py-2">
                                                            <span className="fs-13">{emp.working_location || '—'}</span>
                                                        </td>
                                                        <td className="py-2 text-center sticky-action-col">
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-soft-danger p-0 d-inline-flex align-items-center justify-content-center border-0"
                                                                style={{ width: '26px', height: '26px', borderRadius: '4px' }}
                                                                onClick={() => handleExcludeEmployee(emp)}
                                                                title="Exclude Employee"
                                                            >
                                                                <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="d-flex flex-column align-items-center justify-content-center h-100 text-muted py-4">
                                        <IconifyIcon icon="solar:inbox-broken" className="fs-32 mb-1" />
                                        <span className="fs-12">{employeeSearchTerm || includedLocationFilter.length > 0 ? 'No matching employees found.' : 'No included employees.'}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </Col>

                    {/* Excluded Employees Table */}
                    <Col lg={6}>
                        <div className="d-flex flex-column h-100">
                            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-2">
                                <h6 className="fw-bold mb-0 text-dark">
                                    Excluded Employees ({visibleExcludedCount})
                                </h6>
                                <div className="d-flex flex-wrap align-items-center gap-2">
                                    {renderLocationFilter(excludedLocationFilter, setExcludedLocationFilter)}
                                    <div className="position-relative" style={{ width: '220px' }}>
                                        <Form.Control
                                            type="text"
                                            placeholder="Search Excluded..."
                                            value={excludedSearch}
                                            onChange={(e) => setExcludedSearch(e.target.value)}
                                            size="sm"
                                            style={{ paddingRight: '24px' }}
                                        />
                                        {excludedSearch && (
                                            <button
                                                type="button"
                                                onClick={() => setExcludedSearch('')}
                                                className="position-absolute end-0 top-50 translate-middle-y border-0 bg-transparent text-muted px-2 py-0"
                                                style={{ zIndex: 5 }}
                                            >
                                                <IconifyIcon icon="solar:close-circle-broken" className="fs-12" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div 
                                className={`border rounded p-1 flex-grow-1 ${isDragOverExcluded ? 'bg-light border-danger' : 'bg-light bg-opacity-25'}`} 
                                style={{ 
                                    height: '500px', 
                                    overflowY: 'auto',
                                    borderStyle: isDragOverExcluded ? 'dashed' : 'solid',
                                    borderWidth: '2px',
                                    transition: 'all 0.2s ease-in-out'
                                }}
                                onDragOver={handleDragOverExcluded}
                                onDragEnter={handleDragEnterExcluded}
                                onDragLeave={handleDragLeaveExcluded}
                                onDrop={handleDropOnExcluded}
                            >
                                {excludedLoading && visibleExcludedEmployees.length === 0 ? (
                                    <div className="d-flex flex-column align-items-center justify-content-center h-100 py-4">
                                        <Spinner animation="border" variant="primary" size="sm" className="mb-2" />
                                        <span className="text-muted fs-12">Loading excluded employees...</span>
                                    </div>
                                ) : visibleExcludedEmployees.length > 0 ? (
                                    <div className="table-responsive">
                                        <table className="table align-middle table-hover mb-0 employee-table" style={{ fontSize: '0.825rem' }}>
                                            <thead className="bg-light-subtle">
                                                <tr>
                                                    <th style={tableHeaderStyle}>Employee</th>
                                                    <th style={tableHeaderStyle}>Role & Department</th>
                                                    <th style={tableHeaderStyle}>Payroll Location</th>
                                                    <th style={tableHeaderStyle}>Why Excluded</th>
                                                    <th className="sticky-action-header" style={{ ...tableHeaderStyle, width: '100px', textAlign: 'center' }}>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {visibleExcludedEmployees.map((emp) => (
                                                    <tr 
                                                        key={emp.employee_id}
                                                        draggable={true}
                                                        onDragStart={(e) => handleDragStartFromExcluded(e, emp)}
                                                        style={{ cursor: 'grab' }}
                                                    >
                                                        <td className="py-2">
                                                            <div className="d-flex align-items-center">
                                                                <IconifyIcon 
                                                                    icon="solar:menu-dots-bold" 
                                                                    className="text-muted me-2" 
                                                                    style={{ cursor: 'grab', fontSize: '14px' }} 
                                                                />
                                                                <div className="d-flex flex-column">
                                                                    <span className="fw-semibold text-dark fs-13">{emp.employee_full_name}</span>
                                                                    <span className="text-muted fs-11 font-monospace">{emp.employee_id}</span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="py-2">
                                                            <div className="d-flex flex-column">
                                                                <span className="text-dark fs-13">{emp.designation || '—'}</span>
                                                                <span className="text-muted fs-11">{emp.department || '—'}</span>
                                                            </div>
                                                        </td>
                                                        <td className="py-2">
                                                            <span className="fs-13">{emp.working_location || '—'}</span>
                                                        </td>
                                                        <td className="py-2">
                                                            <span className="fs-12 text-muted">{emp.excluded_reason || '—'}</span>
                                                        </td>
                                                        <td className="py-2 text-center sticky-action-col">
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-soft-success p-0 d-inline-flex align-items-center justify-content-center border-0"
                                                                style={{ width: '26px', height: '26px', borderRadius: '4px' }}
                                                                onClick={() => includeEmployee(emp)}
                                                                title="Include Employee"
                                                            >
                                                                <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {hasMore && (
                                                    <tr>
                                                        <td colSpan={5} className="text-center py-2 border-0">
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-link text-primary text-decoration-none"
                                                                disabled={loadMoreLoading}
                                                                onClick={() => {
                                                                    fetchExcludedEmployees(debouncedExcludedSearch, excludedPage + 1, true);
                                                                }}
                                                            >
                                                                {loadMoreLoading ? (
                                                                    <>
                                                                        <Spinner animation="border" size="sm" className="me-2" />
                                                                        Loading...
                                                                    </>
                                                                ) : (
                                                                    'Load More...'
                                                                )}
                                                            </button>
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="d-flex flex-column align-items-center justify-content-center h-100 text-muted py-4">
                                        <IconifyIcon icon="solar:inbox-broken" className="fs-32 mb-1" />
                                        <span className="fs-12">
                                            {hasMore 
                                                ? 'All loaded excluded employees on this page have been included.' 
                                                : (excludedSearch || excludedLocationFilter.length > 0 ? 'No matching excluded employees.' : 'No excluded employees.')
                                            }
                                        </span>
                                        {hasMore && (
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-primary mt-3 px-3 py-1 fs-12 fw-semibold rounded-pill shadow-sm"
                                                disabled={loadMoreLoading}
                                                onClick={() => {
                                                    fetchExcludedEmployees(debouncedExcludedSearch, excludedPage + 1, true);
                                                }}
                                            >
                                                {loadMoreLoading ? (
                                                    <>
                                                        <Spinner animation="border" size="sm" className="me-2" />
                                                        Loading...
                                                    </>
                                                ) : (
                                                    'Load More Employees'
                                                )}
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </Col>
                </Row>
            </AppModal>
        </>
    );
};

export default CreatePayrollRunModal;

