'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Row, Col, Badge, Modal } from 'react-bootstrap';
import { useParams, useRouter } from 'next/navigation';

import PageAccessGuard from '@/components/guards/PageAccessGuard';
import PageTitle from '@/components/ui/PageTitle';
import LoadingComponent from '@/components/ui/LoadingComponent';
import StatusBadge from '@/components/ui/StatusBadge';
import KpiTile from '@/components/ui/KpiTile';
import DetailsPageHeader from '@/components/details/DetailsPageHeader';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

import useModulePermissions from '@/hooks/useModulePermissions';
import { useModal } from '@/hooks/useModalView';
import { showToast } from '@/utils/toast';
import formatDate from '@/utils/formatDate';
import myLeaveRequestApi from '../utils/myLeaveRequestApi';
import EditLeaveRequestModal from '../modals/EditLeaveRequestModal';

const FEATURE_NAME = 'my-leave-requests';
const LIST_URL = '/leave-management/my-leave-requests';

const getDocInfo = (doc, idx) => {
    const docUrl = typeof doc === 'string' ? doc : (doc?.file || doc?.document || doc?.url || '');
    let docName = doc?.name;
    if (!docName && docUrl) {
        try {
            const urlParts = docUrl.split('/');
            const rawFileName = urlParts[urlParts.length - 1];
            if (rawFileName) {
                docName = decodeURIComponent(rawFileName.split('?')[0]);
            }
        } catch {
            docName = `Document #${idx + 1}`;
        }
    }
    if (!docName) docName = `Document #${idx + 1}`;

    const ext = docName.split('.').pop()?.toLowerCase() || '';
    const isImage = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext);

    let icon = 'solar:document-text-bold-duotone';
    let iconBg = 'bg-primary-subtle text-primary';
    let badgeBg = 'primary-subtle';
    let badgeText = 'primary';

    if (['pdf'].includes(ext)) {
        icon = 'solar:file-text-bold-duotone';
        iconBg = 'bg-danger-subtle text-danger';
        badgeBg = 'danger-subtle';
        badgeText = 'danger';
    } else if (isImage) {
        icon = 'solar:gallery-bold-duotone';
        iconBg = 'bg-info-subtle text-info';
        badgeBg = 'info-subtle';
        badgeText = 'info';
    } else if (['doc', 'docx'].includes(ext)) {
        icon = 'solar:document-bold-duotone';
        iconBg = 'bg-primary-subtle text-primary';
        badgeBg = 'primary-subtle';
        badgeText = 'primary';
    } else if (['xls', 'xlsx', 'csv'].includes(ext)) {
        icon = 'solar:table-bold-duotone';
        iconBg = 'bg-success-subtle text-success';
        badgeBg = 'success-subtle';
        badgeText = 'success';
    } else if (['zip', 'rar', '7z'].includes(ext)) {
        icon = 'solar:archive-bold-duotone';
        iconBg = 'bg-warning-subtle text-warning';
        badgeBg = 'warning-subtle';
        badgeText = 'warning';
    }

    return { docUrl, docName, ext: ext ? ext.toUpperCase() : 'FILE', isImage, icon, iconBg, badgeBg, badgeText };
};

