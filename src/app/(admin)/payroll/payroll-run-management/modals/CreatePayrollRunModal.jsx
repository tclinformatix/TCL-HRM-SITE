'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import useOpt from '@/hooks/useOpt';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import TableView from '@/components/table/TableView';
import { useVerificationTableConfig } from '../hooks/useVerificationTableConfig';
import { payrollRunApi } from '../utils/payrollRunApi';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { showToast } from '@/utils/toast';

const CreatePayrollRunModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    // 1. Local Form States
    const [selectedLocations, setSelectedLocations] = useState([]);
    const [selectedPayPeriod, setSelectedPayPeriod] = useState('');
    const [formData, setFormData] = useState({
        run_name: '',
        notes: '',
    });

    const [verificationResult, setVerificationResult] = useState(null);
    const [verifyLoading, setVerifyLoading] = useState(false);

    // States for manually included employees and child modal
    const [manuallyIncludedEmployees, setManuallyIncludedEmployees] = useState([]);
    const [isChildModalOpen, setIsChildModalOpen] = useState(false);
    const [selectedExcludedIds, setSelectedExcludedIds] = useState([]);
    const [excludedEmployees, setExcludedEmployees] = useState([]);
    const [hasMore, setHasMore] = useState(false);
    const [excludedPage, setExcludedPage] = useState(1);
    const [excludedSearch, setExcludedSearch] = useState('');
    const [excludedLoading, setExcludedLoading] = useState(false);
    const [loadMoreLoading, setLoadMoreLoading] = useState(false);
    const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');

    const handleExcludeEmployee = (employeeId) => {
        setManuallyIncludedEmployees((prev) =>
            prev.filter((emp) => String(emp.employee_id) !== String(employeeId))
        );
    };

    const { columns: verificationColumns, actions: verificationActions } = useVerificationTableConfig({
        onExclude: handleExcludeEmployee,
    });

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
                apiKey: 'static',
                queryParamKey: 'location_id',
                responseKey: 'locations',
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

    // 4. Modal Open Reset Hook
    // 4. Modal Open Reset Hook
    useEffect(() => {
        if (show) {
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
            setIsChildModalOpen(false);
            setSelectedExcludedIds([]);
            setExcludedEmployees([]);
            setExcludedSearch('');
            setExcludedPage(1);
            setEmployeeSearchTerm('');
        }
    }, [show]);

    // Reset manually included employees when locations or pay period change
    useEffect(() => {
        setManuallyIncludedEmployees([]);
        setEmployeeSearchTerm('');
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
                location_ids: selectedLocations,
                page: pageNum,
                employee_search: searchVal,
            });
            
            const mappedResults = (res?.results || []).map(emp => ({
                id: String(emp.employee_id),
                name: emp.employee_full_name,
                subtitle: `${emp.designation} • ${emp.department} • ${emp.working_location}`,
            }));

            if (isLoadMore) {
                setExcludedEmployees(prev => [...prev, ...mappedResults]);
            } else {
                setExcludedEmployees(mappedResults);
            }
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

    // 5. Verification Auto-Trigger Effect
    useEffect(() => {
        const verifyRun = async () => {
            const companyId = preselectedCompany;
            const payPeriodId = payPeriodField?.value;

            if (companyId && selectedLocations.length > 0 && payPeriodId) {
                setVerifyLoading(true);
                setVerificationResult(null);
                try {
                    const res = await payrollRunApi.verify({
                        company_id: companyId,
                        location_ids: selectedLocations,
                        pay_period_id: payPeriodId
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
        const defaultIds = new Set(defaultIncluded.map(emp => String(emp.employee_id)));
        const filteredManual = manuallyIncludedEmployees.filter(emp => !defaultIds.has(String(emp.employee_id)));

        const defaultMapped = defaultIncluded.map(emp => ({ ...emp, isManuallyIncluded: false }));
        const manualMapped = filteredManual.map(emp => ({ ...emp, isManuallyIncluded: true }));

        return [...defaultMapped, ...manualMapped];
    }, [verificationResult?.included_employees, manuallyIncludedEmployees]);

    // Filtered employees for frontend search
    const filteredIncludedEmployees = useMemo(() => {
        if (!employeeSearchTerm.trim()) return allIncludedEmployees;
        const term = employeeSearchTerm.toLowerCase();
        return allIncludedEmployees.filter(emp => {
            const name = (emp.employee_full_name || '').toLowerCase();
            const id = (emp.employee_id || '').toLowerCase();
            const dept = (emp.department || '').toLowerCase();
            const desig = (emp.designation || '').toLowerCase();
            const loc = (emp.working_location || '').toLowerCase();
            return (
                name.includes(term) ||
                id.includes(term) ||
                dept.includes(term) ||
                desig.includes(term) ||
                loc.includes(term)
            );
        });
    }, [allIncludedEmployees, employeeSearchTerm]);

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

    const isSubmitDisabled = 
        !preselectedCompany || 
        !formData.run_name.trim() || 
        selectedLocations.length === 0 || 
        !payPeriodField?.value || 
        verifyLoading || 
        submitting;

    return (
        <>
            <AppModal
                show={show && !isChildModalOpen}
                onHide={onHide}
                title="Create Payroll Run"
                size="xl"
                onSubmit={handleSubmit}
                submitLabel="Create Run"
                submitting={submitting}
                submitDisabled={isSubmitDisabled}
            >
                <Row className="g-3">
                    <Col md={12}>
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
                    <Col md={12}>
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
                                maxHeight="320px"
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
                </Row>

                {/* Payroll Employees section */}
                {(verifyLoading || verificationResult) && (
                    <div className="mt-4 border-top pt-3">
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h5 className="fw-bold mb-0 text-dark">
                                Payroll Employees {allIncludedEmployees.length > 0 && `(${allIncludedEmployees.length})`}
                            </h5>
                            <div className="d-flex align-items-center gap-2">
                                <AppButton
                                    variant="outline-primary"
                                    size="sm"
                                    onClick={() => {
                                        setIsChildModalOpen(true);
                                        setSelectedExcludedIds(manuallyIncludedEmployees.map(emp => String(emp.employee_id)));
                                        fetchExcludedEmployees('', 1, false);
                                    }}
                                    disabled={!preselectedCompany || selectedLocations.length === 0 || !payPeriodField?.value}
                                    icon="solar:add-circle-broken"
                                >
                                    Include Employees
                                </AppButton>
                                {allIncludedEmployees.length > 0 && (
                                    <div className="position-relative" style={{ width: '220px' }}>
                                        <Form.Control
                                            type="text"
                                            placeholder="Search By Employees..."
                                            value={employeeSearchTerm}
                                            onChange={(e) => setEmployeeSearchTerm(e.target.value)}
                                            size="sm"
                                            style={{ paddingRight: '28px' }}
                                        />
                                        {employeeSearchTerm && (
                                            <button
                                                type="button"
                                                onClick={() => setEmployeeSearchTerm('')}
                                                className="position-absolute end-0 top-50 translate-middle-y border-0 bg-transparent text-muted px-2"
                                                style={{ zIndex: 5 }}
                                            >
                                                <IconifyIcon icon="solar:close-circle-broken" className="fs-14" />
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                        
                        {verifyLoading && (
                            <div className="text-center py-4">
                                <Spinner animation="border" variant="primary" role="status" className="mb-2" />
                                <div className="text-muted fs-13">Verifying employees for this run...</div>
                            </div>
                        )}
                        
                        {!verifyLoading && allIncludedEmployees && (
                            <div>
                                {/* Scoped CSS override to wrap text and prevent horizontal scrollbars */}
                                <style>{`
                                    .verification-table-container {
                                        overflow-y: auto !important;
                                    }
                                    .verification-table-container td {
                                        white-space: normal !important;
                                        word-break: break-word !important;
                                    }
                                `}</style>

                                <div className="border rounded bg-light bg-opacity-25 p-2 verification-table-container" style={{ maxHeight: '300px' }}>
                                    {filteredIncludedEmployees.length > 0 ? (
                                        <TableView
                                            data={filteredIncludedEmployees}
                                            columns={verificationColumns}
                                            actions={verificationActions}
                                            showSerial={false}
                                            bordered={false}
                                        />
                                    ) : (
                                        <div className="text-center py-3 text-muted fs-12">
                                            {employeeSearchTerm ? 'No matching employees found.' : 'No included employees.'}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </AppModal>

            {/* Child Modal for including excluded employees */}
            <AppModal
                show={isChildModalOpen}
                onHide={() => setIsChildModalOpen(false)}
                title={
                    <span className="d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:add-circle-broken" />
                        <span>Select Employees to Include</span>
                    </span>
                }
                size="lg"
                onSubmit={(e) => {
                    if (e?.preventDefault) e.preventDefault();
                    
                    const newlyIncluded = selectedExcludedIds.map(id => {
                        const emp = excludedEmployees.find(e => String(e.id) === String(id));
                        if (emp) {
                            const [designation, department, working_location] = emp.subtitle.split(' • ');
                            return {
                                employee_id: emp.id,
                                employee_full_name: emp.name,
                                department: department || '',
                                designation: designation || '',
                                working_location: working_location || '',
                            };
                        }
                        return null;
                    }).filter(Boolean);

                    setManuallyIncludedEmployees(prev => {
                        const existingIds = prev.map(emp => String(emp.employee_id));
                        const uniqueNew = newlyIncluded.filter(emp => !existingIds.includes(String(emp.employee_id)));
                        return [...prev, ...uniqueNew];
                    });

                    setIsChildModalOpen(false);
                }}
                submitLabel="Include"
            >
                {excludedLoading && excludedEmployees.length === 0 ? (
                    <div className="text-center py-4">
                        <Spinner animation="border" variant="primary" />
                        <div className="text-muted fs-13 mt-2">Loading excluded employees...</div>
                    </div>
                ) : (
                    <SearchableCheckboxList
                        label="Excluded Employees"
                        items={excludedEmployees}
                        selectedIds={selectedExcludedIds}
                        onToggle={(id) => {
                            setSelectedExcludedIds(prev => {
                                const idStr = String(id);
                                if (prev.includes(idStr)) {
                                    return prev.filter(v => v !== idStr);
                                }
                                return [...prev, idStr];
                            });
                        }}
                        onSelectAll={(ids, select) => {
                            setSelectedExcludedIds(prev => {
                                if (select) {
                                    return Array.from(new Set([...prev, ...ids.map(String)]));
                                } else {
                                    return prev.filter(v => !ids.map(String).includes(v));
                                }
                            });
                        }}
                        onSearchChange={(searchVal) => {
                            setExcludedSearch(searchVal);
                            fetchExcludedEmployees(searchVal, 1, false);
                        }}
                        placeholder="Search excluded employees..."
                        maxHeight="350px"
                        hasMore={hasMore}
                        onLoadMore={() => {
                            fetchExcludedEmployees(excludedSearch, excludedPage + 1, true);
                        }}
                        loadMoreLoading={loadMoreLoading}
                        emptyText="No excluded employees found"
                        showIdBadge={true}
                    />
                )}
            </AppModal>
        </>
    );
};

export default CreatePayrollRunModal;

