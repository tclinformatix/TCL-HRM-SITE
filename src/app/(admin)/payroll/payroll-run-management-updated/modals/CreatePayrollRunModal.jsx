'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Spinner, Tabs, Tab } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import useOpt from '@/hooks/useOpt';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import TableView from '@/components/table/TableView';
import { useVerificationTableConfig } from '../hooks/useVerificationTableConfig';
import { payrollRunApi } from '../utils/payrollRunApi';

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

    const { columns: verificationColumns } = useVerificationTableConfig();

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
        }
    }, [show]);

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

        onSubmit({
            company: preselectedCompany,
            location: selectedLocations,
            pay_period: payPeriodId,
            run_name: formData.run_name,
            notes: formData.notes,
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
        <AppModal
            show={show}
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

            {/* Verification Results section */}
            {(verifyLoading || verificationResult) && (
                <div className="mt-4 border-top pt-3">
                    <h5 className="fw-bold mb-3 text-dark">Verification Results</h5>
                    
                    {verifyLoading && (
                        <div className="text-center py-4">
                            <Spinner animation="border" variant="primary" role="status" className="mb-2" />
                            <div className="text-muted fs-13">Verifying employees for this run...</div>
                        </div>
                    )}
                    
                    {verificationResult && (
                        <div>
                            {/* Summary indicators */}
                            <Row className="g-2 mb-3">
                                <Col sm={6}>
                                    <div className="p-3 rounded bg-success bg-opacity-10 border border-success border-opacity-25 text-center">
                                        <div className="fs-24 fw-bold text-success font-monospace">
                                            {verificationResult.successful_employees?.length || 0}
                                        </div>
                                        <div className="fs-12 text-success fw-medium">Successful Employees</div>
                                    </div>
                                </Col>
                                <Col sm={6}>
                                    <div className="p-3 rounded bg-danger bg-opacity-10 border border-danger border-opacity-25 text-center">
                                        <div className="fs-24 fw-bold text-danger font-monospace">
                                            {verificationResult.unsuccessful_employees?.length || 0}
                                        </div>
                                        <div className="fs-12 text-danger fw-medium">Unsuccessful Employees</div>
                                    </div>
                                </Col>
                            </Row>
                            
                            {/* Scoped CSS override to wrap text and prevent horizontal scrollbars */}
                            <style>{`
                                .verification-table-container {
                                    overflow-y: auto !important;
                                    overflow-x: hidden !important;
                                }
                                .verification-table-container .table,
                                .verification-table-container th,
                                .verification-table-container td {
                                    white-space: normal !important;
                                    word-break: break-word !important;
                                }
                            `}</style>

                            {/* Tabs to view employee details */}
                            <Tabs defaultActiveKey="successful" className="mb-3 border-bottom-0 custom-verification-tabs">
                                <Tab eventKey="successful" title={`Successful (${verificationResult.successful_employees?.length || 0})`}>
                                    <div className="border rounded bg-light bg-opacity-25 p-2 verification-table-container" style={{ maxHeight: '200px' }}>
                                        {verificationResult.successful_employees?.length > 0 ? (
                                            <TableView
                                                data={verificationResult.successful_employees}
                                                columns={verificationColumns}
                                                showSerial={false}
                                                bordered={false}
                                            />
                                        ) : (
                                            <div className="text-center py-3 text-muted fs-12">No successful employees.</div>
                                        )}
                                    </div>
                                </Tab>
                                <Tab eventKey="unsuccessful" title={`Unsuccessful (${verificationResult.unsuccessful_employees?.length || 0})`}>
                                    <div className="border rounded bg-light bg-opacity-25 p-2 verification-table-container" style={{ maxHeight: '200px' }}>
                                        {verificationResult.unsuccessful_employees?.length > 0 ? (
                                            <TableView
                                                data={verificationResult.unsuccessful_employees}
                                                columns={verificationColumns}
                                                showSerial={false}
                                                bordered={false}
                                                rowClassName={() => 'table-danger-subtle'}
                                            />
                                        ) : (
                                            <div className="text-center py-3 text-muted fs-12">No unsuccessful employees.</div>
                                        )}
                                    </div>
                                </Tab>
                            </Tabs>
                        </div>
                    )}
                </div>
            )}
        </AppModal>
    );
};

export default CreatePayrollRunModal;