const MyLeaveRequestDetailsPage = () => {
    const params = useParams();
    const router = useRouter();
    const leaveId = params?.id;

    const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
        'view',
        'update',
        'delete',
        'cancel',
        'export',
        'audit-view',
    ]);

    const [details, setDetails] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [formErrors, setFormErrors] = useState({});
    const [previewImage, setPreviewImage] = useState({ show: false, url: '', name: '' });

    const editModal = useModal();

    const loadDetails = useCallback(async () => {
        if (!leaveId) return;
        setPageLoading(true);
        try {
            const data = await myLeaveRequestApi.getById(leaveId);
            setDetails(data);
        } catch (err) {
            showToast(err.message || 'Failed to load leave request details.', 'danger');
            setDetails(null);
        } finally {
            setPageLoading(false);
        }
    }, [leaveId]);

    useEffect(() => {
        loadDetails();
    }, [loadDetails]);

    const handleUpdate = async (recordId, payload) => {
        setSubmitting(true);
        setFormErrors({});
        try {
            await myLeaveRequestApi.update(recordId || leaveId, payload);
            showToast('Leave request updated successfully.', 'success');
            editModal.hide();
            await loadDetails();
        } catch (err) {
            showToast(err.message || 'Failed to update leave request.', 'danger');
            try {
                const parsed = JSON.parse(err.message);
                if (parsed && typeof parsed === 'object') {
                    setFormErrors(parsed);
                }
            } catch (e) {
                // Ignore parse errors
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteSuccess = useCallback(() => {
        router.push(LIST_URL);
    }, [router]);

    // Adapt approvals array into standard signatory_details schema for DetailsPageHeader
    const transformedSignatoryDetails = useMemo(() => {
        if (!Array.isArray(details?.approvals) || details.approvals.length === 0) return null;
        const result = {};
        details.approvals.forEach((layer) => {
            const seq = String(layer.layer_number ?? Object.keys(result).length + 1);
            result[seq] = (layer.all_signatories || []).map((sig) => ({
                pk: sig.approval_id,
                sequence_approver_informtion: {
                    id: sig.employee_id,
                    full_name: sig.employee_name,
                    designation: sig.designation,
                },
                status: sig.status,
                layer_final_status: layer.layer_status || sig.status,
                comments: sig.comments,
                action_at: sig.action_date,
                can_approve: false,
                can_reject: false,
            }));
        });
        return result;
    }, [details?.approvals]);

    if (permissionsLoading || pageLoading) {
        return (
            <LoadingComponent
                subName="Leave Management"
                title="Leave Request"
                message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
            />
        );
    }

    const policy = details?.leave_policy || {};
    const approvals = Array.isArray(details?.approvals) ? details.approvals : [];
    const documents = Array.isArray(details?.documents) ? details.documents : [];

    const isPending = String(details?.status || '').toLowerCase() === 'pending';

    const getStatusVariant = (status) => {
        const s = String(status || '').toLowerCase();
        if (s === 'approved') return 'success';
        if (s === 'pending') return 'warning';
        if (s === 'rejected' || s === 'cancelled') return 'danger';
        return 'secondary';
    };

    return (
        <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
            <div className="details-anim-container">
                <style dangerouslySetInnerHTML={{
                    __html: `
                    @keyframes detailsFadeSlideIn {
                        from {
                            opacity: 0;
                            transform: translateY(12px);
                        }
                        to {
                            opacity: 1;
                            transform: translateY(0);
                        }
                    }

                    .details-anim-container {
                        animation: detailsFadeSlideIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                    }

                    .kpi-hover-card {
                        transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s ease !important;
                    }
                    .kpi-hover-card:hover {
                        transform: translateY(-3px) !important;
                        box-shadow: 0 8px 20px -4px rgba(0, 0, 0, 0.12) !important;
                    }

                    .doc-tile-hover {
                        transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s ease, border-color 0.25s ease !important;
                    }
                    .doc-tile-hover:hover {
                        transform: translateY(-3px) !important;
                        box-shadow: 0 8px 20px -4px rgba(0, 0, 0, 0.14) !important;
                        border-color: rgba(var(--bs-primary-rgb), 0.4) !important;
                    }
                    .doc-tile-hover .doc-icon-wrapper {
                        transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
                    }
                    .doc-tile-hover:hover .doc-icon-wrapper {
                        transform: scale(1.12) rotate(4deg) !important;
                    }
                    `
                }} />

                <PageTitle title={`Leave Request #${leaveId}`} />

                <DetailsPageHeader
                    record={{
                        ...details,
                        id: details?.id,
                        can_cancel: details?.can_cancel,
                        can_update: details?.can_update,
                        can_edit: details?.can_update,
                        signatory_details: transformedSignatoryDetails,
                    }}
                    signatory_details={transformedSignatoryDetails}
                    showSignatory={Boolean(transformedSignatoryDetails)}
                    title={policy.leave_type || 'Leave Request'}
                    can={can}
                    api={myLeaveRequestApi}
                    modelName="Leave Request"
                    fallbackUrl={LIST_URL}
                    setIsEditing={editModal.show}
                    canUpdate={Boolean(can.update && details?.can_update)}
                    canExport={Boolean(can.export)}
                    onWorkflowSuccess={loadDetails}
                    onDeleteSuccess={handleDeleteSuccess}
                    canDelete={Boolean(can.delete && String(details?.status || '').toLowerCase() === 'draft')}
                    deleteMessage="Are you sure you want to delete this leave request? This cannot be undone."
                    showHistory={false}
                    subTitle={
                        details
                            ? `Application #${details.id} | Period: ${formatDate(details.leave_start_date, '—')} to ${formatDate(details.leave_end_date, '—')} (${details.leave_days} ${details.leave_days === 1 ? 'Day' : 'Days'})`
                            : ''
                    }
                />

                {/* KPI Metrics Strip */}
                <Row className="g-2 mb-3">
                    <Col xs={6} lg={3}>
                        <div className="kpi-hover-card h-100">
                            <KpiTile
                                label="Requested Duration"
                                value={`${details?.leave_days || 0} ${details?.leave_days === 1 ? 'Day' : 'Days'}`}
                                icon="solar:calendar-broken"
                                variant="primary"
                                sub={`${formatDate(details?.leave_start_date, '—')} to ${formatDate(details?.leave_end_date, '—')}`}
                            />
                        </div>
                    </Col>
                    <Col xs={6} lg={3}>
                        <div className="kpi-hover-card h-100">
                            <KpiTile
                                label="Leave Type"
                                value={policy.leave_type || '—'}
                                icon="solar:tag-broken"
                                variant="info"
                                sub={`${policy.leave_days_per_year || 0} Days/Year Entitlement`}
                            />
                        </div>
                    </Col>
                    <Col xs={6} lg={3}>
                        <div className="kpi-hover-card h-100">
                            <KpiTile
                                label="Current Status"
                                value={details?.status || '—'}
                                icon="solar:shield-check-broken"
                                variant={getStatusVariant(details?.status)}
                                sub={`Application #${details?.id || '—'}`}
                            />
                        </div>
                    </Col>
                    <Col xs={6} lg={3}>
                        <div className="kpi-hover-card h-100">
                            <KpiTile
                                label="Approval Workflow"
                                value={approvals.length > 0 ? `${approvals.length} Step(s)` : details?.status || 'Pending'}
                                icon="solar:user-check-broken"
                                variant="success"
                                sub={isPending ? 'Awaiting Signatory Action' : 'Workflow Completed'}
                            />
                        </div>
                    </Col>
                </Row>

                <Row className="g-3">
                    {/* Leave Specifications */}
                    <Col md={12}>
                        <DetailsCard title="Leave Specifications">
                            <DetailsField
                                label="Leave Type"
                                value={policy.leave_type}
                                xl={3} lg={3} md={6} sm={12}
                            />
                            <DetailsField
                                label="Annual Entitlement"
                                value={policy.leave_days_per_year ? `${policy.leave_days_per_year} Days / Year` : '—'}
                                xl={3} lg={3} md={6} sm={12}
                            />
                            <DetailsField
                                label="Start Date"
                                value={formatDate(details?.leave_start_date, '—')}
                                xl={3} lg={3} md={6} sm={12}
                            />
                            <DetailsField
                                label="End Date"
                                value={formatDate(details?.leave_end_date, '—')}
                                xl={3} lg={3} md={6} sm={12}
                            />
                            <DetailsField
                                label="Total Days"
                                value={`${details?.leave_days} ${details?.leave_days === 1 ? 'Day' : 'Days'}`}
                                xl={3} lg={3} md={6} sm={12}
                            />
                            <DetailsField
                                label="Applied On"
                                value={formatDate(details?.created_at, '—')}
                                xl={3} lg={3} md={6} sm={12}
                            />
                            <DetailsField
                                label="Includes Holidays"
                                value={policy.include_holidays ? 'Yes' : 'No'}
                                xl={3} lg={3} md={6} sm={12}
                            />
                            <DetailsField
                                label="Special Leave"
                                value={policy.is_special_leave ? 'Yes' : 'No'}
                                xl={3} lg={3} md={6} sm={12}
                            />
                            <DetailsField label="Status" xl={12} lg={12} md={12} sm={12}>
                                <StatusBadge value={details?.status} />
                            </DetailsField>
                        </DetailsCard>
                    </Col>
                </Row>

                {/* 3. Reason for Leave */}
                <Row className="g-3 mt-1">
                    <Col md={12}>
                        <DetailsCard title="Reason for Leave">
                            <DetailsField label="Statement / Purpose" xl={12} lg={12} md={12} sm={12}>
                                <div
                                    className="p-3 rounded fs-13 text-dark border bg-light"
                                    style={{ whiteSpace: 'pre-wrap' }}
                                >
                                    {details?.leave_reason || 'No statement or reason provided.'}
                                </div>
                            </DetailsField>
                        </DetailsCard>
                    </Col>
                </Row>

                {/* 4. Policy Terms & Conditions */}
                {policy.terms_and_conditions && (
                    <Row className="g-3 mt-1">
                        <Col md={12}>
                            <DetailsCard title="Policy Terms & Guidelines">
                                <DetailsField label="Terms and Conditions" xl={12} lg={12} md={12} sm={12}>
                                    <div
                                        className="p-3 rounded fs-13 text-muted border bg-white"
                                        style={{ whiteSpace: 'pre-wrap' }}
                                    >
                                        {policy.terms_and_conditions}
                                    </div>
                                </DetailsField>
                            </DetailsCard>
                        </Col>
                    </Row>
                )}

                {/* 5. Supporting Documents */}
                {documents.length > 0 && (
                    <Row className="g-3 mt-1">
                        <Col md={12}>
                            <DetailsCard title={`Supporting Documents (${documents.length})`}>
                                <Col xs={12}>
                                    <Row className="g-3 my-1">
                                        {documents.map((doc, idx) => {
                                            const { docUrl, docName, ext, isImage, icon, iconBg, badgeBg, badgeText } = getDocInfo(doc, idx);
                                            return (
                                                <Col xs={12} sm={6} lg={4} key={idx}>
                                                    <div
                                                        className="doc-tile-hover p-3 rounded-3 border bg-light d-flex align-items-center justify-content-between h-100 shadow-none"
                                                        style={{ cursor: docUrl ? 'pointer' : 'default' }}
                                                        onClick={() => {
                                                            if (!docUrl) return;
                                                            if (isImage) {
                                                                setPreviewImage({ show: true, url: docUrl, name: docName });
                                                            } else {
                                                                window.open(docUrl, '_blank');
                                                            }
                                                        }}
                                                    >
                                                        <div className="d-flex align-items-center gap-3 overflow-hidden me-2">
                                                            <div
                                                                className={`doc-icon-wrapper rounded-2 d-flex align-items-center justify-content-center flex-shrink-0 ${iconBg}`}
                                                                style={{ width: '42px', height: '42px' }}
                                                            >
                                                                <IconifyIcon icon={icon} className="fs-22" />
                                                            </div>
                                                            <div className="overflow-hidden">
                                                                <div className="fw-semibold text-dark text-truncate fs-13" title={docName}>
                                                                    {docName}
                                                                </div>
                                                                <div className="d-flex align-items-center gap-2 mt-1">
                                                                    <Badge bg={badgeBg} text={badgeText} className="px-2 py-0.5 fs-10 fw-semibold text-uppercase">
                                                                        {ext}
                                                                    </Badge>
                                                                    <span className="text-muted fs-11">Attachment #{idx + 1}</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="d-flex align-items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                                                            {isImage && docUrl && (
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-sm btn-icon btn-light rounded-circle border"
                                                                    title="Preview Image"
                                                                    onClick={() => setPreviewImage({ show: true, url: docUrl, name: docName })}
                                                                >
                                                                    <IconifyIcon icon="solar:eye-broken" className="fs-15 text-primary" />
                                                                </button>
                                                            )}
                                                            {docUrl && (
                                                                <a
                                                                    href={docUrl}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    download
                                                                    className="btn btn-sm btn-icon btn-light rounded-circle border"
                                                                    title="Open / Download"
                                                                >
                                                                    <IconifyIcon icon="solar:download-broken" className="fs-15 text-muted" />
                                                                </a>
                                                            )}
                                                        </div>
                                                    </div>
                                                </Col>
                                            );
                                        })}
                                    </Row>
                                </Col>
                            </DetailsCard>
                        </Col>
                    </Row>
                )}

                <EditLeaveRequestModal
                    show={editModal.open}
                    onHide={editModal.hide}
                    onSubmit={handleUpdate}
                    record={details}
                    submitting={submitting}
                    formErrors={formErrors}
                />

                {/* Supporting Document Lightbox Preview Modal */}
                <Modal
                    show={previewImage.show}
                    onHide={() => setPreviewImage({ show: false, url: '', name: '' })}
                    centered
                    size="lg"
                    backdrop="static"
                >
                    <Modal.Header closeButton className="py-2 px-3">
                        <Modal.Title className="fs-14 fw-semibold text-truncate d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:gallery-bold-duotone" className="fs-18 text-info" />
                            {previewImage.name}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body className="p-3 text-center bg-light">
                        {previewImage.url && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                                src={previewImage.url}
                                alt={previewImage.name}
                                className="img-fluid rounded border shadow-sm"
                                style={{ maxHeight: '75vh', objectFit: 'contain' }}
                            />
                        )}
                    </Modal.Body>
                    <Modal.Footer className="py-2 px-3 d-flex justify-content-between align-items-center">
                        <small className="text-muted fs-12">Click outside or press Esc to close</small>
                        {previewImage.url && (
                            <a
                                href={previewImage.url}
                                download
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
                            >
                                <IconifyIcon icon="solar:download-broken" className="fs-14" />
                                Download Original
                            </a>
                        )}
                    </Modal.Footer>
                </Modal>
            </div>
        </PageAccessGuard>
    );
};

export default MyLeaveRequestDetailsPage;
