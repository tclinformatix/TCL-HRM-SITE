'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Alert, Badge, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import CopyButton from '@/components/ui/CopyButton';
import AppButton from '@/components/ui/AppButton';
import { employeeIdSettingsApi } from '../utils/employeeIdSettingsApi';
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
            const locList = (res?.locations || []).map((l) => ({
                value: String(l.id),
                label: `${l.name} ${l.location_id_prefix ? `[${l.location_id_prefix}]` : ''}`,
                prefix: l.location_id_prefix || l.name?.slice(0, 3) || '',
            }));
            const deptList = (res?.departments || []).map((d) => ({
                value: String(d.id),
                label: `${d.name} ${d.department_id_prefix ? `[${d.department_id_prefix}]` : ''}`,
                prefix: d.department_id_prefix || d.name?.slice(0, 3) || '',
            }));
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

    const selectedLocName = useMemo(() => {
        return locations.find((l) => l.value === locationId)?.label || '';
    }, [locations, locationId]);

    const selectedDeptName = useMemo(() => {
        return departments.find((d) => d.value === departmentId)?.label || '';
    }, [departments, departmentId]);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Test Employee ID Preview"
            size="lg"
            showSubmit={false}
            cancelLabel="Close"
        >
            <Row className="g-3">
                {/* 1. Header Information Banner */}
                <Col md={12}>
                    <div className="p-2.5 rounded bg-light border d-flex align-items-center justify-content-between flex-wrap gap-2">
                        <div>
                            <span className="text-muted fs-11 d-block">Target Company</span>
                            <span className="fw-semibold text-dark fs-14">
                                {setting?.company_name || '—'}
                            </span>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                            {setting?.company_prefix && (
                                <Badge bg="primary-subtle" className="text-primary border border-primary-subtle font-monospace fs-11 px-2.5 py-1">
                                    Prefix: {setting.company_prefix}
                                </Badge>
                            )}
                            <Badge bg="secondary-subtle" className="text-secondary border font-monospace fs-11 px-2.5 py-1">
                                Format: {setting?.id_format || '—'}
                            </Badge>
                        </div>
                    </div>
                </Col>

                {/* 2. Selection Controls */}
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

                <Col md={12} className="d-flex justify-content-end">
                    <AppButton
                        variant="primary"
                        onClick={handleRunPreview}
                        loading={previewLoading}
                        disabled={!locationId || previewLoading || loadingUtils}
                        icon="solar:magnifer-linear"
                    >
                        Test Preview ID
                    </AppButton>
                </Col>

                {/* 3. Preview Result Box */}
                {previewResult && (
                    <Col md={12}>
                        <div
                            className="p-3.5 rounded-3 border"
                            style={{
                                background: 'linear-gradient(135deg, rgba(var(--bs-success-rgb), 0.04), rgba(var(--bs-primary-rgb), 0.08))',
                                borderColor: 'var(--bs-primary-border-subtle)',
                            }}
                        >
                            <div className="d-flex align-items-center justify-content-between mb-2">
                                <div className="d-flex align-items-center gap-1.5 text-success fw-bold fs-12 text-uppercase tracking-wider">
                                    <IconifyIcon icon="solar:check-circle-bold" className="fs-16" />
                                    Next Sequential ID Preview
                                </div>
                                <Badge bg="success" className="font-monospace fs-11 px-2 py-0.5">
                                    Sequence Ready
                                </Badge>
                            </div>

                            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 p-3 rounded bg-body border shadow-sm">
                                <div className="d-flex flex-column">
                                    <span className="text-muted fs-11 fw-medium text-uppercase">Projected Employee ID:</span>
                                    <span className="fs-22 fw-bold font-monospace text-primary tracking-wide">
                                        {previewResult.preview_id || previewResult.employee_id || '—'}
                                    </span>
                                </div>
                                <CopyButton
                                    text={previewResult.preview_id || previewResult.employee_id}
                                    label="Preview ID"
                                />
                            </div>

                            <Row className="g-2 mt-2 pt-2 border-top">
                                <Col sm={6} md={3}>
                                    <div className="p-2 rounded bg-light border text-center">
                                        <span className="text-muted fs-11 d-block">Company Prefix</span>
                                        <span className="font-monospace fw-semibold fs-12 text-dark">
                                            {previewResult.company_prefix || setting?.company_prefix || '—'}
                                        </span>
                                    </div>
                                </Col>
                                <Col sm={6} md={3}>
                                    <div className="p-2 rounded bg-light border text-center">
                                        <span className="text-muted fs-11 d-block">Location Prefix</span>
                                        <span className="font-monospace fw-semibold fs-12 text-dark">
                                            {previewResult.location_prefix || '—'}
                                        </span>
                                    </div>
                                </Col>
                                <Col sm={6} md={3}>
                                    <div className="p-2 rounded bg-light border text-center">
                                        <span className="text-muted fs-11 d-block">Dept Prefix</span>
                                        <span className="font-monospace fw-semibold fs-12 text-dark">
                                            {previewResult.department_prefix || '—'}
                                        </span>
                                    </div>
                                </Col>
                                <Col sm={6} md={3}>
                                    <div className="p-2 rounded bg-light border text-center">
                                        <span className="text-muted fs-11 d-block">Next Sequence #</span>
                                        <span className="font-monospace fw-semibold fs-12 text-primary">
                                            #{previewResult.next_number ?? previewResult.next_sequence_number ?? '1'}
                                        </span>
                                    </div>
                                </Col>
                            </Row>
                        </div>
                    </Col>
                )}
            </Row>
        </AppModal>
    );
};

export default PreviewEmployeeIdModal;
