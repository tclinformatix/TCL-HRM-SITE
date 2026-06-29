'use client';

import { useState, useEffect } from 'react';
import { Badge, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useModal }    from '@/hooks/useModalView';
import { projectApi }  from '../../../project/utils/projectApi';
import ProjectModal from '../../../project/components/ProjectModal';
import formatDateText from '@/utils/formatDateText';

import { formatAmount } from '@/utils/numberFormatter';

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

const ProjectInfoSection = ({ data, canUpdate, router, onRefresh }) => {
    const projectModal = useModal();

    const [companies,  setCompanies]  = useState([]);
    const [modalError, setModalError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Load companies once on mount
    useEffect(() => {
        (async () => {
            try {
                const utils = await projectApi.getUtils({});
                setCompanies(utils.companies || []);
            } catch { /* silently ignore — modal will just have no company list */ }
        })();
    }, []);

    const handleSave = async (formData) => {
        setSubmitting(true); setModalError('');
        try {
            await projectApi.update(data.project_code, formData);
            projectModal.hide();
            onRefresh(); // tell parent to re-fetch
        } catch (err) {
            setModalError(err.message || 'Failed to update project.');
        } finally {
            setSubmitting(false);
        }
    };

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
                                <IconifyIcon icon="solar:buildings-2-broken" className="fs-18" />
                                Project Information
                            </span>
                        </div>

                        {canUpdate && (
                            <AppButton variant="soft-warning" size="sm"
                                onClick={() => { setModalError(''); projectModal.show(); }}>
                                <IconifyIcon icon="solar:pen-2-broken" className="" /> Edit
                            </AppButton>
                        )}
                    </div>
                </CardHeader>
                <CardBody>
                    <Row>
                        <Field label="Project Code" md={3}>
                            <span className="text-secondary text-wrap d-block fw-normal font-monospace fs-14" style={{ minWidth: 120 }}>
                                {data.project_code}
                            </span>
                        </Field>
                        <Field label="Project Name"  md={3}>{data.project_name}</Field>
                        <Field label="Short Name"    md={3}>{data.short_name}</Field>
                        <Field label="Project Type"  md={3}>{data.project_type?.type_name}</Field>
                        <Field label="Company"       md={3}>{data.project_type?.company?.company_name}</Field>
                        <Field label="Location"      md={3}>
                            {data.project_location?.location_name ?? (typeof data.project_location === 'string' ? data.project_location : null)}
                        </Field>
                        <Field label="Manager"       md={3}>
                            {data.manager?.employee_full_name 
                                ? `${data.manager.employee_full_name}${data.manager.employee_id ? ` (${data.manager.employee_id})` : ''}` 
                                : (typeof data.manager === 'string' ? data.manager : null)}
                        </Field>
                        <Field label="Project Value" md={3}>{data.project_value ? formatAmount(data.project_value) : null}</Field>
                        <Field label="Created"       md={3}>{formatDateText(data.created_at)}</Field>
                        <Field label="Last Updated"  md={3}>{formatDateText(data.updated_at)}</Field>
                    </Row>
                </CardBody>
            </Card>

            <ProjectModal
                show={projectModal.open}
                mode="edit"
                project={data}
                onHide={() => { projectModal.hide(); setModalError(''); }}
                onSave={handleSave}
                submitting={submitting}
                error={modalError}
                companies={companies}
                preselectedCompany={data?.project_type?.company?.id}
                utilsLoading={false}
            />
        </>
    );
};

export default ProjectInfoSection;