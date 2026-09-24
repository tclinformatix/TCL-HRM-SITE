'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import CopyButton from '@/components/ui/CopyButton';
import AppButton from '@/components/ui/AppButton';
import StatusBadge from '@/components/ui/StatusBadge';
import { employeeIdSettingsApi, extractUtilsDropdownOptions } from '../utils/employeeIdSettingsApi';
import { showToast } from '@/utils/toast';

const PreviewEmployeeIdModal = ({
    show,
    onHide,
    setting = null,
}) => {
    const [locations, setLocations] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loadingUtils, setLoadingUtils] = useState(false);

    const [locationId, setLocationId] = useState('');
    const [departmentId, setDepartmentId] = useState('');

    const [previewResult, setPreviewResult] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);

    const loadCompanyDropdowns = useCallback(async (companyId) => {
        if (!companyId) return;
        setLoadingUtils(true);
        try {
            const res = await employeeIdSettingsApi.getUtils({
                company_id: companyId,
                location: 'true',
                department: 'true',
            });
            const { locations: locList, departments: deptList } = extractUtilsDropdownOptions(res);
            setLocations(locList);
            setDepartments(deptList);

            if (locList.length > 0) {
                setLocationId(locList[0].value);
            }
        } catch (err) {
            console.error('Failed to load locations/departments for preview:', err);
        } finally {
            setLoadingUtils(false);
        }
    }, []);

    useEffect(() => {
        if (show && setting) {
            const companyId = setting.company || setting.company_id;
            setLocationId('');
            setDepartmentId('');
            setPreviewResult(null);
            loadCompanyDropdowns(companyId);
        }
    }, [show, setting, loadCompanyDropdowns]);

    const handleRunPreview = async () => {
        if (!locationId) {
            showToast('Please select a company location.', 'warning');
            return;
        }

        setPreviewLoading(true);
        try {
            const payload = {
                location_id: locationId,
                department_id: departmentId || undefined,
                company_id: setting?.company || setting?.company_id,
                setting_id: setting?.id,
            };
            const res = await employeeIdSettingsApi.preview(payload);
            setPreviewResult(res);
        } catch (err) {
            showToast(err.message || 'Failed to generate preview.', 'danger');
        } finally {
            setPreviewLoading(false);
        }
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Test Employee ID Preview"
            size="lg"
            showSubmit={false}
            cancelLabel="Close"
        >
            <div className="d-flex flex-column gap-3">
                {/* 1. Header Information Banner */}
                <div className="p-3 rounded-3 bg-body-tertiary border d-flex align-items-center justify-content-between flex-wrap gap-2">
                    <div>
                        <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-0.5">Target Company</span>
                        <span className="fw-bold text-body-emphasis fs-14">
                            {setting?.company_name || '—'}
                        </span>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                        {setting?.company_prefix && (
                            <span className="badge badge-soft-primary border border-primary border-opacity-25 font-monospace fs-11 px-2.5 py-1">
                                Prefix: {setting.company_prefix}
                            </span>
                        )}
                        <span className="badge badge-soft-info border border-info border-opacity-25 font-monospace fs-11 px-2.5 py-1">
                            Format: {setting?.id_format || '—'}
                        </span>
                    </div>
                </div>

                {/* 2. Selection Controls */}
                <Row className="g-3">
                    <Col md={6} sm={12}>
                        <UniversalSearchableDropdown
                            label="Location / Branch"
                            options={locations}
                            value={locationId}
                            onChange={(e) => setLocationId(e.target.value)}
                            placeholder={loadingUtils ? 'Loading locations...' : 'Select Location'}
                            required={true}
                            disabled={loadingUtils || locations.length === 0}
                            showIcon={false}
                        />
                    </Col>

                    <Col md={6} sm={12}>
                        <UniversalSearchableDropdown
                            label="Department (Optional)"
                            options={departments}
                            value={departmentId}
                            onChange={(e) => setDepartmentId(e.target.value)}
                            placeholder={loadingUtils ? 'Loading departments...' : 'Select Department (Optional)'}
                            disabled={loadingUtils || departments.length === 0}
                            showIcon={false}
                        />
                    </Col>
                </Row>

                {/* 3. Action Button */}
                <div className="d-flex justify-content-end">
                    <AppButton
                        variant="primary"
                        size="sm"
                        onClick={handleRunPreview}
                        loading={previewLoading}
                        disabled={!locationId || previewLoading || loadingUtils}
                        icon="solar:magnifer-linear"
                        className="px-3"
                    >
                        Test Preview ID
                    </AppButton>
                </div>

                {/* 4. Polished Professional Preview Result Box */}
                {previewResult && (
                    <div className="border rounded-3 p-3 bg-body-tertiary mt-1">
                        {/* Status Header */}
                        <div className="d-flex align-items-center justify-content-between mb-3">
                            <div className="d-flex align-items-center gap-2">
                                <div
                                    className="avatar-xs rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center"
                                    style={{ width: 28, height: 28 }}
                                >
                                    <IconifyIcon icon="solar:eye-scan-bold" className="fs-16 text-primary" />
                                </div>
                                <div>
                                    <h6 className="mb-0 text-body-emphasis fs-13 fw-semibold">
                                        Sequential ID Projected
                                    </h6>
                                    <span className="text-muted fs-11">
                                        Simulation based on active sequence rules
                                    </span>
                                </div>
                            </div>
                            <StatusBadge value="active" status_display="Sequence Ready" />
                        </div>

                        {/* Primary Projected ID Card */}
                        <div className="bg-body border rounded-3 p-3 mb-3 d-flex align-items-center justify-content-between shadow-sm">
                            <div>
                                <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">
                                    Projected Employee ID
                                </span>
                                <span className="fs-22 fw-bold font-monospace text-primary tracking-wide">
                                    {previewResult.preview_id || previewResult.employee_id || '—'}
                                </span>
                            </div>
                            <CopyButton
                                text={previewResult.preview_id || previewResult.employee_id}
                                label="Preview ID"
                            />
                        </div>

                        {/* Structured Metadata Grid */}
                        <div className="border-top pt-2.5">
                            <Row className="g-2">
                                <Col xs={6} sm={3}>
                                    <div className="d-flex flex-column">
                                        <span className="text-muted fs-11 mb-0.5">Company Prefix</span>
                                        <span className="font-monospace fw-semibold text-body-emphasis fs-12 text-truncate">
                                            {previewResult.company_prefix || setting?.company_prefix || '—'}
                                        </span>
                                    </div>
                                </Col>
                                <Col xs={6} sm={3}>
                                    <div className="d-flex flex-column">
                                        <span className="text-muted fs-11 mb-0.5">Location Prefix</span>
                                        <span className="font-monospace fw-semibold text-body-emphasis fs-12 text-truncate">
                                            {previewResult.location_prefix || '—'}
                                        </span>
                                    </div>
                                </Col>
                                <Col xs={6} sm={3}>
                                    <div className="d-flex flex-column">
                                        <span className="text-muted fs-11 mb-0.5">Dept Prefix</span>
                                        <span className="font-monospace fw-semibold text-body-emphasis fs-12 text-truncate">
                                            {previewResult.department_prefix || '—'}
                                        </span>
                                    </div>
                                </Col>
                                <Col xs={6} sm={3}>
                                    <div className="d-flex flex-column">
                                        <span className="text-muted fs-11 mb-0.5">Next Sequence #</span>
                                        <span className="font-monospace fw-bold text-primary fs-12">
                                            #{previewResult.next_number ?? previewResult.next_sequence_number ?? '1'}
                                        </span>
                                    </div>
                                </Col>
                            </Row>
                        </div>
                    </div>
                )}
            </div>
        </AppModal>
    );
};

export default PreviewEmployeeIdModal;
