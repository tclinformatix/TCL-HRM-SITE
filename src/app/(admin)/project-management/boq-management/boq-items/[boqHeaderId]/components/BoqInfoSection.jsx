'use client';

import { Badge } from 'react-bootstrap';
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard';
import formatDateText from '@/utils/formatDateText';

const STATUS_BADGE = {
    draft: { bg: 'secondary', label: 'Draft' },
    pending: { bg: 'warning', label: 'Pending' },
    approved: { bg: 'success', label: 'Approved' },
};

const BoqInfoSection = ({ data }) => {
    const statusCfg = STATUS_BADGE[data?.status] ?? { bg: 'secondary', label: data?.status_display ?? '—' };

    return (
        <DetailsCard title="BOQ Information">
            <DetailsField label="BOQ Code" xl={3} lg={4} sm={6} fontMonospace fwSemibold value={data?.code} />
            <DetailsField label="Title" xl={3} lg={4} sm={6} value={data?.title} />
            <DetailsField label="Status" xl={3} lg={4} sm={6}>
                <Badge bg={statusCfg.bg}>{statusCfg.label}</Badge>
            </DetailsField>
            <DetailsField label="Project" xl={3} lg={4} sm={6} value={data?.project?.project_name} />
            <DetailsField label="Project Code" xl={3} lg={4} sm={6}>
                {data?.project?.project_code ? (
                    <a
                        href={`/project-management/project-works/${data?.project?.project_code}?from=boq-items`}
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
