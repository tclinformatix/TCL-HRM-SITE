'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Row, Col, Alert, Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import CopyButton from '@/components/ui/CopyButton';
import AppButton from '@/components/ui/AppButton';
import { employeeIdSettingsApi } from '../utils/employeeIdSettingsApi';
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
            const locList = (res?.locations || []).map((l) => ({
                value: String(l.id),
                label: `${l.name} ${l.location_id_prefix ? `[${l.location_id_prefix}]` : ''}`,
            }));
            const deptList = (res?.departments || []).map((d) => ({
                value: String(d.id),
                label: `${d.name} ${d.department_id_prefix ? `[${d.department_id_prefix}]` : ''}`,
            }));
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
            <Row className="g-3">
                {/* 1. Header Target Context */}
                <Col md={12}>
                    <div className="p-2.5 rounded bg-light border d-flex align-items-center justify-content-between flex-wrap gap-2">
                        <div>
                            <span className="text-muted fs-11 d-block">Company</span>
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
                            <Badge bg="info-subtle" className="text-info border border-info-subtle font-monospace fs-11 px-2.5 py-1">
                                Rule: {setting?.id_format || '—'}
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

                <Col md={12} className="d-flex justify-content-end">
                    <AppButton
                        variant="success"
                        onClick={handleGenerate}
                        loading={generating}
                        disabled={!locationId || generating || loadingUtils}
                        icon="solar:magic-stick-3-bold"
                    >
                        Generate Employee ID
                    </AppButton>
                </Col>

                {/* 3. Success Output Banner */}
                {generatedResult && (
                    <Col md={12}>
                        <div
                            className="p-3.5 rounded-3 border border-success"
                            style={{
                                background: 'linear-gradient(135deg, rgba(var(--bs-success-rgb), 0.08), rgba(var(--bs-success-rgb), 0.02))',
                            }}
                        >
                            <div className="d-flex align-items-center justify-content-between mb-2">
                                <div className="d-flex align-items-center gap-1.5 text-success fw-bold fs-13 text-uppercase tracking-wider">
                                    <IconifyIcon icon="solar:check-circle-bold" className="fs-18 text-success" />
                                    Employee ID Generated Successfully
                                </div>
                                <Badge bg="success" className="font-monospace fs-11 px-2.5 py-1">
                                    Assigned
                                </Badge>
                            </div>

                            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 p-3 rounded bg-body border shadow-sm my-2">
                                <div className="d-flex flex-column">
                                    <span className="text-muted fs-11 fw-medium text-uppercase">Generated Sequential ID:</span>
                                    <span className="fs-24 fw-bolder font-monospace text-success tracking-wide">
                                        {generatedResult.employee_id}
                                    </span>
                                </div>
                                <div className="d-flex align-items-center gap-2">
                                    <CopyButton
                                        text={generatedResult.employee_id}
                                        label="Generated Employee ID"
                                    />
                                </div>
                            </div>

                            <div className="d-flex flex-wrap gap-3 pt-2 text-muted fs-12">
                                <div>
                                    <span className="fw-medium text-dark">Location:</span> {generatedResult.location || '—'}
                                </div>
                                {generatedResult.department && (
                                    <div>
                                        <span className="fw-medium text-dark">Department:</span> {generatedResult.department}
                                    </div>
                                )}
                                <div>
                                    <span className="fw-medium text-dark">Company:</span> {generatedResult.company || '—'}
                                </div>
                            </div>
                        </div>
                    </Col>
                )}
            </Row>
        </AppModal>
    );
};

export default GenerateEmployeeIdModal;
