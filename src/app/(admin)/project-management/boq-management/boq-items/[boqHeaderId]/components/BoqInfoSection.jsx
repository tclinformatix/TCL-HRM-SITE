'use client';

import { useState } from 'react';
import { Badge, Button, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap';
import IconifyIcon   from '@/components/wrappers/IconifyIcon';
import { useModal }  from '@/hooks/useModalView';
import { erpStore } from '@/store/erpStore';
import { projectManagementApi } from '@/store/modules/erp/projectManagementEndpoints';
import BoqModal      from '../../../components/BoqModal';
import formatDateText from '@/utils/formatDateText';

const STATUS_BADGE = {
    draft:    { bg: 'secondary', label: 'Draft'    },
    pending:  { bg: 'warning',   label: 'Pending'  },
    approved: { bg: 'success',   label: 'Approved' },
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
    const boqModal    = useModal();
    const [modalError,  setModalError]  = useState('');
    const [submitting,  setSubmitting]  = useState(false);

    const handleSave = async (formData) => {
        setSubmitting(true); setModalError('');
        try {
            await erpStore.dispatch(
                projectManagementApi.endpoints.updateBoqHeader.initiate({
                    id: data.id,
                    body: formData,
                }),
            ).unwrap();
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
        project_code:      data.project?.project_code,
        project_name:      data.project?.project_name,
        project_work_id:   data.project_work?.project_work_id,
        project_work_name: data.project_work?.project_work_name,
        title:             data.title,
        version:           data.version,
        status:            data.status,
    } : null;

    return (
        <>
            <Card className="mb-3">
                <CardHeader className="py-2 border-bottom">
                    <div className="d-flex align-items-center justify-content-between">
                        <div className="d-flex align-items-center gap-4">
                            <Button variant="outline-secondary" size="sm" onClick={() => router.back()}>
                                <IconifyIcon icon="solar:arrow-left-broken" className="me-1" /> Back
                            </Button>
                            <span className="fw-semibold d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:document-text-broken" className="fs-18" />
                                BOQ Information
                            </span>
                        </div>

                        {canUpdate && (
                            <Button variant="soft-warning" size="sm"
                                onClick={() => { setModalError(''); boqModal.show(); }}>
                                <IconifyIcon icon="solar:pen-2-broken" className="me-1" /> Edit
                            </Button>
                        )}
                    </div>
                </CardHeader>
                <CardBody>
                    <Row>
                        <Field label="BOQ Code" md={3}>
                            <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal font-monospace fs-6">
                                {data?.code ?? '—'}
                            </Badge>
                        </Field>
                        <Field label="Title"   md={3}>{data?.title}</Field>
                        <Field label="Version" md={3}>{data?.version}</Field>
                        <Field label="Status"  md={3}>
                            <Badge bg={statusCfg.bg}>{statusCfg.label}</Badge>
                        </Field>
                        <Field label="Project"      md={3}>{data?.project?.project_name}</Field>
                        <Field label="Project Code" md={3}>
                            {data?.project?.project_code && (
                                <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal font-monospace">
                                    {data.project.project_code}
                                </Badge>
                            )}
                        </Field>
                        <Field label="Project Work"    md={3}>{data?.project_work?.project_work_name}</Field>
                        <Field label="Work Status"     md={3}>{data?.project_work?.status_display}</Field>
                        <Field label="Created"         md={3}>{formatDateText(data?.created_at)}</Field>
                        <Field label="Last Updated"    md={3}>{formatDateText(data?.updated_at)}</Field>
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
