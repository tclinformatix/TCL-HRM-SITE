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

const GenerateEmployeeIdModal = ({
    show,
    onHide,
    setting = null,
    onGenerated = null,
}) => {
    const [locations, setLocations] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loadingUtils, setLoadingUtils] = useState(false);

    const [locationId, setLocationId] = useState('');
    const [departmentId, setDepartmentId] = useState('');

    const [generatedResult, setGeneratedResult] = useState(null);
    const [generating, setGenerating] = useState(false);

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
            console.error('Failed to load locations/departments for ID generation:', err);
        } finally {
            setLoadingUtils(false);
        }
    }, []);

    useEffect(() => {
        if (show && setting) {
            const companyId = setting.company || setting.company_id;
            setLocationId('');
            setDepartmentId('');
            setGeneratedResult(null);
            loadCompanyDropdowns(companyId);
        }
    }, [show, setting, loadCompanyDropdowns]);

    const handleGenerate = async () => {
        if (!locationId) {
            showToast('Please select a company location.', 'warning');
            return;
        }

        setGenerating(true);
        try {
            const payload = {
                location_id: locationId,
                department_id: departmentId || undefined,
            };
            const res = await employeeIdSettingsApi.generate(payload);
            setGeneratedResult(res);
            showToast(`Employee ID '${res.employee_id}' generated successfully.`, 'success');
            if (onGenerated) {
                onGenerated(res);
            }
        } catch (err) {
            showToast(err.message || 'Failed to generate sequential Employee ID.', 'danger');
        } finally {
            setGenerating(false);
        }
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Generate Next Sequential Employee ID"
            size="lg"
            showSubmit={false}
            cancelLabel="Close"
        >
            <div className="d-flex flex-column gap-3">
                {/* 1. Header Target Context Card */}
                <div className="p-3 rounded-3 bg-body-tertiary border d-flex align-items-center justify-content-between flex-wrap gap-2">
                    <div>
                        <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">Company</span>
                        <span className="fw-bold text-body-emphasis fs-14">
                            {setting?.company_name || '—'}
                        </span>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                        {setting?.company_prefix && (
                            <span className="badge badge-soft-primary border border-primary border-opacity-25 font-monospace fs-11 px-2 py-1">
                                Prefix: {setting.company_prefix}
                            </span>
                        )}
                        <span className="badge badge-soft-info border border-info border-opacity-25 font-monospace fs-11 px-2 py-1">
                            Rule: {setting?.id_format || '—'}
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
                            disabled={loadingUtils || locations.length === 0 || generating}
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
                            disabled={loadingUtils || departments.length === 0 || generating}
                            showIcon={false}
                        />
                    </Col>
                </Row>

                {/* 3. Action Button */}
                <div className="d-flex justify-content-end">
                    <AppButton
                        variant="success"
                        size="sm"
                        onClick={handleGenerate}
                        loading={generating}
                        disabled={!locationId || generating || loadingUtils}
                        icon="solar:magic-stick-3-bold"
                        className="px-3"
                    >
                        Generate Employee ID
                    </AppButton>
                </div>

                {/* 4. Polished Professional Result Section */}
                {generatedResult && (
                    <div className="border rounded-3 p-3 bg-body-tertiary mt-1">
                        {/* Status Header */}
                        <div className="d-flex align-items-center justify-content-between mb-3">
                            <div className="d-flex align-items-center gap-2">
                                <div
                                    className="avatar-xs rounded-circle bg-success-subtle text-success d-flex align-items-center justify-content-center"
                                    style={{ width: 28, height: 28 }}
                                >
                                    <IconifyIcon icon="solar:check-circle-bold" className="fs-16 text-success" />
                                </div>
                                <div>
                                    <h6 className="mb-0 text-body-emphasis fs-13 fw-semibold">
                                        Sequential ID Generated
                                    </h6>
                                    <span className="text-muted fs-11">
                                        Next available ID. Not reserved until an employee is saved
                                    </span>
                                </div>
                            </div>
                            <StatusBadge value="assigned" status_display="Next available" />
                        </div>

                        {/* Primary Generated ID Card */}
                        <div className="bg-body border rounded-3 p-3 mb-3 d-flex align-items-center justify-content-between shadow-sm">
                            <div>
                                <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">
                                    Generated ID
                                </span>
                                <span className="fs-22 fw-bold font-monospace text-success tracking-wide">
                                    {generatedResult.employee_id}
                                </span>
                            </div>
                            <CopyButton
                                text={generatedResult.employee_id}
                                label="Generated Employee ID"
                            />
                        </div>

                        {/* Structured Metadata Grid */}
                        <div className="border-top pt-2">
                            <Row className="g-2">
                                <Col xs={12} sm={4}>
                                    <div className="d-flex flex-column">
                                        <span className="text-muted fs-11 mb-1">Location</span>
                                        <span className="fw-medium text-body-emphasis fs-12 text-truncate" title={generatedResult.location || ''}>
                                            {generatedResult.location || '—'}
                                        </span>
                                    </div>
                                </Col>
                                <Col xs={12} sm={4}>
                                    <div className="d-flex flex-column">
                                        <span className="text-muted fs-11 mb-1">Department</span>
                                        <span className="fw-medium text-body-emphasis fs-12 text-truncate" title={generatedResult.department || ''}>
                                            {generatedResult.department || 'All / General'}
                                        </span>
                                    </div>
                                </Col>
                                <Col xs={12} sm={4}>
                                    <div className="d-flex flex-column">
                                        <span className="text-muted fs-11 mb-1">Company</span>
                                        <span className="fw-medium text-body-emphasis fs-12 text-truncate" title={generatedResult.company || setting?.company_name || ''}>
                                            {generatedResult.company || setting?.company_name || '—'}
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

export default GenerateEmployeeIdModal;
