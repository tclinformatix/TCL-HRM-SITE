'use client';

import React, { useEffect, useState } from 'react';
import { Card, Col, Row, Badge, Table } from 'react-bootstrap';
import {
  AppButton,
  IconifyIcon,
  StatusBadge,
  guideAnchor,
  showToast,
  useDropdownSource,
} from '@/core';
import CopyButton from '@/components/ui/CopyButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import {
  employeeIdSettingsApi,
  extractUtilsDropdownOptions,
} from '../utils/employeeIdSettingsApi';

export default function EmployeeIdSandboxSection({ details, can = {}, onReload }) {
  const [sandboxLocId, setSandboxLocId] = useState('');
  const [sandboxDeptId, setSandboxDeptId] = useState('');
  const [sandboxPreview, setSandboxPreview] = useState(null);
  const [sandboxLoading, setSandboxLoading] = useState(false);
  const [sandboxGenerated, setSandboxGenerated] = useState(null);
  const [generatingId, setGeneratingId] = useState(false);

  const [syncLoading, setSyncLoading] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [validating, setValidating] = useState(false);

  const { data: utilsRaw } = useDropdownSource('location', {
    utilsApi: (p) =>
      employeeIdSettingsApi.getUtils({
        ...p,
        company_id: details?.company,
        location: 'true',
        department: 'true',
      }),
    companyId: details?.company,
    enabled: Boolean(details?.company),
  });

  // Load full locations + departments once for sandbox using existing helper
  const [sandboxLocations, setSandboxLocations] = useState([]);
  const [sandboxDepartments, setSandboxDepartments] = useState([]);

  useEffect(() => {
    let cancelled = false;
    if (!details?.company) return undefined;

    employeeIdSettingsApi
      .getUtils({
        company_id: details.company,
        location: 'true',
        department: 'true',
      })
      .then((res) => {
        if (cancelled) return;
        const { locations, departments } = extractUtilsDropdownOptions(res);
        setSandboxLocations(locations);
        setSandboxDepartments(departments);
        setSandboxLocId((prev) => prev || locations[0]?.value || '');
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [details?.company, utilsRaw]);

  const handleRunSandboxPreview = async () => {
    if (!sandboxLocId) {
      showToast('Please select a branch location.', 'warning');
      return;
    }
    setSandboxLoading(true);
    setSandboxGenerated(null);
    try {
      const res = await employeeIdSettingsApi.preview({
        location_id: sandboxLocId,
        department_id: sandboxDeptId || undefined,
        company_id: details?.company,
        setting_id: details?.id,
      });
      setSandboxPreview(res);
    } catch (err) {
      showToast(err.message || 'Failed to preview employee ID.', 'danger');
    } finally {
      setSandboxLoading(false);
    }
  };

  const handleRunSandboxGenerate = async () => {
    if (!sandboxLocId) {
      showToast('Please select a branch location.', 'warning');
      return;
    }
    setGeneratingId(true);
    try {
      const res = await employeeIdSettingsApi.generate({
        location_id: sandboxLocId,
        department_id: sandboxDeptId || undefined,
      });
      setSandboxGenerated(res);
      showToast(`Employee ID '${res.employee_id}' generated successfully!`, 'success');
      await onReload?.();
    } catch (err) {
      showToast(err.message || 'Failed to generate employee ID.', 'danger');
    } finally {
      setGeneratingId(false);
    }
  };

  const handleValidateSettings = async () => {
    if (!details?.id) return;
    setValidating(true);
    try {
      const res = await employeeIdSettingsApi.validate(details.id);
      setValidationResult(res);
      showToast('Settings validated against branch configurations.', 'success');
    } catch (err) {
      showToast(err.message || 'Validation failed.', 'danger');
    } finally {
      setValidating(false);
    }
  };

  const handleSyncData = async () => {
    if (!details?.id) return;
    setSyncLoading(true);
    try {
      const res = await employeeIdSettingsApi.syncWithData(details.id);
      showToast(res?.message || 'Settings synchronized with database records.', 'success');
      await onReload?.();
    } catch (err) {
      showToast(err.message || 'Failed to synchronize settings with existing data.', 'danger');
    } finally {
      setSyncLoading(false);
    }
  };

  return (
    <Row className="g-3 mb-3">
      {/* 1. Embedded Live Generator & Interactive Sandbox */}
      <Col xl={12} {...guideAnchor('employee-id-settings/detail.sandbox')}>
        <Card className="border shadow-none mb-0">
          <Card.Header className="bg-body-tertiary border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:magic-stick-3-bold-duotone" className="text-primary fs-18" />
              <span className="fw-semibold text-body-emphasis fs-14">
                Live Interactive Sandbox &amp; Generator
              </span>
            </div>
            <span className="text-muted fs-12">
              Test preview or generate next sequential ID for any branch
            </span>
          </Card.Header>
          <Card.Body className="p-3">
            <Row className="g-3 align-items-end">
              <Col md={4} sm={6} {...guideAnchor('employee-id-settings/detail.sandbox-location')}>
                <UniversalSearchableDropdown
                  label="Select Branch / Location"
                  options={sandboxLocations}
                  value={sandboxLocId}
                  onChange={(e) => setSandboxLocId(e.target.value)}
                  placeholder="Select Location"
                  required={true}
                  showIcon={false}
                />
              </Col>
              <Col md={4} sm={6}>
                <UniversalSearchableDropdown
                  label="Select Department (Optional)"
                  options={sandboxDepartments}
                  value={sandboxDeptId}
                  onChange={(e) => setSandboxDeptId(e.target.value)}
                  placeholder="Select Department (Optional)"
                  showIcon={false}
                />
              </Col>
              <Col md={4} sm={12} className="d-flex gap-2">
                {can.preview !== false && (
                  <AppButton
                    variant="outline-primary"
                    className="w-50"
                    onClick={handleRunSandboxPreview}
                    {...guideAnchor('employee-id-settings/detail.sandbox-preview')}
                    loading={sandboxLoading}
                    disabled={!sandboxLocId || sandboxLoading || generatingId}
                    icon="solar:magnifer-linear"
                  >
                    Test Preview
                  </AppButton>
                )}
                {can.generate !== false && (
                  <AppButton
                    variant="success"
                    className="w-50"
                    onClick={handleRunSandboxGenerate}
                    {...guideAnchor('employee-id-settings/detail.sandbox-generate')}
                    loading={generatingId}
                    disabled={!sandboxLocId || generatingId || sandboxLoading}
                    icon="solar:magic-stick-3-bold"
                  >
                    Generate ID
                  </AppButton>
                )}
              </Col>
            </Row>

            {sandboxGenerated && (
              <div className="mt-3 p-3 rounded-3 border bg-body-tertiary d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div className="d-flex align-items-center gap-2">
                  <div
                    className="avatar-xs rounded-circle bg-success-subtle text-success d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: 32, height: 32 }}
                  >
                    <IconifyIcon icon="solar:check-circle-bold" className="fs-18" />
                  </div>
                  <div>
                    <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">
                      Generated Sequential ID
                    </span>
                    <span className="fs-18 fw-bolder font-monospace text-success tracking-wide">
                      {sandboxGenerated.employee_id}
                    </span>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <StatusBadge value="assigned" status_display="Next available" />
                  <CopyButton text={sandboxGenerated.employee_id} label="Generated ID" />
                </div>
              </div>
            )}

            {sandboxPreview && !sandboxGenerated && (
              <div className="mt-3 p-3 rounded-3 border bg-body-tertiary d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div className="d-flex align-items-center gap-2">
                  <div
                    className="avatar-xs rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: 32, height: 32 }}
                  >
                    <IconifyIcon icon="solar:eye-scan-bold" className="fs-18" />
                  </div>
                  <div>
                    <span className="text-muted fs-11 text-uppercase fw-semibold d-block mb-1">
                      Projected Next ID
                    </span>
                    <span className="fs-18 fw-bolder font-monospace text-primary tracking-wide">
                      {sandboxPreview.preview_id || sandboxPreview.employee_id}
                    </span>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <span className="badge badge-soft-primary border border-primary border-opacity-25 font-monospace fs-11 px-2 py-1">
                    Seq #{sandboxPreview.next_number ?? sandboxPreview.next_sequence_number ?? 1}
                  </span>
                  <CopyButton
                    text={sandboxPreview.preview_id || sandboxPreview.employee_id}
                    label="Preview ID"
                  />
                </div>
              </div>
            )}
          </Card.Body>
        </Card>
      </Col>

      {/* 2. Branch Combinations Preview Table */}
      {Array.isArray(details?.combinations_preview) && details.combinations_preview.length > 0 && (
        <Col xl={12}>
          <Card className="border shadow-none mb-0">
            <Card.Header className="bg-body-tertiary border-bottom d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:map-point-wave-bold-duotone" className="text-primary fs-18" />
                <span className="fw-semibold text-body-emphasis fs-14">
                  Branch Combinations Preview
                </span>
              </div>
              <Badge bg="secondary-subtle" className="text-secondary fs-11">
                {details.combinations_preview.length} Branches Sampled
              </Badge>
            </Card.Header>
            <div className="table-responsive">
              <Table hover className="table-centered table-nowrap mb-0 fs-13">
                <thead className="bg-body-tertiary text-uppercase fs-11 text-muted">
                  <tr>
                    <th>Location / Branch</th>
                    <th>Location Prefix</th>
                    <th>Projected ID Format</th>
                    <th className="text-center">Next Sequence #</th>
                  </tr>
                </thead>
                <tbody>
                  {details.combinations_preview.map((comb, idx) => (
                    <tr key={idx}>
                      <td className="fw-semibold text-body-emphasis">{comb.location_name}</td>
                      <td>
                        <Badge
                          bg="info-subtle"
                          className="text-info border border-info-subtle font-monospace fs-11"
                        >
                          {comb.location_prefix || '—'}
                        </Badge>
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <span className="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace fs-12 px-2 py-1">
                            {comb.preview_id || '—'}
                          </span>
                          <CopyButton text={comb.preview_id} label="Preview ID" />
                        </div>
                      </td>
                      <td className="text-center font-monospace fw-semibold text-muted">
                        #{comb.next_number ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Card>
        </Col>
      )}

      {/* 3. Diagnostics & Synchronization Operations */}
      <Col xl={12} {...guideAnchor('employee-id-settings/detail.diagnostics')}>
        <Card className="border shadow-none mb-0">
          <Card.Header className="bg-body-tertiary border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:shield-check-bold-duotone" className="text-primary fs-18" />
              <span className="fw-semibold text-body-emphasis fs-14">
                Diagnostics &amp; Synchronization Operations
              </span>
            </div>
            <div className="d-flex gap-2">
              <AppButton
                variant="outline-secondary"
                size="sm"
                onClick={handleValidateSettings}
                {...guideAnchor('employee-id-settings/detail.validate')}
                loading={validating}
                icon="solar:shield-check-broken"
              >
                Validate Rules
              </AppButton>
              <AppButton
                variant="outline-primary"
                size="sm"
                onClick={handleSyncData}
                {...guideAnchor('employee-id-settings/detail.sync')}
                loading={syncLoading}
                icon="solar:refresh-circle-broken"
              >
                Sync Sequence Counters
              </AppButton>
            </div>
          </Card.Header>
          <Card.Body className="p-3">
            {validationResult ? (
              <div>
                <div className="d-flex align-items-center gap-2 mb-2 text-success fw-semibold fs-13">
                  <IconifyIcon icon="solar:check-circle-bold" className="fs-16" />
                  Validation Complete for {validationResult.company}
                </div>
                <div className="table-responsive">
                  <Table size="sm" className="mb-0 fs-12">
                    <thead className="bg-body-tertiary">
                      <tr>
                        <th>Location</th>
                        <th>Status</th>
                        <th>Sample ID</th>
                        <th>Message</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(validationResult.validation_results || []).map((v, i) => (
                        <tr key={i}>
                          <td>{v.location_name}</td>
                          <td>
                            <Badge
                              bg={v.valid ? 'success-subtle' : 'danger-subtle'}
                              className={v.valid ? 'text-success' : 'text-danger'}
                            >
                              {v.valid ? 'Valid' : 'Invalid'}
                            </Badge>
                          </td>
                          <td className="font-monospace text-primary">{v.preview_id || '—'}</td>
                          <td className="text-muted">{v.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </div>
            ) : (
              <div className="text-muted fs-13 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:info-circle-linear" className="fs-16 text-primary" />
                <span>
                  Synchronizing recalculates the highest used ID sequence numbers across all active
                  locations and departments to prevent sequence collisions.
                </span>
              </div>
            )}
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
}
