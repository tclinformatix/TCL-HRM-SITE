'use client';

import { useState } from 'react';
import { Badge, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useModal } from '@/hooks/useModalView';
import { boqHeaderApi } from '../utils/boqDetailApi';
import BoqModal from '../../../components/BoqModal';
import formatDateText from '@/utils/formatDateText';

const STATUS_BADGE = {
    draft: { bg: 'secondary', label: 'Draft' },
    pending: { bg: 'warning', label: 'Pending' },
    approved: { bg: 'success', label: 'Approved' },
};

const Field = ({ label, children, md = 3 }) => (
    <Col md={md} xs={6}>
        <div className="mb-3">
            <small className="d-block mb-1 text-uppercase text-muted"
                style={{ fontSize: '0.7rem', letterSpacing: '0.06em' }}>
                {label}
            </small>
            <div className="fw-medium text-dark">{children ?? <span className="text-muted">—</span>}</div>
        </div>
    </Col>
);

const BoqInfoSection = ({ data, canUpdate, router, onRefresh, statuses }) => {
    const boqModal = useModal();
    const [modalError, setModalError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSave = async (formData) => {
        setSubmitting(true); setModalError('');
        try {
            await boqHeaderApi.update(data.id, formData);
            boqModal.hide();
            onRefresh();
        } catch (err) {
            setModalError(err.message || 'Failed to update BOQ header.');
        } finally {
            setSubmitting(false);
        }
    };

    const statusCfg = STATUS_BADGE[data?.status] ?? { bg: 'secondary', label: data?.status_display ?? '—' };

    // Flatten for BoqModal (edit mode expects top-level project_code etc.)
    const modalItem = data ? {
        project_code: data.project?.project_code,
        project_name: data.project?.project_name,
        project_work_id: data.project_work?.project_work_id,
        project_work_name: data.project_work?.project_work_name,
        title: data.title,
        status: data.status,
    } : null;

    return (
        <>
            <Card className="mb-3">
                <CardHeader className="py-2 border-bottom">
                    <div className="d-flex align-items-center justify-content-between">
                        <div className="d-flex align-items-center gap-4">
                            <AppButton variant="outline-secondary" size="sm" onClick={() => router.back()}>
                                <IconifyIcon icon="solar:arrow-left-broken" className="" /> Back
                            </AppButton>
                            <span className="fw-semibold d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:document-text-broken" className="fs-18" />
                                BOQ Information
                            </span>
                        </div>

                        {canUpdate && (
                            <AppButton variant="soft-warning" size="sm"
                                onClick={() => { setModalError(''); boqModal.show(); }}>
                                <IconifyIcon icon="solar:pen-2-broken" className="" /> Edit
                            </AppButton>
                        )}
                    </div>
                </CardHeader>
                <CardBody>
                    <Row>
                        <Field label="BOQ Code" md={3}>
                            <span className="text-secondary text-wrap d-block fw-normal font-monospace fs-14" style={{ minWidth: 120 }}>
                                {data?.code ?? '—'}
                            </span>
                        </Field>
                        <Field label="Title" md={3}>{data?.title}</Field>
                        <Field label="Status" md={3}>
                            <Badge bg={statusCfg.bg}>{statusCfg.label}</Badge>
                        </Field>
                        <Field label="Project" md={3}>{data?.project?.project_name}</Field>
                        <Field label="Project Code" md={3}>
                            {data?.project?.project_code && (<a
                                href={`/project-management/project-works/${data?.project?.project_code}?from=boq-items`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary fw-semibold cursor-pointer font-monospace fs-14 text-decoration-none"
                                title="Click to view Project Details"
                            >
                                {data?.project?.project_code ?? '—'}
                            </a>)}
                        </Field>
                        <Field label="Project Work" md={3}>{data?.project_work?.project_work_name}</Field>
                        <Field label="Work Status" md={3}>{data?.project_work?.status_display}</Field>
                        <Field label="Created" md={3}>{formatDateText(data?.created_at)}</Field>
                        <Field label="Last Updated" md={3}>{formatDateText(data?.updated_at)}</Field>
                    </Row>
                </CardBody>
            </Card>

            <BoqModal
                show={boqModal.open}
                mode="edit"
                item={modalItem}
                onHide={() => { boqModal.hide(); setModalError(''); }}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
                statuses={statuses}
            />
        </>
    );
};

export default BoqInfoSection;
