'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import { Card, Col, Row, Badge, Table, Alert, Spinner } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';
import CopyButton from '@/components/ui/CopyButton';
import AppButton from '@/components/ui/AppButton';
import { guideAnchor } from '@/guidance/anchor';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import formatDateText from '@/utils/formatDateText';
import { showToast } from '@/utils/toast';

import { employeeIdSettingsApi, extractUtilsDropdownOptions } from '../utils/employeeIdSettingsApi';
import EditEmployeeIdSettingsModal from '../modals/EditEmployeeIdSettingsModal';
import PreviewEmployeeIdModal from '../modals/PreviewEmployeeIdModal';
import GenerateEmployeeIdModal from '../modals/GenerateEmployeeIdModal';
import AnalyzeEmployeeIdModal from '../modals/AnalyzeEmployeeIdModal';

const FEATURE_NAME = 'employee-id-settings';

export default function EmployeeIdSettingsDetailsPage() {
    const params = useParams();
    const router = useRouter();
    const settingId = params?.id;

    // 1. RBAC Permissions
    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view', 'create', 'update', 'delete', 'preview', 'generate', 'analysis', 'audit-view', 'audit-view-model'
    ]);

    // 2. States & Modals
    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Modal controllers
    const editModal = useModal();
    const previewModal = useModal();
    const generateModal = useModal();
    const analyzeModal = useModal();

    // Live Testing Sandbox States
    const [sandboxLocations, setSandboxLocations] = useState([]);
    const [sandboxDepartments, setSandboxDepartments] = useState([]);
    const [sandboxLocId, setSandboxLocId] = useState('');
    const [sandboxDeptId, setSandboxDeptId] = useState('');
    const [sandboxPreview, setSandboxPreview] = useState(null);
    const [sandboxLoading, setSandboxLoading] = useState(false);
    const [sandboxGenerated, setSandboxGenerated] = useState(null);
    const [generatingId, setGeneratingId] = useState(false);

    // Diagnostics & Sync State
    const [syncLoading, setSyncLoading] = useState(false);
    const [validationResult, setValidationResult] = useState(null);
    const [validating, setValidating] = useState(false);

    const loadDetails = useCallback(async (isInitial = false) => {
        if (!settingId) return;
        if (isInitial) {
            setPageLoading(true);
        }
        try {
            const data = await employeeIdSettingsApi.getById(settingId);
            setDetails(data);

            // Load locations & departments for sandbox
            if (data?.company) {
                const utilsRes = await employeeIdSettingsApi.getUtils({
                    company_id: data.company,
                    location: 'true',
                    department: 'true',
                }).catch(() => ({}));

                const { locations: locList, departments: deptList } = extractUtilsDropdownOptions(utilsRes);

                setSandboxLocations(locList);
                setSandboxDepartments(deptList);
                if (locList.length > 0 && isInitial) {
                    setSandboxLocId(locList[0].value);
                }
            }
        } catch (err) {
            showToast(err.message || 'Failed to load employee ID setting details.', 'danger');
        } finally {
            if (isInitial) {
                setPageLoading(false);
            }
        }
    }, [settingId]);

    useEffect(() => {
        loadDetails(true);
    }, [loadDetails]);

    const handleUpdate = async (id, payload) => {
        setSubmitting(true);
        try {
            await employeeIdSettingsApi.update(id, payload);
            showToast('Employee ID settings updated successfully.', 'success');
            editModal.hide();
            await loadDetails(false);
        } catch (err) {
            showToast(err.message || 'Failed to update employee ID settings.', 'danger');
        } finally {
            setSubmitting(false);
        }
    };

    const handleSyncData = async () => {
        if (!settingId) return;
        setSyncLoading(true);
        try {
            const res = await employeeIdSettingsApi.syncWithData(settingId);
            showToast(res?.message || 'Settings synchronized with database records.', 'success');
            await loadDetails(false);
        } catch (err) {
            showToast(err.message || 'Failed to synchronize settings with existing data.', 'danger');
        } finally {
            setSyncLoading(false);
        }
    };

    const handleValidateSettings = async () => {
        if (!settingId) return;
        setValidating(true);
        try {
            const res = await employeeIdSettingsApi.validate(settingId);
            setValidationResult(res);
            showToast('Settings validated against branch configurations.', 'success');
        } catch (err) {
            showToast(err.message || 'Validation failed.', 'danger');
        } finally {
            setValidating(false);
        }
    };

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
            await loadDetails(false);
        } catch (err) {
            showToast(err.message || 'Failed to generate employee ID.', 'danger');
        } finally {
            setGeneratingId(false);
        }
    };

    const recordActions = useRecordActions({
        modelName: 'Employee ID Settings',
        basePath: '/business-company/employee-id-settings',
        deleteApiFn: employeeIdSettingsApi.delete,
        historyApiFn: employeeIdSettingsApi.getHistory,
        modelHistoryApiFn: employeeIdSettingsApi.getModelHistory,
        recordLabel: (row) => row?.company_name || 'Employee ID Settings',
        onDeleteSuccess: () => {
            router.push('/business-company/employee-id-settings');
        },
    });

    const extraHeaderActions = useMemo(() => {
        const actions = [];
        if (can.preview !== false) {
            actions.push({
                key: 'preview-id',
                label: 'Test Preview',
                icon: 'solar:eye-scan-broken',
                onClick: previewModal.show,
            });
        }
        if (can.generate !== false) {
            actions.push({
                key: 'generate-id',
                label: 'Generate Employee ID',
                icon: 'solar:magic-stick-3-broken',
                onClick: generateModal.show,
            });
        }
        if (can.analysis !== false) {
            actions.push({
                key: 'analyze-sequences',
                label: 'Analyze Sequences',
                icon: 'solar:chart-square-broken',
                onClick: analyzeModal.show,
            });
        }
        if (can.update !== false) {
            actions.push({
                key: 'sync-data',
                label: 'Synchronize Data',
                icon: 'solar:refresh-circle-broken',
                onClick: handleSyncData,
            });
            actions.push({
                key: 'validate-settings',
                label: 'Validate Settings',
                icon: 'solar:shield-check-broken',
                onClick: handleValidateSettings,
            });
        }
        return actions;
    }, [can, previewModal, generateModal, analyzeModal]);

    if (permissionsLoading || pageLoading || !details) {
        return (
            <LoadingComponent
                subName="Business & Company"
                title="Employee ID Settings"
                message="Loading employee ID settings..."
            />
        );
    }

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <DetailsPageHeader
                record={details}
                title={details?.company_name || 'Employee ID Settings'}
                subTitle={`Rule: ${details?.id_format || '—'}${details?.company_prefix ? ` | Prefix: ${details.company_prefix}` : ''}`}
                can={can}
                canUpdate={can.update}
                canDelete={can.delete}
                api={employeeIdSettingsApi}
                modelName="Employee ID Settings"
                setIsEditing={editModal.show}
                guideKey="employee-id-settings/detail"
                guideId="employee-id-settings/detail.header"
                fallbackUrl="/business-company/employee-id-settings"
                showDelete={can.delete}
                onDeleteSuccess={() => router.push('/business-company/employee-id-settings')}
                historyFetchData={() => employeeIdSettingsApi.getHistory(settingId)}
                extraActions={extraHeaderActions}
            />

            <Row className="g-3">
                {/* 1. Configuration Specifications Card */}
                <Col xl={12} {...guideAnchor('employee-id-settings/detail.config')}>
                    <DetailsCard title="Configuration Specifications">
                        <DetailsField label="Company" value={details?.company_name || '—'} />
                        <DetailsField label="Company Prefix">
                            {details?.company_prefix ? (
                                <Badge bg="primary-subtle" className="text-primary border border-primary-subtle font-monospace fs-12 px-2 py-1">
                                    {details.company_prefix}
                                </Badge>
                            ) : (
                                '—'
                            )}
                        </DetailsField>
                        <DetailsField label="Format Template Code" value={details?.id_format || '—'} fontMonospace />
                        <DetailsField label="Format Display" value={details?.id_format_display || '—'} />
                        <DetailsField label="Included Prefixes">
                            <div className="d-flex flex-wrap gap-1 align-items-center">
                                <Badge
                                    bg={details?.use_company_prefix ? 'success-subtle' : 'light'}
                                    className={`fs-11 px-2 py-1 border ${
                                        details?.use_company_prefix ? 'text-success border-success-subtle' : 'text-muted border-secondary-subtle'
                                    }`}
                                >
                                    Company: {details?.use_company_prefix ? 'ON' : 'OFF'}
                                </Badge>
                                <Badge
                                    bg={details?.use_location_prefix ? 'success-subtle' : 'light'}
                                    className={`fs-11 px-2 py-1 border ${
                                        details?.use_location_prefix ? 'text-success border-success-subtle' : 'text-muted border-secondary-subtle'
                                    }`}
                                >
                                    Location: {details?.use_location_prefix ? 'ON' : 'OFF'}
                                </Badge>
                                <Badge
                                    bg={details?.use_department_prefix ? 'success-subtle' : 'light'}
                                    className={`fs-11 px-2 py-1 border ${
                                        details?.use_department_prefix ? 'text-success border-success-subtle' : 'text-muted border-secondary-subtle'
                                    }`}
                                >
                                    Dept: {details?.use_department_prefix ? 'ON' : 'OFF'}
                                </Badge>
                            </div>
                        </DetailsField>
                        <DetailsField label="Numeric Length" value={`${details?.id_length ?? 4} digits`} />
                        <DetailsField label="Padding Style" value={details?.padding_type_display || (details?.padding_type === '0' ? 'Zero Padding' : 'No Padding')} />
                        <DetailsField label="Starting Number" value={`# ${details?.starting_number ?? 1}`} fontMonospace />
                        <DetailsField label="Separator" value={details?.separator ? `"${details.separator}"` : 'None (Empty)'} fontMonospace />
                        <DetailsField label="Prefix Case Style">
                            <Badge bg="info-subtle" className="text-info border border-info-subtle fs-11 px-2 py-1">
                                {details?.case_format_display || details?.case_format || 'UPPERCASE'}
                            </Badge>
                        </DetailsField>
                        <DetailsField label="Analyze Existing IDs">
                            {details?.analyze_existing_ids ? (
                                <span className="text-success fs-12 fw-medium d-inline-flex align-items-center gap-1">
                                    <IconifyIcon icon="solar:check-circle-bold" className="fs-14" /> Enabled (Auto-sync)
                                </span>
                            ) : (
                                <span className="text-muted fs-12">Disabled</span>
                            )}
                        </DetailsField>
                        <DetailsField label="Allow Duplicates" value={details?.allow_duplicates ? 'Yes (Warning)' : 'No (Strict Uniqueness)'} />
                        <DetailsField label="Status">
                            <StatusBadge value={details?.is_active ? 'Active' : 'Inactive'} />
                        </DetailsField>
                        <DetailsField
                            label="Created At"
                            value={details?.created_at ? formatDateText(details.created_at) : '—'}
                            fontMonospace
                        />
                        <DetailsField
                            label="Last Updated"
                            value={details?.updated_at ? formatDateText(details.updated_at) : '—'}
                            fontMonospace
                        />
                    </DetailsCard>
                </Col>

                {/* 2. Embedded Live Generator & Interactive Sandbox */}
                <Col xl={12} {...guideAnchor('employee-id-settings/detail.sandbox')}>
                    <Card className="border shadow-none">
                        <Card.Header className="bg-body-tertiary border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <div className="d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:magic-stick-3-bold-duotone" className="text-primary fs-18" />
                                <span className="fw-semibold text-body-emphasis fs-14">Live Interactive Sandbox & Generator</span>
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
                                </Col>
                            </Row>

                            {/* Generated ID Banner */}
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

                            {/* Preview ID Banner */}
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
                                        <CopyButton text={sandboxPreview.preview_id || sandboxPreview.employee_id} label="Preview ID" />
                                    </div>
                                </div>
                            )}
                        </Card.Body>
                    </Card>
                </Col>

                {/* 3. Branch Combinations Preview Table */}
                {details?.combinations_preview && details.combinations_preview.length > 0 && (
                    <Col xl={12}>
                        <Card className="border shadow-none">
                            <Card.Header className="bg-body-tertiary border-bottom d-flex align-items-center justify-content-between">
                                <div className="d-flex align-items-center gap-2">
                                    <IconifyIcon icon="solar:map-point-wave-bold-duotone" className="text-primary fs-18" />
                                    <span className="fw-semibold text-body-emphasis fs-14">Branch Combinations Preview</span>
                                </div>
                                <Badge bg="secondary-subtle" className="text-secondary fs-11">
                                    {details.combinations_preview.length} Branches Sampled
                                </Badge>
                            </Card.Header>
                            <div className="table-responsive">
                                <Table hover className="table-centered table-nowrap mb-0 fs-13">
                                    <thead className="table-light">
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
                                                    <Badge bg="info-subtle" className="text-info border border-info-subtle font-monospace fs-11">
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

                {/* 4. Diagnostics & Synchronization Operations */}
                <Col xl={12} {...guideAnchor('employee-id-settings/detail.diagnostics')}>
                    <Card className="border shadow-none">
                        <Card.Header className="bg-body-tertiary border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <div className="d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:shield-check-bold-duotone" className="text-primary fs-18" />
                                <span className="fw-semibold text-body-emphasis fs-14">Diagnostics & Synchronization Operations</span>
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
                                            <thead>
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
                                                            <Badge bg={v.valid ? 'success-subtle' : 'danger-subtle'} className={v.valid ? 'text-success' : 'text-danger'}>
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
                                        Synchronizing recalculates the highest used ID sequence numbers across all active locations and departments to prevent sequence collisions.
                                    </span>
                                </div>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Modals */}
            <EditEmployeeIdSettingsModal
                show={editModal.open}
                onHide={editModal.hide}
                onSubmit={handleUpdate}
                record={details}
                submitting={submitting}
            />

            <PreviewEmployeeIdModal
                show={previewModal.open}
                onHide={previewModal.hide}
                setting={details}
            />

            <GenerateEmployeeIdModal
                show={generateModal.open}
                onHide={generateModal.hide}
                setting={details}
                onGenerated={loadDetails}
            />

            <AnalyzeEmployeeIdModal
                show={analyzeModal.open}
                onHide={analyzeModal.hide}
                setting={details}
            />

            <ModuleActionModals recordActions={recordActions} />
        </PageAccessGuard>
    );
}
