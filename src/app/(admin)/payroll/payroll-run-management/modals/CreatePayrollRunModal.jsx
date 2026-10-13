'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import useOpt from '@/hooks/useOpt';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { payrollRunApi } from '../utils/payrollRunApi';
import useRunEmployeeSelection from '../hooks/useRunEmployeeSelection';
import { RunEmployeeSelectionSummary, RunEmployeeSelectionTables } from '../components/RunEmployeeSelection';

const CreatePayrollRunModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    // 1. Local Form States
    const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
    const [selectedLocations, setSelectedLocations] = useState([]);
    const [selectedPayPeriod, setSelectedPayPeriod] = useState('');
    const [formData, setFormData] = useState({
        run_name: '',
        notes: '',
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

    // Included / excluded employees, shared with the Simulate modal.
    const sel = useRunEmployeeSelection({
        companyId: preselectedCompany,
        payPeriodId: payPeriodField?.value,
        selectedLocations,
        locationItems: checkboxItems,
    });

    // 4. Modal Open Reset Hook
    // Clearing the locations and pay period also clears the employee selection, which
    // resets whenever either changes.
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
        }
    }, [show]);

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

        const employeeIds = sel.allIncludedEmployees.map(emp => emp.employee_id);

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
        sel.verifyLoading || 
        submitting;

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
                        <RunEmployeeSelectionSummary sel={sel} onOpen={() => setIsEmployeeModalOpen(true)} />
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
                <RunEmployeeSelectionTables sel={sel} />
            </AppModal>
        </>
    );
};

export default CreatePayrollRunModal;
