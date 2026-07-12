'use client';

import { Badge, Form, Row } from 'react-bootstrap';
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard';
import formatDateText from '@/utils/formatDateText';

const STATUS_BADGE = {
    draft: {
 bg: 'secondary',
label: 'Draft' 
},
    pending: {
 bg: 'warning',
label: 'Pending' 
},
    approved: {
 bg: 'success',
label: 'Approved' 
},
};

const BoqInfoSection = ({ data, isEditing, formData, onChange, statuses = [] }) => {
    const statusCfg = STATUS_BADGE[data?.status] ?? {
 bg: 'secondary',
label: data?.status_display ?? '—' 
};

    const editContent = (
        <Row className="g-3">
            <DetailsFormField label="BOQ Code" xl={3} lg={4} sm={6}>
                <Form.Control value={data?.code || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Title" required xl={3} lg={4} sm={6}>
                <Form.Control
                    type="text"
                    value={formData?.title ?? ''}
                    onChange={(e) => onChange('title', e.target.value)}
                    required
                />
            </DetailsFormField>

            <DetailsFormField label="Status" required xl={3} lg={4} sm={6}>
                <Form.Select
                    value={formData?.status ?? 'draft'}
                    onChange={(e) => onChange('status', e.target.value)}
                    required
                >
                    {statuses.map(s => (
                        <option key={s} value={s}>
                            {s.charAt(0).toUpperCase() + s.slice(1)}
                        </option>
                    ))}
                </Form.Select>
            </DetailsFormField>

            <DetailsFormField label="Project" xl={3} lg={4} sm={6}>
                <Form.Control value={data?.project?.project_name || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Project Code" xl={3} lg={4} sm={6}>
                <Form.Control value={data?.project?.project_code || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Project Work" xl={3} lg={4} sm={6}>
                <Form.Control value={data?.project_work?.project_work_name || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Work Status" xl={3} lg={4} sm={6}>
                <Form.Control value={data?.project_work?.status_display || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Created" xl={3} lg={4} sm={6}>
                <Form.Control value={formatDateText(data?.created_at) || ''} disabled />
            </DetailsFormField>

            <DetailsFormField label="Last Updated" xl={3} lg={4} sm={6}>
                <Form.Control value={formatDateText(data?.updated_at) || ''} disabled />
            </DetailsFormField>
        </Row>
    );

    return (
        <DetailsCard title="BOQ Information" isEditing={isEditing} editContent={editContent}>
            <DetailsField label="BOQ Code" xl={3} lg={4} sm={6} fontMonospace fwSemibold value={data?.code} />
            <DetailsField label="Title" xl={3} lg={4} sm={6} value={data?.title} />
            <DetailsField label="Status" xl={3} lg={4} sm={6}>
                <Badge bg={statusCfg.bg}>{statusCfg.label}</Badge>
            </DetailsField>
            <DetailsField label="Project" xl={3} lg={4} sm={6} value={data?.project?.project_name} />
            <DetailsField label="Project Code" xl={3} lg={4} sm={6}>
                {data?.project?.project_code ? (
                    <a
                        href={`/project-management/project/${data?.project?.project_code}?from=boq-items`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary fw-semibold cursor-pointer font-monospace fs-13 text-decoration-none"
                        title="Click to view Project Details"
                    >
                        {data?.project?.project_code}
                    </a>
                ) : (
                    '—'
                )}
            </DetailsField>
            <DetailsField label="Project Work" xl={3} lg={4} sm={6} value={data?.project_work?.project_work_name} />
            <DetailsField label="Work Status" xl={3} lg={4} sm={6} value={data?.project_work?.status_display} />
            <DetailsField label="Created" xl={3} lg={4} sm={6} value={formatDateText(data?.created_at)} />
            <DetailsField label="Last Updated" xl={3} lg={4} sm={6} value={formatDateText(data?.updated_at)} />
        </DetailsCard>
    );
};

export default BoqInfoSection;
