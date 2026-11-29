'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList';
import { leaveManagementApi } from '../utils/leaveManagementApi';
import { showToast } from '@/utils/toast';
import { guideAnchor } from '@/guidance/anchor';

const EMPTY_COMPANIES = [];

const ExportLeaveSummaryModal = ({
    show,
    onHide,
    companies = EMPTY_COMPANIES,
    selectedCompany = '',
}) => {
    const defaultCompanyId = selectedCompany || (companies[0]?.id ? String(companies[0].id) : '');
    const [company, setCompany] = useState(defaultCompanyId);
    const [selectedDate, setSelectedDate] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [leaveStatus, setLeaveStatus] = useState('');
    const [selectedLocations, setSelectedLocations] = useState([]);

    const [statusOptions, setStatusOptions] = useState([]);
    const [locations, setLocations] = useState([]);
    const [loadingUtils, setLoadingUtils] = useState(false);
    const [exporting, setExporting] = useState(false);

    // Initialize or reset when modal opens
    useEffect(() => {
        if (show) {
            setCompany(defaultCompanyId);
            setSelectedDate('');
            setStartDate('');
            setEndDate('');
            setLeaveStatus('');
            setSelectedLocations([]);
        }
    }, [show, defaultCompanyId]);

    // Fetch utils (locations and status) for company
    const fetchUtils = useCallback(async (companyId) => {
        setLoadingUtils(true);
        try {
            const [staticRes, locRes] = await Promise.all([
                leaveManagementApi.getUtils({ static: 'true' }),
                leaveManagementApi.getUtils({ location: 'true', company_id: companyId || undefined }),
            ]);

            // Status options
            if (staticRes?.status && typeof staticRes.status === 'object') {
                const sOpts = Object.entries(staticRes.status).map(([key, label]) => ({
                    value: key,
                    label: String(label),
                }));
                setStatusOptions(sOpts);
            }

            // Locations list for SearchableCheckboxList
            const locList = locRes?.locations?.results || locRes?.locations || [];
            if (Array.isArray(locList)) {
                const formattedLocs = locList.map((loc) => ({
                    id: loc.id,
                    name: loc.location_code ? `${loc.name} (${loc.location_code})` : loc.name,
                    code: loc.location_code,
                }));
                setLocations(formattedLocs);
            }
        } catch (err) {
            console.error('Failed to load export summary utils:', err);
        } finally {
            setLoadingUtils(false);
        }
    }, []);

    useEffect(() => {
        if (show) {
            fetchUtils(company);
        }
    }, [show, company, fetchUtils]);

    const handleToggleLocation = (id) => {
        setSelectedLocations((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleSelectAllLocations = (allSelected) => {
        if (allSelected) {
            setSelectedLocations([]);
        } else {
            setSelectedLocations(locations.map((l) => l.id));
        }
    };

    const handleExport = async (e) => {
        if (e?.preventDefault) e.preventDefault();

        setExporting(true);
        try {
            const locationIdsParam = selectedLocations.length > 0 ? selectedLocations.join(',') : undefined;

            await leaveManagementApi.downloadLeaveRequestSummary({
                company_id: company || undefined,
                selected_date: selectedDate || undefined,
                start_date: startDate || undefined,
                end_date: endDate || undefined,
                leave_status: leaveStatus || undefined,
                location_ids: locationIdsParam,
            });

            showToast('Leave request summary downloaded successfully.', 'success');
            onHide();
        } catch (err) {
            showToast(err.message || 'Failed to download leave request summary.', 'danger');
        } finally {
            setExporting(false);
        }
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Export Leave Request Summary"
            guideId="employee-leave-management.export"
            size="lg"
            onSubmit={handleExport}
            submitLabel="Download Summary PDF"
            submitIcon="solar:download-minimalistic-broken"
            submitting={exporting}
            submitDisabled={exporting || loadingUtils}
        >
            <Row className="g-3">
                {/* Company Selection */}
                {companies.length > 0 && (
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={company}
                            disabled={true}
                            valueKey="id"
                            labelKey="name"
                        />
                    </Col>
                )}

                {/* Specific Selected Date */}
                <Col {...guideAnchor('employee-leave-management.export.field.selected_date')} md={12}>
                    <UniversalDatePicker
                        label="Specific Date (Optional)"
                        value={selectedDate}
                        onChange={(e) => {
                            setSelectedDate(e.target.value);
                            if (e.target.value) {
                                setStartDate('');
                                setEndDate('');
                            }
                        }}
                    />
                    <small className="text-muted fs-11 mt-1 d-block">
                        Leave blank if filtering by date range below.
                    </small>
                </Col>

                {/* Date Range Filters */}
                <Col {...guideAnchor('employee-leave-management.export.field.start_date')} md={6}>
                    <UniversalDatePicker
                        label="Start Date"
                        value={startDate}
                        disabled={Boolean(selectedDate)}
                        onChange={(e) => {
                            const val = e.target.value;
                            setStartDate(val);
                            if (endDate && endDate < val) setEndDate(val);
                        }}
                    />
                </Col>

                <Col {...guideAnchor('employee-leave-management.export.field.end_date')} md={6}>
                    <UniversalDatePicker
                        label="End Date"
                        value={endDate}
                        min={startDate || undefined}
                        disabled={Boolean(selectedDate)}
                        onChange={(e) => setEndDate(e.target.value)}
                    />
                </Col>

                {/* Leave Status */}
                <Col {...guideAnchor('employee-leave-management.export.field.leave_status')} md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">Leave Status</Form.Label>
                        <UniversalSearchableDropdown
                            options={statusOptions}
                            value={leaveStatus}
                            onChange={(e) => setLeaveStatus(e.target.value)}
                            placeholder="All Statuses (Optional)"
                            showIcon={false}
                            isClearable={true}
                        />
                    </Form.Group>
                </Col>

                {/* Locations Checklist */}
                <Col {...guideAnchor('employee-leave-management.export.field.locations')} md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold d-flex align-items-center justify-content-between">
                            <span>Locations</span>
                            <span className="text-muted fs-11 fw-normal">
                                {selectedLocations.length === 0
                                    ? 'All locations included by default'
                                    : `${selectedLocations.length} location(s) selected`}
                            </span>
                        </Form.Label>
                        <SearchableCheckboxList
                            items={locations}
                            selectedIds={selectedLocations}
                            onToggle={handleToggleLocation}
                            onSelectAll={handleSelectAllLocations}
                            placeholder="Search locations by name or code..."
                            maxHeight="180px"
                            showIdBadge={false}
                            emptyText="No locations found"
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default ExportLeaveSummaryModal;
